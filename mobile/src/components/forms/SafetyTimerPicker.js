import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { COLORS, SIZES } from '../../constants/theme';

const PREP_PRESETS = [
  { id: 'now', label: 'Just Now' },
  { id: '1h', label: '1 hour ago' },
  { id: '2h', label: '2 hours ago' },
];

const DEADLINE_PRESETS = [
  { id: '2h', label: 'Within 2 Hours' },
  { id: '4h', label: 'Within 4 Hours (Recommended)' },
  { id: '6h', label: 'Within 6 Hours' },
  { id: '12h', label: 'Within 12 Hours' },
];

export default function SafetyTimerPicker({
  prepPreset,
  onSelectPrep,
  deadlinePreset,
  onSelectDeadline,
}) {
  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>3. Safety Window & Timestamps</Text>

      {/* Preparation Time Presets */}
      <Text style={styles.label}>When was the food prepared?</Text>
      <View style={styles.chipRow}>
        {PREP_PRESETS.map((preset) => (
          <TouchableOpacity
            key={preset.id}
            style={[styles.presetChip, prepPreset === preset.id && styles.presetChipActive]}
            onPress={() => onSelectPrep(preset.id)}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.presetChipText,
                prepPreset === preset.id && styles.presetChipTextActive,
              ]}
            >
              {preset.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Pickup Deadline Presets */}
      <Text style={[styles.label, { marginTop: 14 }]}>Strict Pickup Deadline *</Text>
      <Text style={styles.helperText}>
        Food will automatically expire and be removed after this cutoff time.
      </Text>
      <View style={styles.chipRow}>
        {DEADLINE_PRESETS.map((preset) => (
          <TouchableOpacity
            key={preset.id}
            style={[
              styles.presetChip,
              deadlinePreset === preset.id && styles.presetChipActive,
            ]}
            onPress={() => onSelectDeadline(preset.id)}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.presetChipText,
                deadlinePreset === preset.id && styles.presetChipTextActive,
              ]}
            >
              {preset.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.radiusMd,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 10,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 6,
  },
  helperText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginBottom: 8,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  presetChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: SIZES.radiusSm,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  presetChipActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  presetChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  presetChipTextActive: {
    color: COLORS.primaryDark,
    fontWeight: '800',
  },
});
