from connection import get_db_connection
from datetime import datetime, timedelta
import logging
import time
import json
from pathlib import Path
from typing import Dict, List, Optional, Any, Tuple
from Plc_connection import PLCReadData, PLCConnectionManager
from logger_data import setup_logging

logger = setup_logging("log/rgv", "rgv_animation")

# Field mappings between rgv_status_info.tag_name and rgv_live_data columns
TAG_TO_COLUMN_MAPPING = {
    "maximum_distance": "rgv_max_distance",
    # "actual_distance": "rgv_actual_distance",
    "station_number": "station_no",
    "alarm_status": "alarm_status",
    "run_status": "run_status",
    "process_status": "process_status",
    "source_tag": "source_tag",
    "destination_tag": "destination_tag",
    "pallet_type": "pallet_type",
    "spare": "spare"
}

# Message field mappings for status codes
STATUS_MESSAGE_MAPPING = {
    "station_number": "station_message",
    "alarm_status": "alarm_message",
    "process_status": "process_status_message",
    "source_tag": "source_tag_message",
    "destination_tag": "destination_tag_message"
}

def fetch_plc_status_info() -> Optional[Tuple[List[Dict[str, Any]], List[Dict[str, Any]]]]:
    """Fetch all PLC status information from the database.
    Returns a tuple of (ip_with_tag_data, rgv_code_value_data)"""
    connection = None
    try:
        connection = get_db_connection()
        with connection.cursor() as cursor:
            # Query to get basic tag information for PLC communication
            query = """
                SELECT id, rgv_id, rgv_name, ipaddress, tag_name, tag_code, extra_1
                FROM rgv_status_info group by rgv_name, tag_code
                ORDER BY rgv_name, id
            """
            cursor.execute(query)
            ip_with_tag = cursor.fetchall()

            # Query to get status code mappings
            query_all_data = """
                SELECT id, rgv_id, rgv_name, tag_name, tag_code, 
                       is_status_option, rgv_status_code, rgv_status_value, extra_1
                FROM rgv_status_info
                WHERE is_status_option = 1
                ORDER BY rgv_name, id
            """
            cursor.execute(query_all_data)
            rgv_code_value = cursor.fetchall()

            return (ip_with_tag, rgv_code_value)
    except Exception as e:
        logger.error(f"Database error: {str(e)}", exc_info=True)
        return None
    finally:
        if connection:
            connection.close()

