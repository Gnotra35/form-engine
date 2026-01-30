// @ts-nocheck
import axios from 'axios';

const baseURL = ((import.meta as any).env?.VITE_API_URL || 'http://localhost:8080').replace(/\/$/, '') + '/api/v1';

export const api = axios.create({
    baseURL,
    withCredentials: true, // Crucial for sending/receiving cookies
});

// Request interceptor to add CSRF token
api.interceptors.request.use((config) => {
    if (typeof document !== 'undefined') {
        const cookies = document.cookie.split('; ');
        const csrfCookie = cookies.find(row => row.startsWith('csrf_token='));
        if (csrfCookie) {
            const token = csrfCookie.split('=')[1];
            config.headers['X-CSRF-Token'] = token;
        }
    }
    return config;
}, (error) => {
    return Promise.reject(error);
});

// Response interceptor for automatic token refresh
api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;

        // If access token expired (401) and we haven't tried refreshing yet
        // Do NOT refresh if it's the login request itself
        if (error.response?.status === 401 && !originalRequest._retry && !originalRequest.url?.includes('/auth/login')) {
            originalRequest._retry = true;

            try {
                // Attempt to refresh the session
                await axios.post(`${baseURL}/auth/refresh`, {}, { withCredentials: true });

                // If successful, the backend has set new cookies. Retry the original request.
                return api(originalRequest);
            } catch (refreshError) {
                // Refresh token failed/expired -> force logout or redirect to login
                if (typeof window !== 'undefined') {
                    window.location.href = '/login';
                }
                return Promise.reject(refreshError);
            }
        }

        return Promise.reject(error);
    }
);

export default api;
