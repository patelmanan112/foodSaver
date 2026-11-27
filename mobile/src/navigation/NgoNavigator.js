import React from 'react';
import { StyleSheet, Platform } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import NgoDashboardScreen from '../screens/ngo/NgoDashboardScreen';
import FoodDiscoveryScreen from '../screens/ngo/FoodDiscoveryScreen';
import FoodDetailScreen from '../screens/ngo/FoodDetailScreen';
import FoodMapScreen from '../screens/ngo/FoodMapScreen';
import MyClaimsScreen from '../screens/ngo/MyClaimsScreen';
import NgoProfileScreen from '../screens/ngo/NgoProfileScreen';
import ImpactAnalyticsScreen from '../screens/common/ImpactAnalyticsScreen';
import { COLORS } from '../constants/theme';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

// Nested Stack for Discovery -> Food Detail -> Map -> Impact flow
function DiscoverStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <Stack.Screen name="DiscoveryFeed" component={FoodDiscoveryScreen} />
      <Stack.Screen name="FoodDetail" component={FoodDetailScreen} />
      <Stack.Screen name="FoodMap" component={FoodMapScreen} />
      <Stack.Screen name="ImpactAnalytics" component={ImpactAnalyticsScreen} />
    </Stack.Navigator>
  );
}

// Nested Stack for Dashboard -> Quick Actions & Impact
function DashboardStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <Stack.Screen name="DashboardHome" component={NgoDashboardScreen} />
      <Stack.Screen name="ImpactAnalytics" component={ImpactAnalyticsScreen} />
      <Stack.Screen name="FoodDetail" component={FoodDetailScreen} />
    </Stack.Navigator>
  );
}

export default function NgoNavigator() {
  return (
    <Tab.Navigator
      initialRouteName="Home"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textSecondary,
        tabBarStyle: styles.tabBar,
        tabBarLabelStyle: styles.tabBarLabel,
      }}
    >
      <Tab.Screen
        name="Home"
        component={DashboardStack}
        options={{
          tabBarLabel: 'Home',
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
        name="Discover"
        component={DiscoverStack}
        options={{
          tabBarLabel: 'Discover',
          tabBarIcon: ({ color, size, focused }) => (
            <MaterialCommunityIcons
              name={focused ? 'compass' : 'compass-outline'}
              size={size || 24}
              color={color}
            />
          ),
        }}
      />

      <Tab.Screen
        name="Map"
        component={FoodMapScreen}
        options={{
          tabBarLabel: 'Live Map',
          tabBarIcon: ({ color, size, focused }) => (
            <MaterialCommunityIcons
              name={focused ? 'map-marker-radius' : 'map-marker-radius-outline'}
              size={size || 24}
              color={color}
            />
          ),
        }}
      />

      <Tab.Screen
        name="My Claims"
        component={MyClaimsScreen}
        options={{
          tabBarLabel: 'My Claims',
          tabBarIcon: ({ color, size, focused }) => (
            <MaterialCommunityIcons
              name={focused ? 'hand-heart' : 'hand-heart-outline'}
              size={size || 24}
              color={color}
            />
          ),
        }}
      />

      <Tab.Screen
        name="Profile"
        component={NgoProfileScreen}
        options={{
          tabBarLabel: 'Profile',
          tabBarIcon: ({ color, size, focused }) => (
            <MaterialCommunityIcons
              name={focused ? 'domain' : 'domain'}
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
