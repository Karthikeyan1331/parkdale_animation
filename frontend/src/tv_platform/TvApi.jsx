import axios from 'axios';
import { API_URL, getAuthHeaders } from "../Comman";
export const fetchData = async () => {
    try {
        const response = await axios.get(`${API_URL}/connect-with-rgv1`);
        // console.log('Data fetched from API:', response.data);
        return response; // Assuming the data is in the 'data' field
    } catch (error) {
        console.error('Error fetching data:', error);
        return null;
    }
};

export const fetchpalletStationData = async () => {
    try {
        const response = await axios.get(`${API_URL}/connect-with-pallet-station`);
        // console.log('Data fetched from API:', response.data);
        return response; // Assuming the data is in the 'data' field
    }
    catch (error) {
        console.error('Error fetching data:', error);
        return null;
    }
}

export const fetchLiveAlarmData = async () => {
    try {
        const response = await axios.get(`${API_URL}/connect-with-live-alarm-data`);
        // console.log('Data fetched from API:', response.data);
        return response; // Assuming the data is in the 'data' field
    } catch (error) {
        console.error('Error fetching data:', error);
        return null;
    }
};

export const fetchHisatoryAlarmData = async () => {
    try {
        const response = await axios.get(`${API_URL}/history-alarm-data`, );
        // console.log('Data fetched from API:', response.data);
        return response; // Assuming the data is in the 'data' field
    }
    catch (error) {
        console.error('Error fetching data:', error);
        return null;
    }
}

export const fetchRobotData = async () => {
    try {
        const response = await axios.get(`${API_URL}/connect-with-robo`);
        // console.log('Data fetched from API:', response.data);
        return response; // Assuming the data is in the 'data' field
    } catch (error) {
        console.error('Error fetching data:', error);
        return null;
    }
};

export const fetchTurnTableData = async () => {
    try {
        const response = await axios.get(`${API_URL}/connect-with-turn-table`);
        // console.log('Data fetched from API turn table:', response.data);
        return response; // Assuming the data is in the 'data' field
    } catch (error) {
        console.error('Error fetching data:', error);
        return null;
    }
};

export const fetchStackerData = async () => {
    try {
        const response = await axios.get(`${API_URL}/connect-with-stacker`);
        // console.log('Data fetched from API:', response.data);
        return response; // Assuming the data is in the 'data' field
    } catch (error) {
        console.error('Error fetching data:', error);
        return null;
    }
}

export const fetchAccumulatorData = async () => {
    try {
        const response = await axios.get(`${API_URL}/connect-with-accumulator`);
        // console.log('Data fetched from API:', response.data);
        return response; // Assuming the data is in the 'data' field
    } catch (error) {
        console.error('Error fetching data:', error);
        return null;
    }
};

export const fetchYCPData = async () => {
    try {
        const response = await axios.get(`${API_URL}/connect-with-ycp`);
        // console.log('Data fetched from API:', response.data);
        return response; // Assuming the data is in the 'data' field
    } catch (error) {
        console.error('Error fetching data:', error);
        return null;
    }
};
