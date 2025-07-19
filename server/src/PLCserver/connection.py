# common/db_connection.py
import pymysql
import json

def get_db_connection():
    # Load configuration from a JSON file
    with open('config.json') as config_file:
        config = json.load(config_file)

    # Create a connection to the database using PyMySQL
    connection = pymysql.connect(
        host=config['host'],
        port=int(config['port']),
        user=config['user'],
        password=config['password'],
        database=config['database'],
        cursorclass=pymysql.cursors.DictCursor  # Ensures dictionary-like cursor behavior
    )

    return connection
