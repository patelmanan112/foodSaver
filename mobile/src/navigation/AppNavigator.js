import React, { useContext } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { AuthContext } from '../context/AuthContext';
import AuthNavigator from './AuthNavigator';
import RestaurantNavigator from './RestaurantNavigator';
import NgoNavigator from './NgoNavigator';
import AdminNavigator from './AdminNavigator';

import { COLORS } from '../constants/theme';

const Stack = createNativeStackNavigator();

export default function AppNavigator() {
  const { isAuthenticated, user, role: contextRole, isLoading } = useContext(AuthContext);
  const activeRole = contextRole || user?.role;

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false, animation: 'fade' }}>
        {!isAuthenticated ? (
          // Unauthenticated Flow (Welcome, RoleSelect, Login, Register)
          <Stack.Screen name="Auth" component={AuthNavigator} />
        ) : activeRole === 'restaurant' ? (
          // Authenticated Restaurant Flow (Tabs: Dashboard, Donate, Listings, Profile)
          <Stack.Screen name="RestaurantApp" component={RestaurantNavigator} />
        ) : activeRole === 'ngo' ? (
          // Authenticated NGO Flow (Tabs: Home, Discover, My Claims, Profile)
          <Stack.Screen name="NgoApp" component={NgoNavigator} />
        ) : activeRole === 'admin' ? (
          // Authenticated Admin Flow (Tabs: Dashboard, Kitchens, NGOs, Users, Logs)
          <Stack.Screen name="AdminApp" component={AdminNavigator} />
        ) : (
          // Fallback Auth
          <Stack.Screen name="Auth" component={AuthNavigator} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
