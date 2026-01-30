// @ts-nocheck
import axios from 'axios';

// Dynamically determine backend URL based on environment
const getBackendURL = () => {
  // Check if we're in a browser environment
  if (typeof window !== 'undefined') {
    // In production/Docker, use the window origin (same host as frontend)
    // In development, use localhost:8080
    const isDevelopment = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    return isDevelopment ? 'http://localhost:8080/api/v1' : `${window.location.protocol}//${window.location.host}/api/v1`;
  }
  // Fallback for server-side rendering
  return 'http://localhost:8080/api/v1';
};

export const api = axios.create({
  baseURL: getBackendURL(),
  withCredentials: true, // Crucial for sending/receiving cookies
});

// Helper to get cookie value
const getCookie = (name: string) => {
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop()?.split(';').shift();
  return undefined;
};

// Request interceptor to add CSRF token
api.interceptors.request.use((config) => {
  const token = getCookie('csrf_token');
  if (token) {
    config.headers['X-CSRF-Token'] = token;
  }
  return config;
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
        await axios.post('http://localhost:8080/api/v1/auth/refresh', {}, { withCredentials: true });

        // If successful, the backend has set new cookies. Retry the original request.
        return api(originalRequest);
      } catch (refreshError) {
        // Refresh token failed/expired -> force logout or redirect to login
        if (typeof window !== 'undefined' && !originalRequest.url?.includes('/auth/me')) {
          window.location.href = '/login';
        }
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default api;
