from src.connection import get_db_connection
import time
def animation_simulator():
    connection = None
    cursor = None
    rgv_reverse = False
    while True:
        try:
            connection = get_db_connection()  # Get a connection from the pool
            cursor = connection.cursor()
            cursor.execute("SELECT * FROM rgv_live_data")
            data = cursor.fetchall()
            for row in data:
                rgv_max_distance = row['rgv_max_distance']
                rgv_actual_distance = row['rgv_actual_distance']
                speed = 100
                if not rgv_reverse:
                    rgv_actual_distance += speed
                    if rgv_actual_distance >= rgv_max_distance:
                        rgv_actual_distance = rgv_max_distance
                        rgv_reverse = True
                else:
                    rgv_actual_distance -= speed
                    if rgv_actual_distance <= 0:
                        rgv_actual_distance = 0
                        rgv_reverse = False
                update_query = "UPDATE rgv_live_data SET rgv_actual_distance = %s WHERE id = %s"
                cursor.execute(update_query, (rgv_actual_distance, row['id']))            
                connection.commit()
                print(f"Updated RGV ID {row['id']} to distance {rgv_actual_distance}")
            cursor.execute("SELECT * FROM robo_live_data")
            data = cursor.fetchall()
            for row in data:
                robo_actual_distance = row['robo_actual_distance']
                robo_max_distance = row['robo_max_distance']
                speed = 100
                if not rgv_reverse:
                    robo_actual_distance += speed
                    if robo_actual_distance >= robo_max_distance:
                        robo_actual_distance = robo_max_distance
                        rgv_reverse = True
                else:
                    robo_actual_distance -= speed
                    if robo_actual_distance <= 0:
                        robo_actual_distance = 0
                        rgv_reverse = False
                update_query = "UPDATE robo_live_data SET robo_actual_distance = %s WHERE id = %s"
                cursor.execute(update_query, (robo_actual_distance, row['id']))
                connection.commit()
                print(f"Updated Robo ID {row['id']} to distance {robo_actual_distance}")
            
        except Exception as e:
            print(f"Error in animation simulator: {e}")
        finally:
            if cursor:
                cursor.close()
            if connection:
                connection.close()
        time.sleep(.3)  # Simulate a delay between iterations
animation_simulator()