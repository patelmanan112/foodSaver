import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import Constants from 'expo-constants';

const PROD_API_URL = 'https://foodsaver-i6db.onrender.com/api';

/**
 * Configure API Base URL depending on environment:
 * - Standalone APK / Production: https://foodsaver-i6db.onrender.com/api
 * - Web Development: http://localhost:5000/api
 * - Mobile Dev via Expo Go: Detects local IP, otherwise uses Production URL
 */
const getBaseUrl = () => {
  // Always point to live production server in release/standalone APK
  if (!__DEV__) {
    return PROD_API_URL;
  }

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

  // Live fallback for standalone testing and devices
  return PROD_API_URL;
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

// Response Interceptor: Returns standard Axios response so `response.data` and `response.status` are consistently available
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    let customError = {
      message: 'Network connection error. Please ensure the backend is running.',
      status: 'error',
      response: error.response,
    };

    if (error.response) {
      customError = {
        message: error.response.data?.message || 'An unexpected error occurred.',
        status: error.response.data?.status || 'fail',
        statusCode: error.response.status,
        response: error.response,
        data: error.response.data,
      };

      if (error.response.status === 401) {
        console.warn('Session expired or unauthorized token detected.');
      }
    } else if (error.request) {
      customError.message = `Cannot reach FoodSaver server at ${API_URL}. Verify backend is started.`;
    }

    return Promise.reject(customError);
  }
);

export default api;
