from flask import request, jsonify
import jwt
from datetime import datetime, timedelta
from ..connection import get_db_connection 
import os
import bcrypt
from ..extra.userSecurity import convert_to_ist
SECRET_KEY = os.getenv('SECRET', 'SiegerERP')  # Replace with a secure key or fetch from environment variables

# Helper function to create a JWT token
def create_jwt_token(data):
    token = jwt.encode(
        {"data": data, "exp": datetime.utcnow() + timedelta(days=7)},
        SECRET_KEY,
        algorithm="HS256"
    )
    return token

# Hashing a password before storing it in the database
def hash_password(plain_text_password):
    salt = bcrypt.gensalt()
    hashed_password = bcrypt.hashpw(plain_text_password.encode('utf-8'), salt)
    return hashed_password

def verify_password(plain_text_password, hashed_password):
    # Ensure both inputs are in bytes
    if isinstance(hashed_password, str):
        hashed_password = hashed_password.encode('utf-8')
    return bcrypt.checkpw(plain_text_password.encode('utf-8'), hashed_password)

# User authentication
def user_creden_control_fun():
    

    try:
        data = request.json
        username = data.get('username')
        password = data.get('password')

        if not username or not password:
            return jsonify({"message": "Username and password are required"}), 400

        connection = get_db_connection()  # Get a connection from the pool
        cursor = connection.cursor()
        query = "SELECT * FROM users WHERE username = %s AND status = 1"
        cursor.execute(query, (username,))
        results = cursor.fetchall()
        cursor.close()
        connection.close()

        if not results:
            return jsonify({"message": "Invalid username"}), 401

        user = results[0]

        # Use the updated verify_password function
        if not verify_password(password, user["password"]):
            return jsonify({"message": "Password is incorrect"}), 401

        token = create_jwt_token({"id": user["id"], "username": user["username"], "usertype": user["usertype"]})
        return jsonify({
            "message": "Authentication successful",
            "token": token,
            "user": {"id": user["id"], "username": user["username"], "usertype": user["usertype"]}
        }), 200

    except Exception as e:
        return jsonify({"message": "Internal server error", "error": str(e)}), 500

# Get employee data
def get_employee_data():
    # status_response = status()
    # if status_response:
    #     return status_response

    try:
        connection = get_db_connection()  # Get a connection from the pool
        cursor = connection.cursor()
        query = "SELECT id, username, full_name, usertype, designation, modified_at, created_at FROM users WHERE status = 1"
        cursor.execute(query)
        results = convert_to_ist(cursor.fetchall())
        cursor.close()
        connection.close()

        return jsonify(results), 200

    except Exception as e:
        return jsonify({"message": "Error fetching employee data", "error": str(e)}), 500

# Get user by ID
def get_user_by_id(user_id):
    

    try:
        if not user_id:
            return jsonify({"message": "User ID is required"}), 400

        connection = get_db_connection()  # Get a connection from the pool
        cursor = connection.cursor()
        query = "SELECT id, username, full_name, usertype, designation, modified_at, created_at FROM users WHERE id = %s AND status = 1"
        cursor.execute(query, (user_id,))
        results = convert_to_ist(cursor.fetchall())
        cursor.close()
        connection.close()

        if not results:
            return jsonify({"message": "User not found"}), 404

        user = results[0]
        user.pop("password", None)  # Ensure password is not included in the response
        return jsonify(user), 200

    except Exception as e:
        return jsonify({"message": "Internal server error", "error": str(e)}), 500

# Add a new user
def add_user():
    

    try:
          # Ensure the user has admin privileges

        data = request.json
        username = data.get("username")
        full_name = data.get("full_name")
        password = data.get("password")
        usertype = data.get("usertype", "member")
        designation = data.get("designation", "Employee")

        if not username or not full_name or not password:
            return jsonify({"message": "Please provide all required fields"}), 400

        connection = get_db_connection()  # Get a connection from the pool
        cursor = connection.cursor()
        query_check = "SELECT COUNT(*) as count FROM users WHERE username = %s AND status = 1"
        cursor.execute(query_check, (username,))
        existing_user = cursor.fetchone()
        if existing_user["count"] > 0:
            return jsonify({"message": "Username already exists"}), 400

        hashed_password = hash_password(password)
        query_insert = """
            INSERT INTO users (username, full_name, password, usertype, designation, modified_at)
            VALUES (%s, %s, %s, %s, %s, NOW())
        """
        cursor.execute(query_insert, (username, full_name, hashed_password, usertype, designation))
        connection.commit()
        user_id = cursor.lastrowid
        cursor.close()
        connection.close()

        return jsonify({"message": "User added successfully", "userId": user_id}), 201

    except PermissionError as e:
        return jsonify({"error": str(e)}), 401
    except Exception as e:
        return jsonify({"message": "Internal server error", "error": str(e)}), 500

# Edit user data
def edit_user(id):
    
    user_id = id
    try:
          # Ensure the user has admin privileges

        data = request.json
        username = data.get("username")
        full_name = data.get("full_name")
        password = data.get("password")
        usertype = data.get("usertype", "member")
        designation = data.get("designation", "Employee")

        if not user_id or not username or not full_name:
            return jsonify({"message": "Please provide all required fields"}), 400

        connection = get_db_connection()  # Get a connection from the pool
        cursor = connection.cursor()
        query_check = "SELECT COUNT(*) as count FROM users WHERE username = %s AND id <> %s AND status = 1"
        cursor.execute(query_check, (username, user_id))
        existing_user = cursor.fetchone()
        if existing_user["count"] > 0:
            return jsonify({"message": "Username already exists"}), 400

        query_update = """
            UPDATE users SET username = %s, full_name = %s, usertype = %s, designation = %s, modified_at = NOW()
        """
        values = [username, full_name, usertype, designation]

        if password:
            hashed_password = hash_password(password)
            query_update += ", password = %s"
            values.append(hashed_password)

        query_update += " WHERE id = %s"
        values.append(user_id)
        cursor.execute(query_update, tuple(values))
        connection.commit()
        cursor.close()
        connection.close()

        return jsonify({"message": "User updated successfully"}), 200

    except PermissionError as e:
        return jsonify({"error": str(e)}), 401
    except Exception as e:
        return jsonify({"message": "Internal server error", "error": str(e)}), 500

# Delete user (set status to 0)
def delete_user(id):
    
    print("deleteData")
    user_id = id
    try:
          # Ensure the user has admin privileges

        if not user_id:
            return jsonify({"message": "User ID is required"}), 400
        print("InsidedeleteData")
        connection = get_db_connection()  # Get a connection from the pool
        cursor = connection.cursor()
        query = "UPDATE users SET status = 0 WHERE id = %s"
        cursor.execute(query, (user_id,))
        print("InsidedeleteData1")
        connection.commit()
        cursor.close()
        connection.close()

        if cursor.rowcount == 0:
            return jsonify({"message": "User not found"}), 404

        return jsonify({"message": "User deleted successfully"}), 200

    except PermissionError as e:
        return jsonify({"error": str(e)}), 401
    except Exception as e:
        return jsonify({"message": "Internal server error", "error": str(e)}), 500

# Authorize user
def authorized_user():
    try:
        return jsonify({"message": "Backend is running"}), 200

    except Exception as e:
        return jsonify({"error": "Internal Server Error", "message": str(e)}), 500
