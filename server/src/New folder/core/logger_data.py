from datetime import datetime, timedelta
import logging
from pathlib import Path
import os
import time
from typing import Optional

class DailyRotatingFileHandler(logging.FileHandler):
    """Custom handler that automatically rotates logs daily"""
    def __init__(self, filename, mode='a', encoding=None, delay=False):
        self._original_filename = filename
        self._log_dir = Path(filename).parent
        self._current_date = datetime.now().date()
        self._days_to_keep = 5
        self._ensure_directory()
        super().__init__(self._get_current_filename(), mode, encoding, delay)

    def _ensure_directory(self):
        """Ensure log directory exists"""
        self._log_dir.mkdir(parents=True, exist_ok=True)

    def _get_current_filename(self):
        """Get filename with current date"""
        today_str = datetime.now().strftime("%d-%m-%Y")
        return str(self._log_dir / f"{today_str}.log")

    def _should_rotate(self):
        """Check if we need to rotate to new day"""
        return datetime.now().date() != self._current_date

    def _rotate(self):
        """Perform the rotation"""
        self.close()
        self._current_date = datetime.now().date()
        self.baseFilename = self._get_current_filename()
        self._clean_old_logs()
        self._open()

    def _clean_old_logs(self):
        """Clean up old log files"""
        cutoff = datetime.now() - timedelta(days=self._days_to_keep)
        for log_file in self._log_dir.glob('*.log'):
            try:
                file_date = datetime.strptime(log_file.stem, "%d-%m-%Y").date()
                if file_date < cutoff.date():
                    log_file.unlink()
            except ValueError:
                continue

    def emit(self, record):
        """Check for rotation before emitting record"""
        if self._should_rotate():
            self._rotate()
        super().emit(record)

def setup_logging(log_dir: str, logger_name: str) -> logging.Logger:
    """Configure logging with automatic daily rotation"""
    log_path = Path(log_dir) / "dummy.log"
    
    logger = logging.getLogger(logger_name)
    logger.setLevel(logging.INFO)
    
    # Remove existing handlers to prevent duplication
    for handler in logger.handlers[:]:
        logger.removeHandler(handler)
        handler.close()
    
    # Create formatter
    formatter = logging.Formatter("%(asctime)s - %(levelname)s - %(message)s")
    
    # Add our custom rotating file handler
    file_handler = DailyRotatingFileHandler(log_path)
    file_handler.setFormatter(formatter)
    logger.addHandler(file_handler)
    
    # Add console handler
    console_handler = logging.StreamHandler()
    console_handler.setFormatter(formatter)
    logger.addHandler(console_handler)
    
    return logger