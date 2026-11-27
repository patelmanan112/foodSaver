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
          const parsedUser = JSON.parse(storedUser);
          setToken(storedToken);
          setUser(parsedUser);
          if (storedProfile) {
            setProfile(JSON.parse(storedProfile));
          }

          // Silently refresh profile data from backend
          try {
            const res = await api.get('/auth/me');
            const dataObj = res.data?.data || res.data || res;
            if (dataObj.user) {
              setUser(dataObj.user);
              if (dataObj.profile) setProfile(dataObj.profile);
              await AsyncStorage.setItem('@foodsaver_user', JSON.stringify(dataObj.user));
              if (dataObj.profile) {
                await AsyncStorage.setItem('@foodsaver_profile', JSON.stringify(dataObj.profile));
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
      const payload = res.data || res;
      const dataSection = payload.data || payload;

      const receivedToken = payload.token || res.token;
      const receivedUser = dataSection.user || payload.user;
      const receivedProfile = dataSection.profile || payload.profile;

      if (!receivedToken || !receivedUser) {
        throw new Error('Invalid response from server. Missing token or user.');
      }

      // Update state immediately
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
      const payload = res.data || res;
      const dataSection = payload.data || payload;

      const receivedToken = payload.token || res.token;
      const receivedUser = dataSection.user || payload.user;
      const receivedProfile = dataSection.profile || payload.profile;

      if (!receivedToken || !receivedUser) {
        throw new Error('Registration failed to return user session.');
      }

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
   * Log out currently authenticated session
   */
  const logout = async () => {
    try {
      await AsyncStorage.multiRemove([
        '@foodsaver_token',
        '@foodsaver_user',
        '@foodsaver_profile',
      ]);
      setToken(null);
      setUser(null);
      setProfile(null);
    } catch (error) {
      console.warn('Error during logout:', error);
    }
  };

  /**
   * Update active user profile
   */
  const updateLocalProfile = async (updatedProfile) => {
    setProfile(updatedProfile);
    await AsyncStorage.setItem('@foodsaver_profile', JSON.stringify(updatedProfile));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        token,
        role: user?.role, // Expose role directly for navigators
        isLoading,
        isAuthenticated: !!token && !!user,
        login,
        register,
        logout,
        updateLocalProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
