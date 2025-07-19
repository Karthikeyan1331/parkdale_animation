from flask import request, jsonify
from threading import Thread, Event, Lock
from datetime import datetime
import time
from ..connection import get_db_connection
from ..extra.userSecurity import admin_security, convert_to_ist
from ..middleware.status import status
import logging
import os
from datetime import datetime, date
from collections import defaultdict
# Global variables for socket and thread management
socketio = None
rgv_thread = None
robo_thread = None
pallet_thread = None
turntable_thread = None
stacker_thread = None
live_alarm_thread = None
accumulator_thread = None
ycp_thread = None
thread_stop_event = Event()

# For storing previous data and thread-safe access
previous_rgv_data = None
previous_robo_data = None
previous_pallet_data = None
previous_turntable_data = None
previous_stacker_data = None
previous_live_alarm_data = None
previous_accumulator_data = None
previous_ycp_data = None
data_lock = Lock()

active_threads = defaultdict(int)
thread_lock = Lock()
last_log_time = None

def setup_logging():
    """Setup logging configuration with date-named log files"""
    logs_dir = os.path.join(os.path.dirname(__file__), '..', 'Log', 'api')
    os.makedirs(logs_dir, exist_ok=True)
    
    today = date.today().strftime("%Y-%m-%d")
    log_file = os.path.join(logs_dir, f"{today}.log")
    
    logging.basicConfig(
        filename=log_file,
        level=logging.INFO,
        format='%(asctime)s - %(levelname)s - %(message)s',
        datefmt='%Y-%m-%d %H:%M:%S'
    )
    logging.info("Thread monitoring system initialized")

def track_thread_start(thread_type):
    """Increment count when a thread starts"""
    with thread_lock:
        active_threads[thread_type] += 1
    log_thread_counts()

def track_thread_end(thread_type):
    """Decrement count when a thread ends"""
    with thread_lock:
        active_threads[thread_type] = max(0, active_threads[thread_type] - 1)
    log_thread_counts()

def log_thread_counts():
    """Log current thread counts periodically"""
    global last_log_time
    
    current_time = datetime.now()
    if last_log_time is None or (current_time - last_log_time).total_seconds() >= 5:
        with thread_lock:
            logging.info(
                f"Current active threads - "
                f"RGV: {active_threads['rgv']}, "
                f"Robo: {active_threads['robo']}, "
                f"Pallet: {active_threads['pallet']}, "
                f"Alarm: {active_threads['alarm']}, "
                f"Turntable: {active_threads['turntable']}, "
                f"Stacker: {active_threads['stacker']}, "
                f"Accumulator: {active_threads['accumulator']}, "
                f"Total: {sum(active_threads.values())}"
            )
            last_log_time = current_time

def set_socketio_instance(sio):
    """Set the global socketio instance to the provided one."""
    global socketio
    socketio = sio
def has_data_changed(previous, current):
    """Compare previous and current data to detect changes."""
    if previous is None or current is None:
        return True
    return previous != current

def fetch_rgv_live_data():
    """Function to fetch RGV data from database and emit it via WebSocket when changed."""
    global previous_rgv_data
    
    try:
        track_thread_start('rgv')
        
        while not thread_stop_event.is_set():
            try:
                connection = get_db_connection()
                with connection.cursor() as cursor:
                    # Fetch RGV data
                    query = "SELECT * FROM rgv_live_data"
                    cursor.execute(query)
                    rows = cursor.fetchall()
                    rows = convert_to_ist(rows)
                    # print(rows)
                    rgv1 = next((row for row in rows if row['rgv_name'] == 'RGV1'), None)
                    rgv2 = next((row for row in rows if row['rgv_name'] == 'RGV2'), None)
                    rgv3 = next((row for row in rows if row['rgv_name'] == 'RGV3'), None)
                    rgv4 = next((row for row in rows if row['rgv_name'] == 'RGV4'), None)
                    
                    # Fetch TT data
                    query = "SELECT * FROM tt_live_data"
                    cursor.execute(query)
                    rows = cursor.fetchall()
                    tt1 = next((row for row in rows if row['tt_name'] == 'tt1'), None)
                    tt2 = next((row for row in rows if row['tt_name'] == 'tt2'), None)
                    
                    # Check for None before accessing
                    if rgv1 and tt1 and 'pallet_type' in rgv1 and 'pallet_type' in tt1:
                        if rgv1['pallet_type'] == tt1['pallet_type']:
                            rgv1['pallet_type'] = '0'
                    else:
                        logging.warning("Missing data for rgv1 or tt1 in rgv_live_data")
                    
                    if rgv3 and tt2 and 'pallet_type' in rgv3 and 'pallet_type' in tt2:
                        if rgv3['pallet_type'] == tt2['pallet_type']:
                            rgv3['pallet_type'] = '0'
                    else:
                        logging.warning("Missing data for rgv3 or tt2 in rgv_live_data")
                    
                    rows = [rgv1, rgv2, rgv3, rgv4]
                    # Filter out None values
                    rows = [row for row in rows if row is not None]
                    
                    with data_lock:
                        if has_data_changed(previous_rgv_data, rows):
                            previous_rgv_data = rows
                            if socketio:
                                socketio.emit("rgv_live_data_update", {'data': rows})
                                logging.debug("RGV data emitted")
                            
            except Exception as e:
                logging.error(f"RGV data error: {str(e)}")
                if socketio:
                    socketio.emit("rgv_live_error", {'error': str(e)})
            finally:
                if connection:
                    connection.close()
                time.sleep(1)
                
    finally:
        track_thread_end('rgv')

