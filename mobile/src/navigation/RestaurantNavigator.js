import React from 'react';
import { StyleSheet, Platform } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import RestaurantDashboardScreen from '../screens/restaurant/RestaurantDashboardScreen';
import AddFoodScreen from '../screens/restaurant/AddFoodScreen';
import MyListingsScreen from '../screens/restaurant/MyListingsScreen';
import RestaurantProfileScreen from '../screens/restaurant/RestaurantProfileScreen';
import ImpactAnalyticsScreen from '../screens/common/ImpactAnalyticsScreen';
import { COLORS } from '../constants/theme';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function RestaurantDashboardStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <Stack.Screen name="DashboardHome" component={RestaurantDashboardScreen} />
      <Stack.Screen name="ImpactAnalytics" component={ImpactAnalyticsScreen} />
    </Stack.Navigator>
  );
}

export default function RestaurantNavigator() {
  return (
    <Tab.Navigator
      initialRouteName="Dashboard"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textSecondary,
        tabBarStyle: styles.tabBar,
        tabBarLabelStyle: styles.tabBarLabel,
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={RestaurantDashboardStack}
        options={{
          tabBarLabel: 'Dashboard',
          tabBarIcon: ({ color, size, focused }) => (
            <MaterialCommunityIcons
              name={focused ? 'view-dashboard' : 'view-dashboard-outline'}
              size={size || 24}
              color={color}
            />
          ),
        }}
      />

      <Tab.Screen
        name="Donate Food"
        component={AddFoodScreen}
        options={{
          tabBarLabel: 'Donate Food',
          tabBarIcon: ({ color, size, focused }) => (
            <MaterialCommunityIcons
              name={focused ? 'plus-circle' : 'plus-circle-outline'}
              size={size || 24}
              color={color}
            />
          ),
        }}
      />

      <Tab.Screen
        name="My Listings"
        component={MyListingsScreen}
        options={{
          tabBarLabel: 'My Listings',
          tabBarIcon: ({ color, size, focused }) => (
            <MaterialCommunityIcons
              name="format-list-bulleted"
              size={size || 24}
              color={color}
            />
          ),
        }}
      />

      <Tab.Screen
        name="Profile"
        component={RestaurantProfileScreen}
        options={{
          tabBarLabel: 'Profile',
          tabBarIcon: ({ color, size, focused }) => (
            <MaterialCommunityIcons
              name={focused ? 'store' : 'store-outline'}
              size={size || 24}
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
    fontSize: 11,
    fontWeight: '700',
  },
});
