import axios from 'axios';
import { API_URL } from '../Comman'; // Assuming `API_URL` contains the base URL
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css'; // Import Toastify CSS

// Function to trigger toast notifications
const showToast = (type, message) => {
    const config = {
        position: "top-center",
        autoClose: 3000,
        hideProgressBar: true,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
        progress: undefined,
    };

    switch (type) {
        case 'success':
            toast.success(message, config); // Success toast
            break;
        case 'error':
            toast.error(message, config); // Error toast
            break;
        case 'info':
            toast.info(message, config); // Info toast
            break;
        default:
            break;
    }
};

export const LoginAPI = async ({ username, password }) => {
    try {
        const response = await axios.post(`${API_URL}/userCreden`, {
            username,
            password,
        });

        if (response.status === 200) {
            showToast('success', 'Login successful!');
        }
        return response
    } catch (error) {
        console.error('Error logging in:', error);

        if (error.response && error.response.status === 401) {
            // Display error message returned from the backend
            showToast('error', error.response.data.message || 'Invalid credentials'); // Shows specific message
        } else {
            showToast('error', 'Server error, please try again later'); // Server error toast
            throw error;
        }
        return false
    }
};
