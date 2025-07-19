import React, { useState, useEffect, useRef } from 'react';
import { fetchpalletStationData } from '../TvApi';
import { API_URL } from "../../Comman";
import { io } from 'socket.io-client';
import PalletConeFilling from './PalletConeFilling';
import { Tabs, Tab, Box, CircularProgress, Typography, Chip, Paper } from '@mui/material';
import { styled } from '@mui/material/styles';

// Styled components
const StationCard = styled(Paper)(({ theme }) => ({
  padding: theme.spacing(2),
  margin: theme.spacing(1),
  minWidth: '16vw', // Changed from 300px
  borderRadius: '12px',
  boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
  transition: 'transform 0.2s',
  '&:hover': {
    transform: 'translateY(-2px)'
  }
}));

const StatusIndicator = styled('div')(({ status }) => ({
  width: '.8vw',
  height: '.8vw',
  borderRadius: '50%',
  backgroundColor: status === 1 ? '#4CAF50' : '#F44336',
  marginRight: '.8vw',
  display: 'inline-block'
}));

// Group palletStationData by IP address
const groupByIpAddress = (data) => {
  if (!Array.isArray(data)) return {};
  return data.reduce((groups, item) => {
    const ip = item.ipaddress;
    if (!groups[ip]) {
      groups[ip] = [];
    }
    groups[ip].push(item);
    return groups;
  }, {});
};

function TabPanel(props) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`scrollable-auto-tabpanel-${index}`}
      aria-labelledby={`scrollable-auto-tab-${index}`}
      {...other}
    >
      {value === index && (
        <Box sx={{ p: 2 }}>
          {children}
        </Box>
      )}
    </div>
  );
}

