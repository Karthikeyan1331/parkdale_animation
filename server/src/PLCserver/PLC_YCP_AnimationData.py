from connection import get_db_connection
from datetime import datetime, timedelta
import logging
import time
import json
from pathlib import Path
from typing import Dict, List, Optional, Any, Tuple
from plc_modbus_connection import ModbusPLCReadData
from logger_data import setup_logging
logger = setup_logging("log/ycp", "ycp_animation")

# Field mappings between ycp_status_info.tag_name and ycp_live_data columns
TAG_TO_COLUMN_MAPPING = {
    # "actual_distance": "ycp_actual_distance",
    "pallet_count_front": "pallet_count_front",
    "pallet_count_back": "pallet_count_back",
    "alarm_status": "alarm_status",
}

# Message field mappings for status codes
STATUS_MESSAGE_MAPPING = {
    "alarm_status": "alarm_message",
}

def fetch_plc_status_info() -> Optional[Tuple[List[Dict[str, Any]], List[Dict[str, Any]]]]:
    """Fetch all PLC status information from the database.
    Returns a tuple of (ip_with_tag_data, ycp_code_value_data)"""
    connection = None
    try:
        connection = get_db_connection()
        with connection.cursor() as cursor:
            # Query to get basic tag information for PLC communication
            query = """
                SELECT id, ycp_id, ycp_name, ipaddress, tag_name, tag_code, extra_1
                FROM ycp_status_info group by ycp_name, tag_code
                ORDER BY ycp_name, id
            """
            cursor.execute(query)
            ip_with_tag = cursor.fetchall()

            # Query to get status code mappings
            query_all_data = """
                SELECT id, ycp_id, ycp_name, tag_name, tag_code, 
                       is_status_option, ycp_status_code, ycp_status_value, extra_1
                FROM ycp_status_info
                WHERE is_status_option = 1
                ORDER BY ycp_name, id
            """
            cursor.execute(query_all_data)
            ycp_code_value = cursor.fetchall()

            return (ip_with_tag, ycp_code_value)
    except Exception as e:
        logger.error(f"Database error: {str(e)}", exc_info=True)
        return None
    finally:
        if connection:
            connection.close()

def update_ycp_live_data(ycp_live_data: Dict[str, Dict[str, Any]]) -> None:
    """Update YCP live data in the database with conditional timestamp update."""
    connection = None
    try:
        connection = get_db_connection()
        with connection.cursor() as cursor:
            for ycp_name, values in ycp_live_data.items():
                if not ycp_name:
                    logger.warning("Skipping update: YCP name is missing")
                    continue

                # Check if record exists
                cursor.execute(
                    "SELECT alarm_status FROM ycp_live_data WHERE ycp_name = %s",
                    (ycp_name,)
                )
                current_record = cursor.fetchone()
                
                # Prepare update fields and values
                update_fields = []
                update_values = []
                
                # Add basic fields
                for tag_name, column_name in TAG_TO_COLUMN_MAPPING.items():
                    if tag_name in values:
                        update_fields.append(f"{column_name} = %s")
                        update_values.append(values[tag_name][0])
                
                # Add status messages
                for tag_name, message_column in STATUS_MESSAGE_MAPPING.items():
                    if tag_name in values and len(values[tag_name]) > 1:
                        update_fields.append(f"{message_column} = %s")
                        update_values.append(values[tag_name][1])
                
                # Add YCP code
                if "ycp_id" in values:
                    update_fields.append("ycp_code = %s")
                    update_values.append(values["ycp_id"])
                
                # Handle station_ref if station_number is present
                if "station_number" in values and len(values["station_number"]) > 2:
                    update_fields.append("station_ref = %s")
                    update_values.append(values["station_number"][2])
                
                # Add timestamp if either alarm status changed
                if current_record:
                    alarm_status_changed = False
                    
                    # Check alarm_status
                    if "alarm_status" in values:
                        if current_record.get("alarm_status") != values["alarm_status"][0]:
                            alarm_status_changed = True
                    
                    if alarm_status_changed:
                        update_fields.append("created_at = NOW()")
                
                if not update_fields:
                    logger.debug(f"No updates for {ycp_name}, skipping.")
                    continue
                
                # Determine if we need to INSERT or UPDATE
                if not current_record:
                    # Insert new record
                    columns = ["ycp_name"] + [field.split(" = ")[0] for field in update_fields]
                    placeholders = ["%s"] * len(columns)
                    query = f"""
                        INSERT INTO ycp_live_data ({", ".join(columns)})
                        VALUES ({", ".join(placeholders)})
                    """
                    update_values.insert(0, ycp_name)
                else:
                    # Update existing record
                    query = f"""
                        UPDATE ycp_live_data
                        SET {", ".join(update_fields)}
                        WHERE ycp_name = %s
                    """
                    update_values.append(ycp_name)
                
                cursor.execute(query, tuple(update_values))
            
            connection.commit()
            logger.info("Successfully updated YCP live data")

    except Exception as e:
        logger.error(f"Database update error: {str(e)}", exc_info=True)
        if connection:
            connection.rollback()
    finally:
        if connection:
            connection.close()


