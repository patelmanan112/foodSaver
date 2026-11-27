import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, TextInput } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, SIZES } from '../../constants/theme';

export const FOOD_IMAGE_PRESETS = [
  {
    id: 'curry_rice',
    label: 'Curry & Rice',
    url: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=600&auto=format&fit=crop&q=80',
  },
  {
    id: 'roti_sabzi',
    label: 'Roti & Sabzi',
    url: 'https://images.unsplash.com/photo-1626777552726-4a6b54c97e46?w=600&auto=format&fit=crop&q=80',
  },
  {
    id: 'bakery',
    label: 'Bread & Bakes',
    url: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=600&auto=format&fit=crop&q=80',
  },
  {
    id: 'meal_box',
    label: 'Packed Meals',
    url: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=600&auto=format&fit=crop&q=80',
  },
];

export default function FoodImagePicker({
  selectedImage,
  onSelectPreset,
  customImageUrl,
  onChangeCustomUrl,
}) {
  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>5. Listing Photo</Text>
      <Text style={styles.helperText}>Select a preset photo or paste your own food image URL</Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.presetScroll}>
        {FOOD_IMAGE_PRESETS.map((preset) => {
          const isSelected = selectedImage === preset.url && !customImageUrl;
          return (
            <TouchableOpacity
              key={preset.id}
              style={[styles.presetImageWrapper, isSelected && styles.presetImageSelected]}
              onPress={() => onSelectPreset(preset.url)}
              activeOpacity={0.8}
            >
              <Image source={{ uri: preset.url }} style={styles.presetImage} />
              <Text style={styles.presetImageLabel}>{preset.label}</Text>
              {isSelected && (
                <View style={styles.imageCheckOverlay}>
                  <MaterialCommunityIcons name="check-bold" size={14} color="#FFF" />
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <Text style={[styles.label, { marginTop: 12 }]}>Or Custom Image URL</Text>
      <TextInput
        style={styles.input}
        placeholder="https://..."
        placeholderTextColor={COLORS.textSecondary}
        value={customImageUrl}
        onChangeText={onChangeCustomUrl}
        autoCapitalize="none"
      />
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
    marginBottom: 4,
  },
  helperText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginBottom: 12,
  },
  presetScroll: {
    marginBottom: 8,
  },
  presetImageWrapper: {
    width: 100,
    height: 75,
    borderRadius: SIZES.radiusSm,
    marginRight: 10,
    borderWidth: 2,
    borderColor: 'transparent',
    overflow: 'hidden',
    position: 'relative',
  },
  presetImageSelected: {
    borderColor: COLORS.primary,
  },
  presetImage: {
    width: '100%',
    height: '100%',
  },
  presetImageLabel: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
    textAlign: 'center',
    paddingVertical: 2,
  },
  imageCheckOverlay: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 6,
  },
  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: SIZES.radiusSm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: COLORS.text,
  },
});
