import React, { useState, useEffect } from 'react';
import Total_layout from './total_layout/Total_layout';
// import PalletConeView from './pallet__cone_view/PalletConeView';
// import AlarmPage from './AlarmPage';
import LiveAlarmPage from './LiveAlarmPage';
import DashboardTV from './Dashboard/DashboardTV';
import { motion, AnimatePresence } from 'framer-motion';

const SlideShowWindow = () => {
    const [currentSlide, setCurrentSlide] = useState(0);

    const screens = [
        (props) => <Total_layout {...props} />, 
        (props) => <LiveAlarmPage {...props} />,
        // (props) => <DashboardTV {...props} />,
        
    ];

    const handleAcknowledge = () => {
        setCurrentSlide((prevSlide) => (prevSlide + 1) % screens.length);
    };

    const CurrentScreen = screens[currentSlide];

    return (
        <div className="w-full h-full">
            <AnimatePresence mode="wait">
                <motion.div
                    key={currentSlide}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.5 }}
                    className="w-full h-full"
                >
                    <CurrentScreen onAcknowledge={handleAcknowledge} />
                </motion.div>
            </AnimatePresence>
        </div>
    );
};

export default SlideShowWindow;
