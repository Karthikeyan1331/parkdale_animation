import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { API_URL } from "../Comman";
import { io } from 'socket.io-client';
import { fetchData } from './TvApi';
import ConnectionCode from '../Components/ConnectionCode';
const Screen1 = () => {

  const [tcarLocation, setTcarLocation] = useState(0);
  const [tcarLocation1, setTcarLocation1] = useState(0);
  const [turnTable, setTurnTable] = useState(1);
  const [turnTable1, setTurnTable1] = useState(1);
  const [palletData, setPalletData] = useState([]);
  const [socketData, setSocketData] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState('disconnected');
  const [rgv2, setRGV2] = useState({})
  const [rgv4, setRGV4] = useState({})
  const [error, setError] = useState(null);

  useEffect(() => {
    const socketUrl = new URL(API_URL);
    socketUrl.pathname = ''; // Remove any API paths
    const wsUrl = socketUrl.toString().replace(/^http/, 'ws');
    fetchData()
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
      console.log('Received RGV live data update', data);
      setSocketData(data.data); // Assuming data comes as { data: [...] }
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
      newSocket.disconnect();
    };
  }, []);
  useEffect(() => {
    if (rgv2) {
      setTcarLocation((90 * (rgv2.rgv_actual_distance * 100) / rgv2.rgv_max_distance) / 100);
    }
    if (rgv4) {
      setTcarLocation1((20 * (Math.max(rgv4.rgv_actual_distance, 30) * 100) / rgv4.rgv_max_distance) / 100);
    }
  }, [rgv2, rgv4])
  useEffect(() => {
    if (!socketData) return;
    console.log('Processing socket data:', socketData);
    const workingAnimation = setRGV2(socketData.find(anim => anim.rgv_name === "RGV2"));
    const workingAnimation1 = setRGV4(socketData.find(anim => anim.rgv_name === "RGV4"));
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
  return (
    <div className="App overflow-hidden">
      <div className='App-header relative'>
        <div className='absolute translate-y-[-22.1vw] w-[93vw] flex'>
          <img src='/assert/Screen1/Stacker.png' className='w-[6.5vw] h-full rotate-180 scale-x-[-1]' />
          <img src='/assert/Screen1/Stacker.png' className='w-[6.5vw] h-full rotate-180 scale-x-[-1]' />
          <img src='/assert/Screen1/Stacker.png' className='w-[6.5vw] h-full rotate-180 scale-x-[-1]' />
        </div>
        <div className={`absolute translate-y-[-17.5vw] w-[100vw]`}>
          <img src='/assert/Screen1/track.png' className='w-[100vw] h-full rotate-180 scale-x-[-1]' />
        </div>
        {rgv2?.rgv_name == "RGV2" && <div className='absolute translate-y-[-17.5vw] w-[5vw] translate-x-[-45.2vw] z-10'>
          <img src='/assert/Screen1/rgv.png'
            className={`w-[4.8vw] h-full`}
            style={{
              transform: `translate(${tcarLocation}vw, 0vw)`,
              transition: 'transform 1s ease-in-out',
            }} />
        </div>}
        {rgv2?.pallet_type == 10 &&
          <div className='absolute translate-y-[-17.5vw] w-[5vw] translate-x-[-45.2vw] z-10'>
            <img src='/assert/pallet1.png'
              className={`w-[4.8vw] h-full`}
              style={{
                transform: `translate(${tcarLocation}vw, 0vw)`,
                transition: 'transform 1s ease-in-out',
              }} />
          </div>}
        {rgv2?.pallet_type == 30 &&
          <div className='absolute translate-y-[-17.5vw] w-[5vw] translate-x-[-45.2vw] z-10'>
            <img src='/assert/pallet2.png'
              className={`w-[4.8vw] h-full`}
              style={{
                transform: `translate(${tcarLocation}vw, 0vw)`,
                transition: 'transform 1s ease-in-out',
              }} />
          </div>}
        {rgv2?.pallet_type == 40 &&
          <div className='absolute translate-y-[-17.5vw] w-[5vw] translate-x-[-45.2vw] z-10'>
            <img src='/assert/pallet3.png'
              className={`w-[4.8vw] h-full`}
              style={{
                transform: `translate(${tcarLocation}vw, 0vw)`,
                transition: 'transform 1s ease-in-out',
              }} />
          </div>}
        {rgv4?.rgv_name == "RGV4" && <div className='absolute translate-y-[-12.8vw] w-[5vw] translate-x-[-2vw] z-10'>
          <img src='/assert/Screen1/rgv.png' className={`w-[4.8vw] h-full`}
            style={{
              transform: `translate(${tcarLocation1}vw, 0vw)`,
              transition: 'transform 1s ease-in-out',
            }}
          />
        </div>}
        {rgv4?.pallet_type == 10 && <div className='absolute translate-y-[-12.8vw] w-[5vw] translate-x-[-2vw] z-10'>
          <img src='/assert/pallet1.png' className={`w-[4.8vw] h-full`}
            style={{
              transform: `translate(${tcarLocation1}vw, 0vw)`,
              transition: 'transform 1s ease-in-out',
            }}
          />
        </div>}
        {rgv4?.pallet_type == 30 && <div className='absolute translate-y-[-12.8vw] w-[5vw] translate-x-[-2vw] z-10'>
          <img src='/assert/pallet2.png' className={`w-[4.8vw] h-full`}
            style={{
              transform: `translate(${tcarLocation1}vw, 0vw)`,
              transition: 'transform 1s ease-in-out',
            }}
          />
        </div>}
        {rgv4?.pallet_type == 40 && <div className='absolute translate-y-[-12.8vw] w-[5vw] translate-x-[-2vw] z-10'>
          <img src='/assert/pallet3.png' className={`w-[4.8vw] h-full`}
            style={{
              transform: `translate(${tcarLocation1}vw, 0vw)`,
              transition: 'transform 1s ease-in-out',
            }}
          />
        </div>}
        <div className='absolute translate-y-[-12.5vw] w-[5.3vw] translate-x-[30vw] z-10'>
          <img src='/assert/Screen1/turn_table.png' className='w-[5.3vw] h-full' />
        </div>
        <div className='absolute translate-y-[-7.8vw] w-[5.3vw] translate-x-[15vw] z-10'>
          <img src='/assert/Screen1/turn_table.png' className='w-[5.3vw] h-full' />
        </div>
        <div className='absolute translate-y-[-12.8vw] w-[28vw] translate-x-[8vw]'>
          <img src='/assert/Screen1/sm_track.png' className='w-[28vw] h-full rotate-180 scale-x-[-1]' />
        </div>
        <div className='absolute translate-y-[32.5vw] w-[63vw] translate-x-[-21.3vw]'>
          <img src='/assert/Screen1/ycp.png' className='w-[63vw] h-[full]' />
        </div>
        <ConnectionCode />
      </div>
      
    </div>
  )
}

export default Screen1