export const API_URL = `${window.location.protocol}//${window.location.hostname}:3405/api`;
const authCode = () => {
    return localStorage.getItem("MaintenanceToken");
};

