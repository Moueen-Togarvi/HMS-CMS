import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

const API = axios.create({
    baseURL,
    withCredentials: true // JWT Cookies bhejney ke liye zaroori hai
});

export default API;
