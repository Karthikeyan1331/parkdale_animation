from datetime import datetime
import logging
import time
from PLC_Robo_AnimationData import connect_plc_compact_logix_robo
from PLC_RGV_AnimationData import connect_plc_compact_logix_rgv
from logger_data import setup_logging

# Configure main logger
main_logger = setup_logging("log/accum_stacker_ycp_tt", "accum_stacker_ycp_tt")

def main_loop(interval: float = 0.5) -> None:
    """Main loop that runs periodically."""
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