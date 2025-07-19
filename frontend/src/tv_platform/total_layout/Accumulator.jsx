import React from 'react';
import Tooltip from '@mui/material/Tooltip'; // Assuming you're using Material-UI for Tooltip

const Accumulator = ({ accumulator, rgvInitialized }) => {
  const accumu = {};
  accumulator?.forEach((accumulator_detail) => {
  if (!accumu[accumulator_detail.loop_no]) {
    accumu[accumulator_detail.loop_no] = {};
  }
  accumu[accumulator_detail.loop_no][accumulator_detail.accumulator_name] = accumulator_detail;
});
  // Sample position data
  const position_x_y = {
    "1": {
      "accumulator_1": [15.5, -19.8],
      "accumulator_2": [16.6, -21],
      "accumulator_3": [17.8, -19.8],
      "accumulator_4": [18.9, -21],
      "accumulator_5": [20, -19.8],
      "accumulator_6": [21.1, -21],
      "accumulator_7": [22.2, -19.8],
      "accumulator_8": [23.3, -21],
      "accumulator_9": [24.4, -19.8],
      "accumulator_10": [25.5, -21],
      "accumulator_11": [26.6, -19.8],
      "accumulator_12": [27.7, -21],
    },
    "2": {
      "accumulator_1": [15.5, -16.8],
      "accumulator_2": [16.6, -15.6],
      "accumulator_3": [17.8, -16.8],
      "accumulator_4": [18.9, -15.6],
      "accumulator_5": [20, -16.8],
      "accumulator_6": [21.1, -15.6],
      "accumulator_7": [22.2, -16.8],
      "accumulator_8": [23.3, -15.6],
      "accumulator_9": [24.4, -16.8],
      "accumulator_10": [25.5, -15.6],
      "accumulator_11": [26.6, -16.8],
      "accumulator_12": [27.7, -15.6],
    },
    "3": {
      "accumulator_1": [9.6, -7.5],
      "accumulator_2": [10.7, -6.3],
      "accumulator_3": [11.9, -7.5],
      "accumulator_4": [13, -6.3],
      "accumulator_5": [14.1, -7.5],
      "accumulator_6": [15.2, -6.3],
      "accumulator_7": [16.3, -7.5],
      "accumulator_8": [17.4, -6.3],
    },
  };

  return (
    <>
      {Object.entries(accumu).map(([ipaddress, accumulators]) =>
        Object.entries(accumulators).map(([accumulator_name, detail]) => {
          const position = position_x_y[ipaddress]?.[accumulator_name];
          if (detail?.alarm_status !== 0 && position) {
            return (
              <div
                key={`${ipaddress}-${accumulator_name}`}
                className="absolute w-[42vw]"
                style={{
                  transform: `translate(${position[0]}vw, ${position[1]}vw)`,
                }}
              >
                <div
                  className="alarm_blink absolute w-[1.9vw] h-[1.9vw] flex
                    items-center justify-center text-[.9vw] border-2 border-black
                    font-bold z-[20] rounded-full opacity-100 bg-red-500 cursor-pointer"
                  style={{
                    transform: `translate(.5vw, .5vw)`,
                    transition: rgvInitialized ? 'transform 2s' : 'none',
                  }}
                >
                  <Tooltip title={detail?.alarm_message}>
                    <span>
                      {detail.alarm_message.split('-')[0].length<=4
                        ? detail.alarm_message.split('-')[0]
                        : detail.alarm_status}
                    </span>
                  </Tooltip>
                </div>
              </div>
            );
          }
          return null;
        })
      )}
    </>
  );
};

export default Accumulator;