def fetch_robo_live_data():
    """Function to fetch Robo data from database and emit it via WebSocket when changed."""
    global previous_robo_data
    
    try:
        track_thread_start('robo')
        
        while not thread_stop_event.is_set():
            try:
                connection = get_db_connection()
                with connection.cursor() as cursor:
                    query = "SELECT * FROM robo_live_data"
                    cursor.execute(query)
                    rows = cursor.fetchall()
                    rows = convert_to_ist(rows)
                    
                    with data_lock:
                        if has_data_changed(previous_robo_data, rows):
                            previous_robo_data = rows
                            if socketio:
                                socketio.emit("robo_live_data_update", {'data': rows})
                                logging.debug("Robo data emitted")

            except Exception as e:
                logging.error(f"Robo data error: {str(e)}")
                if socketio:
                    socketio.emit("robo_live_error", {'error': str(e)})
            finally:
                if connection:
                    connection.close()
                time.sleep(1)
                
    finally:
        track_thread_end('robo')

def fetch_live_alarm_data():
    global previous_live_alarm_data
    try:
        track_thread_start('alarm')
        while not thread_stop_event.is_set():
            try:
                # print("Assessing live alarm data...")
                connection = get_db_connection()
                with connection.cursor() as cursor:
                    query = "SELECT * FROM alarm_data where is_active = 1 order by id desc limit 15"
                    cursor.execute(query)
                    rows = cursor.fetchall()
                    rows = convert_to_ist(rows)
                    # print(previous_live_alarm_data, rows)
                    # Convert datetime fields to IST
                
                    with data_lock:
                        if has_data_changed(previous_live_alarm_data, rows):
                            previous_live_alarm_data = rows
                            # Emit data to all connected clients if socketio is initialized
                            if socketio:
                                socketio.emit("live_alarm_update", {'data': rows})
                                print(f"Live alarm data emitted to clients at {datetime.now()} (data changed)")

            except Exception as e:
                print(f"Database error in live alarm data fetch: {str(e)}")
                if socketio:
                    socketio.emit("live_alarm_error", {'error': str(e)})
            finally:
                if connection:
                    connection.close()
                time.sleep(1)
    finally:
        track_thread_end('alarm')
        
def fetch_pallet_station_live_data():
    """Function to fetch pallet station data from database"""
    global previous_pallet_data
    last_forced_emit = datetime.min
    try:
        track_thread_start('pallet')
        while not thread_stop_event.is_set():
            try:
                connection = get_db_connection()
                with connection.cursor() as cursor:
                    query = "SELECT * FROM station_data"
                    cursor.execute(query)
                    rows = cursor.fetchall()
                    rows = convert_to_ist(rows)
                    
                    # Force emit every 5 seconds regardless of changes
                    force_emit = (datetime.now() - last_forced_emit).total_seconds() > 5
                    
                    with data_lock:
                        if has_data_changed(previous_pallet_data, rows):
                            previous_pallet_data = rows
                            if socketio:
                                socketio.emit("pallet_station_live_data_update", {'data': rows})
                                print(f"Data emitted at {datetime.now()}")
                                if force_emit:
                                    last_forced_emit = datetime.now()

            except Exception as e:
                print(f"Database error in pallet station data fetch: {str(e)}")
                if socketio:
                    socketio.emit("pallet_station_error", {'error': str(e)})
            finally:
                if connection:
                    connection.close()
                time.sleep(1)
    finally:
        track_thread_end('pallet')

