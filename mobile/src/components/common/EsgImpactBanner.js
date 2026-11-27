import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, SIZES } from '../../constants/theme';

export default function EsgImpactBanner({ onPress, title, subtitle }) {
  return (
    <TouchableOpacity
      style={styles.impactBannerCard}
      onPress={onPress}
      activeOpacity={0.85}
    >
      <View style={styles.impactBannerIcon}>
        <MaterialCommunityIcons name="leaf" size={24} color="#FFFFFF" />
      </View>
      <View style={styles.impactBannerText}>
        <Text style={styles.impactBannerTitle}>
          {title || 'Environmental Impact & ESG'}
        </Text>
        <Text style={styles.impactBannerDesc}>
          {subtitle || 'Track CO₂ emissions prevented, fresh water saved, and share badges.'}
        </Text>
      </View>
      <MaterialCommunityIcons name="chevron-right" size={22} color={COLORS.primaryDark} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  impactBannerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F5E9',
    borderRadius: SIZES.radiusMd,
    padding: 14,
    borderWidth: 1,
    borderColor: '#C8E6C9',
    marginBottom: 16,
    gap: 12,
  },
  impactBannerIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  impactBannerText: {
    flex: 1,
  },
  impactBannerTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  impactBannerDesc: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
    lineHeight: 15,
  },
});
