import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate } from "react-router-dom";
import axios from 'axios';

import './App.css';
import LoopTV from './tv_platform/loop1_loop2/LoopTV';
import Screen1 from './tv_platform/Screen1';
import Total_layout from './tv_platform/total_layout/Total_layout';
import AlarmPage from './tv_platform/AlarmPage';
import LiveAlarmPage from './tv_platform/LiveAlarmPage';
import SlideShowScreen from './tv_platform/SlideShowScreen';
import AGVController from './testing/AGVController';
// import LoginPage from './SignIn/LoginPage';
import ProtectedRoute from './Components/ProtectedRoute';
import PalletConeView from './tv_platform/pallet__cone_view/PalletConeView';
import SlideShowWindow from './tv_platform/SlideShowWindow';
import DashboardTV from './tv_platform/Dashboard/DashboardTV';
import Error404 from './ErrorPage/Error404';
import Error500 from './ErrorPage/Error500';
import { API_URL, getAuthHeaders } from './Comman';

axios.defaults.withCredentials = true;

function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}

function AppContent() {
  const [serverError, setServerError] = useState(false); // New state for server errors
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(localStorage.getItem('theme') === 'dark');

  const navigate = useNavigate();

  useEffect(() => {
    const checkAuthentication = async () => {
      try {
        const response = await axios.get(`${API_URL}/auth`, {
          timeout: 5000 // Set timeout to 5 seconds
        });

        if (response.status === 200) {
          localStorage.setItem("username", response.data.userData.username);
          localStorage.setItem("usertype", response.data.userData.usertype);
          setServerError(false);
        }
      } catch (error) {
        console.error("Error checking authentication:", error);
        // Check if it's a server error (500) or network error
        if (error.response?.status === 500 || error.code === 'ECONNABORTED' || error.code === 'ERR_NETWORK') {
          setServerError(true);
        }
      }
    };

    checkAuthentication();
  }, []);



  const toggleMenu = () => {
    setIsMenuOpen(prev => !prev);
  };

  const toggleTheme = () => {
    setIsDarkMode(prevMode => {
      const newMode = !prevMode;
      localStorage.setItem('theme', newMode ? 'dark' : 'light');
      return newMode;
    });
  };
  if (serverError) {
    return <Error500 />;
  }

  return (
    <div className="flex w-full">
      <div className={`flex-1 transition-all duration-300 ${!isMenuOpen ? '' : 'ml-0'}`}>
        <div className="">
          <Routes>
            {/* Show Error500 for server errors on any protected route */}
            {serverError && <Route path="*" element={<Error500 />} />}

            {/* Protected Routes */}
            {!serverError && renderProtectedRoute('/loop-tv', LoopTV)}
            {!serverError && renderProtectedRoute('/maintenance_TV', DashboardTV)}
            {!serverError && renderProtectedRoute('/screen1', Screen1)}
            {!serverError && renderProtectedRoute('/total-layout', Total_layout)}
            {!serverError && renderProtectedRoute('/alarm-page', AlarmPage)}
            {!serverError && renderProtectedRoute('/live-alarm-page', LiveAlarmPage)}
            {!serverError && renderProtectedRoute('/slideshow-screen', SlideShowScreen)}
            {!serverError && renderProtectedRoute('/agv-controller', AGVController)}
            {!serverError && renderProtectedRoute('/pallet-cone-view', PalletConeView)}
            {!serverError && renderProtectedRoute('/sl', SlideShowWindow)}
            {/* Public Route for Login */}
            {/* {!serverError && <Route path="/login" element={<LoginPage isDarkMode={isDarkMode} />} />} */}

            {/* Redirect authenticated users from login to home */}
            {/* {!serverError && <Route path="/login" element={<Navigate to="/total-layout" />} />} */}

            {/* Default route for authenticated users */}
            {!serverError && <Route path="/" element={<Navigate to="/total-layout" />} />}

            {/* 404 Not Found Route */}
            <Route path="*" element={<Error404 />} />
            {/* {!serverError && (
              <Route
                path="*"
                element={<Navigate to="/login" />}
              />
            )} */}
          </Routes>
        </div>
      </div>
    </div>
  );
}

const renderProtectedRoute = (path, Component) => (
  <Route
    path={path}
    element={<Component />}
  />
);

export default App;
