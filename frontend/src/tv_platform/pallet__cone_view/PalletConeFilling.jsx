import React, { useState, useEffect } from 'react';
import { Box, Typography, LinearProgress } from '@mui/material';

const PalletConeFilling = ({ pallet_info }) => {
    const [currentConeCount, setCurrentConeCount] = useState(0);
    const [noOfRows, setNoOfRows] = useState(0);
    const [noOfColumns, setNoOfColumns] = useState(0);
    const [noOfLayers, setNoOfLayers] = useState(0);
    const [materialName, setMaterialName] = useState('');
    const [getTotalLayer, setGetTotalLayer] = useState(0);
    const [getCurrentRowTop, setGetCurrentRowTop] = useState(0);
    const [getCurrentRowTopLast, setGetCurrentRowTopLast] = useState(0);

    useEffect(() => {
        if (pallet_info) {
            setCurrentConeCount(pallet_info.current_cone_count);
            setNoOfRows(pallet_info.no_of_row);
            setNoOfColumns(pallet_info.no_of_column);
            setNoOfLayers(pallet_info.no_of_layer);
            setMaterialName(pallet_info.pc_no);
        }
    }, [pallet_info]);

    useEffect(() => {
        if (currentConeCount > 0) {
            setGetTotalLayer(Math.ceil(currentConeCount / (noOfColumns * noOfRows)));
        }
    }, [currentConeCount, noOfColumns, noOfRows]);

    useEffect(() => {
        if (getTotalLayer > 0) {
            let lastLayerCount = currentConeCount % (noOfColumns * noOfRows);
            if (lastLayerCount > 0) {
                setGetCurrentRowTop(Math.ceil(lastLayerCount / noOfColumns));
                setGetCurrentRowTopLast(lastLayerCount % (noOfColumns));
            }
        }
    }, [getTotalLayer, currentConeCount, noOfColumns, noOfRows]);

    const calculateFillPercentage = () => {
        const totalCapacity = noOfRows * noOfColumns * noOfLayers;
        return totalCapacity > 0 ? Math.round((currentConeCount / totalCapacity) * 100) : 0;
    };

    return (
        <Box sx={{ mt: ".5vw" }}>
            {currentConeCount === 0 ? (
                <Typography color="error" variant="body2">Station is empty</Typography>
            ) : (
                <>
                    <Box sx={{ mb: ".5vw" }}>
                        <Typography variant="subtitle2" gutterBottom>
                            Filling Progress
                        </Typography>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                            <LinearProgress
                                variant="determinate"
                                value={calculateFillPercentage()}
                                sx={{
                                    height: '0.6vw', // Changed from 10px
                                    flexGrow: 1,
                                    borderRadius: '0.3vw' // Changed from 5px
                                }}
                            />
                            <Typography variant="body2" color="text.secondary">
                                {calculateFillPercentage()}%
                            </Typography>
                        </Box>
                    </Box>

                    <Box sx={{ mb: 2 }}>
                        <Typography variant="subtitle2" gutterBottom>
                            Side View (Layers: {getTotalLayer}/{noOfLayers})
                        </Typography>
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                            {Array.from({ length: getTotalLayer }).map((_, i) => (
                                <Box key={`row-${i}`} sx={{ display: 'flex' }}>
                                    {Array.from({ length: noOfRows }).map((_, j) => (
                                        <Box
                                            key={`cone-${i}-${j}`}
                                            component="img"
                                            sx={{ width: '1.9vw', height: '1.9vw' }}
                                            src="/assert/cotton_cone_side.png"
                                            alt="cotton cone"
                                        />
                                    ))}
                                </Box>
                            ))}
                        </Box>
                    </Box>

                    <Box>
                        <Typography variant="subtitle2" gutterBottom>
                            {/* Current layer count vs total layers */}


                            {/* Current row count vs total rows in current layer */}
                            {currentConeCount > 0 && (
                                <>
                                    <br />
                                    Top Layer : {getCurrentRowTop == 0 ? 4 : getCurrentRowTop}/{noOfRows}
                                </>
                            )}
                        </Typography>
                        <Box sx={{
                            display: 'flex',
                            flexDirection: 'column',
                            maxHeight: 'calc(1.9vw * 8)', // Limit container height
                            overflowY: 'auto', // Add scroll if needed
                            padding: '0.2vw',
                            borderRadius: '0.5vw'
                        }}>
                            {Array.from({ length: getCurrentRowTop }).map((_, i) => (
                                <Box
                                    key={`row-${i}`}
                                    sx={{
                                        display: 'flex',
                                        height: '1.9vw' // Fixed row height
                                    }}
                                >
                                    {(i === getCurrentRowTop - 1 && getCurrentRowTopLast > 0)
                                        ? Array.from({ length: getCurrentRowTopLast }).map((_, j) => (
                                            <Box
                                                key={`cone-${i}-${j}`}
                                                component="img"
                                                sx={{
                                                    width: '1.9vw',
                                                    height: '1.9vw',
                                                    objectFit: 'contain' // Ensure image fits
                                                }}
                                                src="/assert/cotton_cone_top.png"
                                                alt="cotton cone"
                                            />
                                        ))
                                        : Array.from({ length: noOfColumns }).map((_, j) => (
                                            <Box
                                                key={`cone-${i}-${j}`}
                                                component="img"
                                                sx={{
                                                    width: '1.9vw',
                                                    height: '1.9vw',
                                                    objectFit: 'contain'
                                                }}
                                                src="/assert/cotton_cone_top.png"
                                                alt="cotton cone"
                                            />
                                        ))
                                    }
                                </Box>
                            ))}
                            {currentConeCount > 0 && currentConeCount % (noOfColumns * noOfRows) === 0 && (
                                Array.from({ length: noOfRows }).map((_, i) => (
                                    <Box
                                        key={`row-${i}`}
                                        sx={{
                                            display: 'flex',
                                            height: '1.9vw'
                                        }}
                                    >
                                        {Array.from({ length: noOfColumns }).map((_, j) => (
                                            <Box
                                                key={`cone-${i}-${j}`}
                                                component="img"
                                                sx={{
                                                    width: '1.9vw',
                                                    height: '1.9vw',
                                                    objectFit: 'contain'
                                                }}
                                                src="/assert/cotton_cone_top.png"
                                                alt="cotton cone"
                                            />
                                        ))}
                                    </Box>
                                ))
                            )}
                        </Box>
                    </Box>
                </>
            )}
        </Box>
    );
};

export default PalletConeFilling;