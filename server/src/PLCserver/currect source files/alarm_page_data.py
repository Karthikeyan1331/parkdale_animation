from connection import get_db_connection
from Plc_connection import PLCReadData, PLCConnectionManager
from datetime import datetime, timedelta
import logging
from logging.handlers import TimedRotatingFileHandler
import time
import json
import os
from pathlib import Path
from typing import Dict, List, Optional, Any, Tuple
from plc_modbus_connection import ModbusPLCReadData
from logger_data import setup_logging
ALARM_STATE_FILE = Path("alarm_states.json")


alarm_states = {}


logger = setup_logging("log/alarm_logs", "alarm_page_data")

MONITORING_INTERVAL = 1  # 1000ms
def load_alarm_states():
    """Load alarm states with proper key type conversion"""
    global alarm_states
    try:
        if ALARM_STATE_FILE.exists():
            with open(ALARM_STATE_FILE, 'r') as f:
                raw_data = json.load(f)
                # Convert keys to proper types
                alarm_states = {
                    int(loop_no) if str(loop_no).isdigit() else loop_no: machines
                    for loop_no, machines in raw_data.items()
                }
            logger.info("Alarm states loaded successfully")
        else:
            alarm_states = {}
            logger.info("No existing alarm state file found")
    except Exception as e:
        logger.error(f"Error loading alarm states: {str(e)}", exc_info=True)
        alarm_states = {}

def save_alarm_states():
    """Save alarm states ensuring consistent key types"""
    global alarm_states
    try:
        # Convert keys to strings for JSON serialization
        serializable_data = {
            str(loop_no): machines 
            for loop_no, machines in alarm_states.items()
        }
        with open(ALARM_STATE_FILE, 'w') as f:
            json.dump(serializable_data, f, indent=4, sort_keys=True)
    except Exception as e:
        logger.error(f"Error saving alarm states: {str(e)}", exc_info=True)

def get_loop_number(ip_address: str) -> Optional[int]:
    """Determine loop number based on IP address"""
    ip_loop_map = {
        '172.27.0.1': 1,
        '172.27.0.66': 2,
        '172.27.0.131': 3
    }
    num = ip_loop_map.get(ip_address)
    return num if num else 1

def update_alarm_data(machine_name: str, ip_address: str, alarm_status: int, alarm_message: str) -> None:
    """Update or insert alarm data using JSON state tracking with loop number"""
    connection = None
    try:
        current_time = datetime.now()
        loop_no = get_loop_number(ip_address)
        
        if loop_no is None:
            logger.warning(f"Unknown IP address: {ip_address}")
            return

        # Initialize state structure if not exists
        if loop_no not in alarm_states:
            alarm_states[loop_no] = {}
        if machine_name not in alarm_states[loop_no]:
            alarm_states[loop_no][machine_name] = {
                'id': None,
                'alarm_status': None,
                'alarm_start_at': None,
                'loop_no': loop_no  # Ensure loop_no is stored in machine state
            }
        
        machine_state = alarm_states[loop_no][machine_name]
        last_status = machine_state['alarm_status']
        
        # Debug logging for status changes
        logger.debug(f"Status check - Machine: {machine_name} | Last: {last_status} | New: {alarm_status} | Changed: {last_status != alarm_status}")
        
        # Skip if status hasn't changed
        if last_status == alarm_status:
            logger.debug(f"No status change for {machine_name}, skipping update")
            return

        connection = get_db_connection()
        with connection.cursor() as cursor:
            # Close previous alarm if it was active
            if last_status is not None and machine_state['id']:
                try:
                    start_time = datetime.fromisoformat(machine_state['alarm_start_at'])
                    duration_seconds = (current_time - start_time).total_seconds()
                    duration = str(timedelta(seconds=int(duration_seconds)))
                    
                    cursor.execute(
                        "UPDATE alarm_data SET "
                        "alarm_end_at = %s, "
                        "duration = %s, "
                        "is_active = 0 "
                        "WHERE id = %s",
                        (current_time, duration, machine_state['id'])
                    )
                    logger.info(f"Closed alarm for {machine_name} (Loop {loop_no}) - Duration: {duration}")
                    
                    # Clear the alarm state after closing
                    machine_state.update({
                        'id': None,
                        'alarm_status': None,
                        'alarm_start_at': None
                    })
                except Exception as e:
                    logger.error(f"Error closing alarm: {str(e)}", exc_info=True)

            # Insert new alarm if status is not 0
            if alarm_status != 0:
                try:
                    cursor.execute(
                        "INSERT INTO alarm_data ("
                        "loop_no, machine_name, alarm_status, "
                        "alarm_message, alarm_start_at, is_active) "
                        "VALUES (%s, %s, %s, %s, %s, 1)",
                        (loop_no, machine_name, alarm_status, alarm_message, current_time)
                    )
                    new_id = cursor.lastrowid
                    
                    machine_state.update({
                        'id': new_id,
                        'alarm_status': alarm_status,
                        'alarm_start_at': current_time.isoformat(),
                        'loop_no': loop_no
                    })
                    
                    # Log the new alarm with all relevant information
                    logger.info(
                        f"New alarm detected - "
                        f"Machine: {machine_name} | "
                        f"IP: {ip_address} | "
                        f"Loop: {loop_no} | "
                        f"Status: {alarm_status} | "
                        f"Message: '{alarm_message}' | "
                        f"Timestamp: {current_time}"
                    )
                except Exception as e:
                    logger.error(f"Error inserting new alarm: {str(e)}", exc_info=True)
            
            connection.commit()
            
            # Save the updated states to JSON file
            try:
                save_alarm_states()
                logger.debug(f"Successfully updated alarm states JSON for {machine_name}")
            except Exception as e:
                logger.error(f"Failed to save alarm states: {str(e)}", exc_info=True)

    except Exception as e:
        logger.error(f"Error updating alarm data: {str(e)}", exc_info=True)
        if connection:
            connection.rollback()
    finally:
        if connection:
            connection.close()

