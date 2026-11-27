import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, SIZES } from '../../constants/theme';

const STORAGE_OPTIONS = [
  {
    id: 'room_temp',
    title: 'Room Temp',
    desc: 'Covered counter storage',
    icon: 'thermometer',
  },
  {
    id: 'refrigerated',
    title: 'Refrigerated',
    desc: 'Kept chilled at 4°C',
    icon: 'snowflake',
  },
  {
    id: 'hot_box',
    title: 'Hot Box',
    desc: 'Maintained above 60°C',
    icon: 'fire',
  },
];

export default function StorageConditionSelector({ selectedCondition, onSelect }) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>Storage Condition *</Text>
      <View style={styles.storageGrid}>
        {STORAGE_OPTIONS.map((storage) => {
          const isSelected = selectedCondition === storage.id;
          return (
            <TouchableOpacity
              key={storage.id}
              style={[styles.storageCard, isSelected && styles.storageCardActive]}
              onPress={() => onSelect(storage.id)}
              activeOpacity={0.8}
            >
              <MaterialCommunityIcons
                name={storage.icon}
                size={20}
                color={isSelected ? COLORS.primary : COLORS.textSecondary}
              />
              <Text style={[styles.storageTitle, isSelected && styles.storageTitleActive]}>
                {storage.title}
              </Text>
              <Text style={styles.storageDesc}>{storage.desc}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 12,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 8,
  },
  storageGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  storageCard: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderRadius: SIZES.radiusSm,
    padding: 10,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  storageCardActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  storageTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 4,
  },
  storageTitleActive: {
    color: COLORS.primaryDark,
  },
  storageDesc: {
    fontSize: 9,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 2,
    lineHeight: 12,
  },
});
