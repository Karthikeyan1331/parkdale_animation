import React, { useEffect, useState, useCallback, useRef } from 'react';
import axios from 'axios';
import { io } from 'socket.io-client';
import { toast } from 'react-toastify';
let API_URL = 'http://localhost:3003/api'
// Custom hook for socket instance management
const useSocket = () => {
  const socketRef = useRef(null);

  useEffect(() => {
    const socketUrl = API_URL.split('/api')[0];
    socketRef.current = io(socketUrl, {
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      transports: ['websocket']
    });

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, []);

  return socketRef;
};

export const useSparePartsData = () => {
  const [sparePartsData, setSparePartsData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const socketRef = useSocket();

  const fetchSparesParts = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await axios.get(`${API_URL}/getSparesParts`);
      setSparePartsData(response.data);
    } catch (error) {
      console.error('Error fetching spare parts data:', error);
      toast.error('Failed to fetch spare parts data');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSparesParts();

    const socket = socketRef.current;
    if (!socket) return;

    const handleSparePartsData = (data) => {
      try {
        const parsedData = JSON.parse(data);
        setSparePartsData(parsedData);
      } catch (error) {
        console.error('Error parsing socket data:', error);
      }
    };

    socket.on('SparePartsData', handleSparePartsData);

    return () => {
      socket.off('SparePartsData', handleSparePartsData);
    };
  }, [fetchSparesParts, socketRef]);

  return { sparePartsData, isLoading, fetchSparesParts, setSparePartsData };
};