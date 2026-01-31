from connection import get_db_connection
from datetime import datetime
import time
import json
from typing import Dict, List, Optional, Any, Tuple
from plc_modbus_connection import ModbusPLCReadData
from logger_data import setup_logging
from Plc_connection_no_thread import PLCReadData

logger = setup_logging("log/ycp", "ycp_animation")

# Field mappings between ycp_status_info.tag_name and ycp_live_data columns
TAG_TO_COLUMN_MAPPING = {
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
            # Fixed SQL query - removed invalid GROUP BY clause
            query = """
                SELECT id, ycp_id, ycp_name, ipaddress, tag_name, tag_code, extra_1
                FROM ycp_status_info 
                WHERE extra_1 IS NULL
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


def get_ycp_compact_logix_data() -> Optional[List[Dict[str, Any]]]:
    """Fetch CompactLogix PLC data from database."""
    connection = None
    try:
        connection = get_db_connection()
        with connection.cursor() as cursor:
            # Fixed SQL query
            query = """
                SELECT id, ycp_id, ycp_name, ipaddress, tag_name, tag_code, extra_1
                FROM ycp_status_info 
                WHERE extra_1 = 'compact_logix'
                ORDER BY ycp_name, id
            """
            cursor.execute(query)
            return cursor.fetchall()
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
                        # Ensure we're using the first element of the value list
                        value_data = values[tag_name]
                        update_values.append(value_data[0] if isinstance(value_data, list) and value_data else None)

                # Add status messages
                for tag_name, message_column in STATUS_MESSAGE_MAPPING.items():
                    if tag_name in values:
                        value_data = values[tag_name]
                        if isinstance(value_data, list) and len(value_data) > 1:
                            update_fields.append(f"{message_column} = %s")
                            update_values.append(value_data[1])

                # Add YCP code
                if "ycp_id" in values:
                    update_fields.append("ycp_code = %s")
                    update_values.append(values["ycp_id"])

                # Handle station_ref if station_number is present
                if "station_number" in values:
                    station_data = values["station_number"]
                    if isinstance(station_data, list) and len(station_data) > 2:
                        update_fields.append("station_ref = %s")
                        update_values.append(station_data[2])

                # Add timestamp if alarm status changed
                if current_record and "alarm_status" in values:
                    current_alarm = current_record.get("alarm_status")
                    new_alarm = values["alarm_status"][0] if isinstance(values["alarm_status"], list) else values[
                        "alarm_status"]
                    if current_alarm != new_alarm:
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


def update_ycp_live(ycp_live_data: Dict[str, Dict[str, Any]]) -> None:
    """Update YCP live data for CompactLogix PLCs."""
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

                if current_record:
                    # Convert lists to JSON strings safely
                    front_data = values.get('front', "")
                    back_data = values.get('back',"")

                    front_pc = front_data if front_data else ''
                    back_pc = back_data if back_data else ''

                    query = """
                        UPDATE ycp_live_data
                        SET front_pc = %s, back_pc = %s
                        WHERE ycp_name = %s
                    """
                    cursor.execute(query, (front_pc, back_pc, ycp_name))

            connection.commit()
            logger.info("Successfully updated YCP live data for CompactLogix")

    except Exception as e:
        logger.error(f"Database update error: {str(e)}", exc_info=True)
        if connection:
            connection.rollback()
    finally:
        if connection:
            connection.close()


def _organize_plc_data(plc_data: List[Dict[str, Any]]) -> Tuple[Dict[str, List[str]], Dict[str, Dict[str, Any]]]:
    """Organize PLC data by IP address and create tag mappings."""
    ip_tags = {}
    tag_mapping = {}

    for plc in plc_data:
        if not plc.get("ycp_name"):
            logger.warning(f"Skipping PLC: Missing YCP name for ID {plc.get('id')}")
            continue

        ip = plc.get("ipaddress")
        tag_code = str(plc.get("tag_code", "")).strip()  # Keep as string for consistency

        if not ip or not tag_code:
            logger.warning(f"Skipping PLC: Missing IP or tag code for {plc.get('ycp_name')}")
            continue

        if ip not in ip_tags:
            ip_tags[ip] = []
        ip_tags[ip].append(tag_code)

        if ip not in tag_mapping:
            tag_mapping[ip] = {}
        tag_mapping[ip][tag_code] = plc

    return ip_tags, tag_mapping


def connect_plc_compact_logix_ycp() -> Optional[List[Dict[str, Any]]]:
    """Connect to CompactLogix PLCs and read all configured tags using parallel reading."""
    try:
        plc_data_result = fetch_plc_status_info()
        compact_logix_data = get_ycp_compact_logix_data()

        if not plc_data_result or not compact_logix_data:
            logger.warning("No PLC data found in the database")
            return None

        plc_data, ycp_status_code = plc_data_result

        # Organize tags for both regular and CompactLogix PLCs
        ip_tags, tag_mapping = _organize_plc_data(plc_data)
        ip_tags_db, tag_mapping_db = _organize_plc_data(compact_logix_data)

        # Read all tags in parallel
        # print(ip_tags_db, tag_mapping_db)
        plc_results = ModbusPLCReadData(ip_tags, logger)
        plc_results_db = PLCReadData(ip_tags_db, logger)
        # Process CompactLogix data
        compact_logix_results = {}
        for ip_address, data in plc_results_db.items():
            ycp_name = None

            for tag_code, value in data.items():
                plc_info = tag_mapping_db[ip_address].get(tag_code)
                if not plc_info:
                    continue
                ycp_name = plc_info.get("ycp_name")
                tag_name_parts = plc_info.get("tag_name", "").split('-')
                if ycp_name not in compact_logix_results:
                    compact_logix_results[ycp_name] = {'front': "", 'back': ""}
                if len(tag_name_parts) > 2:
                    if tag_name_parts[2] == 'IPC':
                        # Add to front string with comma separator
                        current_front = compact_logix_results[ycp_name]['front']
                        if current_front:
                            compact_logix_results[ycp_name]['front'] = current_front + ',' + str(value)
                        else:
                            compact_logix_results[ycp_name]['front'] = str(value)
                    elif tag_name_parts[2] == 'OPC':
                        # Add to back string with comma separator
                        current_back = compact_logix_results[ycp_name]['back']
                        if current_back:
                            compact_logix_results[ycp_name]['back'] = current_back + ',' + str(value)
                        else:
                            compact_logix_results[ycp_name]['back'] = str(value)

            

        # Update CompactLogix data
        update_ycp_live(compact_logix_results)

        # Process regular PLC data
        results = []
        ycp_live_data = {}
        for ip_address, tag_data in plc_results.items():
            for tag_code, value in tag_data.items():
                plc_info = tag_mapping[ip_address][str(tag_code)]
                if not plc_info:
                    continue
                ycp_name = plc_info.get("ycp_name")
                tag_name = plc_info.get("tag_name")

                # Initialize YCP data structure if not exists
                if ycp_name not in ycp_live_data:
                    ycp_live_data[ycp_name] = {
                        "ycp_id": plc_info.get("ycp_id")
                    }

                result_item = {
                    "id": plc_info.get("id"),
                    "ycp_id": plc_info.get("ycp_id"),
                    "ycp_name": ycp_name,
                    "ipaddress": ip_address,
                    "tag_name": tag_name,
                    "tag_code": tag_code,
                    "timestamp": datetime.now().isoformat()
                }

                if not isinstance(value, str):  # Success case
                    value_data = [value]

                    # Find matching status message
                    for status_item in ycp_status_code:
                        if (status_item['ycp_name'] == ycp_name and
                                status_item['tag_name'] == tag_name and
                                str(status_item['ycp_status_code']) == str(value)):

                            value_data.append(status_item['ycp_status_value'])
                            if status_item.get('extra_1'):
                                value_data.append(status_item['extra_1'])
                            break

                    ycp_live_data[ycp_name][tag_name] = value_data
                    result_item["value"] = value

                    logger.info(
                        f"Successfully read from {ycp_name} "
                        f"({ip_address}) - Tag: {tag_code}, Value: {value}"
                    )
                else:  # Error case
                    result_item["error"] = value
                    result_item["status"] = "read_error"
                    logger.error(
                        f"Failed to read from {ycp_name} - "
                        f"Tag: {tag_code}, Error: {value}"
                    )

                results.append(result_item)

        # Update regular PLC data
        update_ycp_live_data(ycp_live_data)
        return results

    except Exception as e:
        logger.error(f"System error in PLC connection: {str(e)}", exc_info=True)
        return None


# def main_loop(interval: float = 0.1) -> None:
#     """Main loop that runs periodically."""
#     logger.info("Starting PLC monitoring service")
#     try:
#         while True:
#             logger.info("Starting PLC data collection cycle")
#             results = connect_plc_compact_logix_ycp()
#             if results is None:
#                 logger.warning("PLC data collection returned no results")
#             logger.info(f"Completed PLC data collection cycle. Sleeping for {interval} seconds")
#             time.sleep(interval)
#     except KeyboardInterrupt:
#         logger.info("Script stopped by user")
#     except Exception as e:
#         logger.critical(f"Fatal error in main loop: {str(e)}", exc_info=True)
#         raise


# if __name__ == "__main__":
#     main_interval = 1.0  # More reasonable interval for PLC monitoring
#     main_loop(main_interval)