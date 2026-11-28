import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  Platform,
  Alert,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, SIZES } from '../../constants/theme';
import ScreenLayout from '../../components/layout/ScreenLayout';
import ClaimModal from '../../components/modals/ClaimModal';
import SuccessModal from '../../components/modals/SuccessModal';
import ngoApi from '../../services/ngoApi';
import { hapticSuccess, hapticError } from '../../utils/haptics';

const formatOperationalHours = (hours) => {
  if (!hours) return '10:00 AM - 11:00 PM';
  if (typeof hours === 'string') return hours;
  if (typeof hours === 'object') {
    const open = hours.openTime || '09:00';
    const close = hours.closeTime || '23:00';
    return `${open} - ${close}`;
  }
  return '10:00 AM - 11:00 PM';
};

export default function FoodDetailScreen({ route, navigation }) {
  const { listingId } = route.params || {};

  const [listing, setListing] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  // Claim modal state
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [claimNotes, setClaimNotes] = useState('');
  const [isClaiming, setIsClaiming] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  useEffect(() => {
    async function fetchDetails() {
      if (!listingId) {
        setErrorMessage('Invalid food listing selected.');
        setIsLoading(false);
        return;
      }

      try {
        const response = await ngoApi.getListingDetails(listingId);
        if (response.data && response.data.status === 'success') {
          setListing(response.data.data.listing);
        }
      } catch (error) {
        console.error('Fetch Listing Detail Error:', error);
        setErrorMessage(
          error.response?.data?.message || 'Could not load food listing details.'
        );
      } finally {
        setIsLoading(false);
      }
    }

    fetchDetails();
  }, [listingId]);

  const handleConfirmClaim = async () => {
    setIsClaiming(true);
    try {
      const response = await ngoApi.claimFood(listingId, claimNotes);
      if (response.data && response.data.status === 'success') {
        setIsModalVisible(false);
        setShowSuccessModal(true);
        hapticSuccess();
      }
    } catch (error) {
      console.error('Claim Error:', error);
      hapticError();
      const errMsg =
        error.response?.data?.message ||
        'Could not claim this food listing. It may have already been claimed or expired.';

      if (Platform.OS === 'web') {
        alert(`Claim Error: ${errMsg}`);
      } else {
        Alert.alert('Claim Error', errMsg);
      }
    } finally {
      setIsClaiming(false);
    }
  };

  if (isLoading) {
    return (
      <ScreenLayout title="Surplus Donation Details" onBack={() => navigation.goBack()}>
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading donation details...</Text>
        </View>
      </ScreenLayout>
    );
  }

  if (errorMessage || !listing) {
    return (
      <ScreenLayout title="Surplus Donation Details" onBack={() => navigation.goBack()}>
        <View style={styles.centerBox}>
          <MaterialCommunityIcons name="alert-circle-outline" size={48} color={COLORS.danger} />
          <Text style={styles.errorTitle}>Listing Unavailable</Text>
          <Text style={styles.errorSubtitle}>{errorMessage || 'This listing no longer exists.'}</Text>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.backBtnText}>Back to Feed</Text>
          </TouchableOpacity>
        </View>
      </ScreenLayout>
    );
  }

  const isVeg = listing.foodCategory === 'veg' || listing.foodCategory === 'vegan';
  const deadlineDate = new Date(listing.pickupDeadline);
  const prepDate = new Date(listing.preparationTime);
  const isAvailable = listing.status === 'available';

  return (
    <ScreenLayout
      title="Surplus Donation Details"
      subtitle={listing.restaurantId?.restaurantName || 'Verified Partner'}
      onBack={() => navigation.goBack()}
    >
      {/* Hero Image */}
      <View style={styles.heroImageWrap}>
        {listing.imageURL ? (
          <Image source={{ uri: listing.imageURL }} style={styles.heroImage} resizeMode="cover" />
        ) : (
          <View style={styles.placeholderHero}>
            <MaterialCommunityIcons
              name="silverware-fork-knife"
              size={54}
              color={COLORS.textSecondary}
            />
          </View>
        )}

        {/* Category Chip Overlay */}
        <View
          style={[
            styles.categoryBadge,
            { backgroundColor: isVeg ? COLORS.successLight : COLORS.dangerLight },
          ]}
        >
          <View
            style={[
              styles.categoryDot,
              { backgroundColor: isVeg ? COLORS.success : COLORS.danger },
            ]}
          />
          <Text
            style={[
              styles.categoryText,
              { color: isVeg ? COLORS.success : COLORS.danger },
            ]}
          >
            {listing.foodCategory.toUpperCase()}
          </Text>
        </View>
      </View>

      {/* Title & Quantity Card */}
      <View style={styles.card}>
        <View style={styles.titleRow}>
          <Text style={styles.foodTitle}>{listing.foodName}</Text>
          <View style={styles.quantityBadge}>
            <Text style={styles.quantityBadgeText}>
              {listing.quantity} {listing.quantityUnit}
            </Text>
          </View>
        </View>

        <Text style={styles.foodDescription}>{listing.description}</Text>

        {/* Quick Specs Row */}
        <View style={styles.specsGrid}>
          <View style={styles.specBox}>
            <MaterialCommunityIcons
              name={
                listing.storageCondition === 'refrigerated'
                  ? 'snowflake'
                  : listing.storageCondition === 'hot_box'
                  ? 'fire'
                  : 'thermometer'
              }
              size={20}
              color={COLORS.primary}
            />
            <Text style={styles.specBoxTitle}>Storage</Text>
            <Text style={styles.specBoxValue}>
              {listing.storageCondition === 'refrigerated'
                ? 'Cold 4°C'
                : listing.storageCondition === 'hot_box'
                ? 'Hot Box 60°C'
                : 'Room Temp'}
            </Text>
          </View>

          <View style={styles.specBox}>
            <MaterialCommunityIcons name="clock-outline" size={20} color={COLORS.secondary} />
            <Text style={styles.specBoxTitle}>Prepared At</Text>
            <Text style={styles.specBoxValue}>
              {prepDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </Text>
          </View>

          <View style={styles.specBox}>
            <MaterialCommunityIcons name="clock-alert-outline" size={20} color={COLORS.danger} />
            <Text style={styles.specBoxTitle}>Cutoff Time</Text>
            <Text style={[styles.specBoxValue, { color: COLORS.danger, fontWeight: '700' }]}>
              {deadlineDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </Text>
          </View>
        </View>
      </View>

      {/* Allergens & Packaging Card */}
      <View style={styles.card}>
        <Text style={styles.sectionHeading}>Allergens & Packaging</Text>

        <Text style={styles.subHeading}>Known Allergens</Text>
        <View style={styles.allergenRow}>
          {listing.allergens && listing.allergens.length > 0 ? (
            listing.allergens.map((alg, idx) => (
              <View key={idx} style={styles.allergenPill}>
                <MaterialCommunityIcons name="alert-circle" size={14} color={COLORS.secondary} />
                <Text style={styles.allergenPillText}>{alg}</Text>
              </View>
            ))
          ) : (
            <Text style={styles.plainNote}>No common allergens declared by kitchen.</Text>
          )}
        </View>

        <Text style={[styles.subHeading, { marginTop: 12 }]}>Packaging Provided</Text>
        <Text style={styles.plainNote}>
          {listing.packagingDetails || 'Standard restaurant containers.'}
        </Text>

        {listing.foodSafetyNotes ? (
          <>
            <Text style={[styles.subHeading, { marginTop: 12 }]}>Kitchen Safety Notes</Text>
            <Text style={styles.plainNote}>{listing.foodSafetyNotes}</Text>
          </>
        ) : null}
      </View>

      {/* Restaurant Pickup Location Card */}
      <View style={styles.card}>
        <Text style={styles.sectionHeading}>Pickup Location & Contact</Text>

        <View style={styles.restHeader}>
          <MaterialCommunityIcons name="storefront" size={22} color={COLORS.primary} />
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={styles.restaurantName}>
              {listing.restaurantId?.restaurantName || 'Commercial Kitchen'}
            </Text>
            <Text style={styles.fssaiText}>
              FSSAI License: {listing.restaurantId?.FSSAILicenseNumber || 'Verified'}
            </Text>
          </View>
        </View>

        <View style={styles.addressBox}>
          <MaterialCommunityIcons name="map-marker-outline" size={20} color={COLORS.textSecondary} />
          <Text style={styles.addressFull}>
            {listing.restaurantId?.pickupAddress}, {listing.restaurantId?.city},{' '}
            {listing.restaurantId?.postalCode}
          </Text>
        </View>

        <View style={styles.contactRow}>
          <View style={styles.contactItem}>
            <MaterialCommunityIcons name="account-outline" size={16} color={COLORS.textSecondary} />
            <Text style={styles.contactItemText}>
              {listing.restaurantId?.contactPerson || listing.restaurantId?.ownerName || 'Kitchen Manager'}
            </Text>
          </View>

          <View style={styles.contactItem}>
            <MaterialCommunityIcons name="phone-outline" size={16} color={COLORS.textSecondary} />
            <Text style={styles.contactItemText}>
              {listing.restaurantId?.phone || 'On File'}
            </Text>
          </View>
        </View>

        <View style={styles.hoursRow}>
          <MaterialCommunityIcons name="clock-time-four-outline" size={16} color={COLORS.textSecondary} />
          <Text style={styles.contactItemText}>
            Operating Hours: {formatOperationalHours(listing.restaurantId?.operationalHours)}
          </Text>
        </View>
      </View>

      {/* Claim Action Button */}
      {isAvailable ? (
        <TouchableOpacity
          style={styles.claimPrimaryBtn}
          onPress={() => setIsModalVisible(true)}
          activeOpacity={0.85}
        >
          <MaterialCommunityIcons name="hand-heart" size={20} color="#FFFFFF" />
          <Text style={styles.claimPrimaryBtnText}>Claim This Donation</Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.unavailableBanner}>
          <MaterialCommunityIcons name="information-outline" size={18} color="#78909C" />
          <Text style={styles.unavailableBannerText}>
            This food donation is currently {listing.status.toUpperCase()}.
          </Text>
        </View>
      )}

      {/* Claim Confirmation Modal */}
      <ClaimModal
        visible={isModalVisible}
        listing={listing}
        claimNotes={claimNotes}
        setClaimNotes={setClaimNotes}
        isClaiming={isClaiming}
        onClose={() => setIsModalVisible(false)}
        onConfirm={handleConfirmClaim}
      />

      {/* Success Modal */}
      <SuccessModal
        visible={showSuccessModal}
        title="Donation Reserved!"
        message={`You have claimed ${listing.foodName}. Please arrive at ${listing.restaurantId?.restaurantName || 'the kitchen'} before the deadline.`}
        actionLabel="Go to My Claims"
        onAction={() => {
          setShowSuccessModal(false);
          navigation.navigate('My Claims');
        }}
      />
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  centerBox: {
    paddingVertical: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: SIZES.body3,
    color: COLORS.textSecondary,
  },
  errorTitle: {
    fontSize: SIZES.h3,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 12,
  },
  errorSubtitle: {
    fontSize: SIZES.body3,
    color: COLORS.textSecondary,
    marginTop: 6,
    textAlign: 'center',
    maxWidth: 280,
  },
  backBtn: {
    marginTop: 20,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
  backBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  heroImageWrap: {
    width: '100%',
    height: 220,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#E0E0E0',
    marginBottom: 16,
    position: 'relative',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  placeholderHero: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E8F5E9',
  },
  categoryBadge: {
    position: 'absolute',
    top: 14,
    right: 14,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    gap: 6,
  },
  categoryDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  categoryText: {
    fontSize: 11,
    fontWeight: '800',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  foodTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.text,
    flex: 1,
    marginRight: 10,
  },
  quantityBadge: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  quantityBadgeText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
  foodDescription: {
    fontSize: SIZES.body3,
    color: COLORS.textSecondary,
    lineHeight: 20,
    marginBottom: 16,
  },
  specsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    padding: 12,
    borderRadius: 12,
  },
  specBox: {
    alignItems: 'center',
    flex: 1,
  },
  specBoxTitle: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  specBoxValue: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.text,
    marginTop: 2,
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 12,
  },
  subHeading: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 6,
  },
  allergenRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  allergenPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 4,
  },
  allergenPillText: {
    fontSize: 12,
    color: COLORS.text,
    textTransform: 'capitalize',
  },
  plainNote: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  restHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  restaurantName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
  fssaiText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  addressBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 10,
    gap: 6,
  },
  addressFull: {
    fontSize: 13,
    color: COLORS.text,
    flex: 1,
    lineHeight: 18,
  },
  contactRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  contactItemText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  hoursRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  claimPrimaryBtn: {
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 14,
    gap: 10,
    marginBottom: 30,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 4,
  },
  claimPrimaryBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  unavailableBanner: {
    backgroundColor: '#ECEFF1',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
    marginBottom: 30,
  },
  unavailableBannerText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#546E7A',
  },
});
