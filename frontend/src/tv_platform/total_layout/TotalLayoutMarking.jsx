import React from 'react'

const TotalLayoutMarking = () => {
    return (
        <div>
            <div className='absolute translate-x-[-48vw] translate-y-[13vw] text-right'>
                <div className='total-layout-text mb-[2.6vw]'>Pallet Base Stacker-3</div>
                <div className='total-layout-text mb-[2.6vw]'>Separator Base Stacker-2</div>
                <div className='total-layout-text '>Loading/Un-Loading Stacker-1</div>
            </div>
            <div className='absolute translate-x-[-5.1vw] translate-y-[1.7vw] text-right'>
                <div className='total-layout-text mb-[8.6vw]'>YCP-3</div>
                <div className='total-layout-text mb-[8.3vw]'>YCP-2</div>
                <div className='total-layout-text '>YCP-1</div>
            </div>
            <div className='absolute translate-x-[30vw] translate-y-[-22vw] text-right'>
                <div className='total-layout-text mb-[7vw]'>Loop-1</div>
                <div className='total-layout-text mb-[7vw]'>Loop-2</div>
                <div className='total-layout-text translate-x-[-17vw] '>Loop-3</div>
            </div>
        </div>
    )
}

export default TotalLayoutMarking