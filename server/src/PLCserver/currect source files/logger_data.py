from datetime import datetime, timedelta
import logging
from pathlib import Path
import os
from typing import Optional

def setup_logging(log_dir: str, logger_name: str) -> logging.Logger:
    """Configure both console and file logging with automatic log rotation (5 days retention)"""
    log_path = Path(log_dir)
    log_path.mkdir(parents=True, exist_ok=True)
    
    # Clean up old log files (older than 5 days)
    clean_old_logs(log_path, days_to_keep=5)
    
    today = datetime.now().strftime("%d-%m-%Y")
    log_file = log_path / f"{today}.log"
    
    logger = logging.getLogger(logger_name)
    logger.setLevel(logging.INFO)
    
    # Clear existing handlers to avoid duplication
    if logger.handlers:
        logger.handlers.clear()
    
    formatter = logging.Formatter("%(asctime)s - %(levelname)s - %(message)s")
    
    # File handler
    file_handler = logging.FileHandler(log_file)
    file_handler.setFormatter(formatter)
    logger.addHandler(file_handler)
    
    # Console handler
    console_handler = logging.StreamHandler()
    console_handler.setFormatter(formatter)
    logger.addHandler(console_handler)
    
    return logger

def clean_old_logs(log_dir: Path, days_to_keep: int = 5) -> None:
    """Delete log files older than specified number of days"""
    cutoff_date = datetime.now() - timedelta(days=days_to_keep)
    
    for log_file in log_dir.glob('*.log'):
        try:
            # Extract date from filename (format: DD-MM-YYYY.log)
            file_date_str = log_file.stem
            file_date = datetime.strptime(file_date_str, "%d-%m-%Y")
            
            if file_date < cutoff_date:
                log_file.unlink()
                logging.getLogger(__name__).info(f"Deleted old log file: {log_file}")
        except (ValueError, Exception) as e:
            logging.getLogger(__name__).warning(
                f"Could not process file {log_file}: {str(e)}"
            )
            continue