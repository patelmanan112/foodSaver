import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, SIZES } from '../../constants/theme';
import foodApi from '../../services/foodApi';
import ScreenLayout from '../../components/layout/ScreenLayout';
import FoodImagePicker, { FOOD_IMAGE_PRESETS } from '../../components/forms/FoodImagePicker';
import StorageConditionSelector from '../../components/forms/StorageConditionSelector';
import SafetyTimerPicker from '../../components/forms/SafetyTimerPicker';
import AllergenPicker from '../../components/forms/AllergenPicker';
import FoodSafetyDeclaration from '../../components/forms/FoodSafetyDeclaration';
import SuccessModal from '../../components/modals/SuccessModal';

const CATEGORIES = [
  { id: 'veg', label: 'Vegetarian', icon: 'circle', color: '#248B45' },
  { id: 'non_veg', label: 'Non-Veg', icon: 'triangle', color: '#E53935' },
  { id: 'vegan', label: 'Vegan', icon: 'leaf', color: '#2E7D32' },
  { id: 'other', label: 'Other', icon: 'dots-horizontal', color: '#FF9800' },
];

export default function AddFoodScreen({ navigation }) {
  const scrollViewRef = useRef(null);

  // Form states
  const [foodName, setFoodName] = useState('');
  const [description, setDescription] = useState('');
  const [foodCategory, setFoodCategory] = useState('veg');
  const [quantity, setQuantity] = useState('');
  const [quantityUnit, setQuantityUnit] = useState('meals');
  const [storageCondition, setStorageCondition] = useState('room_temp');
  const [selectedImage, setSelectedImage] = useState(FOOD_IMAGE_PRESETS[0].url);
  const [customImageUrl, setCustomImageUrl] = useState('');
  const [packagingDetails, setPackagingDetails] = useState('Containers provided by restaurant');
  const [foodSafetyNotes, setFoodSafetyNotes] = useState('');
  const [allergens, setAllergens] = useState([]);
  const [safetyConfirmed, setSafetyConfirmed] = useState(false);

  // Preset timers
  const [prepPreset, setPrepPreset] = useState('now');
  const [deadlinePreset, setDeadlinePreset] = useState('4h');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [postedTitle, setPostedTitle] = useState('');

  const calculateTimestamps = () => {
    const now = new Date();
    let prepDate = new Date(now);
    if (prepPreset === '1h') prepDate.setHours(prepDate.getHours() - 1);
    if (prepPreset === '2h') prepDate.setHours(prepDate.getHours() - 2);

    let deadlineDate = new Date(now);
    if (deadlinePreset === '2h') deadlineDate.setHours(deadlineDate.getHours() + 2);
    else if (deadlinePreset === '4h') deadlineDate.setHours(deadlineDate.getHours() + 4);
    else if (deadlinePreset === '6h') deadlineDate.setHours(deadlineDate.getHours() + 6);
    else if (deadlinePreset === '12h') deadlineDate.setHours(deadlineDate.getHours() + 12);

    return {
      preparationTime: prepDate.toISOString(),
      pickupStartTime: now.toISOString(),
      pickupDeadline: deadlineDate.toISOString(),
    };
  };

  const toggleAllergen = (item) => {
    setAllergens((prev) =>
      prev.includes(item) ? prev.filter((a) => a !== item) : [...prev, item]
    );
  };

  const handleGoToListings = () => {
    setSuccessModalVisible(false);
    if (navigation && navigation.navigate) {
      navigation.navigate('My Listings');
    }
  };

  const handleSubmit = async () => {
    setErrorMessage('');

    if (!foodName.trim()) {
      setErrorMessage('Please enter the food name.');
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });
      return;
    }
    if (!description.trim()) {
      setErrorMessage('Please provide a short description or list of contents.');
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });
      return;
    }
    if (!quantity || isNaN(Number(quantity)) || Number(quantity) <= 0) {
      setErrorMessage('Please enter a valid quantity greater than zero.');
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });
      return;
    }
    if (!safetyConfirmed) {
      setErrorMessage('Please accept the FSSAI food safety declaration before posting.');
      return;
    }

    const { preparationTime, pickupStartTime, pickupDeadline } = calculateTimestamps();

    const payload = {
      foodName: foodName.trim(),
      description: description.trim(),
      foodCategory,
      quantity: Number(quantity),
      quantityUnit,
      storageCondition,
      imageURL: customImageUrl.trim() || selectedImage,
      preparationTime,
      pickupStartTime,
      pickupDeadline,
      allergens,
      packagingDetails: packagingDetails.trim(),
      foodSafetyNotes: foodSafetyNotes.trim(),
    };

    setIsSubmitting(true);
    try {
      const response = await foodApi.createListing(payload);

      if (response.data && (response.data.status === 'success' || response.status === 201)) {
        setPostedTitle(foodName.trim());
        setSuccessModalVisible(true);

        // Reset fields
        setFoodName('');
        setDescription('');
        setQuantity('');
        setAllergens([]);
        setSafetyConfirmed(false);
        setFoodSafetyNotes('');
        setErrorMessage('');
      }
    } catch (error) {
      console.error('Create Food Listing Error:', error);
      const serverMsg =
        error.response?.data?.message ||
        'Failed to create food listing. Please verify all details and try again.';
      setErrorMessage(serverMsg);
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScreenLayout
      title="Donate Surplus Food"
      subtitle="Connect excess edible meals with local NGOs & shelters"
      badgeText="FSSAI Compliant"
      scrollViewRef={scrollViewRef}
    >
      {/* Top Error Alert */}
      {errorMessage ? (
        <View style={styles.errorBanner}>
          <MaterialCommunityIcons name="alert-circle" size={18} color={COLORS.danger} />
          <Text style={styles.errorBannerText}>{errorMessage}</Text>
        </View>
      ) : null}

      {/* 1. Food Details Card */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>1. Food Details</Text>

        <Text style={styles.label}>Food Name / Dish Title *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Vegetable Biryani with Raita, Steamed Rice & Dal"
          placeholderTextColor={COLORS.textSecondary}
          value={foodName}
          onChangeText={setFoodName}
        />

        <Text style={styles.label}>Description & Contents *</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Describe items, cooking details, serving temp..."
          placeholderTextColor={COLORS.textSecondary}
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={3}
        />

        <Text style={styles.label}>Food Category *</Text>
        <View style={styles.categoryRow}>
          {CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat.id}
              style={[
                styles.categoryChip,
                foodCategory === cat.id && {
                  borderColor: cat.color,
                  backgroundColor: cat.color + '15',
                },
              ]}
              onPress={() => setFoodCategory(cat.id)}
              activeOpacity={0.8}
            >
              <MaterialCommunityIcons
                name={cat.icon}
                size={14}
                color={foodCategory === cat.id ? cat.color : COLORS.textSecondary}
              />
              <Text
                style={[
                  styles.categoryChipText,
                  foodCategory === cat.id && { color: cat.color, fontWeight: '800' },
                ]}
              >
                {cat.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* 2. Quantity & Storage */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>2. Quantity & Storage Condition</Text>

        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Quantity *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. 25"
              placeholderTextColor={COLORS.textSecondary}
              keyboardType="numeric"
              value={quantity}
              onChangeText={setQuantity}
            />
          </View>

          <View style={{ width: 140, marginLeft: 12 }}>
            <Text style={styles.label}>Unit</Text>
            <View style={styles.unitToggleGroup}>
              <TouchableOpacity
                style={[styles.unitBtn, quantityUnit === 'meals' && styles.unitBtnActive]}
                onPress={() => setQuantityUnit('meals')}
              >
                <Text style={[styles.unitBtnText, quantityUnit === 'meals' && styles.unitBtnTextActive]}>
                  Meals
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.unitBtn, quantityUnit === 'kg' && styles.unitBtnActive]}
                onPress={() => setQuantityUnit('kg')}
              >
                <Text style={[styles.unitBtnText, quantityUnit === 'kg' && styles.unitBtnTextActive]}>
                  Kg
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <StorageConditionSelector
          selectedCondition={storageCondition}
          onSelect={setStorageCondition}
        />
      </View>

      {/* 3. Safety Window & Timestamps */}
      <SafetyTimerPicker
        prepPreset={prepPreset}
        onSelectPrep={setPrepPreset}
        deadlinePreset={deadlinePreset}
        onSelectDeadline={setDeadlinePreset}
      />

      {/* 4. Allergens & Packaging */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>4. Allergens & Packaging</Text>

        <AllergenPicker
          selectedAllergens={allergens}
          onToggleAllergen={toggleAllergen}
        />

        <Text style={[styles.label, { marginTop: 14 }]}>Packaging Details</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Packed in food-grade foil containers, Bring large vessels"
          placeholderTextColor={COLORS.textSecondary}
          value={packagingDetails}
          onChangeText={setPackagingDetails}
        />

        <Text style={[styles.label, { marginTop: 14 }]}>Special Safety Notes (Optional)</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Keep upright, reheat before serving, consume immediately"
          placeholderTextColor={COLORS.textSecondary}
          value={foodSafetyNotes}
          onChangeText={setFoodSafetyNotes}
        />
      </View>

      {/* 5. Listing Photo */}
      <FoodImagePicker
        selectedImage={selectedImage}
        onSelectPreset={(url) => {
          setSelectedImage(url);
          setCustomImageUrl('');
        }}
        customImageUrl={customImageUrl}
        onChangeCustomUrl={setCustomImageUrl}
      />

      {/* 6. Food Safety Declaration */}
      <FoodSafetyDeclaration
        confirmed={safetyConfirmed}
        onToggle={() => {
          setSafetyConfirmed(!safetyConfirmed);
          if (errorMessage && errorMessage.includes('declaration')) setErrorMessage('');
        }}
        hasError={!safetyConfirmed && !!errorMessage}
      />

      {/* Bottom Error Banner */}
      {errorMessage ? (
        <View style={[styles.errorBanner, { marginBottom: 14 }]}>
          <MaterialCommunityIcons name="alert-circle" size={18} color={COLORS.danger} />
          <Text style={styles.errorBannerText}>{errorMessage}</Text>
        </View>
      ) : null}

      {/* Submit Button */}
      <TouchableOpacity
        style={[styles.submitButton, isSubmitting && { opacity: 0.7 }]}
        onPress={handleSubmit}
        disabled={isSubmitting}
        activeOpacity={0.85}
      >
        {isSubmitting ? (
          <ActivityIndicator size="small" color="#FFFFFF" />
        ) : (
          <>
            <MaterialCommunityIcons name="arrow-up-bold-circle" size={20} color="#FFFFFF" />
            <Text style={styles.submitButtonText}>Publish Surplus Food Donation</Text>
          </>
        )}
      </TouchableOpacity>

      {/* Celebration Modal */}
      <SuccessModal
        visible={successModalVisible}
        title="Donation Published!"
        message={`"${postedTitle || 'Your surplus food'}" is now live on FoodSaver. Nearby verified NGOs have been notified for pickup collection.`}
        buttonText="View in My Listings"
        onClose={handleGoToListings}
      />
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  card: {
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
  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: SIZES.radiusSm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: COLORS.text,
    marginBottom: 12,
  },
  textArea: {
    height: 75,
    textAlignVertical: 'top',
  },
  categoryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: SIZES.radiusSm,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  categoryChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  unitToggleGroup: {
    flexDirection: 'row',
    backgroundColor: COLORS.background,
    borderRadius: SIZES.radiusSm,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    height: 42,
  },
  unitBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unitBtnActive: {
    backgroundColor: COLORS.primary,
  },
  unitBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  unitBtnTextActive: {
    color: '#FFFFFF',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFEBEE',
    padding: 12,
    borderRadius: SIZES.radiusSm,
    borderWidth: 1,
    borderColor: '#FFCDD2',
    marginBottom: 16,
  },
  errorBannerText: {
    fontSize: 12,
    color: COLORS.danger,
    fontWeight: '700',
    flex: 1,
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: SIZES.radiusMd,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
  },
  submitButtonText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
