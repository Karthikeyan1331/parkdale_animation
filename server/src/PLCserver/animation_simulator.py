import logging
import time
from connection import get_db_connection

# Setup logger
logging.basicConfig(level=logging.ERROR)
logger = logging.getLogger(__name__)

def animate_rgv_live_data():
    connection = None
    try:
        connection = get_db_connection()
        if not connection:
            logger.error("Database connection failed.")
            return
        
        with connection.cursor() as cursor:
            # Fetch all RGV data
            query = "SELECT id, rgv_max_distance, rgv_actual_distance, process_status FROM rgv_live_data"
            cursor.execute(query)
            rows = cursor.fetchall()  # Expecting a list of tuples
            
            if not rows:
                logger.info("No data found in rgv_live_data.")
                return
            
            # Iterate through each RGV record
            for row in rows:
                id = row['id'] 
                rgv_max_distance = row['rgv_max_distance']
                rgv_actual_distance=row['rgv_actual_distance']
                process_status = row['process_status']
                print(rgv_actual_distance, rgv_max_distance, process_status, row)
                # Update logic
                if int(rgv_actual_distance) >= int(rgv_max_distance):
                    process_status = -10
                elif int(rgv_actual_distance) <= 0:
                    process_status = 10
                
                # Calculate new distance
                new_distance = rgv_actual_distance + process_status
                
                # Ensure new_distance stays within bounds
                new_distance = max(0, min(new_distance, rgv_max_distance))
                
                # Update the record
                update_query = """
                    UPDATE rgv_live_data 
                    SET rgv_actual_distance = %s, process_status = %s 
                    WHERE id = %s
                """
                cursor.execute(update_query, (new_distance, process_status, id))
            
            connection.commit()
    
    except Exception as e:
        if connection:
            connection.rollback()
        logger.error(f"Database error in animate_rgv_live_data: {str(e)}")
    
    finally:
        if connection:
            connection.close()

# Run the function every 1 second
if __name__ == "__main__":
    try:
        while True:
            animate_rgv_live_data()
            time.sleep(1)  # Pause for 1 second
    except KeyboardInterrupt:
        logger.info("Script terminated by user.")
