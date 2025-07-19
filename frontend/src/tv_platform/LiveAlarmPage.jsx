import React, { useState, useEffect } from 'react';
import SensorsIcon from '@mui/icons-material/Sensors';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import IconButton from '@mui/material/IconButton';
import CloseIcon from '@mui/icons-material/Close';
import CircularProgress from '@mui/material/CircularProgress';
import Box from '@mui/material/Box';
import './alarm.css';
import { API_URL } from '../Comman';
import { fetchLiveAlarmData } from './TvApi';
import { io } from 'socket.io-client';
import dayjs from 'dayjs';
import PdfViewer from '../Components/PdfViewer';

const LiveAlarmPage = ({ onAcknowledge }) => {
    const [currentTime, setCurrentTime] = useState("");
    const [alarmData, setAlarmData] = useState([]);
    const [connectionStatus, setConnectionStatus] = useState('disconnected');
    const [error, setError] = useState(null);
    const [palletStationData, setPalletStationData] = useState([]);
    const [openDialog, setOpenDialog] = useState(false);
    const [selectedManual, setSelectedManual] = useState(null);
    const [loading, setLoading] = useState(true); // Add loading state

    useEffect(() => {
        const timer = setTimeout(() => {
            if (onAcknowledge) {
                onAcknowledge();
            }
        }, 15000);

        return () => clearTimeout(timer);
    }, []);
    // PDF Dialog functions
    const handleOpenDialog = (alarmCode) => {
        console.log("Alarm Code:", alarmCode);
        const manualMap = {
            10: 'A700_manual.pdf',
            20: 'A700_manual.pdf',
            30: 'A700_manual.pdf',
            40: 'A700_manual.pdf',
            50: 'A700_manual.pdf',
            'E002': 'machine_errors_manual.pdf',
        };

        const manual = manualMap[alarmCode] || 'general_troubleshooting.pdf';
        setSelectedManual(manual);
        setOpenDialog(true);
    };

    const handleCloseDialog = () => {
        setOpenDialog(false);
        setSelectedManual(null);
    };

    const fetchData = async () => {
        try {
            setLoading(true); // Start loading
            const response = await fetchLiveAlarmData();
            console.log("Live Alarm Data:", response.data);
        } catch (error) {
            console.error("Error fetching live alarm data:", error);
            setError(error.message);
        } finally {
            setLoading(false); // Stop loading regardless of success/error
        }
    };

    useEffect(() => {
        const socketUrl = new URL(API_URL);
        socketUrl.pathname = '';

        const initializeConnection = async () => {
            await fetchData();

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
                setLoading(false); // Data is now available
            });

            newSocket.on('disconnect', (reason) => {
                console.log('Disconnected from WebSocket server. Reason:', reason);
                setConnectionStatus('disconnected');
                setLoading(false);
            });

            newSocket.on('connect_error', (error) => {
                console.error('Connection error:', error);
                setConnectionStatus('connection_error');
                setError(error.message || 'Connection error');
                setLoading(false);
            });

            newSocket.on('live_alarm_update', (data) => {
                console.log('Received live alarm update:', data);
                setAlarmData(data.data);
                setError(null);
                setLoading(false);
            });

            newSocket.on('live_alarm_error', (error) => {
                console.error('Received error from server:', error);
                setError(error.error || 'Server error');
                setLoading(false);
            });

            return () => {
                console.log('Cleaning up socket connection');
                newSocket.off('connect');
                newSocket.off('disconnect');
                newSocket.off('connect_error');
                newSocket.off('live_alarm_update');
                newSocket.off('live_alarm_error');

                newSocket.disconnect();
            };
        };

        initializeConnection();
    }, []);

    useEffect(() => {
        const updateTime = () => {
            const now = new Date();
            const formattedTime = now.toLocaleString("en-GB", {
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
                hour12: false,
            });
            setCurrentTime(formattedTime);
        };

        const interval = setInterval(updateTime, 1000);
        updateTime();

        return () => clearInterval(interval);
    }, []);

    const columns = [
        { key: 's_no', header: 'S.No' },
        { key: 'loop_no', header: 'Loop No' },
        { key: 'machine_name', header: 'Machine' },
        { key: 'alarm_code', header: 'Alarm Code' },
        { key: 'alarm_description', header: 'Alarm Description' },
        { key: 'created_at', header: 'Time' },
        { key: 'duration', header: 'Duration' },
        { key: 'troubleshoot', header: 'Troubleshoot' },
    ];

    return (
        <div className="alarm_report_container">
            <div className="alarm_report_table_wrapper">
                <div className="alarm_report_table_header !w-full">
                    <img src="/logo.png" alt="Logo" className="logo" />
                    <h1 className="flex items-center gap-5">
                        <SensorsIcon style={{ fontSize: "3vw" }} /> LIVE ALARMS
                    </h1>
                    <div className="date" id="current-date">{currentTime}</div>
                </div>

                {loading ? (
                    <Box
                        display="flex"
                        justifyContent="center"
                        alignItems="center"
                        minHeight="300px"
                    >
                        <CircularProgress size={60} />
                        <div style={{ marginLeft: '16px' }}>Loading alarm data...</div>
                    </Box>
                ) : (
                    <table className="alarm_report_table">
                        <thead>
                            <tr className="">
                                {columns.map((col) => (
                                    <th key={col.key} className="alarm_report_table_head">
                                        {col.header}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {alarmData.length > 0 ? (
                                alarmData.map((row, index) => (
                                    <tr key={index} className="alarm_report_table_row">
                                        <td className="alarm_report_table_cell">{index + 1}</td>
                                        <td className="alarm_report_table_cell">{row.loop_no}</td>
                                        <td className="alarm_report_table_cell">{row.machine_name}</td>
                                        <td className="alarm_report_table_cell">{row.alarm_status}</td>
                                        <td className="alarm_report_table_cell">{row.alarm_message}</td>
                                        <td className="alarm_report_table_cell">
                                            {new Date(row.alarm_start_at).toLocaleString('en-GB', {
                                                day: '2-digit',
                                                month: '2-digit',
                                                year: 'numeric',
                                                hour: '2-digit',
                                                minute: '2-digit',
                                                second: '2-digit',
                                                hour12: false,
                                            })}
                                        </td>
                                        <td className="alarm_report_table_cell">
                                            {(() => {
                                                const alarmTime = dayjs(row.alarm_start_at);
                                                const now = dayjs();
                                                const diffInSeconds = now.diff(alarmTime, 'second');
                                                const hours = Math.floor(diffInSeconds / 3600);
                                                const minutes = Math.floor((diffInSeconds % 3600) / 60);
                                                const seconds = diffInSeconds % 60;
                                                return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
                                            })()}
                                        </td>
                                        <td className="alarm_report_table_cell">
                                            <Button
                                                variant="contained"
                                                color="primary"
                                                onClick={() => handleOpenDialog(row.alarm_status)}
                                            >
                                                Troubleshoot
                                            </Button>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={columns.length} className="alarm_report_no_data">
                                        {error ? `Error: ${error}` : 'No data available'}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                )}
            </div>

            {/* Material-UI Dialog for PDF Viewer */}
            <Dialog
                onContextMenu={(e) => e.preventDefault()}
                open={openDialog}
                onClose={handleCloseDialog}
                fullWidth={true}
                maxWidth="lg"
                PaperProps={{
                    style: {
                        height: '90vh',
                    },
                }}
            >
                <DialogTitle>
                    Troubleshooting Manual
                    <IconButton
                        aria-label="close"
                        onClick={handleCloseDialog}
                        sx={{
                            position: 'absolute',
                            right: 8,
                            top: 8,
                            color: (theme) => theme.palette.grey[500],
                        }}
                    >
                        <CloseIcon />
                    </IconButton>
                </DialogTitle>
                <DialogContent dividers >
                    {selectedManual && (
                        <PdfViewer
                            pdfUrl={`${API_URL}/manual/${selectedManual}`}
                            defaultPage={3}
                        />
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleCloseDialog}>Close</Button>
                </DialogActions>
            </Dialog>
        </div>
    );
}

export default LiveAlarmPage;