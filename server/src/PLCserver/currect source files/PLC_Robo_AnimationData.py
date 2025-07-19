from connection import get_db_connection
from datetime import datetime, timedelta
import logging
import time
import json
from pathlib import Path
from typing import Dict, List, Optional, Any, Tuple
from Plc_connection import PLCReadData, PLCConnectionManager
from logger_data import setup_logging

# Replace your existing logging setup with:
logger = setup_logging("log/robo", "robo_animation")

def log_plc_data(plc_info: Dict[str, Any], result):
    """Log detailed PLC read information"""
    log_entry = {
        "timestamp": datetime.now().isoformat(),
        "operation": "PLC_READ",
        "robo_name": plc_info["robo_name"],
        "ip_address": plc_info["ipaddress"],
        "tag_name": plc_info["tag_name"],
        "tag_code": plc_info["tag_code"],
        "status": "success" if result.Status == "Success" else "error",
        "value": result.Value if result.Status == "Success" else None,
        "error": None if result.Status == "Success" else result.Status
    }
    logger.info(f"PLC Data: {json.dumps(log_entry)}")

def log_db_update(robo_name: str, updates: Dict[str, Any]):
    """Log database update information"""
    log_entry = {
        "timestamp": datetime.now().isoformat(),
        "operation": "DB_UPDATE",
        "robo_name": robo_name,
        "updates": updates
    }
    logger.info(f"Database Update: {json.dumps(log_entry)}")

# Field mappings between robo_status_info.tag_name and robo_live_data columns
TAG_TO_COLUMN_MAPPING = {
    "maximum_distance": "robo_max_distance",
    "station_number": "station_no",
    "alarm_status": "alarm_status",
    "run_status": "run_status",
    "process_status": "process_status",
    "source_tag": "source_tag",
    "destination_tag": "destination_tag",
    "pallet_type": "pallet_type",
    "x_axis_alarms": "x_axis_alarms",
    "z_axis_alarms": "z_axis_alarms"
}

# Message field mappings for status codes
STATUS_MESSAGE_MAPPING = {
    "station_number": "station_message",
    "alarm_status": "alarm_message",
    "process_status": "process_status_message",
    "source_tag": "source_tag_message",
    "destination_tag": "destination_tag_message",
    "x_axis_alarms": "x_axis_alarms_message",
    "z_axis_alarms": "z_axis_alarms_message"
}

def fetch_plc_status_info() -> Optional[Tuple[List[Dict[str, Any]], List[Dict[str, Any]]]]:
    """Fetch all PLC status information from the database.
    Returns a tuple of (ip_with_tag_data, robo_code_value_data)"""
    connection = None
    try:
        connection = get_db_connection()
        with connection.cursor() as cursor:
            # Query to get basic tag information for PLC communication
            query = """
                SELECT id, robo_id, robo_name, ipaddress, tag_name, tag_code, extra_1
                FROM robo_status_info group by robo_name, tag_code
                ORDER BY robo_name, id
            """
            cursor.execute(query)
            ip_with_tag = cursor.fetchall()

            # Query to get status code mappings
            query_all_data = """
                SELECT id, robo_id, robo_name, tag_name, tag_code, 
                       is_status_option, robo_status_code, robo_status_value, extra_1
                FROM robo_status_info
                WHERE is_status_option = 1
                ORDER BY robo_name, id
            """
            cursor.execute(query_all_data)
            robo_code_value = cursor.fetchall()

            return (ip_with_tag, robo_code_value)
    except Exception as e:
        logger.error(f"Database error: {str(e)}", exc_info=True)
        return None
    finally:
        if connection:
            connection.close()

