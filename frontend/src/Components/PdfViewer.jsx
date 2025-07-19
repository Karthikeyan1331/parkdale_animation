import React, { useState, useEffect } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import {
    Box,
    LinearProgress,
    Typography,
    Button,
    IconButton,
    TextField,
    Paper,
    Divider,
    Tooltip
} from '@mui/material';
import {
    ZoomIn as ZoomInIcon,
    ZoomOut as ZoomOutIcon,
    NavigateBefore as PrevIcon,
    NavigateNext as NextIcon,
    FirstPage as FirstPageIcon,
    LastPage as LastPageIcon,
    Download as DownloadIcon
} from '@mui/icons-material';
// Set worker path
pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.mjs`;

const PdfViewer = ({ pdfUrl, defaultPage = 1 }) => {
    const [numPages, setNumPages] = useState(null);
    const [pageNumber, setPageNumber] = useState(defaultPage);
    const [pageInput, setPageInput] = useState(defaultPage);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [scale, setScale] = useState(1.0);

    // Handle URL changes and default page updates
    useEffect(() => {
        setPageNumber(defaultPage);
        setPageInput(defaultPage);
    }, [pdfUrl, defaultPage]);

    function onDocumentLoadSuccess({ numPages }) {
        setNumPages(numPages);
        setLoading(false);

        // Ensure default page is within valid range
        if (defaultPage > numPages) {
            setPageNumber(numPages);
            setPageInput(numPages);
        }
    }

    function onDocumentLoadError(error) {
        setError('Failed to load PDF. Please try again or download the manual.');
        setLoading(false);
        console.error('PDF load error:', error);
    }

    const goToFirstPage = () => {
        setPageNumber(1);
        setPageInput(1);
    };

    const goToLastPage = () => {
        setPageNumber(numPages);
        setPageInput(numPages);
    };

    const goToPrevPage = () => {
        const newPage = Math.max(pageNumber - 1, 1);
        setPageNumber(newPage);
        setPageInput(newPage);
    };

    const goToNextPage = () => {
        const newPage = Math.min(pageNumber + 1, numPages);
        setPageNumber(newPage);
        setPageInput(newPage);
    };

    const handlePageInputChange = (e) => {
        const value = e.target.value;
        setPageInput(value);
    };

    const handlePageInputSubmit = (e) => {
        e.preventDefault();
        const newPage = Math.min(Math.max(1, parseInt(pageInput) || 1), numPages);
        setPageNumber(newPage);
        setPageInput(newPage);
    };

    const zoomIn = () => {
        setScale(prevScale => Math.min(prevScale + 0.25, 3.0));
    };

    const zoomOut = () => {
        setScale(prevScale => Math.max(prevScale - 0.25, 0.5));
    };

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column',width:'auto', height: `${Math.round(scale * 100)>125?'auto':'100%'}` }}>
            <Paper
                elevation={1}
                onContextMenu={(e) => e.preventDefault()}
                sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    width: 'auto',
                    height: '100%',
                    overflow: 'auto',
                    flexGrow: 1,
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    backgroundColor: '#f5f5f5',
                    p: 1
                }}>
                {/* Loading and Error States */}
                {loading && (
                    <Box sx={{ width: '100%', p: 2 }}>
                        <LinearProgress />
                        <Typography variant="body1" sx={{ mt: 1, textAlign: 'center' }}>
                            Loading PDF manual...
                        </Typography>
                    </Box>
                )}

                {error && (
                    <Box sx={{
                        p: 3,
                        backgroundColor: 'error.light',
                        color: 'error.contrastText',
                        borderRadius: 1,
                        textAlign: 'center'
                    }}>
                        <Typography variant="body1">{error}</Typography>
                        {pdfUrl && (
                            <Button
                                variant="contained"
                                color="primary"
                                sx={{ mt: 2 }}
                                href={pdfUrl}
                                download
                                startIcon={<DownloadIcon />}
                            >
                                Download Manual
                            </Button>
                        )}
                    </Box>
                )}

                {/* PDF Document */}
                <Box sx={{
                    flexGrow: 1,
                    overflow: 'auto',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    backgroundColor: '#f5f5f5',
                    p: 1
                }}>
                    <Document
                        file={pdfUrl}
                        onLoadSuccess={onDocumentLoadSuccess}
                        onLoadError={onDocumentLoadError}
                        loading={
                            <Box sx={{ width: '100%', p: 2 }}>
                                <LinearProgress />
                            </Box>
                        }
                    >
                        <Page
                            pageNumber={pageNumber}
                            scale={scale}
                            renderTextLayer={false}
                            renderAnnotationLayer={false}
                            loading={
                                <Box sx={{ width: '100%', p: 2 }}>
                                    <LinearProgress />
                                </Box>
                            }
                        />
                    </Document>
                </Box>

                {/* Controls */}

            </Paper>
            {numPages && !error && (
                <Box sx={{
                    position: 'sticky',
                    bottom: 0,
                    zIndex: 10,
                    backgroundColor: 'background.paper',
                    borderTop: '1px solid #ddd',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    p: 1,
                }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Tooltip title="First Page">
                            <IconButton
                                onClick={goToFirstPage}
                                disabled={pageNumber <= 1}
                            >
                                <FirstPageIcon />
                            </IconButton>
                        </Tooltip>

                        <Tooltip title="Previous Page">
                            <IconButton
                                onClick={goToPrevPage}
                                disabled={pageNumber <= 1}
                            >
                                <PrevIcon />
                            </IconButton>
                        </Tooltip>

                        <form onSubmit={handlePageInputSubmit}>
                            <TextField
                                size="small"
                                variant="outlined"
                                value={pageInput}
                                onChange={handlePageInputChange}
                                onBlur={handlePageInputSubmit}
                                inputProps={{
                                    style: {
                                        width: 50,
                                        textAlign: 'center'
                                    },
                                    type: 'number',
                                    min: 1,
                                    max: numPages
                                }}
                                sx={{ mx: 1 }}
                            />
                        </form>
                        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                            / {numPages}
                        </Typography>

                        <Tooltip title="Next Page">
                            <IconButton
                                onClick={goToNextPage}
                                disabled={pageNumber >= numPages}
                            >
                                <NextIcon />
                            </IconButton>
                        </Tooltip>

                        <Tooltip title="Last Page">
                            <IconButton
                                onClick={goToLastPage}
                                disabled={pageNumber >= numPages}
                            >
                                <LastPageIcon />
                            </IconButton>
                        </Tooltip>
                    </Box>

                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Tooltip title="Zoom Out">
                            <IconButton
                                onClick={zoomOut}
                                disabled={scale <= 0.5}
                            >
                                <ZoomOutIcon />
                            </IconButton>
                        </Tooltip>

                        <Typography variant="body2" sx={{ minWidth: 40, textAlign: 'center' }}>
                            {Math.round(scale * 100)}%
                        </Typography>

                        <Tooltip title="Zoom In">
                            <IconButton
                                onClick={zoomIn}
                                disabled={scale >= 3.0}
                            >
                                <ZoomInIcon />
                            </IconButton>
                        </Tooltip>
                    </Box>

                    {/* {pdfUrl && (
            <Tooltip title="Download PDF">
              <IconButton 
                href={pdfUrl}
                target="_blank" 
                rel="noopener noreferrer" 
                download
                color="primary"
              >
                <DownloadIcon />
              </IconButton>
            </Tooltip>
          )} */}
                </Box>
            )}
        </Box>
    );
};

export default PdfViewer;