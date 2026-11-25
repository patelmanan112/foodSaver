import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import Constants from 'expo-constants';

/**
 * Configure API Base URL depending on environment:
 * - Web: http://localhost:5000/api
 * - Android Emulator: http://10.0.2.2:5000/api
 * - Physical Phone via Expo Go: Automatically detects your computer's IP (e.g. 192.168.1.132:5000)
 */
const getBaseUrl = () => {
  if (Platform.OS === 'web') {
    return 'http://localhost:5000/api';
  }

  // Detect host IP dynamically from Expo dev server
  const hostUri = Constants.expoConfig?.hostUri || Constants.manifest2?.extra?.expoGo?.debuggerHost;
  if (hostUri) {
    const ip = hostUri.split(':')[0];
    if (ip && ip !== 'localhost' && ip !== '127.0.0.1') {
      return `http://${ip}:5000/api`;
    }
  }

  // Fallback for Android emulator vs physical phone on local Wi-Fi
  if (Platform.OS === 'android') {
    return 'http://192.168.1.92:5000/api';
  }

  return 'http://192.168.1.92:5000/api';
};

export const API_URL = getBaseUrl();
console.log('📡 [FoodSaver API] Connecting to backend at:', API_URL);

// Create configured Axios client instance
const api = axios.create({
  baseURL: API_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor: Injects stored JWT bearer token into headers
api.interceptors.request.use(
  async (config) => {
    try {
      const token = await AsyncStorage.getItem('@foodsaver_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      console.warn('Failed to retrieve auth token from storage:', error);
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response Interceptor: Formats API errors and intercepts expired sessions
api.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    let customError = {
      message: 'Network connection error. Please ensure the backend is running.',
      status: 'error',
    };

    if (error.response) {
      // Backend returned an error response
      customError = {
        message: error.response.data?.message || 'An unexpected error occurred.',
        status: error.response.data?.status || 'fail',
        statusCode: error.response.status,
      };

      // Handle token expiration or unauthorized access
      if (error.response.status === 401) {
        console.warn('Session expired or unauthorized token detected.');
      }
    } else if (error.request) {
      // Request made but no response received
      customError.message = `Cannot reach FoodSaver server at ${API_URL}. Verify backend is started and phone is on the same network.`;
    }

    return Promise.reject(customError);
  }
);

export default api;
