import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  TextInput,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, SIZES } from '../../constants/theme';
import { hapticSuccess, hapticImpact } from '../../utils/haptics';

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
  const [isProcessing, setIsProcessing] = useState(false);

  /**
   * Capture live photo using device Camera API
   */
  const handleTakePhoto = async () => {
    try {
      hapticImpact('light');
      setIsProcessing(true);

      const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
      if (!permissionResult.granted) {
        const msg = 'Camera permission is required to capture food donation photos.';
        if (Platform.OS === 'web') alert(msg);
        else Alert.alert('Permission Denied', msg);
        setIsProcessing(false);
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const photoUri = result.assets[0].uri;
        onSelectPreset(photoUri);
        onChangeCustomUrl('');
        hapticSuccess();
      }
    } catch (error) {
      console.error('Camera Launch Error:', error);
      const msg = 'Could not access the camera. You can select a preset or provide an image URL.';
      if (Platform.OS === 'web') alert(msg);
      else Alert.alert('Camera Error', msg);
    } finally {
      setIsProcessing(false);
    }
  };

  /**
   * Pick photo from device Photo Gallery
   */
  const handlePickFromGallery = async () => {
    try {
      hapticImpact('light');
      setIsProcessing(true);

      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permissionResult.granted) {
        const msg = 'Photo library permission is required to choose food images.';
        if (Platform.OS === 'web') alert(msg);
        else Alert.alert('Permission Denied', msg);
        setIsProcessing(false);
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const photoUri = result.assets[0].uri;
        onSelectPreset(photoUri);
        onChangeCustomUrl('');
        hapticSuccess();
      }
    } catch (error) {
      console.error('Gallery Launch Error:', error);
      const msg = 'Could not pick image from gallery.';
      if (Platform.OS === 'web') alert(msg);
      else Alert.alert('Gallery Error', msg);
    } finally {
      setIsProcessing(false);
    }
  };

  const activeImage = customImageUrl || selectedImage;

  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>5. Listing Photo</Text>
      <Text style={styles.helperText}>Snap a live photo, pick from gallery, or select a preset</Text>

      {/* Camera & Gallery Action Buttons */}
      <View style={styles.actionButtonsRow}>
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={handleTakePhoto}
          disabled={isProcessing}
          activeOpacity={0.8}
        >
          {isProcessing ? (
            <ActivityIndicator size="small" color={COLORS.primary} />
          ) : (
            <>
              <MaterialCommunityIcons name="camera" size={20} color={COLORS.primary} />
              <Text style={styles.actionBtnText}>Take Photo</Text>
            </>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionBtn}
          onPress={handlePickFromGallery}
          disabled={isProcessing}
          activeOpacity={0.8}
        >
          <MaterialCommunityIcons name="image-multiple" size={20} color={COLORS.primary} />
          <Text style={styles.actionBtnText}>Gallery</Text>
        </TouchableOpacity>
      </View>

      {/* Selected Image Preview (if active) */}
      {Boolean(activeImage) && (
        <View style={styles.previewContainer}>
          <Image source={{ uri: activeImage }} style={styles.previewImage} />
          <TouchableOpacity
            style={styles.clearPhotoBtn}
            onPress={() => {
              onSelectPreset('');
              onChangeCustomUrl('');
              hapticImpact('light');
            }}
          >
            <MaterialCommunityIcons name="close-circle" size={20} color="#FFFFFF" />
            <Text style={styles.clearPhotoText}>Remove</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Preset Thumbnails */}
      <Text style={[styles.subLabel, { marginTop: 12 }]}>Or Choose a Preset</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.presetScroll}>
        {FOOD_IMAGE_PRESETS.map((preset) => {
          const isSelected = selectedImage === preset.url && !customImageUrl;
          return (
            <TouchableOpacity
              key={preset.id}
              style={[styles.presetImageWrapper, isSelected && styles.presetImageSelected]}
              onPress={() => {
                onSelectPreset(preset.url);
                onChangeCustomUrl('');
                hapticImpact('light');
              }}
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

      {/* Custom Image URL fallback */}
      <Text style={[styles.subLabel, { marginTop: 8 }]}>Or Web Image URL</Text>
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
  actionButtonsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 14,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primaryLight || '#E8F5E9',
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: SIZES.radiusSm,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  actionBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
  previewContainer: {
    position: 'relative',
    height: 150,
    borderRadius: SIZES.radiusSm,
    overflow: 'hidden',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  previewImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  clearPhotoBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  clearPhotoText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  subLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 6,
  },
  presetScroll: {
    marginBottom: 8,
  },
  presetImageWrapper: {
    width: 95,
    height: 70,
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