def fetch_data(table_name: str, filter_column: str, filter_value: str, group_by_columns: List[str]) -> Tuple[List[Dict], List[Dict]]:
    """Fetch data from database with proper parameterized queries"""
    connection = None
    try:
        connection = get_db_connection()
        with connection.cursor() as cursor:
            # Query to get basic tag information for PLC communication
            query = f"""
                SELECT *
                FROM {table_name}
                WHERE {filter_column} = %s
                GROUP BY {', '.join(group_by_columns)}
            """
            cursor.execute(query, (filter_value,))
            ip_with_tag = cursor.fetchall()

            # Query to get all data for status code mappings
            query_all_data = f"""
                SELECT *
                FROM {table_name}
                WHERE {filter_column} = %s
            """
            cursor.execute(query_all_data, (filter_value,))
            status_data = cursor.fetchall()

            return (ip_with_tag, status_data)
    except Exception as e:
        logger.error(f"Database error: {str(e)}", exc_info=True)
        return ([], [])
    finally:
        if connection:
            connection.close()

def monitor_plc(table_name: str, machine_type: str) -> Optional[List[Dict[str, Any]]]:
    """Monitor PLC for a specific machine type and return results"""
    try:
        # Define column names based on machine type
        columns = {
            'name_col': f"{machine_type}_name",
            'code_col': f"{machine_type}_status_code",
            'value_col': f"{machine_type}_status_value"
        }
        
        # Fetch initial data
        plc_data_result = fetch_data(
            table_name=table_name,
            filter_column='tag_name',
            filter_value='alarm_status',
            group_by_columns=['ipaddress', 'tag_code']
        )
        
        if not plc_data_result:
            logger.warning(f"No PLC data found for {machine_type} in table {table_name}")
            return None

        grouped_data, all_status_data = plc_data_result
        results = []
        machine_data = {}
        tag_list_to_send = {}
        
        # Prepare tag list for PLC reading
        for plc_info in grouped_data:
            ipaddress = plc_info["ipaddress"]
            tag_code = plc_info["tag_code"]
            
            if ipaddress not in tag_list_to_send:
                tag_list_to_send[ipaddress] = []
            if tag_code.isdigit():
                tag_list_to_send[ipaddress].append(int(tag_code))
            else:
                tag_list_to_send[ipaddress].append(tag_code)
            
            # Initialize machine data structure
            machine_name = plc_info.get(columns['name_col'])
            if machine_name and machine_name not in machine_data:
                machine_data[machine_name] = {
                    "ipaddress": ipaddress,
                    "alarm_status": 0,
                    "alarm_message": "No alarm"
                }
        plc_connection_data = {}
        if machine_type =='ycp':
            plc_connection_data = ModbusPLCReadData(tag_list_to_send, logger)
        else:
            plc_connection_data = PLCReadData(tag_list_to_send, logger, "alarm")
            stats = PLCConnectionManager.get_category_stats("alarm")
        
        for plc_info in grouped_data:
            try:
                ipaddress = plc_info["ipaddress"]
                tag_code = plc_info["tag_code"]
                if tag_code.isdigit():
                    tag_code = int(tag_code)
                machine_name = plc_info.get(columns['name_col'])
                
                if not machine_name:
                    logger.warning(f"Skipping PLC: Missing machine name for IP {ipaddress}")
                    continue

                # Get PLC read result
                result = plc_connection_data[ipaddress][tag_code]
                
                if result is not None:
                    plc_tag_value = result
                    alarm_status = 0
                    alarm_message = "No alarm"
                    
                    # Find matching status in all_status_data
                    for status_item in all_status_data:
                        if (status_item[columns['name_col']] == machine_name and
                            int(status_item[columns['code_col']]) == int(plc_tag_value)):
                            
                            alarm_status = int(status_item[columns['code_col']])
                            alarm_message = status_item[columns['value_col']]
                            logger.info(
                                f"Alarm Update - Machine: {machine_name} | "
                                f"IP: {ipaddress} | Status: {alarm_status} | "
                                f"Message: '{alarm_message}'"
                            )
                            break
                    
                    # Update alarm data
                    update_result = update_alarm_data(
                        machine_name=machine_name,
                        ip_address=ipaddress,
                        alarm_status=alarm_status,
                        alarm_message=alarm_message
                    )
                    
                    results.append({
                        "machine_name": machine_name,
                        "ipaddress": ipaddress,
                        "alarm_status": alarm_status,
                        "alarm_message": alarm_message,
                        "timestamp": datetime.now().isoformat(),
                        "status": "success"
                    })
                    
                    # Update machine data structure
                    machine_data[machine_name].update({
                        "alarm_status": alarm_status,
                        "alarm_message": alarm_message
                    })
                else:
                    results.append({
                        "machine_name": machine_name,
                        "ipaddress": ipaddress,
                        "error": "read_error",
                        "status": "read_error",
                        "timestamp": datetime.now().isoformat()
                    })
                    logger.error(
                        f"Failed to read from {machine_name} ({ipaddress}) - "
                        f"Tag: {tag_code}, Error: read_error"
                    )

            except Exception as plc_error:
                logger.error(
                    f"Error processing PLC {ipaddress} for machine {machine_name}: {str(plc_error)}",
                    exc_info=True
                )
                results.append({
                    "machine_name": machine_name,
                    "ipaddress": ipaddress,
                    "error": str(plc_error),
                    "status": "processing_error",
                    "timestamp": datetime.now().isoformat()
                })

        return results

    except Exception as e:
        logger.error(f"System error in monitor_plc for {machine_type}: {str(e)}", exc_info=True)
        return None

def start_alarm_monitoring() -> None:
    """Main monitoring loop"""
    # Load initial states
    load_alarm_states()
    
    # Define machine types to monitor
    machine_types = {
        'rgv_status_info': 'rgv',
        'robo_status_info': 'robo',
        'machine_status_info': 'machine',
        'tt_status_info': 'tt',
        'stacker_status_info': 'stacker',
        'accumulator_status_info': 'accumulator',
        'ycp_status_info': 'ycp',
    }
    
    logger.info("Starting alarm monitoring system")
    
    try:
        while True:
            start_time = time.time()
            
            for table_name, machine_type in machine_types.items():
                monitor_plc(table_name, machine_type)
            
            # Calculate sleep time to maintain 100ms interval
            processing_time = time.time() - start_time
            sleep_time = max(0, MONITORING_INTERVAL - processing_time)
            time.sleep(sleep_time)
            
    except KeyboardInterrupt:
        logger.info("Monitoring stopped by user")
    except Exception as e:
        logger.error(f"Monitoring stopped due to error: {str(e)}", exc_info=True)
    finally:
        # Ensure states are saved before exiting
        save_alarm_states()

if __name__ == "__main__":
    start_alarm_monitoring()