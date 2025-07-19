import React, { useEffect, useState } from 'react';
import io from 'socket.io-client';

const AGVController = () => {
  const [socket, setSocket] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState('disconnected');
  const [agvState, setAgvState] = useState({
    serial_number: 'N/A',
    connection_state: 'DISCONNECTED',
    position_x: 0,
    position_y: 0,
    battery_charging: false,
    battery_charge: 0,
    paused: false,
    e_stop: 'NONE',
  });

  useEffect(() => {
    const newSocket = io('http://localhost:5000', {
      transports: ['websocket'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 2000,
    });

    newSocket.on('connect', () => {
      console.log('Connected to WebSocket server');
      setConnectionStatus('connected');
      newSocket.emit('get_initial_state');
    });

    newSocket.on('disconnect', () => {
      console.log('Disconnected from WebSocket server');
      setConnectionStatus('disconnected');
    });

    newSocket.on('connect_error', (err) => {
      console.error('Connection error:', err);
      setConnectionStatus('error');
    });

    // List of AGV state fields to listen for
    const fields = [
      'serial_number', 'connection_state', 'position_x', 'position_y', 
      'battery_charging', 'battery_charge', 'paused', 'e_stop'
    ];

    fields.forEach(field => {
      newSocket.on(`rgv-${field}`, (value) => {
        console.log(`Update received for ${field}:`, value);
        setAgvState(prev => ({ ...prev, [field]: value }));
      });
    });

    setSocket(newSocket);

    return () => {
      newSocket.off('connect');
      newSocket.off('disconnect');
      newSocket.off('connect_error');
      fields.forEach(field => newSocket.off(`rgv-${field}`));
      newSocket.disconnect();
    };
  }, []);

  // Emergency Stop Handler
  const handleEStopChange = (value) => {
    if (socket?.connected) {
      console.log('Sending E-Stop command:', value);
      socket.emit('set_e_stop', value, (response) => {
        if (!response?.success) {
          console.error('E-Stop command failed:', response?.error);
          alert('E-Stop command failed!');
        }
      });
    } else {
      alert('Not connected to server. Please refresh the page.');
    }
  };

  // Pause Control Handler
  const handlePauseChange = () => {
    if (socket?.connected) {
      const newState = !agvState.paused;
      console.log('Sending Pause command:', newState);
      socket.emit('set_paused', newState, (response) => {
        if (!response?.success) {
          console.error('Pause command failed:', response?.error);
          alert('Pause command failed!');
        }
      });
    } else {
      alert('Not connected to server. Please refresh the page.');
    }
  };

  return (
    <div className="agv-controller">
      <h1>AGV Controller</h1>
      <div className={`connection-status ${connectionStatus}`}>
        WebSocket: {connectionStatus.toUpperCase()}
      </div>

      <div className="status-panel">
        <h2>Vehicle Status</h2>
        <div className="status-grid">
          <div className="status-item">
            <label>Serial Number:</label>
            <span>{agvState.serial_number}</span>
          </div>

          <div className="status-item">
            <label>Connection:</label>
            <span className={agvState.connection_state?.toLowerCase()}>
              {agvState.connection_state}
            </span>
          </div>

          <div className="status-item">
            <label>Position:</label>
            <span>
              X: {agvState.position_x?.toFixed(2)}, 
              Y: {agvState.position_y?.toFixed(2)}
            </span>
          </div>

          <div className="status-item">
            <label>Battery:</label>
            <span className={agvState.battery_charging ? 'charging' : ''}>
              {agvState.battery_charge}%
            </span>
          </div>
        </div>
      </div>

      <div className="control-panel">
        <h2>Controls</h2>

        <div className="control-group">
          <h3>Emergency Stop</h3>
          <select 
            value={agvState.e_stop} 
            onChange={(e) => handleEStopChange(e.target.value)}
          >
            <option value="NONE">None</option>
            <option value="MANUAL">Manual</option>
            <option value="REMOTE">Remote</option>
            <option value="AUTOACK">Auto Acknowledge</option>
          </select>
          <p>Current: {agvState.e_stop}</p>
        </div>

        <div className="control-group">
          <h3>Pause Control</h3>
          <button 
            onClick={handlePauseChange}
            className={agvState.paused ? 'active' : ''}
          >
            {agvState.paused ? 'Resume' : 'Pause'}
          </button>
          <p>Status: {agvState.paused ? 'PAUSED' : 'RUNNING'}</p>
        </div>
      </div>
    </div>
  );
};

export default AGVController;
