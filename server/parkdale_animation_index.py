import os
import time
import pytz
from flask import Flask, jsonify, send_from_directory, abort
from flask_cors import CORS
from dotenv import load_dotenv
from werkzeug.utils import secure_filename
from werkzeug.exceptions import HTTPException
import signal
from datetime import datetime
from src.route.userCredenRoute import user_route
from src.route.rgvLiveRoute import rgv_live_route
import json
from threading import Thread
from flask_socketio import SocketIO, emit
from src.controller.rgvLiveDataController import set_socketio_instance
# Add this near your other route imports
from src.route.pdfRoute import pdf_route

# Register the PDF blueprint (add this with your other blueprint registrations)

# Load configuration
with open('config.json') as config_file:
    config1 = json.load(config_file)
UPLOAD_FOLDER = config1.get("CompanyFolder")

# Initialize Flask app
app = Flask(__name__)
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER

# Initialize CORS
CORS(app, supports_credentials=True)

# Initialize Socket.IO
socketio = SocketIO(app, 
                   cors_allowed_origins="*",
                   async_mode='threading',
                   logger=False,
                   engineio_logger=False)
# Pass socketio instance to controller
set_socketio_instance(socketio)

# Load environment variables
load_dotenv()
PORT = int(os.getenv("PORT", 3405))

# Graceful shutdown handler
def graceful_shutdown(signum, frame):
    print("Shutting down gracefully...")
    exit(0)

signal.signal(signal.SIGINT, graceful_shutdown)

# Your existing routes
@app.route('/api/data', methods=['GET', 'POST'])
def handle_data():
    return jsonify({"message": "Success"})

@app.route('/public/company/<filename>')
def serve_static(filename):
    filename = secure_filename(filename)
    file_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
    if not os.path.exists(file_path):
        abort(404)
    return send_from_directory(app.config['UPLOAD_FOLDER'], filename)

# Register API routes
app.register_blueprint(user_route, url_prefix='/api')
app.register_blueprint(rgv_live_route, url_prefix='/api')
app.register_blueprint(pdf_route, url_prefix='/api')
# Socket.IO events
@socketio.on('connect')
def handle_connect():
    print('Client connected')
    emit('connection_response', {'data': 'Connected successfully'})

@socketio.on('disconnect')
def handle_disconnect():
    print('Client disconnected')

@app.errorhandler(404)
def not_found(error):
    return jsonify({"error": "Route not found"}), 404

@app.errorhandler(Exception)
def handle_exception(error):
    return jsonify({"error": str(error)}), 500

if __name__ == "__main__":
    # Handle graceful shutdown
    def graceful_shutdown(signum, frame):
        print("\nShutting down gracefully...")
        socketio.stop()
        exit(0)

    signal.signal(signal.SIGINT, graceful_shutdown)
    
    # Run the app
    socketio.run(app, 
                host='0.0.0.0', 
                port=3405, 
                debug=True, 
                use_reloader=False,
                allow_unsafe_werkzeug=True)