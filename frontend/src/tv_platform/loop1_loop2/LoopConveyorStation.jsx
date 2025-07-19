import React, { useEffect, useState } from 'react'
import PalletStatus from './PalletStatus'

const LoopConveyorStation = ({ palletStationDatas }) => {
  const defaultPalletStationData = [
    // Loop 1 stations
    { station_code: "pallet_station_1", x_axis: 6.95, y_axis: -21, pallet_loop: 1,  y_axis_1: -17, },
    { station_code: "pallet_station_2", x_axis: 11.3, y_axis: -21, pallet_loop: 1,  y_axis_1: -17, },
    { station_code: "pallet_station_3", x_axis: 15.65, y_axis: -21, pallet_loop: 1,  y_axis_1: -17, },
    { station_code: "pallet_station_4", x_axis: 20, y_axis: -21, pallet_loop: 1,  y_axis_1: -17, },
    { station_code: "pallet_station_5", x_axis: 24.35, y_axis: -21, pallet_loop: 1,  y_axis_1: -17, },
    { station_code: "pallet_station_6", x_axis: 28.7, y_axis: -21, pallet_loop: 1,  y_axis_1: -17, },
    { station_code: "pallet_station_7", x_axis: 33.05, y_axis: -21, pallet_loop: 1,  y_axis_1: -17, },
    { station_code: "pallet_station_8", x_axis: 37.4, y_axis: -21, pallet_loop: 1,  y_axis_1: -17, },
    { station_code: "pallet_station_9", x_axis: 63.1, y_axis: -21, pallet_loop: 1,  y_axis_1: -17, },
    { station_code: "pallet_station_10", x_axis: 67.45, y_axis: -21, pallet_loop: 1,  y_axis_1: -17, },
    { station_code: "pallet_station_11", x_axis: 71.8, y_axis: -21, pallet_loop: 1,  y_axis_1: -17, },
    { station_code: "pallet_station_12", x_axis: 76.15, y_axis: -21, pallet_loop: 1,  y_axis_1: -17, },
    { station_code: "pallet_station_13", x_axis: 80.5, y_axis: -21, pallet_loop: 1,  y_axis_1: -17, },
    { station_code: "pallet_station_14", x_axis: 84.85, y_axis: -21, pallet_loop: 1,  y_axis_1: -17, },
    { station_code: "pallet_station_15", x_axis: 89.2, y_axis: -21, pallet_loop: 1,  y_axis_1: -17, },
    { station_code: "pallet_station_16", x_axis: 93.55, y_axis: -21, pallet_loop: 1,  y_axis_1: -17, },
    
    // Loop 2 stations
    { station_code: "pallet_station_1", x_axis: 6.95, y_axis: -3.5, pallet_loop: 2, y_axis_1: -7.5, },
    { station_code: "pallet_station_2", x_axis: 11.3, y_axis: -3.5, pallet_loop: 2, y_axis_1: -7.5, },
    { station_code: "pallet_station_3", x_axis: 15.65, y_axis: -3.5, pallet_loop: 2, y_axis_1: -7.5, },
    { station_code: "pallet_station_4", x_axis: 20, y_axis: -3.5, pallet_loop: 2, y_axis_1: -7.5, },
    { station_code: "pallet_station_5", x_axis: 24.35, y_axis: -3.5, pallet_loop: 2, y_axis_1: -7.5, },
    { station_code: "pallet_station_6", x_axis: 28.7, y_axis: -3.5, pallet_loop: 2, y_axis_1: -7.5, },
    { station_code: "pallet_station_7", x_axis: 33.05, y_axis: -3.5, pallet_loop: 2, y_axis_1: -7.5, },
    { station_code: "pallet_station_8", x_axis: 37.4, y_axis: -3.5, pallet_loop: 2,  y_axis_1: -7.5, },
    { station_code: "pallet_station_9", x_axis: 63.1, y_axis: -3.5, pallet_loop: 2, y_axis_1: -7.5, },
    { station_code: "pallet_station_10", x_axis: 67.45, y_axis: -3.5, pallet_loop: 2,  y_axis_1: -7.5, },
    { station_code: "pallet_station_11", x_axis: 71.8, y_axis: -3.5, pallet_loop: 2,  y_axis_1: -7.5, },
    { station_code: "pallet_station_12", x_axis: 76.15, y_axis: -3.5, pallet_loop: 2,  y_axis_1: -7.5, },
    { station_code: "pallet_station_13", x_axis: 80.5, y_axis: -3.5, pallet_loop: 2,  y_axis_1: -7.5, },
    { station_code: "pallet_station_14", x_axis: 84.85, y_axis: -3.5, pallet_loop: 2,  y_axis_1: -7.5, },
    { station_code: "pallet_station_15", x_axis: 89.2, y_axis: -3.5, pallet_loop: 2,  y_axis_1: -7.5, },
    { station_code: "pallet_station_16", x_axis: 93.55, y_axis: -3.5, pallet_loop: 2,  y_axis_1: -7.5, },
    
    // Loop 3 stations
    { station_code: "pallet_station_1", x_axis: 6.45, y_axis: 13, pallet_loop: 3, y_axis_1: 9 },
    { station_code: "pallet_station_2", x_axis: 10.8, y_axis: 13, pallet_loop: 3, y_axis_1: 9 },
    { station_code: "pallet_station_3", x_axis: 15.15, y_axis: 13, pallet_loop: 3, y_axis_1: 9 },
    { station_code: "pallet_station_4", x_axis: 19.5, y_axis: 13, pallet_loop: 3, y_axis_1: 9 },
    { station_code: "pallet_station_5", x_axis: 23.84, y_axis: 13, pallet_loop: 3, y_axis_1: 9 },
    { station_code: "pallet_station_6", x_axis: 42.2, y_axis: 13, pallet_loop: 3, y_axis_1: 9 },
    { station_code: "pallet_station_7", x_axis: 46.55, y_axis: 13, pallet_loop: 3, y_axis_1: 9 },
    { station_code: "pallet_station_8", x_axis: 50.90, y_axis: 13, pallet_loop: 3, y_axis_1: 9 },
    { station_code: "pallet_station_9", x_axis: 55.25, y_axis: 13, pallet_loop: 3, y_axis_1: 9 },
    { station_code: "pallet_station_10", x_axis: 59.6, y_axis: 13, pallet_loop: 3, y_axis_1: 9 }
  ]

  const [mergedStationData, setMergedStationData] = useState(defaultPalletStationData)

  useEffect(() => {
    if (palletStationDatas && Array.isArray(palletStationDatas)) {
      const mergedData = defaultPalletStationData.map(station => {
        // Find matching station data (note: some station codes in default data have typos)
        const match = palletStationDatas.find(
          data => data.station_code === station.station_code && 
                 data.loop_no === station.pallet_loop
        )
        
        if (match) {
          // Merge while preserving x_axis and y_axis from default data
          return {
            ...station, // Keep the default position data
            ...match,   // Override with live data
            station_status: match.station_status,
            station_status_description: match.station_status_description,
            alarm_number: match.alarm_number,
            alarm_message: match.alarm_message
          }
        }
        return station
      })
      setMergedStationData(mergedData)
      console.log('Merged Station Data:', mergedData)
    }
    
  }, [palletStationDatas])

  return (
    <div className='absolute z-[10] w-[100vw] text-black'>
      {mergedStationData.map((station, index) => (
        <PalletStatus
          key={`${station.station_code}-${station.pallet_loop}-${index}`}
          x_axis={station.x_axis}
          y_axis={station.y_axis}
          y_axis_1={station.y_axis_1}
          pallet_loop={station.pallet_loop}
          station_code={station.station_code}
          alarm_number={station.station_status}
          alarm_message={station.station_status_description}
        />
      ))}
    </div>
  )
}

export default LoopConveyorStation