import React, { useEffect, useState } from 'react'
import PalletStatus from './PalletStatus'
import { Tooltip } from '@mui/material'
const LoopConveyorStation = ({ palletStationData }) => {
  function getContrastColor(hex) {
    // Remove '#' if present
    const color = hex.replace('#', '');
    const r = parseInt(color.substr(0, 2), 16);
    const g = parseInt(color.substr(2, 2), 16);
    const b = parseInt(color.substr(4, 2), 16);

    // Calculate brightness using the YIQ formula
    const brightness = (r * 299 + g * 587 + b * 114) / 1000;

    // Return black for light backgrounds, white for dark ones
    return brightness > 128 ? '#000000' : '#FFFFFF';
  }

  const [defaultPalletStationData, setDefaultPalletStationData] = useState([
    // Loop 1 stations
    { station_code: "pallet_station_1", ipaddress: '172.27.0.1', x_axis: 24.5, y_axis: -22, pallet_loop: 1, back: -1.5, diagonal: 1.5 },
    { station_code: "pallet_station_2", ipaddress: '172.27.0.1', x_axis: 27.1, y_axis: -22, pallet_loop: 1, back: -1.5, diagonal: 1.5 },
    { station_code: "pallet_station_3", ipaddress: '172.27.0.1', x_axis: 29.7, y_axis: -22, pallet_loop: 1, back: -1.5, diagonal: 1.5 },
    { station_code: "pallet_station_4", ipaddress: '172.27.0.1', x_axis: 32.3, y_axis: -22, pallet_loop: 1, back: -1.5, diagonal: 1.5 },
    { station_code: "pallet_station_5", ipaddress: '172.27.0.1', x_axis: 34.9, y_axis: -22, pallet_loop: 1, back: -1.5, diagonal: 1.5 },
    { station_code: "pallet_station_6", ipaddress: '172.27.0.1', x_axis: 37.5, y_axis: -22, pallet_loop: 1, back: -1.5, diagonal: 1.5 },
    { station_code: "pallet_station_7", ipaddress: '172.27.0.1', x_axis: 40.1, y_axis: -22, pallet_loop: 1, back: -1.5, diagonal: 1.5 },
    { station_code: "pallet_station_8", ipaddress: '172.27.0.1', x_axis: 42.7, y_axis: -22, pallet_loop: 1, back: -1.5, diagonal: 1.5 },
    { station_code: "pallet_station_9", ipaddress: '172.27.0.1', x_axis: 58.2, y_axis: -22, pallet_loop: 1, back: -1.5, diagonal: 1.5 },
    { station_code: "pallet_station_10", ipaddress: '172.27.0.1', x_axis: 60.8, y_axis: -22, pallet_loop: 1, back: -1.5, diagonal: 1.5 },
    { station_code: "pallet_station_11", ipaddress: '172.27.0.1', x_axis: 63.4, y_axis: -22, pallet_loop: 1, back: -1.5, diagonal: 1.5 },
    { station_code: "pallet_station_12", ipaddress: '172.27.0.1', x_axis: 66, y_axis: -22, pallet_loop: 1, back: -1.5, diagonal: 1.5 },
    { station_code: "pallet_station_13", ipaddress: '172.27.0.1', x_axis: 68.6, y_axis: -22, pallet_loop: 1, back: -1.5, diagonal: 1.5 },
    { station_code: "pallet_station_14", ipaddress: '172.27.0.1', x_axis: 71.2, y_axis: -22, pallet_loop: 1, back: -1.5, diagonal: 1.5 },
    { station_code: "pallet_station_15", ipaddress: '172.27.0.1', x_axis: 73.8, y_axis: -22, pallet_loop: 1, back: -1.5, diagonal: 1.5 },
    { station_code: "pallet_station_16", ipaddress: '172.27.0.1', x_axis: 76.4, y_axis: -22, pallet_loop: 1, back: -1.5, diagonal: 1.5 },

    // Loop 2 stations
    { station_code: "pallet_station_1", ipaddress: '172.27.0.66', x_axis: 24.5, y_axis: -14, pallet_loop: 2, back: 1.5, diagonal: -1.5 },
    { station_code: "pallet_station_2", ipaddress: '172.27.0.66', x_axis: 27.1, y_axis: -14, pallet_loop: 2, back: 1.5, diagonal: -1.5 },
    { station_code: "pallet_station_3", ipaddress: '172.27.0.66', x_axis: 29.7, y_axis: -14, pallet_loop: 2, back: 1.5, diagonal: -1.5 },
    { station_code: "pallet_station_4", ipaddress: '172.27.0.66', x_axis: 32.3, y_axis: -14, pallet_loop: 2, back: 1.5, diagonal: -1.5 },
    { station_code: "pallet_station_5", ipaddress: '172.27.0.66', x_axis: 34.9, y_axis: -14, pallet_loop: 2, back: 1.5, diagonal: -1.5 },
    { station_code: "pallet_station_6", ipaddress: '172.27.0.66', x_axis: 37.5, y_axis: -14, pallet_loop: 2, back: 1.5, diagonal: -1.5 },
    { station_code: "pallet_station_7", ipaddress: '172.27.0.66', x_axis: 40.1, y_axis: -14, pallet_loop: 2, back: 1.5, diagonal: -1.5 },
    { station_code: "pallet_station_8", ipaddress: '172.27.0.66', x_axis: 42.7, y_axis: -14, pallet_loop: 2, back: 1.5, diagonal: -1.5 },
    { station_code: "pallet_station_9", ipaddress: '172.27.0.66', x_axis: 58.2, y_axis: -14, pallet_loop: 2, back: 1.5, diagonal: -1.5 },
    { station_code: "pallet_station_10", ipaddress: '172.27.0.66', x_axis: 60.8, y_axis: -14, pallet_loop: 2, back: 1.5, diagonal: -1.5 },
    { station_code: "pallet_station_11", ipaddress: '172.27.0.66', x_axis: 63.4, y_axis: -14, pallet_loop: 2, back: 1.5, diagonal: -1.5 },
    { station_code: "pallet_station_12", ipaddress: '172.27.0.66', x_axis: 66, y_axis: -14, pallet_loop: 2, back: 1.5, diagonal: -1.5 },
    { station_code: "pallet_station_13", ipaddress: '172.27.0.66', x_axis: 68.6, y_axis: -14, pallet_loop: 2, back: 1.5, diagonal: -1.5 },
    { station_code: "pallet_station_14", ipaddress: '172.27.0.66', x_axis: 71.2, y_axis: -14, pallet_loop: 2, back: 1.5, diagonal: -1.5 },
    { station_code: "pallet_station_15", ipaddress: '172.27.0.66', x_axis: 73.8, y_axis: -14, pallet_loop: 2, back: 1.5, diagonal: -1.5 },
    { station_code: "pallet_station_16", ipaddress: '172.27.0.66', x_axis: 76.4, y_axis: -14, pallet_loop: 2, back: 1.5, diagonal: -1.5 },

    // Loop 3 stations
    { station_code: "pallet_station_1", ipaddress: '172.27.0.131', x_axis: 26.4, y_axis: -5, pallet_loop: 3, back: 1.5, diagonal: -1.5 },
    { station_code: "pallet_station_2", ipaddress: '172.27.0.131', x_axis: 29, y_axis: -5, pallet_loop: 3, back: 1.5, diagonal: -1.5 },
    { station_code: "pallet_station_3", ipaddress: '172.27.0.131', x_axis: 31.6, y_axis: -5, pallet_loop: 3, back: 1.5, diagonal: -1.5 },
    { station_code: "pallet_station_4", ipaddress: '172.27.0.131', x_axis: 34.2, y_axis: -5, pallet_loop: 3, back: 1.5, diagonal: -1.5 },
    { station_code: "pallet_station_5", ipaddress: '172.27.0.131', x_axis: 36.8, y_axis: -5, pallet_loop: 3, back: 1.5, diagonal: -1.5 },
    { station_code: "pallet_station_6", ipaddress: '172.27.0.131', x_axis: 47.8, y_axis: -5, pallet_loop: 3, back: 1.5, diagonal: -1.5 },
    { station_code: "pallet_station_7", ipaddress: '172.27.0.131', x_axis: 50.4, y_axis: -5, pallet_loop: 3, back: 1.5, diagonal: -1.5 },
    { station_code: "pallet_station_8", ipaddress: '172.27.0.131', x_axis: 53, y_axis: -5, pallet_loop: 3, back: 1.5, diagonal: -1.5 },
    { station_code: "pallet_station_9", ipaddress: '172.27.0.131', x_axis: 55.6, y_axis: -5, pallet_loop: 3, back: 1.5, diagonal: -1.5 },
    { station_code: "pallet_station_10", ipaddress: '172.27.0.131', x_axis: 58.2, y_axis: -5, pallet_loop: 3, back: 1.5, diagonal: -1.5 }
  ])

  const [mergedStationData, setMergedStationData] = useState(defaultPalletStationData)

  useEffect(() => {
    if (palletStationData && Array.isArray(palletStationData) && palletStationData.length > 0) {
      const mergedData = defaultPalletStationData.map(defaultStation => {
        // Find matching station in palletStationData
        const matchingStation = palletStationData.find(liveStation =>
          liveStation.station_code === defaultStation.station_code
          && liveStation.ipaddress === defaultStation.ipaddress
        );

        // If found, merge the data while preserving default position values
        if (matchingStation) {
          return {
            ...defaultStation, // Keep default position data
            ...matchingStation, // Override with live data
            // Ensure these specific fields are taken from live data if available
            station_status: matchingStation.station_status,
            station_status_description: matchingStation.station_status_description,
            alarm_number: matchingStation.alarm_number,
            alarm_message: matchingStation.alarm_message
          };
        }

        // If no match found, return the default station
        return defaultStation;
      });
      setMergedStationData(mergedData);
    }
  }, [palletStationData]);

  return (
    <>
      <div className='absolute w-[100vw] text-black'>
        {mergedStationData.map((station, index) => {
          const isIP1 = station.ipaddress === "172.27.0.1";
          const isIP66 = station.ipaddress === "172.27.0.66";
          const isIP131 = station.ipaddress === "172.27.0.131";
          const isSpecialStation = ["pallet_station_1", "pallet_station_16", "pallet_station_8", "pallet_station_9"].includes(station.station_code);
          const isSpecialStation56 = ["pallet_station_5", "pallet_station_6"].includes(station.station_code);

          return (
            <React.Fragment key={index}>
              {/* PalletStatus component */}
              <PalletStatus
                offset={
                  station.alarm_message?.includes("back")
                    ? station.back
                    : station.alarm_message?.includes("diagonal")
                      ? station.diagonal
                      : null
                }
                x_axis={station.x_axis}
                y_axis={station.y_axis}
                station_code={station.station_code}
                alarm_number={
                  station.alarm_message?.includes("back") || station.alarm_message?.includes("diagonal")
                    ? station.alarm_message?.charAt(4) === "-"
                      ? station.alarm_message.split("-")[0]
                      : station.alarm_status
                    : station.alarm_message?.charAt(4) === "-"
                      ? station.alarm_message.split("-")[0]
                      : station.alarm_status
                }
                alarm_message={station.alarm_message}
              />

              {/* Station status 30/40 with cone count */}
              {(station.station_status === 30 || station.station_status === 40) && station.current_cone_count > 0 && (
                <img
                  src="/assert/pallet1.png"
                  alt=""
                  className={station.station_status === 30 ? 'alarm_blink' : ''}
                  style={{
                    zIndex: 10,
                    position: 'absolute',
                    width: '2.7vw',
                    transform: `translate(${station.x_axis}vw, ${station.y_axis + (isIP1 ? station.back : station.back - .5)}vw)`
                  }}
                />
              )}

              {/* Station status 50 */}
              {station.station_status === 50 && (
                <img
                  src="/assert/pallet1.png"
                  alt=""
                  style={{
                    zIndex: 10,
                    position: 'absolute',
                    width: '2.7vw',
                    transform: `translate(${station.x_axis}vw, ${station.y_axis + (isIP1 ? station.back : station.back - .5)}vw)`
                  }}
                />
              )}

              {/* Front process status for IP1 or IP66 */}
              {(isIP1 || isIP66) && station.front_process_status == 1000 && (
                <img
                  src={`/assert/${isSpecialStation ? "pallet4" : "pallet1"}.png`}
                  alt=""
                  style={{
                    zIndex: 10,
                    position: 'absolute',
                    width: '2.7vw',
                    transform: `translate(${station.x_axis}vw, ${station.y_axis + (isIP1 ? station.diagonal - .5 : station.diagonal)}vw)`
                  }}
                />
              )}

              {/* Back process status for IP131 */}
              {isIP131 && station.back_process_status == 100 && (
                <img
                  src={`/assert/${station.station_code === "pallet_station_5" ? "pallet3" : station.station_code === "pallet_station_6" ? "pallet2" : "pallet1"}.png`}
                  alt=""
                  style={{
                    zIndex: 10,
                    position: 'absolute',
                    width: '2.7vw',
                    transform: `translate(${station.x_axis}vw, ${station.y_axis + station.back - .5}vw)`
                  }}
                />
              )}

              {/* Front process status for IP131 */}
              {isIP131 && station.front_process_status == 1000 && (
                <img
                  src={`/assert/${isSpecialStation56 ? "pallet4" : "pallet1"}.png`}
                  alt=""
                  style={{
                    zIndex: 10,
                    position: 'absolute',
                    width: '2.7vw',
                    transform: `translate(${station.x_axis}vw, ${station.y_axis + station.diagonal}vw)`
                  }}
                />
              )}

              {/* Back process status for IP1 or IP66 */}
              {(isIP1 || isIP66) && station.back_process_status == 100 && (
                <img
                  src={`/assert/${station.station_code === "pallet_station_1" || station.station_code === "pallet_station_16" ? "pallet3" :
                    station.station_code === "pallet_station_8" || station.station_code === "pallet_station_9" ? "pallet2" : "pallet1"
                    }.png`}
                  alt=""
                  style={{
                    zIndex: 10,
                    position: 'absolute',
                    width: '2.7vw',
                    transform: `translate(${station.x_axis}vw, ${station.y_axis + (isIP1 ? station.back : station.back - .5)}vw)`
                  }}
                />
              )}



              {/* PC number display */}
              {station.pc_no && (
                <div
                  style={{
                    color: 'black',
                    zIndex: 20,
                    fontSize: '1vw',
                    textAlign: 'center',
                    fontFamily: '"BBH Sans Hegarty", sans-serif',
                    fontWeight: 400,
                    fontStyle: 'normal',
                    position: 'absolute',
                    transform: `translate(${isIP131 ?station.x_axis-1 :station.x_axis}vw, ${station.y_axis + (
                      isIP1 ? station.diagonal - 1 :
                        isIP131 ? station.diagonal + 2 :
                          station.diagonal + 1
                    )}vw) rotate(90deg)`,
                    WebkitTextStroke: '.05vw white',
                    textStroke: '.01vw white',
                  }}
                >
                  <Tooltip title={`PC-${station.pc_no}`}>
                    <span style={{ cursor: 'pointer' }}>PC-{station.pc_no}</span>
                  </Tooltip>
                </div>

              )}
            </React.Fragment>
          );
        })}
      </div>
    </>
  )
}

export default LoopConveyorStation