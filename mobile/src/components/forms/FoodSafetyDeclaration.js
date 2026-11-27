import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, SIZES } from '../../constants/theme';

export default function FoodSafetyDeclaration({ confirmed, onToggle, hasError }) {
  return (
    <TouchableOpacity
      style={[
        styles.declarationCard,
        confirmed && styles.declarationCardActive,
        !confirmed && hasError && styles.declarationCardError,
      ]}
      onPress={onToggle}
      activeOpacity={0.8}
    >
      <MaterialCommunityIcons
        name={confirmed ? 'checkbox-marked' : 'checkbox-blank-outline'}
        size={24}
        color={confirmed ? COLORS.primary : hasError ? COLORS.danger : COLORS.textSecondary}
      />
      <View style={styles.textWrap}>
        <Text style={[styles.declarationTitle, !confirmed && hasError && { color: COLORS.danger }]}>
          FSSAI Food Safety Declaration *
        </Text>
        <Text style={styles.declarationText}>
          I confirm that this food was cooked in a clean, hygienic environment in accordance with
          FSSAI standards, stored appropriately, and remains safe for human consumption within
          the stated pickup deadline.
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  declarationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    padding: 16,
    borderRadius: SIZES.radiusMd,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    marginBottom: 16,
  },
  declarationCardActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  declarationCardError: {
    borderColor: COLORS.danger,
    backgroundColor: '#FFEBEE',
  },
  textWrap: {
    flex: 1,
    marginLeft: 12,
  },
  declarationTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 2,
  },
  declarationText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    lineHeight: 16,
  },
});
