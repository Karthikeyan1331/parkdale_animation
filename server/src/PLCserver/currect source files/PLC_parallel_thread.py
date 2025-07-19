from connection import get_db_connection
import logging
import time
from datetime import datetime
from pathlib import Path
from Plc_connection import PLCReadData, PLCConnectionManager
from logger_data import setup_logging

logger = setup_logging("log/parallel_thread", "PLC_parallel_thread")

# PLC Tag Configuration - Modified to match the new format
TAG_CONFIG = {
    "172.27.0.66": ["PMS_RGV1Data_Read[2]", "PMS_Robo2Data_Read[2]"],
    "172.27.0.1": ["PMS_RGV2Data_Read[2]", "PMS_Robo1Data_Read[2]"],
    "172.27.0.131": ["PMS_RGV3Data_Read[2]", "PMS_RGV4Data_Read[2]", "PMS_Robo3Data_Read[2]"],
}

# Mapping from tag names to machine names
TAG_TO_MACHINE = {
    "PMS_RGV1Data_Read[2]": "RGV1",
    "PMS_RGV2Data_Read[2]": "RGV2",
    "PMS_RGV3Data_Read[2]": "RGV3",
    "PMS_RGV4Data_Read[2]": "RGV4",
    "PMS_Robo1Data_Read[2]": "Robo1",
    "PMS_Robo2Data_Read[2]": "Robo2",
    "PMS_Robo3Data_Read[2]": "Robo3",
}

def update_database(results: dict):
    """Update database with collected results"""
    connection = None
    try:
        connection = get_db_connection()
        if not connection:
            return
            
        with connection.cursor() as cursor:
            for tag_name, value in results.items():
                if value is not None and not isinstance(value, str):
                    machine_name = TAG_TO_MACHINE.get(tag_name)
                    if not machine_name:
                        continue
                        
                    # Determine if it's an RGV or Robo machine
                    query = ""
                    if machine_name.startswith('Robo'):
                        query = """
                            UPDATE robo_live_data 
                            SET robo_actual_distance = %s
                            WHERE robo_name = %s
                        """
                    else:
                        query = """
                            UPDATE rgv_live_data 
                            SET rgv_actual_distance = %s
                            WHERE rgv_name = %s
                        """
                    
                    cursor.execute(query, (value, machine_name))
            
            connection.commit()
            logger.info("Database updated successfully")
            
    except Exception as e:
        logger.error(f"Database update error: {str(e)}")
        if connection:
            connection.rollback()
    finally:
        if(connection):
            connection.close()

def process_plc_results(plc_results: dict) -> dict:
    """
    Process raw PLC results into a format for database update
    Returns dictionary mapping tag names to values
    """
    processed = {}
    for ip_address, tag_data in plc_results.items():
        for tag_name, value in tag_data.items():
            if not isinstance(value, str):  # Skip error messages
                processed[tag_name] = value
    return processed

def monitoring_loop(interval: float = 0.6):
    """Main monitoring loop using parallel PLC reading"""
    logger.info("Starting PLC monitoring service with parallel reading")
    
    try:
        while True:
            start_time = time.time()
            logger.info("Starting new read cycle")
            
            # Read all PLC tags in parallel
            plc_results = PLCReadData(TAG_CONFIG, logger, 'parallel_thread')
            stats = PLCConnectionManager.get_category_stats('parallel_thread')
            # Process results for database update
            processed_results = process_plc_results(plc_results)
            
            # Update database with results
            update_database(processed_results)
            
            # Calculate sleep time to maintain interval
            cycle_time = time.time() - start_time
            sleep_time = max(0, interval - cycle_time)
            
            logger.info(f"Cycle completed in {cycle_time:.2f}s. Sleeping for {sleep_time:.2f}s")
            time.sleep(sleep_time)
            
    except KeyboardInterrupt:
        logger.info("Service stopped by user")
    except Exception as e:
        logger.critical(f"Fatal error: {str(e)}", exc_info=True)

if __name__ == "__main__":
    try:
        # Start main loop
        monitoring_loop()
    except Exception as e:
        logger.critical(f"Application failed to start: {str(e)}", exc_info=True)