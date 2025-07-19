from pylogix import PLC
from typing import Dict, List, Union, Optional, Any
import logging
import socket
import time

# Connection safety constants
CONNECTION_TIMEOUT = 3  # seconds
MAX_READ_ATTEMPTS = 2
READ_TIMEOUT = 2  # seconds
DELAY_BETWEEN_PLCS = 0.5  # seconds delay between PLC connections
DELAY_BETWEEN_TAGS = 0.05  # seconds delay between tag reads

def PLCReadData(
    ip_tags: Dict[str, List[str]],
    logger: logging.Logger,
    timeout: int = CONNECTION_TIMEOUT
) -> Dict[str, Dict[str, Union[int, float, str, bool]]]:
    """
    Sequential PLC tag reading with connection management
    
    Args:
        ip_tags: Dictionary mapping IP addresses to lists of tags to read
        logger: Configured logger instance for logging
        timeout: Connection timeout in seconds
        
    Returns:
        Dictionary with IP addresses as keys and nested dictionaries of tag values
    """
    results = {}
    
    # Validate input
    if not ip_tags or not isinstance(ip_tags, dict):
        logger.error("Invalid ip_tags input - must be non-empty dictionary")
        return {}
    
    for ip_address, tags in ip_tags.items():
        if not tags or not isinstance(tags, list):
            logger.warning(f"Skipping invalid tags list for IP {ip_address}")
            continue
            
        # Pre-check connectivity
        if not _precheck_connectivity(ip_address, logger):
            results[ip_address] = {tag: "Network unreachable" for tag in tags}
            continue
            
        # Attempt to read with retries
        attempts = 0
        while attempts < MAX_READ_ATTEMPTS:
            attempts += 1
            try:
                tag_results = _read_plc_tags_sequential(ip_address, tags, logger, timeout)
                results[ip_address] = tag_results
                logger.info(f"Read {len(tag_results)} tags from {ip_address}")
                break
            except Exception as e:
                logger.error(f"Attempt {attempts} failed for {ip_address}: {str(e)}")
                if attempts >= MAX_READ_ATTEMPTS:
                    results[ip_address] = {tag: f"Connection Error: {str(e)}" for tag in tags}
                    logger.error(f"Failed all attempts for {ip_address}: {str(e)}")
        
        # Add delay between PLCs to reduce load
        time.sleep(DELAY_BETWEEN_PLCS)
    
    return results

def _precheck_connectivity(ip_address: str, logger: logging.Logger) -> bool:
    """Check if PLC is reachable before connecting"""
    try:
        sock = socket.create_connection((ip_address, 44818), timeout=1)
        sock.close()
        return True
    except Exception as e:
        logger.warning(f"Pre-check failed for {ip_address}: {str(e)}")
        return False

def _read_plc_tags_sequential(
    ip_address: str,
    tags: List[str],
    logger: logging.Logger,
    timeout: int
) -> Dict[str, Union[int, float, str, bool]]:
    """Sequentially read tags from a single PLC"""
    results = {}
    comm = None
    
    try:
        comm = PLC()
        comm.IPAddress = ip_address
        comm.ProcessorSlot = 0
        comm.Micro800 = False
        comm.SocketTimeout = READ_TIMEOUT * 1000
        
        for tag in tags:
            try:
                response = comm.Read(tag)
                if response.Status == "Success":
                    results[tag] = response.Value
                    logger.debug(f"Successfully read {tag} from {ip_address}")
                else:
                    results[tag] = f"Error: {response.Status}"
                    logger.warning(f"Tag read failed {ip_address}/{tag}: {response.Status}")
            except Exception as e:
                results[tag] = f"Error: {str(e)}"
                logger.error(f"Tag read error {ip_address}/{tag}: {str(e)}")
            
            # Add small delay between tag reads
            time.sleep(DELAY_BETWEEN_TAGS)
            
    except Exception as e:
        logger.error(f"Connection error for {ip_address}: {str(e)}")
        raise e
    finally:
        if comm:
            try:
                comm.Close()
                logger.debug(f"Connection closed for {ip_address}")
            except Exception as e:
                logger.error(f"Error closing connection to {ip_address}: {str(e)}")
    
    return results