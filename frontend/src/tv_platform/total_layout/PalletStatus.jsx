import React from 'react'
import { Tooltip } from '@mui/material'
const PalletStatus = ({ x_axis, y_axis, alarm_number = null, station_code, alarm_message = null, offset = null }) => {
  // console.log(x_axis, y_axis, pallet_type, pallet_loop, alarm_number, alarm_message, y_axis_1)
  return (
    <div className='w-full h-full'>

      {alarm_number !== null &&
        <Tooltip title={alarm_message}>
          <div
            className="alarm_blink text-[.9vw] border-2 border-black text-white absolute w-[1.9vw] h-[1.9vw] flex items-center justify-center font-bold z-[-10] rounded-full opacity-100 bg-red-500 cursor-pointer"
            style={{
              transform: `translate(${x_axis + 0.5}vw, ${y_axis+offset}vw)`,
            }}
          >
            {alarm_number}
          </div>
        </Tooltip>}
    </div>
  )
}

export default PalletStatus