from datetime import datetime
import logging
import time
from PLC_Robo_AnimationData import connect_plc_compact_logix_robo
from PLC_RGV_AnimationData import connect_plc_compact_logix_rgv
from logger_data import setup_logging

main_logger = setup_logging("log/rgv_robo", "main_loop")
# Configure main logger
def main_loop(interval: float = 1.1) -> None:
    """Main loop that checks date and reconfigures logging daily"""
    
    
    main_logger.info("Starting main loop")
    try:
        while True:
                
            try:
                connect_plc_compact_logix_rgv()
                connect_plc_compact_logix_robo()
            except Exception as e:
                main_logger.error(f"Error in loop iteration: {str(e)}", exc_info=True)
            time.sleep(interval)
    except KeyboardInterrupt:
        main_logger.info("Script stopped by user")
    except Exception as e:
        main_logger.error(f"Fatal error in main loop: {str(e)}", exc_info=True)
    finally:
        main_logger.info("Main loop stopped")

if __name__ == "__main__":
    main_loop()