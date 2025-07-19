import asyncio
import json
import os
from pycomm3 import LogixDriver
import pymysql
from pymysql.cursors import DictCursor
from datetime import datetime
import logging
log_filename = f"masterPLC_{datetime.now().strftime('%Y-%m-%d')}.log"
logging.basicConfig(filename=log_filename, level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")

config_path = os.path.join("config.json")
with open(config_path, 'r') as f:
    db_config = json.load(f)
db_config = {key: value for key, value in db_config.items() if key != 'CompanyFolder'}

# Function to read a tag value from the PLC
def read_plc_tag(plc_ip, tag):
    try:
        with LogixDriver(plc_ip) as plc:
            response = plc.read(tag)
            if response and response.error is None:
                logging.info(f"Tag {tag} Value: {response.value}")
                return response.value
            else:
                logging.info(f"Failed to read tag {tag}")
                return None
    except Exception as e:
        logging.info(f"Error connecting to PLC: {e}")
        return None

# Async function to fetch data from the database
async def fetch_data(query, params=None):
    connection = pymysql.connect(**db_config, cursorclass=DictCursor)
    cursor = connection.cursor()
    cursor.execute(query, params or ())
    result = cursor.fetchall()
    cursor.close()
    connection.close()
    return result

# Async function to execute an insert/update on the database
async def execute_db(query, params):
    connection = pymysql.connect(**db_config)
    cursor = connection.cursor()
    cursor.execute(query, params)
    connection.commit()
    cursor.close()
    connection.close()

# Main async function to handle the logic
async def process_plc_data():
    while True:  # Infinite loop to run the process repeatedly
        logging.info("Starting process_plc_data...")

        # Step 1: Retrieve data from plc_table where type = 'Compact Logic'
        plc_data_query = 'SELECT loop_id, Address, id FROM plc_table WHERE type = %s'
        plc_entries = await fetch_data(plc_data_query, ('Compact Logic',))

        for plc_entry in plc_entries:
            plc_ip = plc_entry['Address']
            plc_id = plc_entry['id']
            plc_loop_id = plc_entry['loop_id']

            # Step 2: Check PLC connection
            is_connected = False
            try:
                with LogixDriver(plc_ip) as plc:
                    if plc.connected:
                        is_connected = True
                        logging.info(f"Connected to PLC at {plc_ip}")
            except Exception as e:
                logging.error(f"Failed to connect to PLC at {plc_ip}: {e}")
            # Step 3: Update PLCStatus based on connection result
            plc_status_query = '''
                UPDATE plc_table SET PLCStatus = %s WHERE id = %s
            '''
            await execute_db(plc_status_query, (1 if is_connected else 0, plc_id))

            if not is_connected:
                continue  # Skip to the next PLC if not connected

            # Step 4: Retrieve tags associated with this plc_entry from plc_reference_data
            reference_data_query = '''
                SELECT TagName, index_value FROM plc_reference_data WHERE plc_reference = %s
            '''
            tags = await fetch_data(reference_data_query, (plc_id,))

            for tag in tags:
                tag_name = tag['TagName']
                index_value = tag['index_value']

                # Step 5: Read the tag value from the PLC
                tag_value = await asyncio.to_thread(read_plc_tag, plc_ip, tag_name)
                if tag_value is None:
                    continue

                # Step 6: Insert or update material_data based on index_value (Code)
                material_query = '''
                    SELECT material_name FROM material_data WHERE material_code = %s AND loop_id = %s LIMIT 1
                '''
                material_entry = await fetch_data(material_query, (index_value, plc_loop_id))

                # Step 7: Insert or update the material data
                if(not material_entry):
                    insert_query = '''
                        INSERT INTO material_data (loop_id, material_code, material_name, modified_at) 
                        VALUES (%s, %s, %s, %s)
                    '''
                    await execute_db(insert_query, (plc_loop_id, index_value, tag_value, datetime.now()))
                    logging.info(f"Inserted new material: Loop_{plc_loop_id}_{index_value} with name {tag_value}")
                elif material_entry[0]['material_name'] != tag_value:
                    insert_query = '''
                        UPDATE material_data et material_name = %s WHERE id= %s
                    '''
                    await execute_db(insert_query, (tag_value, material_entry[0]['id']))
                    logging.info(f"Updated material: ID_{material_entry[0]['id']} and Material_name {tag_value}")

        # Step 8: Wait for 5 minutes before running the process again
        logging.info("Waiting for 5 minutes before next run...")
        await asyncio.sleep(10)  

# Running the async main function
if __name__ == '__main__':
    asyncio.run(process_plc_data())