const PalletConeView = ({ onAcknowledge }) => {
  const [connectionStatus, setConnectionStatus] = useState('disconnected');
  const [error, setError] = useState(null);
  const [palletStationData, setPalletStationData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [value, setValue] = useState(0);
  const [tabChangeInterval, setTabChangeInterval] = useState(5000); // 15 seconds per tab
  const [scrollInterval, setScrollInterval] = useState(5000); // 5 seconds per scroll
  const scrollContainerRef = useRef(null);
  const innerContentRef = useRef(null);
  const tabPanelRefs = useRef({});
  const [isScrollComplete, setIsScrollComplete] = useState(false);


  const groupedData = groupByIpAddress(palletStationData);
  const ipAddresses = Object.keys(groupedData);

  const handleChange = (event, newValue) => {
    setValue(newValue);
  };
  useEffect(() => {
    if (!isScrollComplete || ipAddresses.length <= 1) return;

    let timer;

    if (value + 1 >= ipAddresses.length) {
      timer = setTimeout(() => {
        if (onAcknowledge) {
          onAcknowledge();
        }
      }, 10000); // 10 seconds
    } else {
      timer = setTimeout(() => {
        setValue((prevValue) => (prevValue + 1) % ipAddresses.length);
      }, tabChangeInterval);
    }

    return () => clearTimeout(timer);
  }, [value, ipAddresses.length, tabChangeInterval, isScrollComplete, onAcknowledge]);
  // Auto-scroll station cards horizontally
  useEffect(() => {
    const scrollContainer = scrollContainerRef.current;
    const innerContent = innerContentRef.current;
    if (!scrollContainer || !innerContent) return;
    let isPaused = false;
    let animationFrameId;
    let startTime;
    let duration;
    let maxScroll;
    let startPosition = 0;
    let savedProgress = 0;

    setIsScrollComplete(false);
    const getMaxScroll = () => {
      const max = innerContent.clientWidth - (window.innerWidth - (window.innerWidth / 30));
      console.log(scrollContainer.clientWidth, window.innerWidth)
      console.log('[Debug] clientWidth:', innerContent.clientWidth, 'innerWidth:', window.innerWidth, 'maxScroll:', max);
      return max;
    };
    const setupAnimation = () => {
      maxScroll = getMaxScroll();
      if (maxScroll <= 0) {
        setIsScrollComplete(true);
        return false;
      }
      duration = (maxScroll / 230) * 4000;
      return true;
    };
    if (!setupAnimation()) return;

    const handleResize = () => {
      if (!setupAnimation()) return;
      startPosition = parseFloat(getComputedStyle(innerContent).transform.split(',')[4]) || 0;
      startTime = undefined;
    };

    const handleMouseDown = () => {
      isPaused = true;
      cancelAnimationFrame(animationFrameId);
    };

    const handleMouseUp = () => {
      if (!isPaused) return;
      isPaused = false;
      startTime = performance.now() - (savedProgress * duration);
      animationFrameId = requestAnimationFrame(animateScroll);
    };

    window.addEventListener('resize', handleResize);
    scrollContainer.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);

    const animateScroll = (timestamp) => {
      if (!startTime) startTime = timestamp;
      if (isPaused) return;

      const elapsed = timestamp - startTime;
      const progress = Math.min(elapsed / duration, 1);
      savedProgress = progress;
      const translateX = startPosition - (maxScroll * progress);

      innerContent.style.transform = `translateX(${translateX}px)`;

      if (progress < 1) {
        animationFrameId = requestAnimationFrame(animateScroll);
      } else {
        setIsScrollComplete(true);
      }
    };

    animationFrameId = requestAnimationFrame(animateScroll);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      scrollContainer.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [palletStationData, scrollContainerRef.current, innerContentRef.current, value]);
  const fetchData = async () => {
    try {
      setLoading(true);
      const data = await fetchpalletStationData();
      if (Array.isArray(data)) {
        setPalletStationData(data);
      } else {
        console.log('Expected array but got:', data);
        // setError('Invalid data format received from server');
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      setError(error.message || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const socketUrl = new URL(API_URL);
    socketUrl.pathname = '';
    const wsUrl = socketUrl.toString().replace(/^http/, 'ws');
    fetchData();

    const newSocket = io(wsUrl, {
      transports: ['websocket'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });

    newSocket.on('connection_response', (data) => {
      setConnectionStatus('connected');
      setError(null);
    });

    newSocket.on('disconnect', (reason) => {
      setConnectionStatus('disconnected');
    });

    newSocket.on('connect_error', (error) => {
      setConnectionStatus('connection_error');
      setError(error.message || 'Connection error');
    });

    newSocket.on('pallet_station_live_data_update', (data) => {
      if (Array.isArray(data?.data)) {
        console.log('Received live data update:', data.data);
        setPalletStationData(data.data);
      }
    });

    newSocket.on('pallet_station_error', (error) => {
      setError(error.error || 'Server error');
    });

    return () => {
      newSocket.disconnect();
    };
  }, []);

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="200px">
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Box p={3} color="error.main">
        <Typography color="error">{error}</Typography>
      </Box>
    );
  }

  if (ipAddresses.length === 0) {
    return (
      <Box p={3}>
        <Typography>No pallet station data available</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ p: ".5vw" }}>
      <div>Ineer Scroll:{innerContentRef?.current?.clientWidth}, Outer Scroll:{scrollContainerRef?.current?.clientWidth}, Window:{window.innerWidth}, , Window:{window.innerWidth}</div>
      <Typography variant="h5" gutterBottom sx={{ mb: ".2vw", fontWeight: 'bold', fontSize: "1vw" }}>
        Pallet Station Monitoring
      </Typography>

      <Tabs
        value={value}
        onChange={handleChange}
        indicatorColor="primary"
        textColor="primary"
        variant="scrollable"
        scrollButtons="auto"
        sx={{ mb: "0vw" }}
      >
        {ipAddresses.map((ip, index) => (
          <Tab
            key={ip}
            label={
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <StatusIndicator status={1} />
                <span>Loop - {ip == '172.27.0.131' ? '3' : ip == '172.27.0.66' ? '2' : '1'}</span>
              </Box>
            }
          />
        ))}
      </Tabs>

      {ipAddresses.map((ip, index) => (
        <TabPanel
          key={ip}
          value={value}
          index={index}
          ref={el => tabPanelRefs.current[index] = el}
        >
          <Box
            ref={scrollContainerRef}
            className="station-cards-container"
            sx={{
              width: '100vw', // Changed from 100%
              display: 'flex',
              flexWrap: 'nowrap',
              gap: '0vw', // Changed from theme.spacing(2)
              overflow: 'hidden',
              position: 'relative',
              scrollbarWidth: 'none',
              '&::-webkit-scrollbar': {
                display: 'none'
              },
              margin: '0px'
            }}
          >
            <Box sx={{
              display: 'flex',
              willChange: 'transform', // Optimize for animation
            }} ref={innerContentRef}>
              {groupedData[ip].map((item, itemIndex) => (
                <StationCard elevation={3} key={`${ip}-${itemIndex}`}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0 }}>
                    <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                      {item.station_code
                        .split("_")
                        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
                        .join(" ")}
                    </Typography>
                    <Chip
                      label={item.start_end_process ? 'Active' : 'Inactive'}
                      color={item.start_end_process ? 'success' : 'error'}
                      size="small"
                    />
                  </Box>

                  <Box sx={{ mb: 2 }}>
                    <Typography variant="body2" color="text.secondary">
                      PC: {item.pc_no} | IP: {item.ipaddress}
                    </Typography>
                  </Box>

                  <PalletConeFilling pallet_info={item} />

                  <Box sx={{ mt: 2, display: 'flex', justifyContent: 'space-between' }}>
                    <Typography variant="body2">
                      <strong>Cones:</strong> {item.current_cone_count}
                      {/* ({item.total_cone_count}) */}
                    </Typography>
                    <Typography variant="body2">
                      <strong>Pallets:</strong> {item.total_pallet_count}
                    </Typography>
                  </Box>

                  <Box sx={{ mt: 1 }}>
                    <Typography variant="caption" color="text.secondary">
                      Last updated: {item.updated_at || 'N/A'}
                    </Typography>
                  </Box>

                  {item.alarm_message && (
                    <Box sx={{ mt: 1, p: 1, bgcolor: 'error.light', borderRadius: 1 }}>
                      <Typography variant="body2" color="error.contrastText">
                        ⚠️ {item.alarm_message}
                      </Typography>
                    </Box>
                  )}
                </StationCard>
              ))}
            </Box>
          </Box>
        </TabPanel>
      ))}
    </Box>
  );
};

export default PalletConeView;