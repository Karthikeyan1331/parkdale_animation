import React from 'react'
import { Tooltip } from '@mui/material'
const PalletStatus = ({ x_axis, y_axis, pallet_type, pallet_loop, alarm_number = null, alarm_message = null, y_axis_1 = null }) => {
  console.log(x_axis, y_axis, pallet_type, pallet_loop, alarm_number, alarm_message, y_axis_1)
  return (
    <div className='w-full h-full'>
      {(alarm_number == 30 || alarm_number == 10) && (
        <Tooltip title={alarm_message}>
          <div
            className="alarm_blink absolute w-[3vw] h-[3vw] flex items-center justify-center text-[1vw] font-bold z-[20] rounded-full opacity-100 bg-red-500 cursor-pointer"
            style={{
              transform: `translate(${x_axis + 0.5}vw, ${pallet_loop === 1 ? -19 : pallet_loop === 2 ? -5.5 : 11
                }vw)`,
              transition: 'transform 1s ease-in-out',
            }}
          >
            {alarm_number}
          </div>
        </Tooltip>
      )}
      {(alarm_number == 40 && y_axis_1 !== null) &&
        <>
          <Tooltip title={alarm_message}>
            <img
              src='/assert/pallet1.png'
              className='absolute w-[4.3vw]'
              style={{
                transform: `translate(${x_axis}vw, ${y_axis_1}vw) rotate(90deg)`,
                transition: 'transform 1s ease-in-out',
              }}
              alt="t-car"
            />
            </Tooltip>
            <Tooltip title={alarm_message}>
            <img
              src='/assert/pallet3.png'
              className='absolute w-[4.3vw]'
              style={{
                transform: `translate(${x_axis}vw, ${y_axis}vw) rotate(90deg)`,
                transition: 'transform 1s ease-in-out',
              }}
              alt="t-car"
            />
            </Tooltip>
          
        </>
      }

      {alarm_number == 60 &&
        <Tooltip title={alarm_message}>
          <img
            src='/assert/pallet1.png'
            className='absolute w-[4.3vw]'
            style={{
              transform: `translate(${x_axis}vw, ${y_axis_1}vw) rotate(90deg)`,
              transition: 'transform 1s ease-in-out',
            }}
            alt="t-car"
          />
        </Tooltip>
      }
      {alarm_number == 80 &&
        <Tooltip title={alarm_message}>
          <img
            src='/assert/pallet2.png'
            className='alarm_blink absolute w-[4.3vw]'
            style={{
              transform: `translate(${x_axis}vw, ${y_axis}vw) rotate(90deg)`,
              transition: 'transform 1s ease-in-out',
            }}
            alt="t-car"
          />
        </Tooltip>
      }
      {alarm_number == 70 &&
        <Tooltip title={alarm_message}>
          <img
            src='/assert/pallet3.png'
            className='alarm_blink absolute w-[4.3vw]'
            style={{
              transform: `translate(${x_axis}vw, ${y_axis}vw) rotate(90deg)`,
              transition: 'transform 1s ease-in-out',
            }}
            alt="t-car"
          />
        </Tooltip>
      }
      {alarm_number == 50 &&
        <Tooltip title={alarm_message}>
          <img
            src='/assert/pallet3.png'
            className='absolute w-[4.3vw]'
            style={{
              transform: `translate(${x_axis}vw, ${y_axis}vw) rotate(90deg)`,
              transition: 'transform 1s ease-in-out',
            }}
            alt="t-car"
          />
        </Tooltip>
      }
    </div>
  )
}

export default PalletStatus