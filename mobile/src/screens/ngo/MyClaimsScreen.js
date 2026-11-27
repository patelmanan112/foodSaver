import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  Alert,
  Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, SIZES } from '../../constants/theme';
import ScreenLayout from '../../components/layout/ScreenLayout';
import PickupPassModal from '../../components/modals/PickupPassModal';
import ngoApi from '../../services/ngoApi';

const CLAIM_TABS = [
  { id: 'reserved', label: 'Active Pickups' },
  { id: 'completed', label: 'Completed' },
];

export default function MyClaimsScreen({ navigation }) {
  const [activeTab, setActiveTab] = useState('reserved');
  const [claims, setClaims] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [cancellingId, setCancellingId] = useState(null);

  // QR Pass Modal State
  const [passModalVisible, setPassModalVisible] = useState(false);
  const [selectedPass, setSelectedPass] = useState(null);

  const fetchClaims = useCallback(
    async (showLoading = true) => {
      if (showLoading) setIsLoading(true);
      try {
        const response = await ngoApi.getMyClaims(activeTab);
        if (response.data && response.data.status === 'success') {
          setClaims(response.data.data.claims || []);
        }
      } catch (error) {
        console.error('Fetch My Claims Error:', error);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [activeTab]
  );

  useFocusEffect(
    useCallback(() => {
      fetchClaims(false);
    }, [fetchClaims])
  );

  const onRefresh = () => {
    setIsRefreshing(true);
    fetchClaims(false);
  };

  const handleOpenPass = (item) => {
    setSelectedPass(item);
    setPassModalVisible(true);
  };

  const handleCancelClaim = (claimId, foodName) => {
    const doCancel = async () => {
      setCancellingId(claimId);
      try {
        const response = await ngoApi.cancelClaim(claimId);
        if (response.data && response.data.status === 'success') {
          setClaims((prev) => prev.filter((item) => item._id !== claimId));
          const msg = `Claim for "${foodName}" cancelled. The donation has been released back to other NGOs.`;
          if (Platform.OS === 'web') {
            alert(msg);
          } else {
            Alert.alert('Claim Cancelled', msg);
          }
        }
      } catch (error) {
        console.error('Cancel Claim Error:', error);
        const errMsg = error.response?.data?.message || 'Could not cancel claim.';
        if (Platform.OS === 'web') {
          alert(errMsg);
        } else {
          Alert.alert('Error', errMsg);
        }
      } finally {
        setCancellingId(null);
      }
    };

    if (Platform.OS === 'web') {
      if (
        window.confirm(
          `Are you sure you want to cancel the pickup claim for "${foodName}"? It will be released for other organizations.`
        )
      ) {
        doCancel();
      }
    } else {
      Alert.alert(
        'Cancel Food Claim',
        `Are you sure you want to cancel the claim for "${foodName}"? The restaurant will be notified.`,
        [
          { text: 'Keep Claim', style: 'cancel' },
          { text: 'Cancel Claim', style: 'destructive', onPress: doCancel },
        ]
      );
    }
  };

  const getDeadlineText = (deadlineIso) => {
    const now = new Date();
    const deadline = new Date(deadlineIso);
    const diffMs = deadline - now;

    if (diffMs <= 0) {
      return { text: 'Expired', color: COLORS.danger, urgent: true };
    }

    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

    if (diffHours < 2) {
      return {
        text: `Pickup in ${diffHours > 0 ? `${diffHours}h ` : ''}${diffMins}m`,
        color: COLORS.danger,
        urgent: true,
      };
    } else {
      return {
        text: `Pickup before ${deadline.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
        color: COLORS.secondary,
        urgent: false,
      };
    }
  };

  const qrDataUrl = selectedPass
    ? `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(
        selectedPass.pickupQrPayload || selectedPass.pickupCode || selectedPass._id
      )}`
    : '';

  return (
    <ScreenLayout
      title="My NGO Claims"
      subtitle="Track active reservations & verified handoffs"
      badgeText={activeTab === 'reserved' ? 'Active' : 'History'}
      badgeIcon="hand-heart"
      refreshing={isRefreshing}
      onRefresh={onRefresh}
    >
      {/* Tabs */}
      <View style={styles.tabContainer}>
        {CLAIM_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <TouchableOpacity
              key={tab.id}
              style={[styles.tabButton, isActive && styles.tabButtonActive]}
              onPress={() => setActiveTab(tab.id)}
              activeOpacity={0.8}
            >
              <Text style={[styles.tabText, isActive && styles.tabTextActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Content */}
      {isLoading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading your claims...</Text>
        </View>
      ) : claims.length === 0 ? (
        <View style={styles.emptyContainer}>
          <MaterialCommunityIcons
            name={activeTab === 'reserved' ? 'hand-heart-outline' : 'history'}
            size={56}
            color={COLORS.textSecondary}
          />
          <Text style={styles.emptyTitle}>
            {activeTab === 'reserved' ? 'No Active Reservations' : 'No Completed Pickups Yet'}
          </Text>
          <Text style={styles.emptySubtitle}>
            {activeTab === 'reserved'
              ? 'Find nearby surplus food donations and reserve meals for your community.'
              : 'Donations you successfully collect with verification PINs will show here.'}
          </Text>
          {activeTab === 'reserved' && (
            <TouchableOpacity
              style={styles.exploreBtn}
              onPress={() => navigation.navigate('DiscoveryFeed')}
              activeOpacity={0.85}
            >
              <MaterialCommunityIcons name="magnify" size={18} color="#FFFFFF" />
              <Text style={styles.exploreBtnText}>Discover Food</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        claims.map((item) => {
          const isVeg = item.foodCategory === 'veg' || item.foodCategory === 'vegan';
          const isReserved = item.status === 'reserved';
          const deadlineInfo = getDeadlineText(item.pickupDeadline);

          return (
            <View key={item._id} style={styles.card}>
              <View style={styles.cardRow}>
                {/* Thumbnail */}
                <View style={styles.imageWrap}>
                  {item.imageURL ? (
                    <Image source={{ uri: item.imageURL }} style={styles.foodImage} />
                  ) : (
                    <View style={styles.placeholderImg}>
                      <MaterialCommunityIcons
                        name="silverware-fork-knife"
                        size={24}
                        color={COLORS.textSecondary}
                      />
                    </View>
                  )}
                  <View
                    style={[
                      styles.categoryDot,
                      { backgroundColor: isVeg ? COLORS.success : COLORS.danger },
                    ]}
                  />
                </View>

                {/* Details */}
                <View style={styles.detailsWrap}>
                  <View style={styles.titleRow}>
                    <Text style={styles.foodTitle} numberOfLines={1}>
                      {item.foodName}
                    </Text>
                    <View
                      style={[
                        styles.statusTag,
                        {
                          backgroundColor: isReserved ? COLORS.secondaryLight : COLORS.primaryLight,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusTagText,
                          { color: isReserved ? COLORS.secondary : COLORS.primaryDark },
                        ]}
                      >
                        {isReserved ? 'RESERVED' : 'COMPLETED'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.restRow}>
                    <MaterialCommunityIcons name="storefront" size={13} color={COLORS.primary} />
                    <Text style={styles.restName} numberOfLines={1}>
                      {item.restaurantId?.restaurantName || 'Commercial Kitchen'}
                    </Text>
                  </View>

                  <Text style={styles.addressText} numberOfLines={1}>
                    {item.restaurantId?.pickupAddress || 'Address on file'}
                  </Text>

                  {/* Badges */}
                  <View style={styles.badgesRow}>
                    <View style={[styles.badgePill, { backgroundColor: COLORS.primaryLight }]}>
                      <Text style={[styles.badgePillText, { color: COLORS.primaryDark, fontWeight: '700' }]}>
                        {item.quantity} {item.quantityUnit}
                      </Text>
                    </View>

                    <View style={styles.badgePill}>
                      <Text style={styles.badgePillText}>
                        {item.storageCondition === 'refrigerated'
                          ? 'Cold 4°C'
                          : item.storageCondition === 'hot_box'
                          ? 'Hot 60°C'
                          : 'Room Temp'}
                      </Text>
                    </View>

                    {isReserved && item.pickupCode && (
                      <View style={[styles.badgePill, { backgroundColor: '#EDE7F6' }]}>
                        <Text style={[styles.badgePillText, { color: '#5E35B1', fontWeight: '800' }]}>
                          🔑 {item.pickupCode}
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
              </View>

              {/* Card Footer: Deadline & Action */}
              <View style={styles.cardFooter}>
                <View style={styles.urgencyWrap}>
                  <MaterialCommunityIcons
                    name={deadlineInfo.urgent ? 'clock-alert-outline' : 'clock-outline'}
                    size={14}
                    color={deadlineInfo.color}
                  />
                  <Text style={[styles.urgencyText, { color: deadlineInfo.color }]}>
                    {deadlineInfo.text}
                  </Text>
                </View>

                {isReserved ? (
                  <View style={styles.actionButtonsGroup}>
                    {/* Primary QR Pass Button */}
                    <TouchableOpacity
                      style={styles.qrPassBtn}
                      onPress={() => handleOpenPass(item)}
                      activeOpacity={0.8}
                    >
                      <MaterialCommunityIcons name="qrcode" size={14} color="#FFFFFF" />
                      <Text style={styles.qrPassBtnText}>Show Pass</Text>
                    </TouchableOpacity>

                    {/* Cancel Button */}
                    <TouchableOpacity
                      style={styles.cancelBtn}
                      onPress={() => handleCancelClaim(item._id, item.foodName)}
                      disabled={cancellingId === item._id}
                    >
                      {cancellingId === item._id ? (
                        <ActivityIndicator size="small" color={COLORS.danger} />
                      ) : (
                        <MaterialCommunityIcons name="close" size={16} color={COLORS.danger} />
                      )}
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View style={styles.completedBadge}>
                    <MaterialCommunityIcons name="check-circle" size={14} color={COLORS.success} />
                    <Text style={styles.completedBadgeText}>Picked up</Text>
                  </View>
                )}
              </View>
            </View>
          );
        })
      )}

      {/* Modular Pickup Pass & PIN Modal */}
      <PickupPassModal
        visible={passModalVisible}
        listing={selectedPass}
        pickupPass={
          selectedPass
            ? {
                qrImageUrl: qrDataUrl,
                pickupCode: selectedPass.pickupCode,
              }
            : null
        }
        isLoading={false}
        onClose={() => setPassModalVisible(false)}
      />
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 8,
  },
  tabButtonActive: {
    backgroundColor: COLORS.primary,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  tabText: {
    fontSize: SIZES.body3,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  tabTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  centerBox: {
    paddingVertical: 60,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: SIZES.body3,
    color: COLORS.textSecondary,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 24,
  },
  emptyTitle: {
    fontSize: SIZES.h3,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 14,
  },
  emptySubtitle: {
    fontSize: SIZES.body3,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 20,
    maxWidth: 280,
  },
  exploreBtn: {
    marginTop: 20,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
    gap: 8,
  },
  exploreBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: SIZES.body3,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  cardRow: {
    flexDirection: 'row',
  },
  imageWrap: {
    width: 76,
    height: 76,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: COLORS.surface,
    position: 'relative',
    marginRight: 12,
  },
  foodImage: {
    width: '100%',
    height: '100%',
  },
  placeholderImg: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryDot: {
    position: 'absolute',
    top: 6,
    left: 6,
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  detailsWrap: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  foodTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    flex: 1,
    marginRight: 6,
  },
  statusTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  statusTagText: {
    fontSize: 10,
    fontWeight: '800',
  },
  restRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 2,
  },
  restName: {
    fontSize: 12,
    color: COLORS.primaryDark,
    fontWeight: '600',
  },
  addressText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginBottom: 8,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  badgePill: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  badgePillText: {
    fontSize: 11,
    color: COLORS.text,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  urgencyWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  urgencyText: {
    fontSize: 12,
    fontWeight: '600',
  },
  actionButtonsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  qrPassBtn: {
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
  },
  qrPassBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  cancelBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: COLORS.dangerLight,
  },
  completedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  completedBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.success,
  },
});
