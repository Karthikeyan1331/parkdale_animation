from datetime import datetime
import logging
import time
from PLC_Accum_AnimationData import connect_plc_compact_logix_accum
from PLC_TT_AnimationData import connect_plc_compact_logix_tt
from PLC_Stacker_AnimationData import connect_plc_compact_logix_stacker
from PLC_YCP_AnimationData import connect_plc_compact_logix_ycp
from logger_data import setup_logging

# Configure main logger
main_logger = setup_logging("log/accum_stacker_ycp_tt", "accum_stacker_ycp_tt")

def main_loop(interval: float = 2.0) -> None:
    """Main loop that runs periodically."""
    main_logger.info("Starting main loop")
    try:
        while True:
            try:
                connect_plc_compact_logix_accum()
                connect_plc_compact_logix_tt()
                connect_plc_compact_logix_stacker()
                connect_plc_compact_logix_ycp()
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