def fetch_turntable_live_data():
    """Function to fetch turntable data from database"""
    global previous_turntable_data
    last_forced_emit = datetime.min
    try:
        track_thread_start('turntable')
        while not thread_stop_event.is_set():
            try:
                connection = get_db_connection()
                with connection.cursor() as cursor:
                    # Fetch turntable data
                    query = "SELECT * FROM tt_live_data"
                    cursor.execute(query)
                    rows = cursor.fetchall()
                    rows = convert_to_ist(rows)
                    tt1 = next((row for row in rows if row['tt_name'] == 'tt1'), None)
                    tt2 = next((row for row in rows if row['tt_name'] == 'tt2'), None)
                    
                    # Fetch RGV data
                    query = "SELECT * FROM rgv_live_data"
                    cursor.execute(query)
                    rows = cursor.fetchall()
                    rgv2 = next((row for row in rows if row['rgv_name'] == 'RGV2'), None)
                    rgv4 = next((row for row in rows if row['rgv_name'] == 'RGV4'), None)
                    
                    # Check for None and key existence before accessing
                    if tt1 and rgv2 and 'pallet_type' in tt1 and 'pallet_type' in rgv2:
                        if tt1['pallet_type'] == rgv2['pallet_type']:
                            tt1['pallet_type'] = '0'
                    else:
                        logging.warning("Missing data for tt1 or rgv2 in turntable_live_data")
                    
                    if tt2 and rgv4 and 'pallet_type' in tt2 and 'pallet_type' in rgv4:
                        if tt2['pallet_type'] == rgv4['pallet_type']:
                            tt2['pallet_type'] = '0'
                    else:
                        logging.warning("Missing data for tt2 or rgv4 in turntable_live_data")
                    
                    rows = [tt1, tt2]
                    # Filter out None values
                    rows = [row for row in rows if row is not None]
                    
                    # Force emit every 5 seconds regardless of changes
                    force_emit = (datetime.now() - last_forced_emit).total_seconds() > 5
                    
                    with data_lock:
                        if force_emit or has_data_changed(previous_turntable_data, rows):
                            previous_turntable_data = rows
                            if socketio:
                                socketio.emit("turntable_live_data_update", {'data': rows})
                                print(f"Data emitted at {datetime.now()}")
                                if force_emit:
                                    last_forced_emit = datetime.now()
            except Exception as e:
                logging.error(f"Database error in turntable data fetch: {str(e)}")
                if socketio:
                    socketio.emit("turntable_error", {'error': str(e)})
            finally:
                if connection:
                    connection.close()
                time.sleep(1)
    finally:
        track_thread_end('turntable')
      
def fetch_stacker_live_data():
    """Function to fetch stacker data from database"""
    global previous_stacker_data
    last_forced_emit = datetime.min
    try:
        track_thread_start('stacker')
        while not thread_stop_event.is_set():
            try:
                connection = get_db_connection()
                with connection.cursor() as cursor:
                    query = "SELECT * FROM stacker_live_data"
                    cursor.execute(query)
                    rows = cursor.fetchall()
                    rows = convert_to_ist(rows)
                    # Force emit every 5 seconds regardless of changes
                    force_emit = (datetime.now() - last_forced_emit).total_seconds() > 5
                    
                    with data_lock:
                        if has_data_changed(previous_stacker_data, rows):
                            previous_stacker_data = rows
                            if socketio:
                                socketio.emit("stacker_live_data_update", {'data': rows})
                                print(f"Data emitted at {datetime.now()}")
                                if force_emit:
                                    last_forced_emit = datetime.now()
            except Exception as e:
                print(f"Database error in stacker data fetch: {str(e)}")
                if socketio:
                    socketio.emit("stacker_error", {'error': str(e)})
            finally:
                if connection:
                    connection.close()
                time.sleep(1)
    finally:
        track_thread_end('stacker')
        