def update_rgv_live_data(rgv_live_data: Dict[str, Dict[str, Any]]) -> None:
    """Update RGV live data in the database with conditional timestamp update."""
    connection = None
    try:
        connection = get_db_connection()
        with connection.cursor() as cursor:
            for rgv_name, values in rgv_live_data.items():
                if not rgv_name:
                    logger.warning("Skipping update: RGV name is missing")
                    continue

                # Check if record exists
                cursor.execute(
                    "SELECT alarm_status FROM rgv_live_data WHERE rgv_name = %s",
                    (rgv_name,)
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
                
                # Add RGV code
                if "rgv_id" in values:
                    update_fields.append("rgv_code = %s")
                    update_values.append(values["rgv_id"])
                
                # Handle station_ref if station_number is present
                if "station_number" in values and len(values["station_number"]) > 2:
                    update_fields.append("station_ref = %s")
                    update_values.append(values["station_number"][2])
                
                # Add timestamp if alarm status changed
                if current_record and "alarm_status" in values:
                    if current_record.get("alarm_status") != values["alarm_status"][0]:
                        update_fields.append("created_at = NOW()")
                
                if not update_fields:
                    logger.debug(f"No updates for {rgv_name}, skipping.")
                    continue
                
                # Determine if we need to INSERT or UPDATE
                if not current_record:
                    # Insert new record
                    columns = ["rgv_name"] + [field.split(" = ")[0] for field in update_fields]
                    placeholders = ["%s"] * len(columns)
                    query = f"""
                        INSERT INTO rgv_live_data ({", ".join(columns)})
                        VALUES ({", ".join(placeholders)})
                    """
                    update_values.insert(0, rgv_name)
                else:
                    # Update existing record
                    query = f"""
                        UPDATE rgv_live_data
                        SET {", ".join(update_fields)}
                        WHERE rgv_name = %s
                    """
                    update_values.append(rgv_name)
                
                cursor.execute(query, tuple(update_values))
            
            connection.commit()
            logger.info("Successfully updated RGV live data")

    except Exception as e:
        logger.error(f"Database update error: {str(e)}", exc_info=True)
        if connection:
            connection.rollback()
    finally:
        if connection:
            connection.close()



def connect_plc_compact_logix_rgv() -> Optional[List[Dict[str, Any]]]:
    """Connect to CompactLogix PLCs and read all configured tags using parallel reading."""
    try:
        plc_data_result = fetch_plc_status_info()
        if not plc_data_result:
            logger.warning("No PLC data found in the database")
            return None

        plc_data, rgv_status_code = plc_data_result

        # First, organize tags by IP address for parallel reading
        ip_tags = {}
        tag_mapping = {}  # To map tags back to their original PLC data
        
        for plc in plc_data:
            if not plc.get("rgv_name"):
                logger.warning(f"Skipping PLC: Missing RGV name for ID {plc.get('id')}")
                continue
                
            ip = plc.get("ipaddress")
            tag_code = plc.get("tag_code")
            
            if ip not in ip_tags:
                ip_tags[ip] = []
            
            ip_tags[ip].append(tag_code)
            tag_mapping[tag_code] = plc

        # Read all tags in parallel
        plc_results = PLCReadData(ip_tags, logger, 'rgv')
        stats = PLCConnectionManager.get_category_stats("rgv")
        
        results = []
        rgv_live_data = {}

        # Process the results
        for ip_address, tag_data in plc_results.items():
            for tag_code, value in tag_data.items():
                plc = tag_mapping.get(tag_code)
                if not plc:
                    continue
                    
                plc_info = {
                    "id": plc.get("id"),
                    "rgv_id": plc.get("rgv_id"),
                    "rgv_name": plc.get("rgv_name"),
                    "ipaddress": ip_address,
                    "tag_name": plc.get("tag_name"),
                    "tag_code": tag_code,
                    "timestamp": datetime.now().isoformat()
                }

                # Initialize RGV data structure if not exists
                if plc_info["rgv_name"] not in rgv_live_data:
                    rgv_live_data[plc_info["rgv_name"]] = {
                        "rgv_id": plc_info["rgv_id"]
                    }

                if not isinstance(value, str):  # Success case
                    # Store both value and status message (if available)
                    value_data = [value]
                    
                    # Find matching status message if this is a status tag
                    for status_item in rgv_status_code:
                        if (status_item['rgv_name'] == plc_info['rgv_name'] and 
                            status_item['tag_name'] == plc_info['tag_name'] and 
                            status_item['rgv_status_code'] == str(value)):
                            
                            value_data.append(status_item['rgv_status_value'])
                            if status_item.get('extra_1'):
                                value_data.append(status_item['extra_1'])
                            break
                    
                    rgv_live_data[plc_info["rgv_name"]][plc_info["tag_name"]] = value_data
                    plc_info["value"] = value
                    logger.info(
                        f"Successfully read from {plc_info['rgv_name']} "
                        f"({plc_info['ipaddress']}) - Tag: {plc_info['tag_code']}, "
                        f"Value: {value}"
                    )
                else:  # Error case
                    plc_info["error"] = value
                    plc_info["status"] = "read_error"
                    logger.error(
                        f"Failed to read from {plc_info['rgv_name']} - "
                        f"Tag: {plc_info['tag_code']}, Error: {value}"
                    )

                results.append(plc_info)

        update_rgv_live_data(rgv_live_data)
        return results

    except Exception as e:
        logger.error(f"System error: {str(e)}", exc_info=True)
        return None