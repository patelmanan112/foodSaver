import React from 'react';
import { StyleSheet, Platform } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import AdminDashboardScreen from '../screens/admin/AdminDashboardScreen';
import RestaurantVerificationScreen from '../screens/admin/RestaurantVerificationScreen';
import NgoVerificationScreen from '../screens/admin/NgoVerificationScreen';
import UserManagementScreen from '../screens/admin/UserManagementScreen';
import ActivityLogsScreen from '../screens/admin/ActivityLogsScreen';
import { COLORS } from '../constants/theme';

const Tab = createBottomTabNavigator();

export default function AdminNavigator() {
  return (
    <Tab.Navigator
      initialRouteName="Dashboard"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.text,
        tabBarInactiveTintColor: COLORS.textSecondary,
        tabBarStyle: styles.tabBar,
        tabBarLabelStyle: styles.tabBarLabel,
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={AdminDashboardScreen}
        options={{
          tabBarLabel: 'Dashboard',
          tabBarIcon: ({ color, size, focused }) => (
            <MaterialCommunityIcons
              name={focused ? 'view-dashboard' : 'view-dashboard-outline'}
              size={size || 22}
              color={color}
            />
          ),
        }}
      />

      <Tab.Screen
        name="Restaurants"
        component={RestaurantVerificationScreen}
        options={{
          tabBarLabel: 'Kitchens',
          tabBarIcon: ({ color, size, focused }) => (
            <MaterialCommunityIcons
              name={focused ? 'storefront-check' : 'storefront-check-outline'}
              size={size || 22}
              color={color}
            />
          ),
        }}
      />

      <Tab.Screen
        name="NGOs"
        component={NgoVerificationScreen}
        options={{
          tabBarLabel: 'NGOs',
          tabBarIcon: ({ color, size, focused }) => (
            <MaterialCommunityIcons
              name={focused ? 'shield-account' : 'shield-account-outline'}
              size={size || 22}
              color={color}
            />
          ),
        }}
      />

      <Tab.Screen
        name="Users"
        component={UserManagementScreen}
        options={{
          tabBarLabel: 'Users',
          tabBarIcon: ({ color, size, focused }) => (
            <MaterialCommunityIcons
              name={focused ? 'account-group' : 'account-group-outline'}
              size={size || 22}
              color={color}
            />
          ),
        }}
      />

      <Tab.Screen
        name="Audit Logs"
        component={ActivityLogsScreen}
        options={{
          tabBarLabel: 'Logs',
          tabBarIcon: ({ color, size, focused }) => (
            <MaterialCommunityIcons
              name={focused ? 'history' : 'history'}
              size={size || 22}
              color={color}
            />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    height: Platform.OS === 'ios' ? 88 : 64,
    paddingBottom: Platform.OS === 'ios' ? 24 : 10,
    paddingTop: 8,
  },
  tabBarLabel: {
    fontSize: 10,
    fontWeight: '700',
  },
});
