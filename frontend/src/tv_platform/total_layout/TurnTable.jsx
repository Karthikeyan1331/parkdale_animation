import React from 'react'
import { Tooltip } from '@mui/material'

const TurnTable = ({ rgvInitialized, exact_position, turnTable, PROCESS_STATUS_MOVING_SOURCE }) => {
    return (
        <>
            <img src='/assert/turn table.png' className='absolute w-[2.8vw]'
                style={{
                    transform: `${exact_position} rotate(${turnTable?.station_no == 1 ? 0 : turnTable?.station_no == 2 ? 90 : 45}deg)`,
                    transition: rgvInitialized ? 'transform 2s' : 'none',
                }} />
            {turnTable?.alarm_status == null && (
                <div
                    className="alarm_blink absolute w-[1.9vw] h-[1.9vw] flex items-center justify-center text-[.9vw] border-2 border-black font-bold z-[20] rounded-full opacity-100 bg-red-500 cursor-pointer"
                    style={{
                        transform: `${exact_position}`,
                        transition: rgvInitialized ? 'transform 2s' : 'none',
                    }}
                >
                    <Tooltip title={turnTable?.alarm_message}>
                        {turnTable?.alarm_message && turnTable?.alarm_message[4] === '-' ? turnTable?.alarm_message?.split('-')[0] : turnTable?.alarm_status}
                    </Tooltip>
                </div>

            )}
            {!PROCESS_STATUS_MOVING_SOURCE.includes(turnTable?.process_status) && (<>
                {turnTable?.pallet_type == 10 && <img src='/assert/pallet1.png' className='absolute w-[2.8vw]'
                    style={{
                        transform: `${exact_position} rotate(${turnTable?.station_no == 1 ? 0 : turnTable?.station_no == 2 ? 90 : 45}deg)`,
                        transition: rgvInitialized ? 'transform 2s' : 'none',
                    }} />}
                {turnTable?.pallet_type == 20 && <img src='/assert/pallet4.png' className='absolute w-[2.8vw]'
                    style={{
                        transform: `${exact_position} rotate(${turnTable?.station_no == 1 ? 0 : turnTable?.station_no == 2 ? 90 : 45}deg)`,
                        transition: rgvInitialized ? 'transform 2s' : 'none',
                    }} />}
                {turnTable?.pallet_type == 30 && <img src='/assert/pallet2.png' className='absolute w-[2.8vw]'
                    style={{
                        transform: `${exact_position} rotate(${turnTable?.station_no == 1 ? 0 : turnTable?.station_no == 2 ? 90 : 45}deg)`,
                        transition: rgvInitialized ? 'transform 2s' : 'none',
                    }} />}
                {turnTable?.pallet_type == 40 && <img src='/assert/pallet3.png' className='absolute w-[2.8vw]'
                    style={{
                        transform: `${exact_position} rotate(${turnTable?.station_no == 1 ? 0 : turnTable?.station_no == 2 ? 90 : 45}deg)`,
                        transition: rgvInitialized ? 'transform 2s' : 'none',
                    }} />}
            </>)}
        </>
    )
}

export default TurnTable