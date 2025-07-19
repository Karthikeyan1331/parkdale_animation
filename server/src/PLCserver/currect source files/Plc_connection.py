# compact_logix_plc_read.py
from pylogix import PLC
from typing import Dict, List, Union, Optional, Any
import threading
import time
import logging
from queue import Queue
import socket
import json
from pathlib import Path
from threading import Lock
from datetime import datetime
from collections import defaultdict

# Connection safety constants
MAX_CONCURRENT_CONNECTIONS = 3
CONNECTION_TIMEOUT = 3  # seconds
MAX_READ_ATTEMPTS = 2
READ_TIMEOUT = 2  # seconds

class PLCConnectionManager:
    """Thread-safe manager for PLC connections and statistics"""
    _lock = Lock()
    _stats_file = Path("plc_connection_stats.json")
    _stats = defaultdict(
        lambda: defaultdict(
            lambda: {
                'current_connections': 0,
                'total_packets': 0,
                'last_connection': None,
                'first_connection': None
            }
        )
    )
    _active_connections = 0  # Track total active connections
    
    @classmethod
    def _initialize(cls):
        """Initialize by loading existing stats"""
        if not cls._stats_file.exists():
            return

        try:
            with cls._lock:
                with cls._stats_file.open('r') as f:
                    data = json.load(f)
                    for category, ips in data.items():
                        for ip, stats in ips.items():
                            cls._stats[category][ip].update(stats)
        except Exception as e:
            logging.error(f"Failed to load PLC stats: {str(e)}")

    @classmethod
    def _save_stats(cls):
        """Save statistics to JSON file with proper validation"""
        with cls._lock:
            # Initialize empty stats if none exist
            if not hasattr(cls, '_stats'):
                cls._stats = defaultdict(
                    lambda: defaultdict(
                        lambda: {
                            'current_connections': 0,
                            'total_packets': 0,
                            'last_connection': None,
                            'first_connection': None
                        }
                    )
                )

            # Safely build the stats dictionary
            stats_to_save = {}
            for category, ips in getattr(cls, '_stats', {}).items():
                category_stats = {}
                for ip, data in ips.items():
                    # Ensure all required fields exist
                    ip_stats = {
                        'current_connections': data.get('current_connections', 0),
                        'total_packets': data.get('total_packets', 0),
                        'last_connection': data.get('last_connection'),
                        'first_connection': data.get('first_connection')
                    }
                    category_stats[ip] = ip_stats
                stats_to_save[category] = category_stats

            try:
                # Ensure directory exists
                cls._stats_file.parent.mkdir(parents=True, exist_ok=True)
                
                # Save to file
                with cls._stats_file.open('w') as f:
                    json.dump(stats_to_save, f, indent=2)
            except Exception as e:
                logging.error(f"Failed to save PLC stats: {str(e)}")
                # Store in memory as backup
                cls._last_stats = stats_to_save
    @classmethod
    def can_connect(cls) -> bool:
        """Check if new connection is allowed"""
        with cls._lock:
            return cls._active_connections < MAX_CONCURRENT_CONNECTIONS

    @classmethod
    def connection_established(cls, category: str, ip_address: str):
        """Record a new connection"""
        timestamp = datetime.now().isoformat()
        with cls._lock:
            cls._active_connections += 1
            cls._stats[category][ip_address]['current_connections'] += 1
            cls._stats[category][ip_address]['last_connection'] = timestamp
            if not cls._stats[category][ip_address]['first_connection']:
                cls._stats[category][ip_address]['first_connection'] = timestamp
        cls._save_stats()

    @classmethod
    def connection_closed(cls, category: str, ip_address: str):
        """Record a connection closure"""
        with cls._lock:
            if cls._active_connections > 0:
                cls._active_connections -= 1
            if cls._stats[category][ip_address]['current_connections'] > 0:
                cls._stats[category][ip_address]['current_connections'] -= 1
        cls._save_stats()

    @classmethod
    def packet_sent(cls, category: str, ip_address: str):
        """Record a packet sent"""
        with cls._lock:
            cls._stats[category][ip_address]['total_packets'] += 1
        cls._save_stats()

    @classmethod
    def get_category_stats(cls, category: str) -> Dict[str, Dict[str, Any]]:
        """Get statistics for a specific category and ensure they're saved"""
        with cls._lock:
            stats = {
                ip: dict(data)
                for ip, data in cls._stats.get(category, {}).items()
            }
            cls._save_stats()  # Force save after getting stats
            return stats

    @classmethod
    def get_all_stats(cls) -> Dict[str, Dict[str, Dict[str, Any]]]:
        """Get all statistics across all categories and ensure they're saved"""
        with cls._lock:
            stats = {
                category: {
                    ip: dict(data)
                    for ip, data in ips.items()
                }
                for category, ips in cls._stats.items()
            }
            cls._save_stats()  # Force save after getting stats
            return stats

# Initialize the connection manager
PLCConnectionManager._initialize()

