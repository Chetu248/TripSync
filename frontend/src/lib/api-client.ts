import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { storage } from './storage';
import { ApiErrorResponse } from '@/types/api.types';

const rawBaseUrl = import.meta.env.VITE_API_BASE_URL;
// If VITE_API_BASE_URL is provided and not empty, use it; otherwise rely on Vite dev proxy (empty string)
export const API_BASE_URL = rawBaseUrl !== undefined && rawBaseUrl !== '' ? rawBaseUrl : '';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Accept': 'application/json',
  },
});

// Request Interceptor: Attach JWT Bearer Token
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = storage.getToken();
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Format error message & handle 401s
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorResponse | string>) => {
    if (error.response?.status === 401) {
      // If unauthorized and not already on an auth route, clear token and notify
      const currentPath = window.location.pathname;
      if (!currentPath.startsWith('/login') && !currentPath.startsWith('/register')) {
        storage.clearAll();
        window.dispatchEvent(new CustomEvent('tripsync:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

/**
 * Extracts a human-readable error message from backend error responses
 */
export function extractErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data;
    if (typeof data === 'string') {
      return data;
    }
    if (data && typeof data === 'object') {
      const apiErr = data as ApiErrorResponse;
      if (apiErr.validationErrors && Object.keys(apiErr.validationErrors).length > 0) {
        return Object.values(apiErr.validationErrors)[0];
      }
      if (apiErr.message) {
        return apiErr.message;
      }
    }
    if (error.message) {
      return error.message;
    }
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'An unexpected error occurred. Please try again.';
}
