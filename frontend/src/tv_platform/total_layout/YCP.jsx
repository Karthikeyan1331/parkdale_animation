import React, { useState, useEffect } from 'react'
import { Tooltip } from '@mui/material'

const YCP = ({ ycpData, rgvInitialized }) => {
  const [ycp1, setYCP1] = useState(null);
  const [ycp2, setYCP2] = useState(null);
  const [ycp3, setYCP3] = useState(null);
  const [ycp1MaterialData, setYCP1MaterialData] = useState({ front: [], back: [] });
  const [ycp2MaterialData, setYCP2MaterialData] = useState({ front: [], back: [] });
  const [ycp3MaterialData, setYCP3MaterialData] = useState({ front: [], back: [] });

  useEffect(() => {
    if (ycpData) {
      setYCP1(ycpData.find(anim => anim.ycp_name === 'ycp1') || null);
      setYCP2(ycpData.find(anim => anim.ycp_name === 'ycp2') || null);
      setYCP3(ycpData.find(anim => anim.ycp_name === 'ycp3') || null);
    }
  }, [ycpData]);

  useEffect(() => {
    // Update YCP1 material data
    if (ycp1) {
      const frontArray = ycp1.front_pc ? ycp1.front_pc.split(',').slice(0, ycp1.pallet_count_front) : [];
      const backArray = ycp1.back_pc ? ycp1.back_pc.split(',').slice(0, ycp1.pallet_count_back) : [];
      setYCP1MaterialData({
        front: frontArray.reverse(),
        back: backArray
      });
    } else {
      setYCP1MaterialData({ front: [], back: [] });
    }
  }, [ycp1]);

  useEffect(() => {
    // Update YCP2 material data
    if (ycp2) {
      const frontArray = ycp2.front_pc ? ycp2.front_pc.split(',').slice(0, ycp2.pallet_count_front) : [];
      const backArray = ycp2.back_pc ? ycp2.back_pc.split(',').slice(0, ycp2.pallet_count_back) : [];
      setYCP2MaterialData({
        front: frontArray.reverse(),
        back: backArray
      });
    } else {
      setYCP2MaterialData({ front: [], back: [] });
    }
  }, [ycp2]);

  useEffect(() => {
    // Update YCP3 material data
    if (ycp3) {
      const frontArray = ycp3.front_pc ? ycp3.front_pc.split(',').slice(0, ycp3.pallet_count_front) : [];
      const backArray = ycp3.back_pc ? ycp3.back_pc.split(',').slice(0, ycp3.pallet_count_back) : [];
      setYCP3MaterialData({
        front: frontArray.reverse(),
        back: backArray
      });
    } else {
      setYCP3MaterialData({ front: [], back: [] });
    }
  }, [ycp3]);
  return (
    <>
      {ycp3?.alarm_status !== 0 && (
        <div className='absolute translate-y-[-10vw] translate-x-[1vw]  w-[60vw] z-[22]'>
          <div
            className="text-red-600 alarm_blink absolute flex items-center justify-center w-[13vw] text-[.88vw] font-bold z-[20] opacity-100 cursor-pointer"
            style={{
              transform: `translate(17.8vw, 13vw)`,
              transition: rgvInitialized ? 'transform 2s' : 'none',
            }}
          >
            {ycp3?.alarm_message !== null && ycp3?.alarm_message !== '' ? ycp3?.alarm_message : ycp3?.alarm_status}
          </div>
        </div>
      )}

      {ycp2?.alarm_status !== 0 && (
        <div className='absolute translate-y-[-10vw] translate-x-[1vw]  w-[60vw] z-[22]'>
          <div
            className="text-red-600 alarm_blink absolute flex items-center justify-center w-[13vw] text-[.88vw] font-bold z-[20] opacity-100 cursor-pointer"
            style={{
              transform: `translate(17.8vw, 23vw)`,
              transition: rgvInitialized ? 'transform 2s' : 'none',
            }}
          >
            {ycp2?.alarm_message !== null && ycp2?.alarm_message !== '' ? ycp2?.alarm_message : ycp2?.alarm_status}
          </div>
        </div>
      )}

      {ycp1?.alarm_status !== 0 && (
        <div className='absolute translate-y-[-10vw] translate-x-[1vw]  w-[60vw] z-[22]'>
          <div
            className="text-red-600 alarm_blink absolute flex items-center justify-center w-[13vw] text-[.88vw] font-bold z-[20] opacity-100 cursor-pointer"
            style={{
              transform: `translate(17.8vw, 33vw)`,
              transition: rgvInitialized ? 'transform 2s' : 'none',
            }}
          >
            {ycp1?.alarm_message !== null && ycp1?.alarm_message !== '' ? ycp1?.alarm_message : ycp1?.alarm_status}
          </div>
        </div>
      )}

      {Array.from({ length: ycp3?.pallet_count_front || 0 }).map((_, i) => (
        <img
          key={i}
          src='/assert/pallet1.png'
          className='absolute w-[2.5vw]'
          style={{
            transform: `translate(${-25.8 + (2.3 * i)}vw, 3.3vw) rotate(90deg)`,
          }}
        />
      ))}
      {Array.from({ length: ycp3?.pallet_count_front || 0 }).map((_, i) => (
        <div
          key={i}
          className='absolute text-[1vw] text-slate-950'
          style={{
            WebkitTextStroke: '.05vw white',
            textStroke: '.01vw white',
            fontFamily: '"BBH Sans Hegarty", sans-serif',
            fontWeight: 400,
            fontStyle: 'normal',
            transform: `translate(${-25.8 + (2.3 * i)}vw, 3.3vw) rotate(90deg)`,
          }}
        >PC-{ycp3MaterialData.front[i]}</div>
      ))}
      {Array.from({ length: (ycp3?.pallet_count_back) || 0 }).map((_, i) => (
        <img
          key={i}
          src='/assert/pallet1.png'
          className='absolute w-[2.5vw]'
          style={{
            transform: `translate(${16.5 - (2.3 * i)}vw, 3.3vw) rotate(90deg)`,
          }}
        />
      ))}
      {Array.from({ length: (ycp3?.pallet_count_back) || 0 }).map((_, i) => (
        <div
          key={i}
          src='/assert/pallet1.png'
          className='absolute text-[1vw] text-slate-950'
          style={{

            WebkitTextStroke: '.05vw white',
            textStroke: '.01vw white',
            fontFamily: '"BBH Sans Hegarty", sans-serif',
            fontWeight: 400,
            fontStyle: 'normal',
            transform: `translate(${16.5 - (2.3 * i)}vw, 3.3vw) rotate(90deg)`,
          }}
        >PC-{ycp3MaterialData.back[i]}</div>
      ))}
      {Array.from({ length: ycp2?.pallet_count_front || 0 }).map((_, i) => (
        <img
          key={i}
          src='/assert/pallet1.png'
          className='absolute w-[2.5vw]'
          style={{
            transform: `translate(${-25.8 + (2.3 * i)}vw, 13.35vw) rotate(90deg)`,
          }}
        />
      ))}
      {Array.from({ length: ycp2?.pallet_count_front || 0 }).map((_, i) => (
        <div
          key={i}
          className='absolute text-[1vw] text-slate-950'
          style={{
            WebkitTextStroke: '.05vw white',
            textStroke: '.01vw white',
            fontFamily: '"BBH Sans Hegarty", sans-serif',
            fontWeight: 400,
            fontStyle: 'normal',
            transform: `translate(${-25.8 + (2.3 * i)}vw, 13.35vw) rotate(90deg)`,
          }}
        >PC-{ycp2MaterialData.front[i]}</div>
      ))}
      {Array.from({ length: (ycp2?.pallet_count_back) || 0 }).map((_, i) => (
        <img
          key={i}
          src='/assert/pallet1.png'
          className='absolute w-[2.5vw]'
          style={{
            transform: `translate(${16.5 - (2.3 * i)}vw, 13.35vw) rotate(90deg)`,
          }}
        />
      ))}
      {Array.from({ length: (ycp2?.pallet_count_back) || 0 }).map((_, i) => (
        <div
          key={i}
          className='absolute text-[1vw] text-slate-950'
          style={{
            WebkitTextStroke: '.05vw white',
            textStroke: '.01vw white',
            fontFamily: '"BBH Sans Hegarty", sans-serif',
            fontWeight: 400,
            fontStyle: 'normal',
            transform: `translate(${16.5 - (2.3 * i)}vw, 13.35vw) rotate(90deg)`,
          }}
        >PC-{ycp2MaterialData.back[i]}</div>
      ))}
      {Array.from({ length: ycp1?.pallet_count_front || 0 }).map((_, i) => (
        <img
          key={i}
          src='/assert/pallet1.png'
          className='absolute w-[2.5vw]'
          style={{
            transform: `translate(${-25.8 + (2.3 * i)}vw, 23.3vw) rotate(90deg)`,
          }}
        />
      ))}
      {Array.from({ length: ycp1?.pallet_count_front || 0 }).map((_, i) => (
        <div
          key={i}
          className='absolute text-[1vw] text-slate-950'
          style={{
            WebkitTextStroke: '.05vw white',
            textStroke: '.01vw white',
            fontFamily: '"BBH Sans Hegarty", sans-serif',
            fontWeight: 400,
            fontStyle: 'normal',
            transform: `translate(${-25.8 + (2.3 * i)}vw, 23.3vw) rotate(90deg)`,
          }}
        >PC-{ycp1MaterialData.front[i]}</div>
      ))}
      {Array.from({ length: (ycp1?.pallet_count_back) || 0 }).map((_, i) => (
        <img
          key={i}
          src='/assert/pallet1.png'
          className='absolute w-[2.5vw]'
          style={{
            transform: `translate(${16.5 - (2.3 * i)}vw, 23.3vw) rotate(90deg)`,
          }}
        />
      ))}
      {Array.from({ length: (ycp1?.pallet_count_back) || 0 }).map((_, i) => (
        <div
          key={i}
          className='absolute text-[1vw] text-slate-950'
          style={{
            WebkitTextStroke: '.05vw white',
            textStroke: '.01vw white',
            fontFamily: '"BBH Sans Hegarty", sans-serif',
            fontWeight: 400,
            fontStyle: 'normal',
            transform: `translate(${16.5 - (2.3 * i)}vw, 23.3vw) rotate(90deg)`,
          }}
        >PC-{ycp1MaterialData.back[i]}</div>
      ))}
    </>
  )
}

export default YCP