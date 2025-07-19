import { createTheme } from '@mui/material/styles';
export const darkTheme = createTheme({
    palette: {
        mode: 'dark', // Enable dark mode
        primary: {
            main: '#90caf9', // Customize primary color
        },
        secondary: {
            main: '#f48fb1', // Customize secondary color
        },
        background: {
            default: '#121212', // Background color for the table
            paper: '#1e1e1e', // Paper color for containers like table
        },
    },
    components: {
        MuiTableCell: {
            styleOverrides: {
                root: {
                    color: 'white', // Set text color for table cells
                },
            },
        },
    },
});
export const lightTheme = createTheme({
    palette: {
        mode: 'light', // Set to light mode
        primary: {
            main: '#1976d2', // Primary color (blue shade)
        },
        secondary: {
            main: '#f50057', // Secondary color (pink shade)
        },
        background: {
            default: '#f5f5f5', // Light background for the entire table
            paper: '#f5f5f5', // White background for paper components
        },
        text: {
            primary: '#000000', // Black text color for better readability on light background
            secondary: '#555555', // Darker gray for secondary text
        },
    },
    components: {
        MuiTableCell: {
            styleOverrides: {
                root: {
                    color: '#000000', // Set text color for table cells to black
                    backgroundColor: '#f5f5f5', // Ensure table cell background is white
                },
            },
        },
        
    },
});
