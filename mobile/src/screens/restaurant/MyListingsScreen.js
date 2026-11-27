import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, SIZES } from '../../constants/theme';
import foodApi from '../../services/foodApi';
import ScreenLayout from '../../components/layout/ScreenLayout';
import FoodCard from '../../components/food/FoodCard';
import PickupVerificationModal from '../../components/modals/PickupVerificationModal';
import SuccessModal from '../../components/modals/SuccessModal';

const STATUS_FILTERS = [
  { id: '', label: 'All' },
  { id: 'available', label: 'Available' },
  { id: 'reserved', label: 'Reserved' },
  { id: 'completed', label: 'Completed' },
  { id: 'expired', label: 'Expired' },
];

export default function MyListingsScreen({ navigation }) {
  const [selectedStatus, setSelectedStatus] = useState('');
  const [listings, setListings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [cancellingId, setCancellingId] = useState(null);

  // Verification modal state
  const [verifyModalVisible, setVerifyModalVisible] = useState(false);
  const [selectedListing, setSelectedListing] = useState(null);
  const [inputCode, setInputCode] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);

  // Success celebration modal
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  const fetchListings = useCallback(async (showLoading = true) => {
    if (showLoading) setIsLoading(true);
    try {
      const response = await foodApi.getMyListings(selectedStatus);
      if (response.data && response.data.status === 'success') {
        setListings(response.data.data.listings || []);
      }
    } catch (error) {
      console.error('Fetch My Listings Error:', error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [selectedStatus]);

  useFocusEffect(
    useCallback(() => {
      fetchListings(true);
    }, [fetchListings])
  );

  const onRefresh = () => {
    setIsRefreshing(true);
    fetchListings(false);
  };

  const handleOpenVerifyModal = (item) => {
    setSelectedListing(item);
    setInputCode('');
    setVerifyModalVisible(true);
  };

  const handleConfirmVerify = async () => {
    if (!inputCode.trim()) {
      const err = 'Please enter the 6-digit pickup PIN shown on the NGO representative\'s device.';
      if (Platform.OS === 'web') alert(err);
      else Alert.alert('PIN Required', err);
      return;
    }

    setIsVerifying(true);
    try {
      const response = await foodApi.verifyPickup(selectedListing._id, inputCode.trim());
      if (response.data && response.data.status === 'success') {
        setVerifyModalVisible(false);
        setSuccessMessage(response.data.message || 'Pickup verified successfully! Meals credited to your account.');
        setSuccessModalVisible(true);
        fetchListings(false);
      }
    } catch (error) {
      console.error('Verify Pickup Error:', error);
      const errMsg = error.response?.data?.message || 'Pickup verification failed. Please check the PIN and try again.';
      if (Platform.OS === 'web') alert(`Verification Failed:\n\n${errMsg}`);
      else Alert.alert('Verification Failed', errMsg);
    } finally {
      setIsVerifying(false);
    }
  };

  const handleDeleteListing = (id) => {
    const executeDelete = async () => {
      setCancellingId(id);
      try {
        const response = await foodApi.deleteListing(id);
        if (response.data && response.data.status === 'success') {
          setListings((prev) => prev.filter((item) => item._id !== id));
        }
      } catch (error) {
        console.error('Delete Listing Error:', error);
      } finally {
        setCancellingId(null);
      }
    };

    if (Platform.OS === 'web') {
      if (window.confirm('Are you sure you want to withdraw this donation listing?')) {
        executeDelete();
      }
    } else {
      Alert.alert(
        'Withdraw Donation',
        'Are you sure you want to withdraw this surplus food listing? It will no longer be visible to NGOs.',
        [
          { text: 'Keep Active', style: 'cancel' },
          { text: 'Withdraw', style: 'destructive', onPress: executeDelete },
        ]
      );
    }
  };

  return (
    <ScreenLayout
      title="My Surplus Listings"
      subtitle={`${listings.length} total food donation${listings.length === 1 ? '' : 's'}`}
      scrollable={false}
    >
      {/* Status Filter Horizontal Ribbon */}
      <View style={styles.filterRibbon}>
        {STATUS_FILTERS.map((filter) => {
          const isSelected = selectedStatus === filter.id;
          return (
            <TouchableOpacity
              key={filter.id}
              style={[styles.filterChip, isSelected && styles.filterChipActive]}
              onPress={() => setSelectedStatus(filter.id)}
              activeOpacity={0.8}
            >
              <Text style={[styles.filterChipText, isSelected && styles.filterChipTextActive]}>
                {filter.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Main Listings List */}
      {isLoading ? (
        <View style={styles.loaderCenter}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loaderText}>Loading your kitchen listings...</Text>
        </View>
      ) : (
        <FlatList
          data={listings}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshing={isRefreshing}
          onRefresh={onRefresh}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <MaterialCommunityIcons name="food-off" size={48} color={COLORS.textSecondary} />
              <Text style={styles.emptyTitle}>No listings found</Text>
              <Text style={styles.emptySubtitle}>
                {selectedStatus
                  ? `No donations match the "${selectedStatus}" status.`
                  : 'You have not published any surplus food listings yet.'}
              </Text>
              <TouchableOpacity
                style={styles.donateCtaBtn}
                onPress={() => navigation.navigate('Donate Food')}
                activeOpacity={0.85}
              >
                <MaterialCommunityIcons name="plus-circle" size={18} color="#FFFFFF" />
                <Text style={styles.donateCtaBtnText}>Donate Food Now</Text>
              </TouchableOpacity>
            </View>
          }
          renderItem={({ item }) => {
            const isDeleting = cancellingId === item._id;

            return (
              <FoodCard
                item={item}
                actionButton={
                  item.status === 'reserved' ? (
                    <TouchableOpacity
                      style={styles.verifyPickupBtn}
                      onPress={() => handleOpenVerifyModal(item)}
                      activeOpacity={0.85}
                    >
                      <MaterialCommunityIcons name="qrcode-scan" size={16} color="#FFFFFF" />
                      <Text style={styles.verifyPickupBtnText}>Verify Pickup</Text>
                    </TouchableOpacity>
                  ) : item.status === 'available' ? (
                    <TouchableOpacity
                      style={styles.withdrawBtn}
                      onPress={() => handleDeleteListing(item._id)}
                      disabled={isDeleting}
                    >
                      {isDeleting ? (
                        <ActivityIndicator size="small" color={COLORS.danger} />
                      ) : (
                        <>
                          <MaterialCommunityIcons name="trash-can-outline" size={15} color={COLORS.danger} />
                          <Text style={styles.withdrawBtnText}>Withdraw</Text>
                        </>
                      )}
                    </TouchableOpacity>
                  ) : null
                }
              />
            );
          }}
        />
      )}

      {/* Pickup Verification PIN Modal */}
      <PickupVerificationModal
        visible={verifyModalVisible}
        listing={selectedListing}
        inputCode={inputCode}
        setInputCode={setInputCode}
        isVerifying={isVerifying}
        onConfirm={handleConfirmVerify}
        onClose={() => setVerifyModalVisible(false)}
      />

      {/* Handshake Success Celebration Modal */}
      <SuccessModal
        visible={successModalVisible}
        title="Pickup Verified! 🎉"
        message={successMessage}
        buttonText="Done"
        onClose={() => setSuccessModalVisible(false)}
      />
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  filterRibbon: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: SIZES.radiusFull,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  filterChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  listContent: {
    padding: 16,
    paddingBottom: 40,
  },
  loaderCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
  },
  loaderText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 10,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 20,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 12,
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
  },
  donateCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: SIZES.radiusSm,
  },
  donateCtaBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  verifyPickupBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: SIZES.radiusSm,
  },
  verifyPickupBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  withdrawBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFEBEE',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: SIZES.radiusSm,
  },
  withdrawBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.danger,
  },
});