def connect_plc_compact_logix_ycp() -> Optional[List[Dict[str, Any]]]:
    """Connect to CompactLogix PLCs and read all configured tags using parallel reading."""
    try:
        plc_data_result = fetch_plc_status_info()
        if not plc_data_result:
            logger.warning("No PLC data found in the database")
            return None

        plc_data, ycp_status_code = plc_data_result

        # Organize tags by IP address for parallel reading
        ip_tags = {}
        tag_mapping = {}  # Maps tag codes to their PLC info
        
        for plc in plc_data:
            if not plc.get("ycp_name"):
                logger.warning(f"Skipping PLC: Missing YCP name for ID {plc.get('id')}")
                continue
                
            ip = plc.get("ipaddress")
            try:
                tag_code = int(plc.get("tag_code"))
            except (ValueError, TypeError):
                logger.error(f"Invalid tag_code {plc.get('tag_code')} for PLC {plc.get('ycp_name')}")
                continue
            
            # Initialize ip_tags dictionary
            if ip not in ip_tags:
                ip_tags[ip] = []
            ip_tags[ip].append(tag_code)
            
            # Initialize and update tag_mapping dictionary
            if ip not in tag_mapping:
                tag_mapping[ip] = {}
            tag_mapping[ip][tag_code] = plc  # Using integer tag_code as key

        # Read all tags in parallel
        plc_results = ModbusPLCReadData(ip_tags, logger)
        
        results = []
        ycp_live_data = {}

        # Process the results
        for ip_address, tag_data in plc_results.items():
            for tag_code, value in tag_data.items():
                print()
                plc = tag_mapping[ip_address][tag_code]
                print(plc)
                if not plc:
                    continue
                    
                plc_info = {
                    "id": plc.get("id"),
                    "ycp_id": plc.get("ycp_id"),
                    "ycp_name": plc.get("ycp_name"),
                    "ipaddress": ip_address,
                    "tag_name": plc.get("tag_name"),
                    "tag_code": tag_code,
                    "timestamp": datetime.now().isoformat()
                }

                # Initialize YCP data structure if not exists
                if plc_info["ycp_name"] not in ycp_live_data:
                    ycp_live_data[plc_info["ycp_name"]] = {
                        "ycp_id": plc_info["ycp_id"]
                    }

                if not isinstance(value, str):  # Success case
                    value_data = [value]
                    
                    # Find matching status message
                    for status_item in ycp_status_code:
                        if (status_item['ycp_name'] == plc_info['ycp_name'] and 
                            status_item['tag_name'] == plc_info['tag_name'] and 
                            int(status_item['ycp_status_code']) == int(value)):
                            
                            value_data.append(status_item['ycp_status_value'])
                            if status_item.get('extra_1'):
                                value_data.append(status_item['extra_1'])
                            break
                    
                    ycp_live_data[plc_info["ycp_name"]][plc_info["tag_name"]] = value_data
                    plc_info["value"] = value
                    
                    logger.info(
                        f"Successfully read from {plc_info['ycp_name']} "
                        f"({ip_address}) - Tag: {tag_code}, Value: {value}"
                    )
                else:  # Error case
                    plc_info["error"] = value
                    plc_info["status"] = "read_error"
                    logger.error(
                        f"Failed to read from {plc_info['ycp_name']} - "
                        f"Tag: {tag_code}, Error: {value}"
                    )

                results.append(plc_info)

        logger.debug(f"YCP Live Data: {ycp_live_data}")
        print(ycp_live_data)
        update_ycp_live_data(ycp_live_data)
        return results

    except Exception as e:
        logger.error(f"System error: {str(e)}", exc_info=True)
        return None

# def main_loop(interval: int = 0.1) -> None:
#     """Main loop that runs periodically."""
#     logger.info("Starting PLC monitoring service")
#     try:
#         while True:
#             logger.info("Starting PLC data collection cycle")
#             connect_plc_compact_logix_ycp()
#             logger.info(f"Completed PLC data collection cycle. Sleeping for {interval} seconds")
#             time.sleep(interval)
#     except KeyboardInterrupt:
#         logger.info("Script stopped by user")
#     except Exception as e:
#         logger.critical(f"Fatal error in main loop: {str(e)}", exc_info=True)
#         raise

# if __name__ == "__main__":
#     main_loop()