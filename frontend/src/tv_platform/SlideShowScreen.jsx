import React, { useState, useEffect } from 'react';
import LoopTV from './loop1_loop2/LoopTV';
import Screen1 from './Screen1';
import Total_layout from './total_layout/Total_layout';
import AlarmPage from './AlarmPage';
import LiveAlarmPage from './LiveAlarmPage';
import { motion, AnimatePresence } from 'framer-motion';

const screens = [LoopTV, Screen1, Total_layout, AlarmPage, LiveAlarmPage];
const intervalTime = 8000; // 10 seconds per screen

const SlideShowScreen = () => {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setIndex((prevIndex) => (prevIndex + 1) % screens.length);
    }, intervalTime);

    return () => clearInterval(interval);
  }, []); // ✅ No `index` dependency, so it runs only once

  const CurrentScreen = screens[index];

  return (
    <div >
      <AnimatePresence mode="wait">
        <motion.div
          key={index}
          initial={{ x: "100%", opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: "-100%", opacity: 0 }}
          transition={{ duration: 1, ease: "easeInOut" }}
        >
          <CurrentScreen />
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export default SlideShowScreen;
