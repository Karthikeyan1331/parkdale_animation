from flask import request, jsonify
from datetime import datetime
def admin_security(request):
    """Middleware to ensure the user has admin privileges."""
    if request.user_data.get('usertype') != "admin":
        raise PermissionError('Unauthorized User')  # Raise an exception for unauthorized access
def convert_to_ist(data):
    """
    Formats all datetime fields as strings and replaces the GMT label with IST
    without altering the time values.
    """
    def process_field(value):
        if isinstance(value, datetime):
            # Format datetime as a string and replace GMT with IST
            return value.strftime('%Y-%m-%d %H:%M:%S')
        return value

    if isinstance(data, list):
        return [convert_to_ist(item) for item in data]
    elif isinstance(data, dict):
        return {key: process_field(value) for key, value in data.items()}
    return data