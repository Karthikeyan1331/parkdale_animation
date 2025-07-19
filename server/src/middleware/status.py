import jwt
from flask import request, jsonify
import os

# The secret key is usually set in environment variables for security reasons
SECRET_KEY = os.getenv('SECRET', 'SiegerERP')  # Default to 'your-secret-key' if not set

def status():
    print("sdfghjkl")
    auth_header = request.headers.get('Authorization')
    print({request.headers.get('Authorization')})
    # Check if the Authorization header exists
    if not auth_header:
        return jsonify({"error": "Not Authorized: Missing Authorization header"}), 401
    
    token = auth_header.split(" ")[1]  # Extract the token from "Bearer <token>"
    
    if not token:
        
        return jsonify({"error": "Not Authorized: Token missing"}), 401
    
    try:
        # Verify the token using the secret key
        jwt_verification = jwt.decode(token, SECRET_KEY, algorithms=["HS256"])  # Adjust algorithm if needed
        print(jwt_verification)
        # Store the user data from the JWT payload (e.g., "data" field in the JWT)
        request.user_data = jwt_verification['data']
        
    except jwt.ExpiredSignatureError:
        return jsonify({"error": "Not Authorized: Token expired"}), 401
    except jwt.InvalidTokenError:
        return jsonify({"error": "Not Authorized: Invalid or expired token"}), 401
