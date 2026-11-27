import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, SIZES } from '../../constants/theme';

const ALLERGEN_OPTIONS = ['Dairy', 'Gluten', 'Nuts', 'Soy', 'Eggs', 'Shellfish'];

export default function AllergenPicker({ selectedAllergens, onToggleAllergen }) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>Known Allergens (Tap all that apply)</Text>
      <View style={styles.chipRow}>
        {ALLERGEN_OPTIONS.map((allergen) => {
          const isSelected = selectedAllergens.includes(allergen);
          return (
            <TouchableOpacity
              key={allergen}
              style={[styles.presetChip, isSelected && styles.allergenChipActive]}
              onPress={() => onToggleAllergen(allergen)}
              activeOpacity={0.8}
            >
              <MaterialCommunityIcons
                name={isSelected ? 'check-circle' : 'circle-outline'}
                size={14}
                color={isSelected ? COLORS.secondary : COLORS.textSecondary}
              />
              <Text
                style={[
                  styles.presetChipText,
                  isSelected && { color: COLORS.secondary, fontWeight: '700' },
                ]}
              >
                {allergen}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 4,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 6,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  presetChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: SIZES.radiusSm,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  allergenChipActive: {
    borderColor: COLORS.secondary,
    backgroundColor: COLORS.secondaryLight,
  },
  presetChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
});