def update_robo_live_data(robo_live_data: Dict[str, Dict[str, Any]]) -> None:
    """Update Robo live data in the database with conditional timestamp update."""
    connection = None
    try:
        connection = get_db_connection()
        with connection.cursor() as cursor:
            for robo_name, values in robo_live_data.items():
                if not robo_name:
                    logger.warning("Skipping update: Robo name is missing")
                    continue

                # Check if record exists
                cursor.execute(
                    "SELECT alarm_status FROM robo_live_data WHERE robo_name = %s",
                    (robo_name,)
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
                
                # Add Robo code
                if "robo_id" in values:
                    update_fields.append("robo_code = %s")
                    update_values.append(values["robo_id"])
                
                # Handle station_ref if station_number is present
                if "station_number" in values and len(values["station_number"]) > 2:
                    update_fields.append("station_ref = %s")
                    update_values.append(values["station_number"][2])
                
                # Add timestamp if alarm status changed
                if current_record and "alarm_status" in values:
                    if current_record.get("alarm_status") != values["alarm_status"][0]:
                        update_fields.append("created_at = NOW()")
                
                if not update_fields:
                    logger.debug(f"No updates for {robo_name}, skipping.")
                    continue
                
                # Determine if we need to INSERT or UPDATE
                if not current_record:
                    # Insert new record
                    columns = ["robo_name"] + [field.split(" = ")[0] for field in update_fields]
                    placeholders = ["%s"] * len(columns)
                    query = f"""
                        INSERT INTO robo_live_data ({", ".join(columns)})
                        VALUES ({", ".join(placeholders)})
                    """
                    update_values.insert(0, robo_name)
                else:
                    # Update existing record
                    query = f"""
                        UPDATE robo_live_data
                        SET {", ".join(update_fields)}
                        WHERE robo_name = %s
                    """
                    update_values.append(robo_name)
                
                cursor.execute(query, tuple(update_values))
            
            connection.commit()
            logger.info("Successfully updated Robo live data")

    except Exception as e:
        logger.error(f"Database update error: {str(e)}", exc_info=True)
        if connection:
            connection.rollback()
    finally:
        if connection:
            connection.close()



def connect_plc_compact_logix_robo() -> Optional[List[Dict[str, Any]]]:
    """Connect to CompactLogix PLCs and read all configured tags using parallel reading."""
    try:
        plc_data_result = fetch_plc_status_info()
        if not plc_data_result:
            logger.warning("No PLC data found in the database")
            return None

        plc_data, robo_status_code = plc_data_result

        # First, organize tags by IP address for parallel reading
        ip_tags = {}
        tag_mapping = {}  # To map tags back to their original PLC data
        
        for plc in plc_data:
            if not plc.get("robo_name"):
                logger.warning(f"Skipping PLC: Missing Robo name for ID {plc.get('id')}")
                continue
                
            ip = plc.get("ipaddress")
            tag_code = plc.get("tag_code")
            
            if ip not in ip_tags:
                ip_tags[ip] = []
            
            ip_tags[ip].append(tag_code)
            tag_mapping[tag_code] = plc

        # Read all tags in parallel
        plc_results = PLCReadData(ip_tags, logger, "Robo")
        stats = PLCConnectionManager.get_category_stats("Robo")
        results = []
        robo_live_data = {}

        # Process the results
        for ip_address, tag_data in plc_results.items():
            for tag_code, value in tag_data.items():
                plc = tag_mapping.get(tag_code)
                if not plc:
                    continue
                    
                plc_info = {
                    "id": plc.get("id"),
                    "robo_id": plc.get("robo_id"),
                    "robo_name": plc.get("robo_name"),
                    "ipaddress": ip_address,
                    "tag_name": plc.get("tag_name"),
                    "tag_code": tag_code,
                    "timestamp": datetime.now().isoformat()
                }

                # Initialize Robo data structure if not exists
                if plc_info["robo_name"] not in robo_live_data:
                    robo_live_data[plc_info["robo_name"]] = {
                        "robo_id": plc_info["robo_id"]
                    }

                if not isinstance(value, str):  # Success case
                    # Store both value and status message (if available)
                    value_data = [value]
                    
                    # Find matching status message if this is a status tag
                    for status_item in robo_status_code:
                        if (status_item['robo_name'] == plc_info['robo_name'] and 
                            status_item['tag_name'] == plc_info['tag_name'] and 
                            int(status_item['robo_status_code']) == int(value)):
                            value_data.append(status_item['robo_status_value'])
                            if status_item.get('extra_1'):
                                value_data.append(status_item['extra_1'])
                            break
                    
                    robo_live_data[plc_info["robo_name"]][plc_info["tag_name"]] = value_data
                    plc_info["value"] = value
                    logger.info(
                        f"Successfully read from {plc_info['robo_name']} "
                        f"({plc_info['ipaddress']}) - Tag: {plc_info['tag_code']}, "
                        f"Value: {value}"
                    )
                else:  # Error case
                    plc_info["error"] = value
                    plc_info["status"] = "read_error"
                    logger.error(
                        f"Failed to read from {plc_info['robo_name']} - "
                        f"Tag: {plc_info['tag_code']}, Error: {value}"
                    )

                results.append(plc_info)

        update_robo_live_data(robo_live_data)
        return results

    except Exception as e:
        logger.error(f"System error: {str(e)}", exc_info=True)
        return None

# def main_loop(interval: float = .5) -> None:
#     """Main loop that runs periodically."""
#     logger.info("Starting PLC monitoring service")
#     try:
#         while True:
#             logger.info("Starting PLC data collection cycle")
#             connect_plc_compact_logix_robo()
#             logger.info(f"Completed PLC data collection cycle. Sleeping for {interval} seconds")
#             time.sleep(interval)
#     except KeyboardInterrupt:
#         logger.info("Script stopped by user")
#     except Exception as e:
#         logger.critical(f"Fatal error in main loop: {str(e)}", exc_info=True)
#         raise

# if __name__ == "__main__":
#     main_loop()