class PLCReaderThread(threading.Thread):
    """Thread class for reading PLC tags with safety features"""
    def __init__(
        self,
        ip_address: str,
        tags: List[str],
        result_queue: Queue,
        logger: logging.Logger,
        category: str,
        timeout: int = CONNECTION_TIMEOUT
    ):
        threading.Thread.__init__(self, daemon=True)
        self.ip_address = ip_address
        self.tags = tags
        self.result_queue = result_queue
        self.timeout = timeout
        self.comm = None
        self.logger = logger
        self.category = category
    
    def run(self):
        """Main thread execution with safety features"""
        if not self._precheck_connectivity():
            self._report_all_errors("Network unreachable")
            return
            
        attempts = 0
        while attempts < MAX_READ_ATTEMPTS:
            attempts += 1
            try:
                if not PLCConnectionManager.can_connect():
                    time.sleep(0.5)
                    continue
                    
                self._establish_connection()
                results = self._read_tags()
                self.result_queue.put((self.ip_address, results, "success"))
                break
            except Exception as e:
                self.logger.error(f"Attempt {attempts} failed for {self.ip_address}: {str(e)}")
                if attempts >= MAX_READ_ATTEMPTS:
                    self._report_all_errors(str(e))
            finally:
                self._close_connection()
    
    def _precheck_connectivity(self) -> bool:
        """Check if PLC is reachable before connecting"""
        try:
            sock = socket.create_connection((self.ip_address, 44818), timeout=1)
            sock.close()
            return True
        except Exception as e:
            self.logger.warning(f"Pre-check failed for {self.ip_address}: {str(e)}")
            return False
    
    def _establish_connection(self):
        try:
            self.comm = PLC()
            self.comm.IPAddress = self.ip_address
            self.comm.ProcessorSlot = 0
            self.comm.Micro800 = False
            self.comm.SocketTimeout = READ_TIMEOUT * 1000
            PLCConnectionManager.connection_established(self.category, self.ip_address)
            self.logger.debug(f"Connection established to {self.ip_address}")
        except Exception as e:
            self.comm = None
            raise e
    
    def _read_tags(self) -> Dict[str, Union[int, float, str, bool]]:
        """Read all tags for this IP"""
        results = {}
        for tag in self.tags:
            try:
                response = self.comm.Read(tag)
                PLCConnectionManager.packet_sent(self.category, self.ip_address)
                if response.Status == "Success":
                    results[tag] = response.Value
                    self.logger.debug(f"Successfully read {tag} from {self.ip_address}")
                else:
                    results[tag] = f"Error: {response.Status}"
                    self.logger.warning(f"Tag read failed {self.ip_address}/{tag}: {response.Status}")
            except Exception as e:
                results[tag] = f"Error: {str(e)}"
                self.logger.error(f"Tag read error {self.ip_address}/{tag}: {str(e)}")
        return results
    
    def _close_connection(self):
        """Safely close PLC connection"""
        if self.comm:
            try:
                self.comm.Close()
                PLCConnectionManager.connection_closed(self.category, self.ip_address)
                self.logger.debug(f"Connection closed for {self.ip_address}")
            except Exception as e:
                self.logger.error(f"Error closing connection to {self.ip_address}: {str(e)}")
            finally:
                self.comm = None
    
    def _report_all_errors(self, error_msg: str):
        """Report failure for all tags"""
        self.result_queue.put((
            self.ip_address,
            {tag: f"Connection Error: {error_msg}" for tag in self.tags},
            "error"
        ))
        self.logger.error(f"Failed all attempts for {self.ip_address}: {error_msg}")

def PLCReadData(
    ip_tags: Dict[str, List[str]],
    logger: logging.Logger,
    category: str = "Default",
    timeout: int = CONNECTION_TIMEOUT
) -> Dict[str, Dict[str, Union[int, float, str, bool]]]:
    """
    Thread-safe PLC tag reading with connection management
    
    Args:
        ip_tags: Dictionary mapping IP addresses to lists of tags to read
        logger: Configured logger instance for logging
        category: Category for statistics tracking (e.g., "Robo", "RGV")
        timeout: Connection timeout in seconds
        
    Returns:
        Dictionary with IP addresses as keys and nested dictionaries of tag values
    """
    result_queue = Queue()
    threads = []
    results = {}
    
    # Validate input
    if not ip_tags or not isinstance(ip_tags, dict):
        logger.error("Invalid ip_tags input - must be non-empty dictionary")
        return {}
    
    # Start threads for each IP
    for ip_address, tags in ip_tags.items():
        if not tags or not isinstance(tags, list):
            logger.warning(f"Skipping invalid tags list for IP {ip_address}")
            continue
            
        thread = PLCReaderThread(
            ip_address=ip_address,
            tags=tags,
            result_queue=result_queue,
            logger=logger,
            category=category,
            timeout=timeout
        )
        threads.append(thread)
        thread.start()
        logger.debug(f"Started thread for {ip_address}")
    
    # Wait for threads to complete with timeout
    thread_timeout = timeout + (len(threads) * 0.5)
    end_time = time.time() + thread_timeout
    
    for thread in threads:
        remaining_time = max(0, end_time - time.time())
        thread.join(remaining_time)
        if thread.is_alive():
            logger.warning(f"Thread for {thread.ip_address} did not complete in time")
    
    # Collect results
    while not result_queue.empty():
        ip_address, tag_results, status = result_queue.get()
        results[ip_address] = tag_results
        if status == "success":
            logger.info(f"Read {len(tag_results)} tags from {ip_address}")
        else:
            logger.error(f"Failed reading from {ip_address}")
    
    return results