def fetch_accumulator_live_data():
    """Function to fetch accumulator data from database"""
    global previous_accumulator_data
    last_forced_emit = datetime.min
    try:
        track_thread_start('accumulator')
        while not thread_stop_event.is_set():
            try:
                connection = get_db_connection()
                with connection.cursor() as cursor:
                    query = "SELECT * FROM accumulator_live_data"
                    cursor.execute(query)
                    rows = cursor.fetchall()
                    rows = convert_to_ist(rows)
                    # print(rows, "success")
                    # Force emit every 5 seconds regardless of changes
                    force_emit = (datetime.now() - last_forced_emit).total_seconds() > 5
                    
                    with data_lock:
                        if has_data_changed(previous_accumulator_data, rows):
                            previous_accumulator_data = rows
                            if socketio:
                                socketio.emit("accumulator_live_data_update", {'data': rows})
                                print(f"Data emitted at {datetime.now()}")
                                if force_emit:
                                    last_forced_emit = datetime.now()
            except Exception as e:
                print(f"Database error in accumulator data fetch: {str(e)}")
                if socketio:
                    socketio.emit("accumulator_error", {'error': str(e)})
            finally:
                if connection:
                    connection.close()
                time.sleep(1)
    finally:
        track_thread_end('accumulator')

def fetch_ycp_live_data():
    """Function to fetch ycp data from database"""
    global previous_ycp_data
    last_forced_emit = datetime.min
    try:
        track_thread_start('ycp')
        while not thread_stop_event.is_set():
            try:
                connection = get_db_connection()
                with connection.cursor() as cursor:
                    query = "SELECT * FROM ycp_live_data"
                    cursor.execute(query)
                    rows = cursor.fetchall()
                    rows = convert_to_ist(rows)
                    # print(rows, "success")
                    # Force emit every 5 seconds regardless of changes
                    force_emit = (datetime.now() - last_forced_emit).total_seconds() > 5
                    with data_lock:
                        if has_data_changed(previous_ycp_data, rows):
                            previous_ycp_data = rows
                            if socketio:
                                socketio.emit("ycp_live_data_update", {'data': rows})
                                print(f"Data emitted at {datetime.now()}")
                                if force_emit:
                                    last_forced_emit = datetime.now()
            except Exception as e:
                print(f"Database error in ycp data fetch: {str(e)}")
                if socketio:
                    socketio.emit("ycp_error", {'error': str(e)})
            finally:
                if connection:
                    connection.close()
                time.sleep(1)
    finally:
        track_thread_end('ycp')

def start_rgv_live_data():
    """API endpoint to start the RGV live data stream."""
    global rgv_thread, previous_rgv_data
    
    # Reset previous data when starting
    with data_lock:
        previous_rgv_data = None
    
    # Uncomment when security is needed
    # status_response = status()
    # if status_response:
    #     return status_response
    # admin_security(request)

    if not socketio:
        return jsonify({"error": "WebSocket server not initialized"}), 500
        
    if rgv_thread and rgv_thread.is_alive():
        return jsonify({"message": "Live RGV data stream already running"}), 200
    
    thread_stop_event.clear()
    rgv_thread = Thread(target=fetch_rgv_live_data)
    rgv_thread.daemon = True
    rgv_thread.start()
    return jsonify({"message": "Live RGV data stream started"}), 200

def start_robo_live_data():
    """API endpoint to start the Robo live data stream."""
    global robo_thread, previous_robo_data
    
    # Reset previous data when starting
    with data_lock:
        previous_robo_data = None
    
    # Uncomment when security is needed
    # status_response = status()
    # if status_response:
    #     return status_response
    # admin_security(request)

    if not socketio:
        return jsonify({"error": "WebSocket server not initialized"}), 500
        
    if robo_thread and robo_thread.is_alive():
        return jsonify({"message": "Live Robo data stream already running"}), 200
    
    thread_stop_event.clear()
    robo_thread = Thread(target=fetch_robo_live_data)
    robo_thread.daemon = True
    robo_thread.start()
    return jsonify({"message": "Live Robo data stream started"}), 200

def start_pallet_station_live_data():
    """API endpoint to start the pallet station live data stream."""
    global pallet_thread, previous_pallet_data
    
    # Reset previous data when starting
    with data_lock:
        previous_pallet_data = None
    
    # Uncomment when security is needed
    # status_response = status()
    # if status_response:
    #     return status_response
    # admin_security(request)

    if not socketio:
        return jsonify({"error": "WebSocket server not initialized"}), 500
        
    if pallet_thread and pallet_thread.is_alive():
        return jsonify({"message": "Live pallet station data stream already running"}), 200
    
    thread_stop_event.clear()
    pallet_thread = Thread(target=fetch_pallet_station_live_data)
    pallet_thread.daemon = True
    pallet_thread.start()
    return jsonify({"message": "Live pallet station data stream started"}), 200


