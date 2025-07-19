import React, { useState, useEffect } from 'react'
import { Tooltip } from '@mui/material'

const YCP = ({ ycpData, rgvInitialized }) => {
  const [ycp1, setYCP1] = useState()
  const [ycp2, setYCP2] = useState()
  const [ycp3, setYCP3] = useState()
  useEffect(() => {
    if (ycpData) {
      setYCP1(ycpData.find(anim => anim.ycp_name === 'ycp1'))
      setYCP2(ycpData.find(anim => anim.ycp_name === 'ycp2'))
      setYCP3(ycpData.find(anim => anim.ycp_name === 'ycp3'))
    }
  }, [ycpData])
  useEffect(() => {
    console.log(ycp3)
  }, [ycp3])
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
    </>
  )
}

export default YCP