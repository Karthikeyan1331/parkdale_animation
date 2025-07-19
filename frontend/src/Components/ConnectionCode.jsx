import React, { useState, useEffect } from 'react';

import { API_URL } from "../Comman";
import { io } from 'socket.io-client';

const ConnectionCode = () => {
    const [connectionStatus, setConnectionStatus] = useState('disconnected');
    const [socketData, setSocketData] = useState(null);
    const [error, setError] = useState(null);
    useEffect(() => {
        const socketUrl = new URL(API_URL);
        socketUrl.pathname = ''; // Remove any API paths
        const wsUrl = socketUrl.toString().replace(/^http/, 'ws');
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
    return (
        <div>
            {/* Connection status indicator with symbols */}
            <div
                className={`alarm_blink absolute top-4 right-4 text-[2vw] ${connectionStatus === 'connected' ? 'text-green-500' :
                    connectionStatus === 'connection_error' ? 'text-red-500' : 'text-yellow-500'
                    }`}
                title={connectionStatus === 'connected' ? 'Connected' :
                    connectionStatus === 'connection_error' ? 'Connection Error' : 'Disconnected'}
            >
                {connectionStatus === 'connected' ? '✓' :
                    connectionStatus === 'connection_error' ? '✗' : '↻'}
            </div>

            {/* Error display */}
            {error && (
                <div className="absolute top-16 right-4 p-2 bg-red-500 text-white rounded-md">
                    Error: {error}
                </div>
            )}
        </div>
    )
}

export default ConnectionCode