import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { API_URL } from "../../Comman";
import { io } from 'socket.io-client';
import { fetchData, fetchpalletStationData } from '../TvApi';
import ConnectionCode from '../../Components/ConnectionCode';
import LoopConveyorStation from './LoopConveyorStation';
const LoopTV = () => {
    console.log("LoopTV component rendered");
    // State management
    const [tcarLocation, setTcarLocation] = useState(1);
    const [tcarLocation1, setTcarLocation1] = useState(1);
    const [turnTable, setTurnTable] = useState(1);
    const [turnTable1, setTurnTable1] = useState(1);
    const [palletData, setPalletData] = useState([]);
    const [socketData, setSocketData] = useState(null);
    const [connectionStatus, setConnectionStatus] = useState('disconnected');
    const [rgv1, setRGV1] = useState({})
    const [rgv2, setRGV2] = useState({})
    const [error, setError] = useState(null);
    const [palletStationData, setPalletStationData] = useState([]);
    const [palletStationLocation, setPalletStationLocation] = useState({
        "pallet_station_1": 7,
        "pallet_station_2": 11.2,
        "pallet_station_3": 15.5,
        "pallet_station_4": 20,
        "pallet_station_5": 24.2,
        "pallet_station_6": 28.6,
        "pallet_station_7": 32.9,
        "pallet_station_8": 37.2,
        "pallet_station_9": 63,
        "pallet_station_10": 67.3,
        "pallet_station_11": 71.6,
        "pallet_station_12": 75.9,
        "pallet_station_13": 80.2,
        "pallet_station_14": 84.5,
        "pallet_station_15": 88.8,
        "pallet_station_16": 93.1
    });



    // Socket connection management
    useEffect(() => {
        const socketUrl = new URL(API_URL);
        socketUrl.pathname = ''; // Remove any API paths
        const wsUrl = socketUrl.toString().replace(/^http/, 'ws');
        fetchData()
        fetchpalletStationData()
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

        // Data events
        newSocket.on('rgv_live_data_update', (data) => {
            setSocketData(data.data); // Assuming data comes as { data: [...] }
        });

        newSocket.on('pallet_station_live_data_update', (data) => {
            setPalletStationData(data.data);
        });

        newSocket.on('rgv_live_error', (error) => {
            console.error('Received error from server:', error);
            setError(error.error || 'Server error');
        });

        // Cleanup function
        return () => {
            console.log('Cleaning up socket connection');
            newSocket.off('connect');
            newSocket.off('disconnect');
            newSocket.off('connect_error');
            newSocket.off('rgv_live_data_update');
            newSocket.off('rgv_live_error');
            newSocket.off('pallet_station_live_data_update');
            newSocket.off('pallet_station_error');
            newSocket.disconnect();
        };
    }, []);
    useEffect(() => {
        if (rgv1) {
            setTcarLocation((95 * (rgv1.rgv_actual_distance * 100) / rgv1.rgv_max_distance) / 100);
        }
        if (rgv2) {
            setTcarLocation1((62 * (Math.max(rgv2.rgv_actual_distance, 30) * 100) / rgv2.rgv_max_distance) / 100);
        }
    }, [rgv1, rgv2])
    // Process socket data when it updates
    useEffect(() => {
        if (!socketData) return;
        console.log('Processing socket data:', socketData);
        const workingAnimation = setRGV1(socketData.find(anim => anim.rgv_name === "RGV1"));
        const workingAnimation1 = setRGV2(socketData.find(anim => anim.rgv_name === "RGV3"));
        const workingAnimation2 = socketData.find(anim => anim.working === 1 && anim.machine === "TT");
        const workingAnimation3 = socketData.find(anim => anim.working === 1 && anim.machine === "TT1");
        let workingAnimation4 = socketData.filter(anim => anim.working === 1 && anim.machine.split(',')[0] === "pallet");
        console.log('Filtered workingAnimation4:', workingAnimation);

        if (workingAnimation1) {
            setTcarLocation1((64.5 * (workingAnimation1.distance * 100) / workingAnimation1.total) / 100);
        }

        if (workingAnimation2) {
            setTurnTable(workingAnimation2.rotate);
        }

        if (workingAnimation3) {
            setTurnTable1(workingAnimation3.rotate);
        }

        if (workingAnimation4.length > 0) {
            const updatedPallets = workingAnimation4.map(pallet => {
                const palletInfo = { ...pallet };

                // Set distance1 based on machine type
                if (palletInfo.machine.split(",")[1] === "s1") {
                    palletInfo.distance1 = -7;
                } else if (palletInfo.machine.split(",")[1] === "s2") {
                    palletInfo.distance1 = -16.5;
                } else {
                    palletInfo.distance1 = -7;
                }

                // Handle linked objects
                if (palletInfo.linkObject === 1 && workingAnimation) {
                    palletInfo.distance1 = -12;
                    palletInfo.distance = workingAnimation.distance;
                    palletInfo.rotate = workingAnimation.rotate;
                } else if (palletInfo.linkObject === 2 && workingAnimation2) {
                    palletInfo.distance1 = -6.3;
                    palletInfo.distance = workingAnimation2.distance;
                    palletInfo.rotate = workingAnimation2.rotate;
                }

                return palletInfo;
            });

            setPalletData(updatedPallets);
        }
    }, [socketData]);

    // Memoize pallet components to prevent unnecessary re-renders
    const renderPallets = useMemo(() => {
        return palletData.map((cur, key) => {
            if (cur.machine.split(",")[1] !== 's3') {
                return (
                    <img
                        key={`pallet-${key}`}
                        src='/assert/pallet.png'
                        className='absolute w-[3.4vw]'
                        style={{
                            transform: `translate(${(95 * (cur.distance * 100) / cur.total) / 100}vw, ${cur.distance1}vw) rotate(${cur.rotate}deg)`,
                            transition: 'transform 1s ease-in-out',
                        }}
                        alt="pallet"
                    />
                );
            }
            return null;
        }).filter(Boolean);
    }, [palletData]);

    const renderPalletsL3 = useMemo(() => {
        return palletData.map((cur, key) => {
            if (cur.machine.split(",")[1] === 's3') {
                return (
                    <img
                        key={`pallet-l3-${key}`}
                        src='/assert/pallet.png'
                        className='absolute w-[3.4vw]'
                        style={{
                            transform: `translate(${(95 * (cur.distance * 100) / cur.total) / 100}vw, ${cur.distance1}vw) rotate(${cur.rotate}deg)`,
                            transition: 'transform 1s ease-in-out',
                        }}
                        alt="pallet"
                    />
                );
            }
            return null;
        }).filter(Boolean);
    }, [palletData]);

    return (
        <div className="App">
            <div className='App-header relative'>
                {/* Track 1 */}
                <div className='absolute translate-y-[-22vw] w-[92vw] translate-x-[1.5vw]'>
                    <img src='/assert/track.png' className='w-[93vw] h-full rotate-180 scale-x-[-1]' alt="track" />
                </div>
                <LoopConveyorStation palletStationDatas={palletStationData} />

                {/* Robot 1 */}
                <div className='absolute translate-y-[-19.6vw] translate-x-[-43vw] z-[10] '>
                    <img
                        src="/assert/robot.png"
                        alt="robot"
                        className='w-[4.85vw] h-full'
                        style={{
                            transform: 'translate(0vw, 0) scale(-1, 1) rotate(180deg)',
                            transition: 'transform 1s ease-in-out',
                        }}
                    />
                </div>

                {/* Level 1 & 2 */}
                <div className='absolute translate-y-[-10vw] w-[100vw]'>
                    <div>
                        <img src="/assert/l1l2.png" alt="level 1 and 2" className='w-[100vw] h-full' />
                    </div>

                    {/* T-Car */}
                    {rgv1?.rgv_name == "RGV1" && <img
                        src='/assert/t-car.png'
                        className='absolute w-[4.3vw]'
                        style={{
                            transform: `translate(${tcarLocation}vw, -13.2vw) rotate(90deg)`,
                            transition: 'transform 1s ease-in-out',
                        }}
                        alt="t-car"
                    />}
                    {rgv1?.pallet_type == 10 &&
                        <img
                            src='/assert/pallet1.png'
                            className='absolute w-[4.3vw]'
                            style={{
                                transform: `translate(${tcarLocation}vw, -13.2vw) rotate(90deg)`,
                                transition: 'transform 1s ease-in-out',
                            }}
                            alt="t-car"
                        />
                    }
                    {rgv1?.pallet_type == 30 &&
                        <img
                            src='/assert/pallet2.png'
                            className='absolute w-[4.3vw]'
                            style={{
                                transform: `translate(${tcarLocation}vw, -13.2vw) rotate(90deg)`,
                                transition: 'transform 1s ease-in-out',
                            }}
                            alt="t-car"
                        />
                    }
                    {rgv1?.pallet_type == 40 &&
                        <img
                            src='/assert/pallet3.png'
                            className='absolute w-[4.3vw]'
                            style={{
                                transform: `translate(${tcarLocation}vw, -13.2vw) rotate(90deg)`,
                                transition: 'transform 1s ease-in-out',
                            }}
                            alt="t-car"
                        />
                    }
                    {/* Turn Table */}
                    <img
                        src='/assert/turn table.png'
                        className='absolute w-[5.5vw]'
                        style={{
                            transform: 'translate(.3vw, -8.7vw) rotate(0deg)',
                            transition: 'transform 1s ease-in-out',
                        }}
                        alt="turn table"
                    />

                    {/* Pallets */}
                    <div>{renderPallets}</div>
                </div>

                {/* Track 2 */}
                <div className='absolute translate-y-[2.3vw] w-[92vw] translate-x-[1.5vw]'>
                    <img src='/assert/track.png' className='w-[93vw] h-full' alt="track" />
                </div>

                {/* Robot 2 */}
                <div className='absolute translate-y-[-.5vw] translate-x-[-43vw] z-[10] '>
                    <img src="/assert/robot.png" alt="robot" className='w-[4.85vw] h-full' />
                </div>

                {/* Level 3 */}
                <div className='absolute translate-y-[11vw] w-[100vw]'>
                    <img src='/assert/L3.png' className='w-[100vw] h-full' alt="level 3" />

                    {/* T-Car */}
                    {rgv2?.rgv_name == "RGV3" && <img
                        src='/assert/t-car.png'
                        className='absolute w-[4.3vw]'
                        style={{
                            transform: `translate(${tcarLocation1}vw, -13.2vw) rotate(90deg)`,
                            transition: 'transform 1s ease-in-out',
                        }}
                        alt="t-car"
                    />}
                    {rgv2?.pallet_type == 10 && <img
                        src='/assert/pallet1.png'
                        className='absolute w-[4.3vw]'
                        style={{
                            transform: `translate(${tcarLocation1}vw, -13.2vw) rotate(90deg)`,
                            transition: 'transform 1s ease-in-out',
                        }}
                        alt="t-car"
                    />}
                    {rgv2?.pallet_type == 30 && <img
                        src='/assert/pallet2.png'
                        className='absolute w-[4.3vw]'
                        style={{
                            transform: `translate(${tcarLocation1}vw, -13.2vw) rotate(90deg)`,
                            transition: 'transform 1s ease-in-out',
                        }}
                        alt="t-car"
                    />}
                    {rgv2?.pallet_type == 40 && <img
                        src='/assert/pallet3.png'
                        className='absolute w-[4.3vw]'
                        style={{
                            transform: `translate(${tcarLocation1}vw, -13.2vw) rotate(90deg)`,
                            transition: 'transform 1s ease-in-out',
                        }}
                        alt="t-car"
                    />}

                    {/* Turn Table */}
                    <img
                        src='/assert/turn table.png'
                        className='absolute w-[5.5vw]'
                        style={{
                            transform: `translate(.8vw, -8.5vw) rotate(${turnTable1}deg)`,
                            transition: 'transform 1s ease-in-out',
                        }}
                        alt="turn table"
                    />

                    {/* Pallets L3 */}
                    {renderPalletsL3}
                </div>

                {/* Track 3 */}
                <div className='absolute translate-y-[19vw] w-[92vw] translate-x-[1.5vw]'>
                    <img src='/assert/trackl3.png' className='w-[93vw] h-full' alt="track level 3" />
                </div>

                {/* Robot 3 */}
                <div className='absolute translate-y-[16.4vw] translate-x-[-43vw] z-[10] '>
                    <img
                        src="/assert/robot.png"
                        alt="robot"
                        className='w-[4.85vw] h-full'
                        style={{
                            transform: 'translate(0vw, 0)',
                            transition: 'transform 1s ease-in-out',
                        }}
                    />
                </div>
                <ConnectionCode />

            </div>
        </div>
    );
};

export default LoopTV;