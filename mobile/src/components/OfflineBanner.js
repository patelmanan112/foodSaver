import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS } from '../constants/theme';

export default function OfflineBanner({ isOffline = false }) {
  if (!isOffline) return null;

  return (
    <View style={styles.banner}>
      <MaterialCommunityIcons name="cloud-off-outline" size={16} color="#FFFFFF" />
      <Text style={styles.bannerText}>
        Working Offline • Showing cached listings. Changes will sync when reconnected.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: '#37474F',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    gap: 8,
  },
  bannerText: {
    color: '#ECEFF1',
    fontSize: 11,
    fontWeight: '600',
  },
});
