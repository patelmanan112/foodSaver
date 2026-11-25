import React, { createContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../services/api';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [token, setToken] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Restore session from AsyncStorage on app launch
  useEffect(() => {
    const restoreSession = async () => {
      try {
        const storedToken = await AsyncStorage.getItem('@foodsaver_token');
        const storedUser = await AsyncStorage.getItem('@foodsaver_user');
        const storedProfile = await AsyncStorage.getItem('@foodsaver_profile');

        if (storedToken && storedUser) {
          setToken(storedToken);
          setUser(JSON.parse(storedUser));
          if (storedProfile) {
            setProfile(JSON.parse(storedProfile));
          }

          // Silently refresh profile data from backend
          try {
            const res = await api.get('/auth/me');
            if (res.data) {
              setUser(res.data.user);
              setProfile(res.data.profile);
              await AsyncStorage.setItem('@foodsaver_user', JSON.stringify(res.data.user));
              if (res.data.profile) {
                await AsyncStorage.setItem('@foodsaver_profile', JSON.stringify(res.data.profile));
              }
            }
          } catch (fetchErr) {
            console.log('Session sync note:', fetchErr.message);
          }
        }
      } catch (err) {
        console.warn('Failed to restore session from storage:', err);
      } finally {
        setIsLoading(false);
      }
    };

    restoreSession();
  }, []);

  /**
   * Log in user with credentials
   */
  const login = async (email, password) => {
    try {
      const res = await api.post('/auth/login', { email, password });

      const receivedToken = res.token;
      const receivedUser = res.data.user;
      const receivedProfile = res.data.profile;

      // Update state
      setToken(receivedToken);
      setUser(receivedUser);
      setProfile(receivedProfile);

      // Persist to storage
      await AsyncStorage.setItem('@foodsaver_token', receivedToken);
      await AsyncStorage.setItem('@foodsaver_user', JSON.stringify(receivedUser));
      if (receivedProfile) {
        await AsyncStorage.setItem('@foodsaver_profile', JSON.stringify(receivedProfile));
      }

      return { success: true };
    } catch (error) {
      return {
        success: false,
        message: error.message || 'Login failed. Please check your credentials.',
      };
    }
  };

  /**
   * Register a new Restaurant or NGO
   */
  const register = async (registrationData) => {
    try {
      const res = await api.post('/auth/register', registrationData);

      const receivedToken = res.token;
      const receivedUser = res.data.user;
      const receivedProfile = res.data.profile;

      setToken(receivedToken);
      setUser(receivedUser);
      setProfile(receivedProfile);

      await AsyncStorage.setItem('@foodsaver_token', receivedToken);
      await AsyncStorage.setItem('@foodsaver_user', JSON.stringify(receivedUser));
      if (receivedProfile) {
        await AsyncStorage.setItem('@foodsaver_profile', JSON.stringify(receivedProfile));
      }

      return { success: true };
    } catch (error) {
      return {
        success: false,
        message: error.message || 'Registration failed. Please check your inputs.',
      };
    }
  };

  /**
   * Log out and clear stored session
   */
  const logout = async () => {
    try {
      await AsyncStorage.removeItem('@foodsaver_token');
      await AsyncStorage.removeItem('@foodsaver_user');
      await AsyncStorage.removeItem('@foodsaver_profile');
      setToken(null);
      setUser(null);
      setProfile(null);
    } catch (error) {
      console.warn('Error clearing storage on logout:', error);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        token,
        role: user?.role || null,
        isLoading,
        isAuthenticated: !!token,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
