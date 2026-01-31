import React, { useState, useEffect, useMemo } from 'react';
import Total_Layout_ycp from './Total_Layout_ycp';
import axios from 'axios';
import { API_URL } from "../../Comman";
import { io } from 'socket.io-client';
import {
    fetchData, fetchpalletStationData,
    fetchLiveAlarmData, fetchRobotData,
    fetchTurnTableData, fetchStackerData,
    fetchAccumulatorData, fetchYCPData
} from '../TvApi';
import ConnectionCode from '../../Components/ConnectionCode';
import TotalLayoutMarking from './TotalLayoutMarking';
import LoopConveyorStation from './LoopConveyorStation';
import { Tooltip } from '@mui/material';
import Robot from './Robot';
import TurnTable from './TurnTable';
import Accumulator from './Accumulator';
import YCP from './YCP';
import Design_page from './Design_page';
const Total_layout = ({ onAcknowledge }) => {
    const [tcarLocation, setTcarLocation] = useState(0);
    const [tcarLocation1, setTcarLocation1] = useState(0);
    const [tcarLocation2, setTcarLocation2] = useState(0);
    const [tcarLocation3, setTcarLocation3] = useState(0);
    const [robotData, setRobotData] = useState([]);
    const [stackerData, setStackerData] = useState([]);
    const [accumulatorData, setAccumulatorData] = useState([]);
    const [ycpData, setYCPData] = useState([]);
    const [robotLocation1, setRobotLocation1] = useState(0);
    const [robotLocation2, setRobotLocation2] = useState(0);
    const [robotLocation3, setRobotLocation3] = useState(0);
    const [turnTableData, setTurnTableData] = useState(null);
    const [robo1, setRobo1] = useState({})
    const [robo2, setRobo2] = useState({})
    const [robo3, setRobo3] = useState({})
    const [socketData, setSocketData] = useState(null);
    const [rgvInitialized, setRgvInitialized] = useState(false);
    const [alarmData, setAlarmData] = useState([]);
    const [connectionStatus, setConnectionStatus] = useState('disconnected');
    const [rgv1, setRGV1] = useState({})
    const [rgv3, setRGV3] = useState({})
    const [rgv2, setRGV2] = useState({})
    const [rgv4, setRGV4] = useState({})
    const [tt1, setTT1] = useState({})
    const [tt2, setTT2] = useState({})
    const [stacker1, setStacker1] = useState({})
    const [stacker2, setStacker2] = useState({})
    const [stacker3, setStacker3] = useState({})
    const [error, setError] = useState(null);
    const [palletStationData, setPalletStationData] = useState([]);
    const PROCESS_STATUS_MOVING_SOURCE = [40, 50];
    const PROCESS_STATUS_VALUES = [20, 50, 60, 70, 90, 100, 110, 130, 140];
    useEffect(() => {

        if (alarmData && alarmData.length > 0) {
            const timer = setTimeout(() => {
                if (onAcknowledge) {
                    onAcknowledge();
                }
            }, 15000);

            return () => clearTimeout(timer);
        }

        // Optional: if alarmData is missing, cancel any existing timer (if this component re-renders)
        return undefined;
    }, [alarmData, onAcknowledge]);
    useEffect(() => {
        // Your existing position calculation logic

        // After all positions are set
        if (tcarLocation !== 0 && tcarLocation1 !== 0 && tcarLocation2 !== 0 && tcarLocation3 !== 0) {
            const timer = setTimeout(() => {
                setRgvInitialized(true);
            }, 500); // 10 second delay
            return () => clearTimeout(timer);
        }
    }, [rgv1, rgv2, rgv3, rgv4]);
    useEffect(() => {
        const socketUrl = new URL(API_URL);
        socketUrl.pathname = ''; // Remove any API paths
        const wsUrl = socketUrl.toString().replace(/^http/, 'ws');
        fetchData()
        fetchpalletStationData()
        fetchLiveAlarmData()
        fetchRobotData()
        fetchTurnTableData()
        fetchStackerData()
        fetchAccumulatorData()
        fetchYCPData()
        console.log('Connecting to WebSocket at:', wsUrl);
        const newSocket = io(wsUrl, {
            transports: ['websocket'],
            reconnection: true,
            reconnectionAttempts: Infinity,
            reconnectionDelay: 1000,
            reconnectionDelayMax: 5000,
        });

        newSocket.on('connection_response', (data) => {
            console.log('Successfully connected to WebSocket server', data);
            setConnectionStatus('connected');
            setError(null);
        });

        newSocket.on('disconnect', (reason) => {
            console.log('Disconnected from WebSocket server. Reason:', reason);
            setConnectionStatus('disconnected');
        });

        newSocket.on('connect_error', (error) => {
            console.error('Connection error:', error);
            setConnectionStatus('connection_error');
            setError(error.message || 'Connection error');
        });

        newSocket.on('pallet_station_live_data_update', (data) => {
            setPalletStationData(data.data);
        });

        newSocket.on('pallet_station_error', (error) => {
            console.error('Received error from server:', error);
            setError(error.error || 'Server error');
        });
        // Data events
        newSocket.on('rgv_live_data_update', (data) => {
            setSocketData(data.data); // Assuming data comes as { data: [...] }
        });

        newSocket.on('rgv_live_error', (error) => {
            console.error('Received error from server:', error);
            setError(error.error || 'Server error');
        });

        newSocket.on('robo_live_data_update', (data) => {
            setRobotData(data.data); // Assuming data comes as { data: [...] }
        });

        newSocket.on('robo_live_error', (error) => {
            console.error('Received error from server:', error);
            setError(error.error || 'Server error');
        });

        newSocket.on('live_alarm_update', (data) => {
            setAlarmData(data.data);
            setError(null);
        });

        newSocket.on('live_alarm_error', (error) => {
            console.error('Received error from server:', error);
            setError(error.error || 'Server error');
        });

        newSocket.on('turntable_live_data_update', (data) => {
            setTurnTableData(data.data); // Assuming data comes as { data: [...] }
        });

        newSocket.on('turntable_live_error', (error) => {
            console.error('Received error from server:', error);
            setError(error.error || 'Server error');
        });

        newSocket.on('stacker_live_data_update', (data) => {
            setStackerData(data.data); // Assuming data comes as { data: [...] }
        });

        newSocket.on('stacker_error', (error) => {
            console.error('Received error from server:', error);
            setError(error.error || 'Server error');
        });

        newSocket.on('accumulator_live_data_update', (data) => {
            setAccumulatorData(data.data); // Assuming data comes as { data: [...] }
        });

        newSocket.on('accumulator_error', (error) => {
            console.error('Received error from server:', error);
            setError(error.error || 'Server error');
        });

        newSocket.on('ycp_live_data_update', (data) => {
            setYCPData(data.data); // Assuming data comes as { data: [...] }
        });

        newSocket.on('ycp_error', (error) => {
            console.error('Received error from server:', error);
            setError(error.error || 'Server error');
        });
        // Cleanup function
        return () => {
            console.log('Cleaning up socket connection');
            newSocket.off('connection_response');
            newSocket.off('connect');
            newSocket.off('disconnect');
            newSocket.off('connect_error');
            newSocket.off('rgv_live_data_update');
            newSocket.off('rgv_live_error');
            newSocket.off('robo_live_data_update');
            newSocket.off('robo_live_error');
            newSocket.off('pallet_station_live_data_update');
            newSocket.off('pallet_station_error');
            newSocket.off('live_alarm_update');
            newSocket.off('live_alarm_error');
            newSocket.off('turntable_live_data_update');
            newSocket.off('turntable_live_error');
            newSocket.off('stacker_live_data_update');
            newSocket.off('stacker_error');
            newSocket.off('accumulator_live_data_update');
            newSocket.off('accumulator_error');
            newSocket.off('ycp_live_data_update');
            newSocket.off('ycp_error');
            newSocket.disconnect();
        };
    }, []);
    useEffect(() => {
        // Define process status constants (numbers as numbers, strings as strings)
        const calculateDistance = (rgv, maxMultiplier, shouldReverse = false) => {
            if (!rgv) return null;

            let actualDistance = rgv.rgv_actual_distance;

            // Check if process_status is in our array (using Set for better performance)
            if (PROCESS_STATUS_VALUES.includes(rgv.process_status)) {
                // Handle station_ref logic
                if (rgv.station_ref !== null && rgv.station_ref !== undefined) {
                    // Special case for RGV3 referencing RGV4
                    if (rgv.station_ref.split && rgv.station_ref.split('-')[1] === 'RGV4' && rgv4) {
                        actualDistance = rgv4.station_ref || rgv4.rgv_actual_distance;
                    } else {
                        actualDistance = rgv.station_ref;
                    }
                }
            }

            // Calculate position with safety checks
            const maxDistance = rgv.rgv_max_distance || 1; // Avoid division by zero
            return shouldReverse
                ? maxMultiplier * (1 - (actualDistance / maxDistance))
                : (maxMultiplier * (actualDistance / maxDistance));
        };

        // Process each RGV with proper null checks
        if (rgv1) {
            const position = calculateDistance(rgv1, 57, true);

            setTcarLocation(position);
        }

        if (rgv2) {
            const position = calculateDistance(rgv2, 38.1);
            setTcarLocation1(position);
        }

        if (rgv3) {
            const position = calculateDistance(rgv3, 36.6, true);
            setTcarLocation2(position);
        }

        if (rgv4) {
            // Special handling for minimum distance of 30
            const actualDistance = Math.max(rgv4.rgv_actual_distance, 30);
            const modifiedRgv4 = { ...rgv4, rgv_actual_distance: actualDistance };
            const position = calculateDistance(modifiedRgv4, 10.5);
            setTcarLocation3(position);
        }

    }, [rgv1, rgv2, rgv3, rgv4]);

    useEffect(() => {
        const calculateDistance = (robo, maxMultiplier, shouldReverse = false) => {
            if (!robo) return null;

            let actualDistance = robo.robo_actual_distance;

            // Check if process_status is in our array (using Set for better performance)
            if (PROCESS_STATUS_VALUES.includes(robo.process_status)) {
                // Handle station_ref logic
                if (robo.station_ref !== null && robo.station_ref !== undefined) {
                    actualDistance = robo.station_ref;
                }
            }

            // Calculate position with safety checks
            const maxDistance = robo.robo_max_distance || 1; // Avoid division by zero
            return shouldReverse
                ? maxMultiplier * (1 - (actualDistance / maxDistance))
                : (maxMultiplier * (actualDistance / maxDistance));
        };
        if (robo1 !== NaN) {
            const position = calculateDistance(robo1, 51);
            setRobotLocation1(position);
        }
        if (robo2 !== NaN) {
            const position = calculateDistance(robo2, 51);
            setRobotLocation2(position);
        }
        if (robo3 !== NaN) {
            const position = calculateDistance(robo3, 32);
            setRobotLocation3(position);
        }
    }, [robo1, robo2, robo3])

    useEffect(() => {
        if (!socketData) return;
        setRGV1(socketData.find(anim => anim.rgv_name === "RGV1"));
        setRGV2(socketData.find(anim => anim.rgv_name === "RGV2"));
        setRGV3(socketData.find(anim => anim.rgv_name === "RGV3"));
        setRGV4(socketData.find(anim => anim.rgv_name === "RGV4"));
    }, [socketData]);
    useEffect(() => {
        if (!robotData) return;
        setRobo1(robotData.find(anim => anim.robo_name === "Robo1"));
        setRobo2(robotData.find(anim => anim.robo_name === "Robo2"));
        setRobo3(robotData.find(anim => anim.robo_name === "Robo3"));
    }, [robotData])
    useEffect(() => {
        if (!turnTableData) return;
        setTT1(turnTableData?.find(anim => anim.tt_name === "tt1"));
        setTT2(turnTableData?.find(anim => anim.tt_name === "tt2"));
    }, [turnTableData]);
    useEffect(() => {
        if (!stackerData) return;
        setStacker1(stackerData.find(anim => anim.stacker_name === "stacker_1"));
        setStacker2(stackerData.find(anim => anim.stacker_name === "stacker_2"));
        setStacker3(stackerData.find(anim => anim.stacker_name === "stacker_3"));
    }, [stackerData]);
    return (
        <div className="App overflow-hidden">
            <div className='App-header relative'>
                {/* <LoopConveyorStation palletStationDatas={palletStationData} /> */}
                <div className='absolute translate-y-[-24.6vw] w-[54vw] translate-x-[1.6vw] '>
                    <img src='/assert/track.png' className='w-[54vw] h-full rotate-180 scale-x-[-1]' />
                </div>
                <Robot robotposition={robotLocation1} robotdata={robo1} rgvInitialized={rgvInitialized}
                    classData={'absolute translate-y-[-22.8vw] translate-x-[1vw] w-[52vw]'}
                    tranformationdata={'scale(-1, 1) rotate(180deg)'} PROCESS_STATUS_VALUES={PROCESS_STATUS_VALUES}
                    PROCESS_STATUS_MOVING_SOURCE={PROCESS_STATUS_MOVING_SOURCE} />
                {rgv1?.alarm_status !== 0 && (
                    <div className='absolute translate-y-[-10vw] translate-x-[1vw]  w-[60vw] z-[22]'>
                        <div
                            className="alarm_blink absolute w-[1.9vw] h-[1.9vw] flex items-center justify-center text-[.9vw] border-2 border-black font-bold z-[20] rounded-full opacity-100 bg-red-500 cursor-pointer"
                            style={{
                                transform: `translate(${Math.max(tcarLocation, .5)}vw, -7.7vw)`,
                                transition: rgvInitialized ? 'transform 2s' : 'none',
                            }}
                        >
                            <Tooltip title={rgv1?.alarm_message}>
                                {rgv1?.alarm_message && rgv1?.alarm_message[4] === '-' ? rgv1?.alarm_message?.split('-')[0] : rgv1?.alarm_status}
                            </Tooltip>
                        </div>
                    </div>
                )}
                {(rgv1?.material_no != 0 && rgv1?.pallet_type == 10) && (
                    <div className='absolute translate-y-[-11vw] translate-x-[1vw]  w-[60vw] z-[22]'>
                        <div
                            className="absolute text-[1vw] text-slate-950"
                            style={{

                                WebkitTextStroke: '.05vw white',
                                textStroke: '.01vw white',
                                fontFamily: '"BBH Sans Hegarty", sans-serif',
                                fontWeight: 400,
                                fontStyle: 'normal',
                                transform: `translate(${Math.max(tcarLocation, .5)}vw, -7.7vw)`,
                                transition: rgvInitialized ? 'transform 2s' : 'none',
                            }}
                        >
                            <Tooltip title={`PC-${rgv1?.material_no}`}>
                                PC-{rgv1?.material_no}
                            </Tooltip>
                        </div>
                    </div>
                )}
                <div className='absolute translate-y-[-17vw] translate-x-[.5vw]  w-[60vw]'>
                    <div>
                        <img src="/assert/l1l2.png" alt="" className='w-[60vw] h-full' />
                    </div>
                    {rgv1?.rgv_name == "RGV1" && <img
                        src='/assert/t-car.png'
                        className='absolute w-[2.5vw]'
                        style={{
                            transform: `translate(${Math.max(tcarLocation, .5)}vw, -7.7vw) rotate(90deg)`,
                            transition: rgvInitialized ? 'transform 2s' : 'none',
                        }}
                    />}
                    {!PROCESS_STATUS_MOVING_SOURCE.includes(rgv1?.process_status) && (<>
                        {rgv1?.pallet_type == 10 && <img
                            src='/assert/pallet1.png'
                            className='absolute w-[2.5vw]'
                            style={{
                                transform: `translate(${Math.max(tcarLocation, .5)}vw, -7.7vw) rotate(90deg)`,
                                transition: rgvInitialized ? 'transform 2s' : 'none',
                            }}
                        />}
                        {rgv1?.pallet_type == 20 && <img
                            src='/assert/pallet4.png'
                            className='absolute w-[2.5vw]'
                            style={{
                                transform: `translate(${Math.max(tcarLocation, .5)}vw, -7.7vw) rotate(90deg)`,
                                transition: rgvInitialized ? 'transform 2s' : 'none',
                            }}
                        />}
                        {rgv1?.pallet_type == 30 && <img
                            src='/assert/pallet2.png'
                            className='absolute w-[2.5vw]'
                            style={{
                                transform: `translate(${Math.max(tcarLocation, .5)}vw, -7.7vw) rotate(90deg)`,
                                transition: rgvInitialized ? 'transform 2s' : 'none',
                            }}
                        />}
                        {(rgv1?.pallet_type == 40) && <img
                            src='/assert/pallet3.png'
                            className='absolute w-[2.5vw]'
                            style={{
                                transform: `translate(${Math.max(tcarLocation, .5)}vw, -7.7vw) rotate(90deg)`,
                                transition: rgvInitialized ? 'transform 2s' : 'none',
                            }}
                        />}
                    </>)}
                    <TurnTable rgvInitialized={rgvInitialized} exact_position={`translate(.5vw, -5vw)`} turnTable={tt1} PROCESS_STATUS_MOVING_SOURCE={PROCESS_STATUS_MOVING_SOURCE} />
                    <div>
                        {/* {palletData.length > 0 && palletData.map((cur, key) => {
                            if (cur.machine.split(",")[1] !== 's3') {
                                return (<img src='/assert/pallet.png' className='absolute w-[3.4vw]'
                                    style={{
                                        transform: `translate(2vw, 2vw) rotate(0deg)`,
                                        transition: rgvInitialized ? 'transform 2s' : 'none',
                                    }}
                                />)
                            }
                        })} */}

                    </div>


                </div>
                <div className='absolute translate-y-[-9.6vw] w-[54vw] translate-x-[1.5vw] '>
                    <img src='/assert/track.png' className='w-[54vw] h-full' />
                </div>
                <Robot robotposition={robotLocation2} robotdata={robo2} rgvInitialized={rgvInitialized}
                    classData={'absolute translate-y-[-11.5vw]  translate-x-[1vw] w-[52vw]'}
                    tranformationdata={''} PROCESS_STATUS_VALUES={PROCESS_STATUS_VALUES}
                    PROCESS_STATUS_MOVING_SOURCE={PROCESS_STATUS_MOVING_SOURCE} />
                {rgv3?.alarm_status !== 0 && (

                    <div className='absolute translate-y-[-1vw] translate-x-[3vw] w-[60vw] z-[22]'>
                        <div
                            className="alarm_blink absolute w-[1.9vw] h-[1.9vw] flex items-center justify-center text-[.9vw] border-2 border-black font-bold z-[20] rounded-full opacity-100 bg-red-500 cursor-pointer"
                            style={{
                                transform: `translate(${Math.max(tcarLocation2, .5)}vw, -7.8vw)`,
                                transition: rgvInitialized ? 'transform 2s' : 'none',
                            }}
                        >
                            <Tooltip title={rgv3?.alarm_message}>
                                {rgv3?.alarm_message && rgv3?.alarm_message[4] === '-' ? rgv3?.alarm_message?.split('-')[0] : rgv3?.alarm_status}
                            </Tooltip>
                        </div>
                    </div>
                )}
                {(rgv3?.material_no != 0 && rgv3?.pallet_type == 10) && (

                    <div className='absolute translate-y-[-2vw] translate-x-[3vw] w-[60vw] z-[22]'>
                        <div
                            className="absolute text-[.9vw] text-slate-950"
                            style={{
                                WebkitTextStroke: '.05vw white',
                                textStroke: '.01vw white',
                                fontFamily: '"BBH Sans Hegarty", sans-serif',
                                fontWeight: 400,
                                fontStyle: 'normal',
                                transform: `translate(${Math.max(tcarLocation2, .5)}vw, -7.8vw)`,
                                transition: rgvInitialized ? 'transform 2s' : 'none',
                            }}
                        >
                            <Tooltip title={`PC-${rgv3?.material_no}`}>
                                PC-{rgv3?.material_no}
                            </Tooltip>
                        </div>
                    </div>
                )}
                <div className='absolute translate-y-[-5vw] translate-x-[2.7vw] w-[60vw] '>
                    <img src='/assert/L3.png' className='w-[60vw] h-full' />
                    {!PROCESS_STATUS_MOVING_SOURCE.includes(rgv3?.process_status) && (<>
                        {rgv3?.rgv_name == "RGV3" && <img src='/assert/t-car.png' className='absolute w-[2.5vw]' style={{
                            // transform: `translate(${tcarLocation1}vw, -13.4vw) rotate(90deg)`,
                            transform: `translate(${Math.max(tcarLocation2, .5)}vw, -7.8vw) rotate(90deg)`,
                            transition: rgvInitialized ? 'transform 2s' : 'none',
                        }} />}
                        {rgv3?.pallet_type == 10 &&
                            <img src='/assert/pallet1.png' className='absolute w-[2.5vw]' style={{
                                // transform: `translate(${tcarLocation1}vw, -13.4vw) rotate(90deg)`,
                                transform: `translate(${Math.max(tcarLocation2, .5)}vw, -7.8vw) rotate(90deg)`,
                                transition: rgvInitialized ? 'transform 2s' : 'none',
                            }} />
                        }
                        {rgv3?.pallet_type == 20 &&
                            <img src='/assert/pallet4.png' className='absolute w-[2.5vw]' style={{
                                // transform: `translate(${tcarLocation1}vw, -13.4vw) rotate(90deg)`,
                                transform: `translate(${Math.max(tcarLocation2, .5)}vw, -7.8vw) rotate(90deg)`,
                                transition: rgvInitialized ? 'transform 2s' : 'none',
                            }} />
                        }
                        {rgv3?.pallet_type == 30 &&
                            <img src='/assert/pallet2.png' className='absolute w-[2.5vw]' style={{
                                // transform: `translate(${tcarLocation1}vw, -13.4vw) rotate(90deg)`,
                                transform: `translate(${Math.max(tcarLocation2, .5)}vw, -7.8vw) rotate(90deg)`,
                                transition: rgvInitialized ? 'transform 2s' : 'none',
                            }} />
                        }
                        {(rgv3?.pallet_type == 40) &&
                            <img src='/assert/pallet3.png' className='absolute w-[2.5vw]' style={{
                                // transform: `translate(${tcarLocation1}vw, -13.4vw) rotate(90deg)`,
                                transform: `translate(${Math.max(tcarLocation2, .5)}vw, -7.8vw) rotate(90deg)`,
                                transition: rgvInitialized ? 'transform 2s' : 'none',
                            }} />
                        }
                    </>)}

                    <TurnTable rgvInitialized={rgvInitialized} exact_position={`translate(0.5vw, -5.2vw)`} turnTable={tt2} PROCESS_STATUS_MOVING_SOURCE={PROCESS_STATUS_MOVING_SOURCE} />
                    {/* {palletData.length > 0 && palletData.map((cur, key) => {
                        if (cur.machine.split(",")[1] == 's3') {
                            return (<img src='/assert/pallet.png' className='absolute w-[3.4vw]'
                                style={{
                                    transform: `translate(0vw, 0vw) rotate(0deg)`,
                                    transition: rgvInitialized ? 'transform 2s' : 'none',
                                }}
                            />)
                        }
                    })} */}
                </div>
                <div className='absolute translate-y-[-.3vw] w-[52vw] translate-x-[1.5vw] '>
                    <img src='/assert/trackl3.png' className='w-[52vw] h-full ' />
                </div>
                <Robot robotposition={robotLocation3} robotdata={robo3} rgvInitialized={rgvInitialized}
                    classData={'absolute translate-y-[-2vw] translate-x-[2.8vw] w-[52vw]'}
                    tranformationdata={''} PROCESS_STATUS_VALUES={PROCESS_STATUS_VALUES}
                    PROCESS_STATUS_MOVING_SOURCE={PROCESS_STATUS_MOVING_SOURCE} />

                <Total_Layout_ycp stacker1={stacker1} stacker2={stacker2} stacker3={stacker3} rgvInitialized={rgvInitialized}
                    tcarLocation1={tcarLocation1} tcarLocation3={tcarLocation3} rgv2={rgv2} rgv4={rgv4} />
                <ConnectionCode />
                <LoopConveyorStation palletStationData={palletStationData} />
                <Accumulator rgvInitialized={rgvInitialized} accumulator={accumulatorData} />
                <YCP
                    // rgvInitialized = {rgvInitialized}
                    ycpData={ycpData}
                />
                <TotalLayoutMarking />
                <Design_page />
            </div>
        </div>
    )
}

export default Total_layout