import React from 'react'
import { Tooltip } from '@mui/material'
const Robot = ({ robotposition, robotdata, rgvInitialized, classData, tranformationdata, PROCESS_STATUS_MOVING_SOURCE }) => {
    // console.log("robotdata", robotposition, robotdata, PROCESS_STATUS_MOVING_SOURCE, robotdata?.robo_name, robotdata?.process_status, robotdata?.pallet_type)
    return (
        <>
            {robotdata?.alarm_status !== 0 && (

                <div className={`${classData} z-[100]`}>
                    <div
                        className="alarm_blink absolute w-[1.9vw] h-[1.9vw] flex items-center justify-center text-[.9vw] border-2 border-black font-bold z-[20] rounded-full opacity-100 bg-red-500 cursor-pointer"
                        style={{
                            transform: `translate(${robotposition}vw, ${tranformationdata !== '' ? '-3vw' : '1vw'})`,
                            transition: rgvInitialized ? 'transform 2s' : 'none',
                        }}
                    >
                        <Tooltip title={robotdata?.alarm_message}>
                            {robotdata?.alarm_message && robotdata?.alarm_message[4] === '-' ? robotdata?.alarm_message?.split('-')[0] : robotdata?.alarm_status}
                        </Tooltip>
                    </div>
                </div>
            )}
            {robotdata?.x_axis_alarms !== 0 && (

                <div className={`${classData} z-[100]`}>
                    <div
                        className="alarm_blink absolute w-[1.9vw] h-[1.9vw] flex items-center justify-center text-[.9vw] border-2 border-black font-bold z-[20] rounded-full opacity-100 bg-blue-500 cursor-pointer"
                        style={{
                            transform: `translate(${robotposition + 3}vw, ${tranformationdata !== '' ? '-3vw' : '1vw'})`,
                            transition: rgvInitialized ? 'transform 2s' : 'none',
                        }}
                    >
                        <Tooltip title={robotdata?.x_axis_alarms_message}>
                            {robotdata?.x_axis_alarms_message && robotdata?.x_axis_alarms_message[4] === '-' ? robotdata?.x_axis_alarms_message?.split('-')[0] : robotdata?.x_axis_alarms}
                        </Tooltip>
                    </div>
                </div>
            )}
            {robotdata?.z_axis_alarms !== 0 && (

                <div className={`${classData} z-[100]`}>
                    <div
                        className="alarm_blink absolute w-[1.9vw] h-[1.9vw] flex items-center justify-center text-[.9vw] border-2 border-black font-bold z-[20] rounded-full opacity-100 bg-orange-500 cursor-pointer"
                        style={{
                            transform: `translate(${robotposition}vw, ${tranformationdata !== '' ? '0vw' : '-2vw'})`,
                            transition: rgvInitialized ? 'transform 2s' : 'none',
                        }}
                    >
                        <Tooltip title={robotdata?.z_axis_alarms_message}>
                            {robotdata?.z_axis_alarms_message && robotdata?.z_axis_alarms_message[4] === '-' ? robotdata?.z_axis_alarms_message?.split('-')[0] : robotdata?.z_axis_alarms}
                        </Tooltip>
                    </div>
                </div>
            )}
            {!PROCESS_STATUS_MOVING_SOURCE.includes(robotdata?.process_status) ? (
                <>
                    {robotdata?.pallet_type == 10 && (
                        <div className={`${classData} z-[15]`}>
                            <img
                                src="/assert/Robot-cone.png"
                                alt="robot.png"
                                className='w-[3vw] h-full'
                                style={{
                                    transform: `translate(${robotposition}vw, 0vw) ${tranformationdata}`,
                                    transition: rgvInitialized ? 'transform 2s' : 'none',
                                }}
                            />
                        </div>
                    )}
                    {robotdata?.pallet_type == 20 && (
                        <div className={`${classData} z-[15]`}>
                            <img
                                src="/assert/Robot-separator.png"
                                alt="robot.png"
                                className='w-[3vw] h-full'
                                style={{
                                    transform: `translate(${robotposition}vw, 0vw) ${tranformationdata}`,
                                    transition: rgvInitialized ? 'transform 2s' : 'none',
                                }}
                            />
                        </div>
                    )}
                    {robotdata?.pallet_type == 30 && (
                        <div className={`${classData} z-[15]`}>
                            <img
                                src="/assert/Robot-pallet_base.png"
                                alt="robot.png"
                                className='w-[3vw] h-full'
                                style={{
                                    transform: `translate(${robotposition}vw, 0vw) ${tranformationdata}`,
                                    transition: rgvInitialized ? 'transform 2s' : 'none',
                                }}
                            />
                        </div>
                    )}
                    {robotdata?.pallet_type == 0 && (
                        <div className={`${classData} z-[15]`}>
                            <img
                                src="/assert/Robot.png"
                                alt="robot.png"
                                className='w-[3vw] h-full'
                                style={{
                                    transform: `translate(${robotposition}vw, 0vw) ${tranformationdata}`,
                                    transition: rgvInitialized ? 'transform 2s' : 'none',
                                }}
                            />
                        </div>
                    )}
                </>
            ) : (
                <div className={`${classData} z-[15]`}>
                    <img
                        src="/assert/Robot.png"
                        alt="robot.png"
                        className='w-[3vw] h-full'
                        style={{
                            transform: `translate(${robotposition}vw, 0vw) ${tranformationdata}`,
                            transition: rgvInitialized ? 'transform 2s' : 'none',
                        }}
                    />
                </div>
            )}
        </>
    )
}

export default Robot