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
import { API_URL } from '../Comman';
import { fetchHisatoryAlarmData } from './TvApi';
import { io } from 'socket.io-client';
import dayjs from 'dayjs';
import PdfViewer from '../Components/PdfViewer';
import './alarm_history.css';

const AlarmPage = ({ isDarkMode, onAcknowledge }) => {
    const [currentTime, setCurrentTime] = useState("");
    const [alarmData, setAlarmData] = useState([]);
    const [openDialog, setOpenDialog] = useState(false);
    const [selectedManual, setSelectedManual] = useState(null);
    const [loading, setLoading] = useState(true); // Add loading state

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
            // Add more mappings as needed
        };

        const manual = manualMap[alarmCode] || 'general_troubleshooting.pdf';
        setSelectedManual(manual);
        setOpenDialog(true);
    };

    const handleCloseDialog = () => {
        setOpenDialog(false);
        setSelectedManual(null);
    };
    useEffect(() => {
        const timer = setTimeout(() => {
            if (onAcknowledge) {
                onAcknowledge();
            }
        }, 15000);

        return () => clearTimeout(timer);
    }, []);
    const fetchData = async () => {
        try {
            setLoading(true); // Set loading to true when starting fetch
            const response = await fetchHisatoryAlarmData();
            if (response.status == 200) {
                setAlarmData(response.data);
            }
        } catch (error) {
            console.error("Error fetching live alarm data:", error);
        } finally {
            setLoading(false); // Set loading to false when fetch completes (success or error)
        }
    };

    useEffect(() => {
        console.log("Alarm Data:", alarmData);
    }, [alarmData]);

    useEffect(() => {
        fetchData();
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
        { key: 'machine_name', header: 'Machine' },
        { key: 'alarm_code', header: 'Alarm Code' },
        { key: 'alarm_description', header: 'Alarm Description' },
        { key: 'created_at', header: 'Time' },
        { key: 'duration', header: 'Duration' },
        { key: 'troubleshoot', header: 'Troubleshoot' },
    ];

    return (
        <div>
            <div className="alarm_history_container">
                <div className="alarm_history_header">
                    <div className="alarm_history_logobar">
                        <img src="/logo.png" alt="Logo" className="logo" />
                        <h1 className="alarm_history_title">
                            ALARM HISTORY
                        </h1>
                        <div className="alarm_history_date" id="alarm_history_current-date">
                            {currentTime}
                        </div>
                    </div>
                </div>

                {loading ? (
                    <Box
                        display="flex"
                        justifyContent="center"
                        alignItems="center"
                        minHeight="300px"
                    >
                        <CircularProgress size={60} />
                    </Box>
                ) : (
                    <table className="alarm_history_table">
                        <thead>
                            <tr className="alarm_history_table_header">
                                {columns.map((col) => (
                                    <th key={col.key} className="alarm_history_table_th">
                                        {col.header}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {alarmData.length > 0 ? (
                                alarmData.map((row, index) => (
                                    <tr key={index} className="alarm_history_table_row">
                                        <td className="alarm_history_table_td">{index + 1}</td>
                                        <td className="alarm_history_table_td">{row.machine_name}</td>
                                        <td className="alarm_history_table_td">{row.alarm_status}</td>
                                        <td className="alarm_history_table_td">{row.alarm_message}</td>
                                        <td className="alarm_history_table_td">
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
                                        <td className="alarm_history_table_td">
                                            {row.duration ? row.duration : 'N/A'}
                                        </td>
                                        <td className="alarm_history_table_td">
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
                                    <td colSpan={columns.length} className="alarm_history_no_data">
                                        No data available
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
};

export default AlarmPage;