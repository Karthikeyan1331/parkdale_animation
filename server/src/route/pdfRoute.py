from flask import Blueprint, send_from_directory
import os
from werkzeug.utils import secure_filename

pdf_route = Blueprint('pdf_route', __name__)

# Path to your manual PDFs (adjust as needed)
MANUAL_FOLDER = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), 'public', 'manual')

@pdf_route.route('/manual/<filename>', methods=['GET'])
def serve_pdf(filename):
    """Serve PDF files from the manual directory"""
    try:
        print("It reached to PDF")
        # Secure the filename and verify extension
        secured_filename = secure_filename(filename)
        if not secured_filename.lower().endswith('.pdf'):
            return {'error': 'Invalid file type'}, 400
        
        return send_from_directory(
            MANUAL_FOLDER,
            secured_filename,
            as_attachment=False,
            mimetype='application/pdf'
        )
    except FileNotFoundError:
        return {'error': 'PDF not found'}, 404
    except Exception as e:
        return {'error': str(e)}, 500