def start_live_alarm_data():
    global live_alarm_thread, previous_live_alarm_data
    print("Starting live alarm data stream...")
    # Reset previous data when starting
    with data_lock:
        previous_live_alarm_data = None
    
    # Uncomment when security is needed
    # status_response = status()
    # if status_response:
    #     return status_response
    # admin_security(request)
    if not socketio:
        return jsonify({"error": "WebSocket server not initialized"}), 500
    if live_alarm_thread and live_alarm_thread.is_alive():
        return jsonify({"message": "Live alarm data stream already running"}), 200
    thread_stop_event.clear()
    live_alarm_thread = Thread(target=fetch_live_alarm_data)
    live_alarm_thread.daemon = True
    live_alarm_thread.start()
    return jsonify({"message": "Live alarm data stream started"}), 200

def history_alarm_data():
    
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            query = "SELECT * FROM alarm_data where is_active = 0 order by id desc limit 13"
            cursor.execute(query)
            rows = cursor.fetchall()
            
            # Convert datetime fields to IST
            

            return jsonify(rows), 200

    except Exception as e:
        print(f"Database error in history alarm data fetch: {str(e)}")
        return jsonify({"error": str(e)}), 500
    finally:
        if connection:
            connection.close()

def start_tt_live_data():
    """API endpoint to start the turntable live data stream."""
    global turntable_thread, previous_turntable_data
    
    # Reset previous data when starting
    with data_lock:
        previous_turntable_data = None
    
    # Uncomment when security is needed
    # status_response = status()
    # if status_response:
    #     return status_response
    # admin_security(request)

    if not socketio:
        return jsonify({"error": "WebSocket server not initialized"}), 500
        
    if turntable_thread and turntable_thread.is_alive():
        return jsonify({"message": "Live turntable data stream already running"}), 200
    
    thread_stop_event.clear()
    turntable_thread = Thread(target=fetch_turntable_live_data)
    turntable_thread.daemon = True
    turntable_thread.start()
    return jsonify({"message": "Live turntable data stream started"}), 200

def start_stacker_live_data():
    """API endpoint to start the stacker live data stream."""
    global stacker_thread, previous_stacker_data
    
    # Reset previous data when starting
    with data_lock:
        previous_stacker_data = None
    
    # Uncomment when security is needed
    # status_response = status()
    # if status_response:
    #     return status_response
    # admin_security(request)

    if not socketio:
        return jsonify({"error": "WebSocket server not initialized"}), 500
        
    if stacker_thread and stacker_thread.is_alive():
        return jsonify({"message": "Live stacker data stream already running"}), 200
    
    thread_stop_event.clear()
    stacker_thread = Thread(target=fetch_stacker_live_data)
    stacker_thread.daemon = True
    stacker_thread.start()
    return jsonify({"message": "Live stacker data stream started"}), 200

def start_accumulator_live_data():
    """API endpoint to start the accumulator live data stream."""
    global accumulator_thread, previous_accumulator_data
    
    # Reset previous data when starting
    with data_lock:
        previous_accumulator_data = None
    
    # Uncomment when security is needed
    # status_response = status()
    # if status_response:
    #     return status_response
    # admin_security(request)

    if not socketio:
        return jsonify({"error": "WebSocket server not initialized"}), 500
        
    if accumulator_thread and accumulator_thread.is_alive():
        return jsonify({"message": "Live accumulator data stream already running"}), 200
    
    thread_stop_event.clear()
    accumulator_thread = Thread(target=fetch_accumulator_live_data)
    accumulator_thread.daemon = True
    accumulator_thread.start()
    return jsonify({"message": "Live accumulator data stream started"}), 200
# ... (keep the existing stop_rgv_live_data, stop_pallet_station_live_data, and stop_all_live_data functions unchanged)

def start_ycp_live_data():
    """API endpoint to start the YCP live data stream."""
    global ycp_thread, previous_ycp_data
    
    # Reset previous data when starting
    with data_lock:
        previous_ycp_data = None
    
    # Uncomment when security is needed
    # status_response = status()
    # if status_response:
    #     return status_response
    # admin_security(request)

    if not socketio:
        return jsonify({"error": "WebSocket server not initialized"}), 500
        
    if ycp_thread and ycp_thread.is_alive():
        return jsonify({"message": "Live YCP data stream already running"}), 200
    
    thread_stop_event.clear()
    ycp_thread = Thread(target=fetch_ycp_live_data)
    ycp_thread.daemon = True
    ycp_thread.start()
    return jsonify({"message": "Live YCP data stream started"}), 200