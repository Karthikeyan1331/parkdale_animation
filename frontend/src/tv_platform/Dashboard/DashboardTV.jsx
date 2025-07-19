import React, { useState, useEffect, useRef } from 'react';
import { MaterialReactTable } from 'material-react-table';
import { CircularProgress, Box, Typography, Card, Grid } from '@mui/material';
import {
    Inventory as InventoryIcon,
    CheckCircle as CheckCircleIcon,
    Warning as WarningIcon,
    Error as ErrorIcon
} from '@mui/icons-material';
import { Pie, Bar } from 'react-chartjs-2';
import { ThemeProvider } from '@mui/material/styles';
import { darkTheme, lightTheme } from '../../Styles/ChangeDarkLghtMode';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, ArcElement, Title, Tooltip, Legend } from 'chart.js';
import { useSparePartsData } from './SparePartData';
import { ToastContainer, toast } from 'react-toastify';
import './dash.css'
import FanSvg from '../../Components/FanSvg';
import dayjs from 'dayjs';
// Register chart elements for Pie Chart
ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Title, Tooltip, Legend);

const DashboardTV = ({ isDarkMode = true, onAcknowledge }) => {
    console.log(isDarkMode)
    const chartRef = useRef(null);
    const { sparePartsData, isLoading, setSparePartsData, fetchSparesParts } = useSparePartsData();
    const [displayData, setDisplayData] = useState([]);
    const [statusCounts, setStatusCounts] = useState({
        green: 0,
        orange: 0,
        red: 0,
    });
    // Pie chart mock data
    const [pieData, setPieData] = useState({
        labels: ['Good Part', 'Overdue Part', 'Overflow Part'],
        datasets: [
            {
                label: '# of Parts',
                data: [0, 0, 0], // Initial values, will be updated
                backgroundColor: ['#4CAF50', '#F44336', '#FFC107'],
                borderColor: ['#4CAF50', '#F44336', '#FFC107'],
                borderWidth: 1,
            },
        ],
    });
    const [barData, setBarData] = useState({
        labels: ['Good Parts', 'Overdue Parts', 'Overflow Parts'],
        datasets: [
            {
                data: [0, 0, 0], // Initial data (to be updated)
                backgroundColor: ['#4CAF50', '#F44336', '#FFC107'], // Color for each bar
                borderColor: ['#4CAF50', '#F44336', '#FFC107'], // Border colors for each bar
                borderWidth: 1,
            },
        ],
    });
    useEffect(() => {
        const timer = setTimeout(() => {
            if (onAcknowledge) {
                onAcknowledge();
            }
        }, 15000);

        return () => clearTimeout(timer);
    }, [onAcknowledge]);
    useEffect(() => {
        const newCounts = { green: 0, orange: 0, red: 0 };

        if (sparePartsData) {
            sparePartsData.forEach(row => {
                // Increment the count based on expireAlertColor
                if (row?.expireAlertColor === 0) {
                    newCounts.green += 1; // Green
                } else if (row?.expireAlertColor === 1) {
                    newCounts.orange += 1; // Orange
                } else if (row?.expireAlertColor === 2) {
                    newCounts.red += 1; // Red
                }
            });

            // Update the pie chart data and status counts
            setPieData(prevData => ({
                ...prevData,
                datasets: [
                    {
                        ...prevData.datasets[0],
                        data: [newCounts.green, newCounts.red, newCounts.orange], // Update the data array
                    },
                ],
            }));
            setBarData((prevData) => ({
                ...prevData,
                datasets: [
                    {
                        ...prevData.datasets[0],
                        data: [newCounts.green, newCounts.red, newCounts.orange], // Update the data with new counts
                    },
                ],
            }));
            setStatusCounts(newCounts);
            setDisplayData([...sparePartsData]);
        }
    }, [sparePartsData]);
    useEffect(() => {
        const chartInstance = chartRef.current?.chartInstance;

        // Destroy previous chart if it exists
        if (chartInstance) {
            chartInstance.destroy();
        }

        // Re-create the chart with updated data
        if (chartRef.current) {
            new ChartJS(chartRef.current, {
                type: 'pie', // Or 'bar' based on the chart type
                data: pieData, // Your pieData state
                options: options, // Your options state
            });
        }

        return () => {
            // Cleanup: destroy the chart when the component unmounts
            if (chartInstance) {
                chartInstance.destroy();
            }
        };
    }, [pieData, barData]);

    const formatDays = (value) => {
        if (value > 0) return `${value} days left`;
        if (value < 0) return `${Math.abs(value)} days ago`;
        return 'Today';
    };

    const columns = [
        {
            accessorKey: 's.no',
            header: 'S.No',
            size: 30,
            Cell: ({ row }) => row.index + 1,
            enableColumnFilter: false,
        },
        {
            accessorKey: 'status',
            header: 'Status',
            size: 30,
            Cell: ({ row }) => {
                let { expireAlertColor, plc_access_status, status } = row.original;
                plc_access_status = plc_access_status ? true : false
                // Determine color based on expireAlertColor
                let color = '';
                if (expireAlertColor === 0) color = 'green';
                else if (expireAlertColor === 1) color = 'orange';
                else if (expireAlertColor === 2) color = 'red';

                return (
                    <div className='flex items-center justify-center'>
                        <span
                            className={`circle-status ${color === 'green'
                                ? 'greenColorStatus'
                                : color === 'orange'
                                    ? 'orangeColorStatus'
                                    : 'redColorStatus'
                                }`}
                        >{plc_access_status && <span >
                            <FanSvg isDarkMode={isDarkMode} run_fan={status} />
                        </span>}</span>

                    </div>

                );
            },
            Filter: ({ column }) => (
                <select
                    value={column.getFilterValue() || ''}
                    onChange={(e) => column.setFilterValue(e.target.value || undefined)}
                    style={{
                        width: '100%',
                        backgroundColor: isDarkMode ? '#333' : '#ffffff',
                        color: isDarkMode ? '#ffffff' : '#000000',
                        border: '1px solid',
                        borderColor: isDarkMode ? '#555' : '#ccc',
                        borderRadius: '4px',
                        padding: '4px',
                        appearance: 'none',
                    }}
                >
                    <option value="">All</option>
                    <option value="green">Green</option>
                    <option value="orange">Orange</option>
                    <option value="red">Red</option>
                </select>
            ),
            sortingFn: (rowA, rowB) => {
                // Compare based on expireAlertColor
                const colorPriority = (color) => {
                    if (color === 0) return 1; // Green
                    if (color === 1) return 2; // Orange
                    if (color === 2) return 3; // Red
                    return 4; // Default
                };

                return colorPriority(rowA.original.expireAlertColor) - colorPriority(rowB.original.expireAlertColor);
            },
            filterFn: (row, columnId, filterValue) => {
                // Map color strings to expireAlertColor values
                const colorMap = { green: 0, orange: 1, red: 2 };
                return row.original.expireAlertColor === colorMap[filterValue];
            },
            enableSorting: true,
        },
        { accessorKey: 'part_name', header: 'Part Name' },
        // {
        //     size: 5,
        //     accessorKey: 'description',
        //     header: 'Description',
        //     Cell: ({ cell }) => {
        //         const maxLength = 20; // Set your desired maximum length
        //         const value = cell.getValue();
        //         return value && value.length > maxLength
        //             ? `${value.substring(0, maxLength)}...`
        //             : value;
        //     },
        // },
        {
            accessorKey: 'expired_time',
            header: 'Expired Days',
            Cell: ({ row }) => {
                const { expired_time, modified_time, plc_access_status, duration_run } = row.original;
                const now = dayjs();
                const modified = dayjs(modified_time);

                let result = 0;

                if (plc_access_status === 0) {
                    const daysDiff = now.diff(modified, 'day');
                    result = expired_time - daysDiff;
                } else if (plc_access_status === 1) {
                    const totalSeconds = expired_time * 45 * 60 * 60;
                    const remainingSeconds = totalSeconds - duration_run;
                    result = Math.floor(remainingSeconds / (24 * 60 * 60));
                }

                return <span>{formatDays(result)}</span>;
            },
        },
        {
            accessorKey: 'alarm_time',
            header: 'Alarm Days',
            Cell: ({ row }) => {
                const { alarm_time, modified_time, plc_access_status, duration_run } = row.original;
                const now = dayjs();
                const modified = dayjs(modified_time);

                let result = 0;

                if (plc_access_status === 0) {
                    const daysDiff = now.diff(modified, 'day');
                    result = alarm_time - daysDiff;
                } else if (plc_access_status === 1) {
                    const totalSeconds = alarm_time * 45 * 60 * 60;
                    const remainingSeconds = totalSeconds - duration_run;
                    result = Math.floor(remainingSeconds / (24 * 60 * 60));
                }

                return <span>{formatDays(result)}</span>;
            },
        },
        {
            accessorKey: 'modified_time',
            header: 'Modified Time',
        },
        {
            accessorKey: 'created_at_time',
            header: 'Created At Time',
        },
    ];
    const options = {
        responsive: true,
        plugins: {
            legend: {
                position: 'bottom',
                labels: {
                    color: isDarkMode ? 'white' : 'black', // Change label color based on dark mode
                },
            },
        },
    };
    const maxValue = Math.max(...[statusCounts.green, statusCounts.red, statusCounts.orange]); // Maximum value in your data
    const stepSize = maxValue > 50 ? 10 : 1;

    const barOptions = {
        responsive: true,
        scales: {
            y: {
                beginAtZero: true, // Ensure y-axis starts at zero
                ticks: {
                    callback: function (value) {
                        return Math.round(value); // Round the tick values
                    },
                    stepSize: stepSize,
                    color: isDarkMode ? 'white' : 'black', // Change tick color based on dark mode
                },
                grid: {
                    color: isDarkMode ? '#444' : '#ccc', // Adjust grid line color for dark/light mode
                },
            },
            x: {
                ticks: {
                    color: isDarkMode ? 'white' : 'black', // Change label color based on dark mode
                },
                grid: {
                    color: isDarkMode ? '#444' : '#ccc', // Adjust grid line color for dark/light mode
                },
            },
        },
        plugins: {
            legend: {
                display: false, // Make legend visible
                labels: {
                    color: isDarkMode ? 'white' : 'black', // Legend text color based on dark mode
                },
            },
            tooltip: {
                backgroundColor: isDarkMode ? '#333' : '#fff', // Tooltip background color
                titleColor: isDarkMode ? 'white' : 'black', // Tooltip title color
                bodyColor: isDarkMode ? 'white' : 'black', // Tooltip body color
                callbacks: {
                    label: function (tooltipItem) {
                        return `Parts: ${tooltipItem.raw}`; // Display the raw number of parts in the tooltip
                    },
                },
            },
        },
        data: {
            labels: ['Good Parts', 'Overdue Parts', 'Overflow Parts'], // Your labels
            datasets: [{
                data: [statusCounts.green, statusCounts.red, statusCounts.orange], // Your data values
                backgroundColor: isDarkMode ? 'rgba(75, 192, 192, 0.6)' : 'rgba(75, 192, 192, 0.2)', // Dynamic bar color based on dark mode
            }],
        },
    };


    const handleFilterByColor = (selectedColor) => {
        // Filter sparePartsData based on the expireAlertColor status
        const filteredData = sparePartsData.filter((part) => {
            // Map selectedColor to the corresponding expireAlertColor value
            const colorMapping = {
                green: 0,
                orange: 1,
                red: 2,
            };

            const alertColor = colorMapping[selectedColor];

            // If selectedColor is empty, return all data
            if (selectedColor === "") return true;

            // Match the expireAlertColor with the selected color
            return part.expireAlertColor === alertColor;
        });

        setDisplayData([...filteredData]);
    };

    return (
        <div className={`${isDarkMode ? 'bg-[#1e1e1e] text-white border-gray-700' : 'bg-[#f5f5f5] text-black'} flex flex-col items-center justify-center w-full h-screen`}>
            <div className="flex flex-wrap w-full">
                <ToastContainer />
                {/* Main Content Section */}
                <div className="w-full lg:w-[73%]">
                    <div className="px-5">
                        <ThemeProvider theme={isDarkMode ? darkTheme : lightTheme}>
                            <Card
                                sx={{
                                    borderRadius: 4,
                                    py: 2,
                                    px: 5,
                                    boxShadow: 3,
                                    backgroundColor: 'background.paper',
                                    border: '1px solid',
                                    borderColor: 'divider',
                                    transition: 'all 0.3s ease',
                                    '&:hover': {
                                        boxShadow: 6,
                                    }
                                }}
                            >
                                <Typography
                                    variant="h3"
                                    component="h2"
                                    sx={{
                                        fontWeight: 'bold',
                                        color: 'text.primary',
                                        mb: 2,
                                        fontSize: { xs: '1.5rem', md: '2rem' },
                                        display: 'flex',
                                        alignItems: 'center',
                                        '&:before': {
                                            content: '""',
                                            display: 'block',
                                            width: 4,
                                            height: 28,
                                            bgcolor: 'primary.main',
                                            mr: 2,
                                            borderRadius: 2
                                        }
                                    }}
                                >
                                    TV Dashboard
                                </Typography>

                                <Grid container spacing={3}>
                                    {/* Total Part */}
                                    <Grid item xs={12} sm={6} md={3}>
                                        <Card
                                            sx={{
                                                bgcolor: 'primary.main',
                                                color: 'primary.contrastText',
                                                borderRadius: 4,
                                                p: 4,
                                                height: '100%',
                                                display: 'flex',
                                                flexDirection: 'column',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                cursor: 'pointer',
                                                transition: 'transform 0.3s, box-shadow 0.3s',
                                                boxShadow: 4,
                                                '&:hover': {
                                                    transform: 'scale(1.03)',
                                                    boxShadow: 8,
                                                }
                                            }}
                                            onClick={() => handleFilterByColor('')}
                                        >
                                            <InventoryIcon sx={{ fontSize: 50 }} />
                                            <Typography variant="h3" component="div" mt={2} fontWeight="bold">
                                                {statusCounts.green + statusCounts.orange + statusCounts.red}
                                            </Typography>
                                            <Typography variant="h6" mt={1}>
                                                Total Part
                                            </Typography>
                                        </Card>
                                    </Grid>

                                    {/* Good Part (Green) */}
                                    <Grid item xs={12} sm={6} md={3}>
                                        <Card
                                            sx={{
                                                bgcolor: 'success.main',
                                                color: 'success.contrastText',
                                                borderRadius: 4,
                                                p: 4,
                                                height: '100%',
                                                display: 'flex',
                                                flexDirection: 'column',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                cursor: 'pointer',
                                                transition: 'transform 0.3s, box-shadow 0.3s',
                                                boxShadow: 4,
                                                '&:hover': {
                                                    transform: 'scale(1.03)',
                                                    boxShadow: 8,
                                                }
                                            }}
                                            onClick={() => handleFilterByColor('green')}
                                        >
                                            <CheckCircleIcon sx={{ fontSize: 50 }} />
                                            <Typography variant="h3" component="div" mt={2} fontWeight="bold">
                                                {statusCounts.green}
                                            </Typography>
                                            <Typography variant="h6" mt={1}>
                                                Good Part
                                            </Typography>
                                        </Card>
                                    </Grid>

                                    {/* Overflow Part (Orange) */}
                                    <Grid item xs={12} sm={6} md={3}>
                                        <Card
                                            sx={{
                                                bgcolor: 'warning.main',
                                                color: 'warning.contrastText',
                                                borderRadius: 4,
                                                p: 4,
                                                height: '100%',
                                                display: 'flex',
                                                flexDirection: 'column',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                cursor: 'pointer',
                                                transition: 'transform 0.3s, box-shadow 0.3s',
                                                boxShadow: 4,
                                                '&:hover': {
                                                    transform: 'scale(1.03)',
                                                    boxShadow: 8,
                                                }
                                            }}
                                            onClick={() => handleFilterByColor('orange')}
                                        >
                                            <WarningIcon sx={{ fontSize: 50 }} />
                                            <Typography variant="h3" component="div" mt={2} fontWeight="bold">
                                                {statusCounts.orange}
                                            </Typography>
                                            <Typography variant="h6" mt={1}>
                                                Overflow Part
                                            </Typography>
                                        </Card>
                                    </Grid>

                                    {/* Overdue Part (Red) */}
                                    <Grid item xs={12} sm={6} md={3}>
                                        <Card
                                            sx={{
                                                bgcolor: 'error.main',
                                                color: 'error.contrastText',
                                                borderRadius: 4,
                                                p: 4,
                                                height: '100%',
                                                display: 'flex',
                                                flexDirection: 'column',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                cursor: 'pointer',
                                                transition: 'transform 0.3s, box-shadow 0.3s',
                                                boxShadow: 4,
                                                '&:hover': {
                                                    transform: 'scale(1.03)',
                                                    boxShadow: 8,
                                                }
                                            }}
                                            onClick={() => handleFilterByColor('red')}
                                        >
                                            <ErrorIcon sx={{ fontSize: 50 }} />
                                            <Typography variant="h3" component="div" mt={2} fontWeight="bold">
                                                {statusCounts.red}
                                            </Typography>
                                            <Typography variant="h6" mt={1}>
                                                Overdue Part
                                            </Typography>
                                        </Card>
                                    </Grid>
                                </Grid>
                            </Card>

                            <Box
                                sx={{
                                    mt: 5,
                                    borderRadius: 4,
                                    py: 5,
                                    px: 5,
                                    boxShadow: 3,
                                    backgroundColor: 'background.paper',
                                    border: isDarkMode ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid rgba(0, 0, 0, 0.12)',
                                    transition: 'all 0.3s ease',
                                    '&:hover': {
                                        boxShadow: 6,
                                    }
                                }}
                            >
                                <Typography
                                    variant="h3"
                                    component="h2"
                                    sx={{
                                        fontWeight: 'bold',
                                        color: 'text.primary',
                                        mb: 2,
                                        fontSize: { xs: '1.5rem', md: '2rem' },
                                        display: 'flex',
                                        alignItems: 'center',
                                        '&:before': {
                                            content: '""',
                                            display: 'block',
                                            width: 4,
                                            height: 28,
                                            bgcolor: 'primary.main',
                                            mr: 2,
                                            borderRadius: 2
                                        }
                                    }}
                                >
                                    Parts Summary
                                </Typography>


                                {isLoading ? (
                                    <Box
                                        display="flex"
                                        justifyContent="center"
                                        alignItems="center"
                                        minHeight={300}
                                    >
                                        <CircularProgress
                                            size={60}
                                            thickness={4}
                                            color="secondary"
                                        />
                                    </Box>
                                ) : (
                                    <MaterialReactTable
                                        columns={columns}
                                        data={displayData}
                                        enableGlobalFilter={false}
                                        enableColumnFilters={false}
                                        enableColumnOrdering={false}
                                        enableDensityToggle={false}
                                        enableFullScreenToggle={false}
                                        enableSorting={false}
                                        enableColumnActions={false}
                                        enableHiding={false}
                                        enableToolbarInternalActions={false}
                                        enableTableFooter={false}
                                        enableBottomToolbar={false}
                                        enableTopToolbar={false}
                                        initialState={{
                                            density: 'comfortable',
                                            pagination: { pageSize: 10, pageIndex: 0 },
                                        }}
                                        muiSelectCheckboxProps={{
                                            color: 'secondary',
                                        }}
                                        muiTablePaperProps={{
                                            elevation: 0,
                                            sx: {
                                                backgroundColor: 'transparent',
                                                boxShadow: 'none'
                                            }
                                        }}
                                        muiTableContainerProps={{
                                            sx: {
                                                border: 'none',
                                                '&::-webkit-scrollbar': {
                                                    height: 10,
                                                    width: 10,
                                                },
                                                '&::-webkit-scrollbar-track': {
                                                    backgroundColor: isDarkMode ? '#333' : '#f5f5f5',
                                                },
                                                '&::-webkit-scrollbar-thumb': {
                                                    backgroundColor: isDarkMode ? '#555' : '#ccc',
                                                    borderRadius: 2,
                                                },
                                            }
                                        }}
                                        muiTableBodyCellProps={{
                                            sx: {
                                                backgroundColor: 'background.paper',
                                                color: 'text.primary',
                                                borderBottom: isDarkMode ? '1px solid rgba(81, 81, 81, 1)' : '1px solid rgba(224, 224, 224, 1)',
                                                fontSize: '1vw', // Increased from default
                                                '&:hover': {
                                                    backgroundColor: isDarkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.04)',
                                                }
                                            },
                                        }}
                                        muiTableHeadCellProps={{
                                            sx: {
                                                backgroundColor: isDarkMode ? 'rgba(30, 30, 30, 0.8)' : 'rgba(245, 245, 245, 0.8)',
                                                color: 'text.primary',
                                                fontWeight: 'bold',
                                                fontSize: '1.2vw', // Increased from 0.875rem
                                                borderBottom: isDarkMode ? '1px solid rgba(81, 81, 81, 1)' : '1px solid rgba(224, 224, 224, 1)',
                                                backdropFilter: 'blur(8px)',
                                            },
                                        }}
                                        muiTableBodyRowProps={{
                                            sx: {
                                                '&:nth-of-type(odd)': {
                                                    backgroundColor: isDarkMode ? 'rgba(30, 30, 30, 0.5)' : 'rgba(0, 0, 0, 0.02)',
                                                },
                                                '&:hover': {
                                                    backgroundColor: isDarkMode ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.03)',
                                                }
                                            }
                                        }}
                                        // Additional typography improvements
                                        muiTypographyProps={{
                                            variant: 'body1', // Default to body1 for better readability
                                        }}
                                        muiTableHeadRowProps={{
                                            sx: {
                                                '& .Mui-TableHeadCell-Content': {
                                                    fontSize: '1.1rem', // Ensure header text size
                                                }
                                            }
                                        }}
                                    />
                                )}
                            </Box>
                        </ThemeProvider>
                    </div>
                </div>

                {/* Pie Chart Section */}
                <div className="w-full lg:w-1/4 lg:mt-0 lg:justify-end">
                    <div className="py-4 px-5 self-start w-full">
                        <h2 className="text-xl font-bold mb-4 text-center">Parts Distribution</h2>
                        <Pie data={pieData} options={options} />
                    </div>
                    <div className='mt-10 py-4 px-5 self-start w-full'>
                        <h2 className="text-xl font-bold mb-4 text-center">Parts Count</h2>
                        <Bar data={barData} options={barOptions} /> {/* Bar chart displayed here */}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DashboardTV;
