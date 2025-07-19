from connection import get_db_connection
from datetime import datetime, timedelta
import logging
import time
import json
from pathlib import Path
from typing import Dict, List, Optional, Any, Tuple
from Plc_connection import PLCReadData, PLCConnectionManager
from logger_data import setup_logging
logger = setup_logging("log/stacker", "stacker_animation")


STATUS_MESSAGE_MAPPING = {
    "stacker_status":"stacker_message",
    "alarm_status":"alarm_message",
    "process_status":"process_status_message",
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
                SELECT *
                FROM stacker_status_info group by ipaddress, tag_code order by id
            """
            cursor.execute(query)
            ip_with_tag = cursor.fetchall()
            result = {}
            for i in ip_with_tag:
                if i['ipaddress'] not in result:
                    result[i['ipaddress']] = {}
                if i['tag_code'] not in result[i['ipaddress']]:
                    result[i['ipaddress']][i['tag_code']] = [i['stacker_id'], i['stacker_name'], i["tag_name"], i['is_status_option']]
                  
            # Query to get status code mappings
            query_all_data = """
                SELECT *
                FROM stacker_status_info
                WHERE is_status_option = 1
            """
            cursor.execute(query_all_data)
            rgv_code_value = cursor.fetchall()

            return (result, rgv_code_value)
    except Exception as e:
        logger.error(f"Database error: {str(e)}", exc_info=True)
        return None
    finally:
        if connection:
            connection.close()






def update_insert_stacker_data(plc_info: Dict[str, Any]) -> None:
    """Update or insert stacker data one tag at a time, storing interim values in JSON and updating DB when all fields are available."""
    connection = None
    try:
        # Load current states from JSON

        ip = plc_info['ipaddress']
        stacker_name = plc_info['stacker_name']
        tag_name = plc_info['tag_name']
        tag_value = plc_info['value']
        is_status_option = plc_info['is_status_option']
        
        connection = get_db_connection()
        cursor = connection.cursor()
        ip_address = ip
        loop_no = None
        if ip_address == '172.27.0.1':
            loop_no = 1
        elif ip_address == '172.27.0.66':
            loop_no = 2
        elif ip_address == '172.27.0.131':
            loop_no = 3
        # Handle status option 2 (broadcast update to all stackers with same IP)
        cursor.execute("SELECT * FROM stacker_live_data WHERE loop_no=%s and stacker_name=%s", (loop_no, stacker_name))
        stacker_data = cursor.fetchone()
        # Handle status option 1 (message update)
        if is_status_option == 1:
            message = plc_info["plc_message_tag"]
            message_value = plc_info["plc_message_value"]
            if stacker_data is None:
                # Insert new record if ID doesn't exist
                cursor.execute(
                    f"INSERT INTO stacker_live_data (loop_no, stacker_name, {tag_name}, {message}) "
                    "VALUES (%s, %s, %s, %s)",
                    (loop_no, stacker_name, tag_value, message_value)
                )
            elif stacker_name is None or stacker_data[tag_name] != tag_value:
                # Update existing record if value changed
                cursor.execute(
                    f"UPDATE stacker_live_data SET {tag_name}=%s, {message}=%s "
                    "WHERE id=%s",
                    (tag_value, message_value, stacker_data['id'])
                )

        # Default case (normal tag update)
        else:
            if stacker_data is None:
                # Insert new record if ID doesn't exist
                cursor.execute(
                    f"INSERT INTO stacker_live_data (loop_no, stacker_name, {tag_name}) "
                    "VALUES (%s, %s, %s)",
                    (loop_no, stacker_name, tag_value)
                )
            elif stacker_name is None:
                # Update existing record if value changed
                cursor.execute(
                    f"UPDATE stacker_live_data SET {tag_name}=%s WHERE id=%s",
                    (tag_value, stacker_data['id'])
                )
        connection.commit()
    except Exception as e:
        logger.error(f"Error updating stacker data: {str(e)}", exc_info=True)
        if connection:
            connection.rollback()
    finally:
        if connection:
            connection.close()
def connect_plc_compact_logix_stacker() -> Optional[List[Dict[str, Any]]]:
    """Connect to CompactLogix PLCs and read all configured tags."""
    try:
        plc_data_result = fetch_plc_status_info()
        if not plc_data_result:
            logger.warning("No PLC data found in the database")
            return None

        plc_data, stacker_status_code = plc_data_result

        results = []
        pallet_stacker_data = {}
        tag_list_to_send = {}
        for ipaddress, plc_tags in plc_data.items():
            tag_list_to_send[ipaddress] = []
            for tag_code, form_plc_info in plc_tags.items():
                tag_list_to_send[ipaddress].append(tag_code)
        plc_connection_data = PLCReadData(tag_list_to_send, logger, 'stacker')
        stats = PLCConnectionManager.get_category_stats('stacker')
        for ipaddress, plc in plc_data.items():
            for tag_code,form_plc_info in plc.items():
                try:
                    plc_info = {
                        "stacker_id": form_plc_info[0],
                        "stacker_name": form_plc_info[1],
                        "ipaddress": ipaddress,
                        "tag_name": form_plc_info[2],
                        "tag_code": tag_code,
                        "is_status_option": form_plc_info[3],
                        "timestamp": datetime.now().isoformat()
                    }
                    # print(plc_info)
                    if not plc_info["stacker_name"]:
                        logger.warning(f"Skipping PLC: Missing RGV name for ID {plc_info['id']}")
                        continue

                    # Initialize RGV data structure if not exists
                    if plc_info["stacker_name"] not in pallet_stacker_data:
                        pallet_stacker_data[plc_info["stacker_name"]] = {
                            "stacker_id": plc_info["stacker_id"]
                        }

                    # Connect to PLC and read tag
                    
                    result = plc_connection_data[ipaddress][tag_code]
                    
                    if result is not None:
                        # Store both value and status message (if available)
                        value_data = result
                        
                        # Find matching status message if this is a status tag
                        if(plc_info['is_status_option']==1):
                            plc_info["plc_message_tag"] = STATUS_MESSAGE_MAPPING[plc_info['tag_name']]
                            plc_info["plc_message_value"] = "None"
                            print(plc_info['tag_name'], int(value_data))
                            for status_item in stacker_status_code:
                                if (status_item['ipaddress'] == plc_info['ipaddress'] and 
                                    status_item['tag_name'] == plc_info['tag_name'] and 
                                    int(status_item['stacker_status_code']) == int(value_data)):
                                    print("super", status_item['tag_name'])
                                    plc_info["plc_message_value"] = status_item['stacker_status_value']
                                    
                                    value_data.append(status_item['stacker_status_value'])
                                    break
                            
                        plc_info["value"] = value_data
                    
                        update_insert_stacker_data(plc_info)
                        logger.info(
                            f"Successfully read from {plc_info['stacker_name']} "
                            f"({plc_info['ipaddress']}) - Tag: {plc_info['tag_code']}, "
                            f"Value: {value_data}"
                        )
                    else:
                        plc_info["error"] = "read_error"
                        plc_info["status"] = "read_error"
                        logger.error(
                            f"Failed to read from {plc_info['stacker_name']} - "
                            f"Tag: {plc_info['tag_code']}, Error: read_error"
                        )

                    results.append(plc_info)

                except Exception as plc_error:
                    logger.error(
                        f"Error communicating with {plc.get('stacker_name', 'unknown')} "
                        f"({plc.get('ipaddress', 'unknown')}): {str(plc_error)}",
                        exc_info=True
                    )
                    results.append({
                        "id": plc.get("id"),
                        "stacker_name": plc.get("stacker_name"),
                        "ipaddress": plc.get("ipaddress"),
                        "tag_name": plc.get("tag_name"),
                        "error": str(plc_error),
                        "status": "connection_error"
                    })

        # update_pallet_stacker_data(pallet_stacker_data)
        return results

    except Exception as e:
        logger.error(f"System error: {str(e)}", exc_info=True)
        return None

# def main_loop(interval: int = 1) -> None:
#     """Main loop that runs periodically."""
#     logger.info("Starting PLC monitoring service")
#     try:
#         while True:
#             logger.info("Starting PLC data collection cycle")
#             connect_plc_compact_logix_stacker()
#             logger.info(f"Completed PLC data collection cycle. Sleeping for {interval} seconds")
#             time.sleep(interval)
#     except KeyboardInterrupt:
#         logger.info("Script stopped by user")
#     except Exception as e:
#         logger.critical(f"Fatal error in main loop: {str(e)}", exc_info=True)
#         raise

# if __name__ == "__main__":
#     main_loop()