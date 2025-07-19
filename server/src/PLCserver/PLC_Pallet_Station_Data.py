from connection import get_db_connection
from pylogix import PLC
from datetime import datetime, timedelta
import logging
import time
import json
from pathlib import Path
from typing import Dict, List, Optional, Any, Tuple
ALARM_STATE_FILE = Path("alarm_states.json")
alarm_states = {}
# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger(__name__)


STATION_STATE_FILE = Path("station_states.json")

STATUS_MESSAGE_MAPPING = {
    "station_status":"station_status_description",
    "alarm_status":"alarm_message",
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
                FROM machine_status_info group by ipaddress, tag_code order by id
            """
            cursor.execute(query)
            ip_with_tag = cursor.fetchall()
            result = {}
            for i in ip_with_tag:
                if i['ipaddress'] not in result:
                    result[i['ipaddress']] = {}
                if i['tag_code'] not in result[i['ipaddress']]:
                    result[i['ipaddress']][i['tag_code']] = [i['machine_id'], i['machine_name'], i["tag_name"], i['is_status_option']]
                  
            # Query to get status code mappings
            query_all_data = """
                SELECT *
                FROM machine_status_info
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




def load_alarm_states():
    """Load alarm states from JSON file"""
    global alarm_states
    try:
        if ALARM_STATE_FILE.exists():
            with open(ALARM_STATE_FILE, 'r') as f:
                alarm_states = json.load(f)
        else:
            alarm_states = {}
    except Exception as e:
        logger.error(f"Error loading alarm states: {str(e)}")
        alarm_states = {}

def save_alarm_states():
    """Save alarm states to JSON file"""
    try:
        with open(ALARM_STATE_FILE, 'w') as f:
            json.dump(alarm_states, f)
    except Exception as e:
        logger.error(f"Error saving alarm states: {str(e)}")

def load_station_states1():
    """Load station states from JSON file"""
    try:
        if STATION_STATE_FILE.exists():
            with open(STATION_STATE_FILE, 'r') as f:
                return json.load(f)
        return {}
    except Exception as e:
        logger.error(f"Error loading station states: {str(e)}")
        return {}

def save_station_states1(station_states):
    """Save station states to JSON file"""
    try:
        with open(STATION_STATE_FILE, 'w') as f:
            json.dump(station_states, f, indent=4, sort_keys=True)
    except Exception as e:
        logger.error(f"Error saving station states: {str(e)}")

def update_alarm_data(plc_tag: Dict[str, Any], alarm_status: int, alarm_message: str) -> None:
    """Update or insert alarm data using JSON state tracking with loop number"""
    connection = None
    try:
        # Extract machine name and components from alarm message
        
        # print(machine_name)
        current_time = datetime.now()
        
        # Determine loop number based on IP address
        ip_address = plc_tag.get('ipaddress', '')
        loop_no = None
        if ip_address == '172.27.0.1':
            loop_no = 1
        elif ip_address == '172.27.0.66':
            loop_no = 2
        elif ip_address == '172.27.0.131':
            loop_no = 3
        machine_name = f"Loop_{loop_no}_{plc_tag['machine_name']}" 
        # Initialize machine state if not exists
        if machine_name not in alarm_states:
            alarm_states[machine_name] = {
                'id': None,
                'alarm_status': None,
                'alarm_start_at': None,
                'loop_no': loop_no
            }
        
        machine_state = alarm_states[machine_name]
        last_status = machine_state['alarm_status']
        
        # Check if alarm status has changed
        if last_status != alarm_status:
            connection = get_db_connection()
            with connection.cursor() as cursor:
                # If previous alarm was active, close it
                if last_status is not None and machine_state['id']:
                    duration_seconds = (current_time - datetime.fromisoformat(machine_state['alarm_start_at'])).total_seconds()
                    duration = str(timedelta(seconds=int(duration_seconds)))
                    cursor.execute(
                        "UPDATE alarm_data SET "
                        "alarm_end_at = %s, "
                        "duration = %s, "
                        "is_active = 0 "
                        "WHERE id = %s",
                        (current_time, str(duration), machine_state['id'])
                    )
                    machine_state.update({
                        'id': None,
                        'alarm_status': alarm_status,
                        'alarm_start_at': None,
                        'loop_no': loop_no
                    })
                
                # If new alarm status is not 0, insert new record
                if alarm_status != 0:  # Fixed typo: was alarm_states!=0
                    cursor.execute(
                        "INSERT INTO alarm_data (machine_name, alarm_status, "
                        "alarm_message, alarm_start_at, is_active, loop_no) "
                        "VALUES (%s, %s, %s, %s, 1, %s)",
                        (machine_name, 
                         alarm_status, 
                         alarm_message, 
                         current_time,
                         loop_no)
                    )
                    new_id = cursor.lastrowid
                    
                    # Update state
                    machine_state.update({
                        'id': new_id,
                        'alarm_status': alarm_status,
                        'alarm_start_at': current_time.isoformat(),
                        'loop_no': loop_no
                    })
                    print(machine_state)
                
                
                connection.commit()
                save_alarm_states()  # Persist changes to JSON file
                logger.info(f"Updated alarm data for {machine_name} (Loop {loop_no})")
                
    except Exception as e:
        logger.error(f"Error updating alarm data: {str(e)}", exc_info=True)
        if connection:
            connection.rollback()
    finally:
        if connection:
            connection.close()

def update_insert_station_data(plc_info: Dict[str, Any]) -> None:
    """Update or insert station data one tag at a time, storing interim values in JSON and updating DB when all fields are available."""
    connection = None
    try:
        # Load current states from JSON
        station_states = load_station_states1()

        ip = plc_info['ipaddress']
        machine_name = plc_info['machine_name']
        tag_name = plc_info['tag_name']
        tag_value = plc_info['value']
        is_status_option = plc_info['is_status_option']
        
        connection = get_db_connection()
        cursor = connection.cursor()

        # Initialize nested dictionaries if they don't exist
        if ip not in station_states:
            station_states[ip] = {}
        if machine_name not in station_states[ip]:
            station_states[ip][machine_name] = {'id': None}

        # Handle status option 2 (broadcast update to all machines with same IP)
        if is_status_option == 2:
            # Check if any machine needs update
            needs_update = any(
                tag_name not in machine_data or machine_data[tag_name] != tag_value
                for machine_data in station_states[ip].values()
            )
            
            if needs_update:
                cursor.execute(
                    f"UPDATE station_data SET {tag_name}=%s, updated_at=NOW() WHERE ipaddress=%s", 
                    (tag_value, ip)
                )
                # Update all machines in memory
                for machine_data in station_states[ip].values():
                    machine_data[tag_name] = tag_value

        # Handle status option 1 (message update)
        elif is_status_option == 1:
            message = plc_info["plc_message_tag"]
            message_value = plc_info["plc_message_value"]
            
            if tag_name == 'alarm_status':
                # First clear all alarms for this IP
                cursor.execute(
                    "UPDATE station_data SET alarm_status=NULL, alarm_message=NULL WHERE ipaddress=%s",
                    (ip,)
                )
                
                # If new alarm is active (non-zero), update specific station
                if tag_value != 0:
                    try:
                        # Extract pallet station from message
                        if isinstance(message_value, str):
                            parts = message_value.split('-')
                            if len(parts) > 1:
                                station_part = parts[1].split('station-')
                                if len(station_part) > 1:
                                    pallet_station = f"pallet_station_{station_part[1].split()[0]}"
                                    
                                    # Update the specific station
                                    cursor.execute(
                                        "UPDATE station_data SET alarm_status=%s, alarm_message=%s, updated_at=NOW() "
                                        "WHERE ipaddress=%s AND station_code=%s",
                                        (tag_value, message_value, ip, pallet_station)
                                    )
                                    
                                    # Update local state if station exists
                                    if pallet_station in station_states[ip]:
                                        station_states[ip][pallet_station]['alarm_status'] = tag_value
                                        station_states[ip][pallet_station]['alarm_message'] = message_value
                    except Exception as e:
                        logger.error(f"Error processing alarm status: {str(e)}", exc_info=True)
            else:
                # Standard message update handling
                machine_data = station_states[ip][machine_name]
                
                if machine_data['id'] is None:
                    # Insert new record if ID doesn't exist
                    cursor.execute(
                        f"INSERT INTO station_data (ipaddress, station_code, {tag_name}, {message}) "
                        "VALUES (%s, %s, %s, %s)",
                        (ip, machine_name, tag_value, message_value)
                    )
                    machine_data['id'] = cursor.lastrowid
                    machine_data[tag_name] = tag_value
                elif tag_name not in machine_data or machine_data[tag_name] != tag_value:
                    # Update existing record if value changed
                    cursor.execute(
                        f"UPDATE station_data SET {tag_name}=%s, {message}=%s, updated_at=NOW() "
                        "WHERE id=%s",
                        (tag_value, message_value, machine_data['id'])
                    )
                    machine_data[tag_name] = tag_value

        # Default case (normal tag update)
        else:
            machine_data = station_states[ip][machine_name]
            
            if machine_data['id'] is None:
                # Insert new record if ID doesn't exist
                cursor.execute(
                    f"INSERT INTO station_data (ipaddress, station_code, {tag_name}) "
                    "VALUES (%s, %s, %s)",
                    (ip, machine_name, tag_value)
                )
                machine_data['id'] = cursor.lastrowid
                machine_data[tag_name] = tag_value
            elif tag_name not in machine_data or machine_data[tag_name] != tag_value:
                # Update existing record if value changed
                cursor.execute(
                    f"UPDATE station_data SET {tag_name}=%s, updated_at=NOW() WHERE id=%s",
                    (tag_value, machine_data['id'])
                )
                machine_data[tag_name] = tag_value

        connection.commit()
        save_station_states1(station_states)

    except Exception as e:
        logger.error(f"Error updating station data: {str(e)}", exc_info=True)
        if connection:
            connection.rollback()
    finally:
        if connection:
            connection.close()
def connect_plc_compact_logix() -> Optional[List[Dict[str, Any]]]:
    """Connect to CompactLogix PLCs and read all configured tags."""
    try:
        plc_data_result = fetch_plc_status_info()
        load_alarm_states()
        if not plc_data_result:
            logger.warning("No PLC data found in the database")
            return None

        plc_data, machine_status_code = plc_data_result

        results = []
        pallet_station_data = {}

        for ipaddress, plc in plc_data.items():
            for tag_code,form_plc_info in plc.items():
                try:
                    plc_info = {
                        "machine_id": form_plc_info[0],
                        "machine_name": form_plc_info[1],
                        "ipaddress": ipaddress,
                        "tag_name": form_plc_info[2],
                        "tag_code": tag_code,
                        "is_status_option": form_plc_info[3],
                        "timestamp": datetime.now().isoformat()
                    }
                    # print(plc_info)
                    if not plc_info["machine_name"]:
                        logger.warning(f"Skipping PLC: Missing RGV name for ID {plc_info['id']}")
                        continue

                    # Initialize RGV data structure if not exists
                    if plc_info["machine_name"] not in pallet_station_data:
                        pallet_station_data[plc_info["machine_name"]] = {
                            "machine_id": plc_info["machine_id"]
                        }

                    # Connect to PLC and read tag
                    with PLC() as comm:
                        comm.IPAddress = plc_info["ipaddress"]
                        comm.ProcessorSlot = 0
                        comm.Micro800 = False
                        
                        result = comm.Read(plc_info["tag_code"])
                        
                        if result.Status == "Success":
                            # Store both value and status message (if available)
                            value_data = [result.Value]
                            
                            # Find matching status message if this is a status tag
                            if(plc_info['is_status_option']==1):
                                plc_info["plc_message_tag"] = STATUS_MESSAGE_MAPPING[plc_info['tag_name']]
                                plc_info["plc_message_value"] = "None"
                                print(plc_info['tag_name'], int(result.Value))
                                for status_item in machine_status_code:
                                    if (status_item['ipaddress'] == plc_info['ipaddress'] and 
                                        status_item['tag_name'] == plc_info['tag_name'] and 
                                        int(status_item['machine_status_code']) == int(result.Value)):
                                        print("super", status_item['tag_name'])
                                        # if(status_item['tag_name']=='alarm_status'):
                                        #     print("alarm_status")
                                        #     print(plc_info, status_item['machine_status_code'], status_item['machine_status_value'])
                                        #     plc_info['machine_name']=status_item['machine_name']
                                        #     update_alarm_data(plc_info, status_item['machine_status_code'], status_item['machine_status_value'])
                                            # update_alarm_data(plc_info, 40, "EMERGENCY STOP")
                                        plc_info["plc_message_value"] = status_item['machine_status_value']
                                        
                                        value_data.append(status_item['machine_status_value'])
                                        break
                            # print(value_data,"station_data")
                            
                            plc_info["value"] = result.Value
                        
                            update_insert_station_data(plc_info)
                            logger.info(
                                f"Successfully read from {plc_info['machine_name']} "
                                f"({plc_info['ipaddress']}) - Tag: {plc_info['tag_code']}, "
                                f"Value: {result.Value}"
                            )
                        else:
                            plc_info["error"] = result.Status
                            plc_info["status"] = "read_error"
                            logger.error(
                                f"Failed to read from {plc_info['machine_name']} - "
                                f"Tag: {plc_info['tag_code']}, Error: {result.Status}"
                            )

                    results.append(plc_info)

                except Exception as plc_error:
                    logger.error(
                        f"Error communicating with {plc.get('machine_name', 'unknown')} "
                        f"({plc.get('ipaddress', 'unknown')}): {str(plc_error)}",
                        exc_info=True
                    )
                    results.append({
                        "id": plc.get("id"),
                        "machine_name": plc.get("machine_name"),
                        "ipaddress": plc.get("ipaddress"),
                        "tag_name": plc.get("tag_name"),
                        "error": str(plc_error),
                        "status": "connection_error"
                    })

        # update_pallet_station_data(pallet_station_data)
        return results

    except Exception as e:
        logger.error(f"System error: {str(e)}", exc_info=True)
        return None

def main_loop(interval: int = 1) -> None:
    """Main loop that runs periodically."""
    logger.info("Starting PLC monitoring service")
    try:
        while True:
            logger.info("Starting PLC data collection cycle")
            connect_plc_compact_logix()
            logger.info(f"Completed PLC data collection cycle. Sleeping for {interval} seconds")
            time.sleep(interval)
    except KeyboardInterrupt:
        logger.info("Script stopped by user")
    except Exception as e:
        logger.critical(f"Fatal error in main loop: {str(e)}", exc_info=True)
        raise

if __name__ == "__main__":
    main_loop()