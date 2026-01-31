from typing import Dict, List, Union, Optional, Any
import threading
import time
import logging
from queue import Queue
import socket
from pymodbus.client import ModbusTcpClient
from pymodbus.exceptions import ModbusException
from pymodbus.payload import BinaryPayloadDecoder
from pymodbus.constants import Endian

# Connection safety constants
MAX_CONCURRENT_CONNECTIONS = 5
CONNECTION_TIMEOUT = 3  # seconds
MAX_READ_ATTEMPTS = 2
READ_TIMEOUT = 2  # seconds
MODBUS_PORT = 502  # Default Modbus TCP port

class ModbusConnectionManager:
    """Thread-safe manager for Modbus connections"""
    _lock = threading.Lock()
    _active_connections = 0
    
    @classmethod
    def can_connect(cls) -> bool:
        """Check if new connection is allowed"""
        with cls._lock:
            return cls._active_connections < MAX_CONCURRENT_CONNECTIONS
    
    @classmethod
    def connection_established(cls):
        """Track new connection"""
        with cls._lock:
            cls._active_connections += 1
    
    @classmethod
    def connection_closed(cls):
        """Track connection closure"""
        with cls._lock:
            cls._active_connections -= 1

class ModbusReaderThread(threading.Thread):
    """Thread class for reading Modbus registers with safety features"""
    def __init__(
        self,
        ip_address: str,
        registers: List[int],
        result_queue: Queue,
        logger: logging.Logger,
        timeout: int = CONNECTION_TIMEOUT
    ):
        threading.Thread.__init__(self, daemon=True)
        self.ip_address = ip_address
        self.registers = registers
        self.result_queue = result_queue
        self.timeout = timeout
        self.client = None
        self.logger = logger
    
    def run(self):
        """Main thread execution with safety features"""
        if not self._precheck_connectivity():
            self._report_all_errors("Network unreachable")
            return
            
        attempts = 0
        while attempts < MAX_READ_ATTEMPTS:
            attempts += 1
            try:
                if not ModbusConnectionManager.can_connect():
                    time.sleep(0.5)
                    continue
                    
                self._establish_connection()
                results = self._read_registers()
                self.result_queue.put((self.ip_address, results, "success"))
                break
            except Exception as e:
                self.logger.error(f"Attempt {attempts} failed for {self.ip_address}: {str(e)}")
                if attempts >= MAX_READ_ATTEMPTS:
                    self._report_all_errors(str(e))
            finally:
                self._close_connection()
    
    def _precheck_connectivity(self) -> bool:
        """Check if Modbus device is reachable before connecting"""
        try:
            sock = socket.create_connection((self.ip_address, MODBUS_PORT), timeout=1)
            sock.close()
            return True
        except Exception as e:
            self.logger.warning(f"Pre-check failed for {self.ip_address}: {str(e)}")
            return False
    
    def _establish_connection(self):
        """Create and configure Modbus connection"""
        self.client = ModbusTcpClient(
            host=self.ip_address,
            port=MODBUS_PORT
        )
        self.client.connect()
        ModbusConnectionManager.connection_established()
        self.logger.debug(f"Modbus connection established to {self.ip_address}")
    
    def _read_registers(self) -> Dict[int, Union[int, float, str]]:
        """Read specified registers from the Modbus device"""
        results = {}

        if not self.client.connect():
            raise ConnectionError(f"Unable to connect to PLC at {self.ip_address}:{MODBUS_PORT}")

        self.logger.info(f"Connected to PLC {self.ip_address}:{MODBUS_PORT}")

        for register in self.registers:
            try:
                register_address = register - 40001  # Adjust for Modbus address
                response = self.client.read_holding_registers(address=register_address, count=1, slave=1)
                
                if response.isError():
                    results[register] = f"Modbus Error: {response}"
                    self.logger.error(f"Error reading register {register} from {self.ip_address}:{MODBUS_PORT}")
                else:
                    results[register] = response.registers[0]
                    self.logger.debug(f"Read register {register} from {self.ip_address}: {response.registers[0]}")
            
            except Exception as e:
                results[register] = f"Error: {str(e)}"
                self.logger.error(f"Exception reading register {register} from {self.ip_address}: {str(e)}")

        return results
    
    def _close_connection(self):
        """Safely close Modbus connection"""
        if self.client:
            try:
                self.client.close()
                self.logger.debug(f"Modbus connection closed for {self.ip_address}")
            except Exception as e:
                self.logger.error(f"Error closing Modbus connection to {self.ip_address}: {str(e)}")
            finally:
                ModbusConnectionManager.connection_closed()
                self.client = None
    
    def _report_all_errors(self, error_msg: str):
        """Report failure for all registers"""
        self.result_queue.put((
            self.ip_address,
            {register: f"Connection Error: {error_msg}" for register in self.registers},
            "error"
        ))
        self.logger.error(f"Failed all attempts for {self.ip_address}: {error_msg}")

def ModbusPLCReadData(
    ip_registers: Dict[str, List[int]],
    logger: logging.Logger,
    timeout: int = CONNECTION_TIMEOUT
) -> Dict[str, Dict[int, Union[int, float, str]]]:
    """
    Thread-safe Modbus register reading with connection management
    
    Args:
        ip_registers: Dictionary mapping IP addresses to lists of registers to read
        logger: Configured logger instance for logging
        timeout: Connection timeout in seconds
        
    Returns:
        Dictionary with IP addresses as keys and nested dictionaries of register values
    """
    result_queue = Queue()
    threads = []
    results = {}
    
    # Validate input
    if not ip_registers or not isinstance(ip_registers, dict):
        logger.error("Invalid ip_registers input - must be non-empty dictionary")
        return {}
    
    # Start threads for each IP
    for ip_address, registers in ip_registers.items():
        if not registers or not isinstance(registers, list):
            logger.warning(f"Skipping invalid registers list for IP {ip_address}")
            continue
            
        # Validate register addresses (4xxxx for holding registers)
        valid_registers = [r for r in registers if 40001 <= int(r) <= 49999]
        if len(valid_registers) != len(registers):
            logger.warning(f"Some registers for {ip_address} are out of valid range (40001-49999)")
            
        thread = ModbusReaderThread(ip_address, valid_registers, result_queue, logger, timeout)
        threads.append(thread)
        thread.start()
        logger.debug(f"Started Modbus thread for {ip_address}")
    
    # Wait for threads to complete with timeout
    thread_timeout = timeout + (len(threads) * 0.5)
    end_time = time.time() + thread_timeout
    
    for thread in threads:
        remaining_time = max(0, end_time - time.time())
        thread.join(remaining_time)
        if thread.is_alive():
            logger.warning(f"Modbus thread for {thread.ip_address} did not complete in time")
    
    # Collect results
    while not result_queue.empty():
        ip_address, register_results, status = result_queue.get()
        results[ip_address] = register_results
        if status == "success":
            logger.info(f"Read {len(register_results)} registers from {ip_address}")
        else:
            logger.error(f"Failed reading from {ip_address}")
    
    return results