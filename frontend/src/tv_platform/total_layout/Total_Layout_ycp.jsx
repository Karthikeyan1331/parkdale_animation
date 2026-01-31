import React from 'react'
import { Tooltip } from '@mui/material'
const Total_Layout_ycp = ({ stacker1, stacker2, stacker3, rgvInitialized,
    tcarLocation1, tcarLocation3, rgv4, rgv2 }) => {
    const PROCESS_STATUS_MOVING_SOURCE = [40, 50];
    return (
        <div>
            <div className='absolute translate-y-[12vw] translate-x-[-35.2vw] w-[42vw]'>
                <img src='/assert/Screen1/Stacker.png' className='w-[4.25vw] h-full rotate-90 mb-[2vw]' />
                <img src='/assert/Screen1/Stacker.png' className='w-[4.25vw] h-full rotate-90 mb-[2vw]' />
                <img src='/assert/Screen1/Stacker.png' className='w-[4.25vw] h-full rotate-90 mb-[2vw]' />
            </div>
            {stacker1?.alarm_status != 0 && (
                <div className='absolute translate-y-[12vw] translate-x-[-34.5vw] w-[42vw]'>
                    <div
                        className="alarm_blink absolute w-[1.9vw] h-[1.9vw] flex items-center
                         justify-center text-[.9vw] border-2 border-black font-bold z-[20]
                          rounded-full opacity-100 bg-teal-500 cursor-pointer"
                        style={{
                            transform: `translate(.5vw, .5vw)`,
                            transition: rgvInitialized ? 'transform 2s' : 'none',
                        }}
                    >
                        <Tooltip title={stacker1?.alarm_message}>
                            {stacker1?.alarm_message && stacker1?.alarm_message[4] === '-' ? stacker1?.alarm_message?.split('-')[0] : stacker1?.alarm_status}
                        </Tooltip>
                    </div>
                </div>
            )}
            {stacker2?.alarm_status != 0 && (
                <div className='absolute translate-y-[16.5vw] translate-x-[-34.5vw] w-[42vw]'>
                    <div
                        className="alarm_blink absolute w-[1.9vw] h-[1.9vw] flex items-center
                         justify-center text-[.9vw] border-2 border-black font-bold z-[20]
                          rounded-full opacity-100 bg-teal-500 cursor-pointer"
                        style={{
                            transform: `translate(.5vw, .5vw)`,
                            transition: rgvInitialized ? 'transform 2s' : 'none',
                        }}
                    >
                        <Tooltip title={stacker2?.alarm_message}>
                            {stacker2?.alarm_message && stacker2?.alarm_message[4] === '-' ? stacker2?.alarm_message?.split('-')[0] : stacker2?.alarm_status}
                        </Tooltip>
                    </div>
                </div>
            )}
            {stacker3?.alarm_status != 0 && (
                <div className='absolute translate-y-[21vw] translate-x-[-34.5vw] w-[42vw]'>
                    <div
                        className="alarm_blink absolute w-[1.9vw] h-[1.9vw] flex
                         items-center justify-center text-[.9vw] border-2 border-black
                          font-bold z-[20] rounded-full opacity-100 bg-teal-500 cursor-pointer"
                        style={{
                            transform: `translate(.5vw, .5vw)`,
                            transition: rgvInitialized ? 'transform 2s' : 'none',
                        }}
                    >
                        <Tooltip title={stacker3?.alarm_message}>
                            {stacker3?.alarm_message && stacker3?.alarm_message[4] === '-' ? stacker3?.alarm_message?.split('-')[0] : stacker3?.alarm_status}
                        </Tooltip>
                    </div>
                </div>
            )}
            <div className='absolute translate-y-[3vw] translate-x-[-52.2vw] w-[100vw]'>
                <img src='/assert/Screen1/track.png' className='w-[43vw] h-full rotate-90 scale-x-[-1]' />
            </div>

            {rgv2?.alarm_status !== 0 && (

                <div className='absolute translate-y-[-16.2vw] w-[5vw] translate-x-[-31.9vw] z-[12]'>
                    <div
                        className="alarm_blink absolute w-[1.9vw] h-[1.9vw] flex items-center justify-center text-[.9vw] border-2 border-black font-bold z-[20] rounded-full opacity-100 bg-red-500 cursor-pointer"
                        style={{
                            transform: `translate(.5vw, ${tcarLocation1}vw)`,
                            transition: rgvInitialized ? 'transform 2s' : 'none',
                        }}
                    >
                        <Tooltip title={rgv2?.alarm_message}>
                            {rgv2?.alarm_message && rgv2?.alarm_message[4] === '-' ? rgv2?.alarm_message?.split('-')[0] : rgv2?.alarm_status}
                        </Tooltip>
                    </div>
                </div>
            )}
            {(rgv2?.material_no != 0 && rgv2?.pallet_type == 10) && (
                <div className='absolute translate-y-[-17.5vw] w-[5vw] translate-x-[-31.9vw] z-[12]'>
                    <div
                        className="absolute text-[1vw] text-slate-950"
                        style={{

                            WebkitTextStroke: '.05vw white',
                            textStroke: '.01vw white',
                            fontFamily: '"BBH Sans Hegarty", sans-serif',
                            fontWeight: 400,
                            fontStyle: 'normal',
                            transform: `translate(.5vw, ${tcarLocation1}vw)`,
                            transition: rgvInitialized ? 'transform 2s' : 'none',
                        }}
                    >
                        <Tooltip title={`PC-${rgv2?.material_no}`}>
                            PC-{rgv2?.material_no}
                        </Tooltip>
                    </div>
                </div>
            )}

            {rgv4?.alarm_status !== 0 && (

                <div className='absolute translate-y-[-8.5vw] w-[5vw] translate-x-[-29.3vw] z-[12]'>
                    <div
                        className="alarm_blink absolute w-[1.9vw] h-[1.9vw] flex items-center justify-center text-[.9vw] border-2 border-black font-bold z-[20] rounded-full opacity-100 bg-red-500 cursor-pointer"
                        style={{
                            transform: `translate(.5vw, ${tcarLocation3}vw)`,
                            transition: rgvInitialized ? 'transform 2s' : 'none',
                        }}
                    >
                        <Tooltip title={rgv4?.alarm_message}>
                            {rgv4?.alarm_message && rgv4?.alarm_message[4] === '-' ? rgv4?.alarm_message?.split('-')[0] : rgv4?.alarm_status}
                        </Tooltip>
                    </div>
                </div>

            )}
            {(rgv4?.material_no != 0 && rgv4?.pallet_type==10) && (

                <div className='absolute translate-y-[-9.5vw] w-[5vw] translate-x-[-30vw] z-[12]'>
                    <div
                        className="absolute text-[1vw] text-slate-950"
                        style={{
                            WebkitTextStroke: '.05vw white',
                            textStroke: '.01vw white',
                            fontFamily: '"BBH Sans Hegarty", sans-serif',
                            fontWeight: 400,
                            fontStyle: 'normal',
                            transform: `translate(.5vw, ${tcarLocation3}vw)`,
                            transition: rgvInitialized ? 'transform 2s' : 'none',
                        }}
                    >
                        <Tooltip title={`PC-${rgv4?.material_no}`}>
                            PC-{rgv4?.material_no}
                        </Tooltip>
                    </div>
                </div>

            )}
            {rgv2?.rgv_name == "RGV2" && <div className='absolute translate-y-[-16.2vw] w-[5vw] translate-x-[-31.9vw] z-10'>
                <img src='/assert/Screen1/rgv.png'
                    className='w-[2.5vw] h-full'
                    style={{
                        transform: `translate(0vw, ${tcarLocation1}vw) rotate(90deg)`,
                        transition: rgvInitialized ? 'transform 2s' : 'none',
                    }} />

            </div>
            }
            {/* rgv-2 */}
            {!PROCESS_STATUS_MOVING_SOURCE.includes(rgv2?.process_status) && (<>
                {
                    rgv2?.pallet_type == 10 &&
                    <div className='absolute translate-y-[-16.2vw] w-[5vw] translate-x-[-31.9vw] z-10'>
                        <img src='/assert/pallet1.png'
                            className='w-[2.5vw] h-full'
                            style={{
                                transform: `translate(0vw, ${tcarLocation1}vw) rotate(90deg)`,
                                transition: rgvInitialized ? 'transform 2s' : 'none',
                            }} />
                    </div>
                }
                {
                    rgv2?.pallet_type == 20 &&
                    <div className='absolute translate-y-[-16.2vw] w-[5vw] translate-x-[-31.9vw] z-10'>
                        <img src='/assert/pallet4.png'
                            className='w-[2.5vw] h-full'
                            style={{
                                transform: `translate(0vw, ${tcarLocation1}vw) rotate(90deg)`,
                                transition: rgvInitialized ? 'transform 2s' : 'none',
                            }} />
                    </div>
                }
                {
                    rgv2?.pallet_type == 30 &&
                    <div className='absolute translate-y-[-16.2vw] w-[5vw] translate-x-[-31.9vw] z-10'>
                        <img src='/assert/pallet2.png'
                            className='w-[2.5vw] h-full'
                            style={{
                                transform: `translate(0vw, ${tcarLocation1}vw) rotate(90deg)`,
                                transition: rgvInitialized ? 'transform 2s' : 'none',
                            }} />
                    </div>
                }
                {
                    (rgv2?.pallet_type == 40) &&
                    <div className='absolute translate-y-[-16.2vw] w-[5vw] translate-x-[-31.9vw] z-10'>
                        <img src='/assert/pallet3.png'
                            className='w-[2.5vw] h-full'
                            style={{
                                transform: `translate(0vw, ${tcarLocation1}vw) rotate(90deg)`,
                                transition: rgvInitialized ? 'transform 2s' : 'none',
                            }} />
                    </div>
                }
            </>)}
            {
                rgv4?.rgv_name == "RGV4" && <div className='absolute translate-y-[-8.5vw] w-[5vw] translate-x-[-29.3vw] z-10'>
                    <img src='/assert/Screen1/rgv.png' className='w-[2.5vw] h-full'
                        style={{
                            transform: `translate(0vw, ${tcarLocation3}vw) rotate(90deg)`,
                            transition: rgvInitialized ? 'transform 2s' : 'none',
                        }}
                    />
                </div>
            }
            {/* rgv-4 */}
            {!PROCESS_STATUS_MOVING_SOURCE.includes(rgv4?.process_status) && (<>
                {
                    (rgv4?.pallet_type == 10) &&
                    <div className='absolute translate-y-[-8.5vw] w-[5vw] translate-x-[-29.3vw] z-10'>
                        <img src='/assert/pallet1.png' className='w-[2.5vw] h-full'
                            style={{
                                transform: `translate(0vw, ${tcarLocation3}vw) rotate(90deg)`,
                                transition: rgvInitialized ? 'transform 2s' : 'none',
                            }}
                        />
                    </div>
                }
                {
                    (rgv4?.pallet_type == 20) &&
                    <div className='absolute translate-y-[-8.5vw] w-[5vw] translate-x-[-29.3vw] z-10'>
                        <img src='/assert/pallet4.png' className='w-[2.5vw] h-full'
                            style={{
                                transform: `translate(0vw, ${tcarLocation3}vw) rotate(90deg)`,
                                transition: rgvInitialized ? 'transform 2s' : 'none',
                            }}
                        />
                    </div>
                }
                {
                    (rgv4?.pallet_type == 30) &&
                    <div className='absolute translate-y-[-8.5vw] w-[5vw] translate-x-[-29.3vw] z-10'>
                        <img src='/assert/pallet2.png' className='w-[2.5vw] h-full'
                            style={{
                                transform: `translate(0vw, ${tcarLocation3}vw) rotate(90deg)`,
                                transition: rgvInitialized ? 'transform 2s' : 'none',
                            }}
                        />
                    </div>
                }
                {
                    (rgv4?.pallet_type == 40) &&
                    <div className='absolute translate-y-[-8.5vw] w-[5vw] translate-x-[-29.3vw] z-10'>
                        <img src='/assert/pallet3.png' className='w-[2.5vw] h-full'
                            style={{
                                transform: `translate(0vw, ${tcarLocation3}vw) rotate(90deg)`,
                                transition: rgvInitialized ? 'transform 2s' : 'none',
                            }}
                        />
                    </div>
                }
            </>)}
            <div className='absolute translate-y-[-2.5vw] w-[14vw] translate-x-[-35vw]'>
                <img src='/assert/Screen1/sm_track.png' className='w-[14vw] h-full rotate-90 scale-x-[-1]' />
            </div>
            {/* <div className='absolute translate-y-[-11.5vw] w-[35vw] translate-x-[-17.5vw] rotate-90 scale-y-[-1] scale-x-[-1] '>
                <img src='/assert/Screen1/ycp.png' className='w-[35vw] h-[50vw]' />
            </div> */}
            <div className='absolute translate-y-[-9.6vw] w-[30vw] translate-x-[-19.5vw] rotate-90 scale-y-[-1] scale-x-[-1] '>
                <img src='/assert/Screen1/ycp.png' className='w-[30vw] h-[50vw]' />
            </div>
        </div >
    )
}

export default Total_Layout_ycp