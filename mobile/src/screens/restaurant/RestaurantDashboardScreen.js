import React, { useState, useContext, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AuthContext } from '../../context/AuthContext';
import { COLORS, SIZES } from '../../constants/theme';
import foodApi from '../../services/foodApi';
import ScreenLayout from '../../components/layout/ScreenLayout';
import StatCard from '../../components/common/StatCard';
import EsgImpactBanner from '../../components/common/EsgImpactBanner';
import FoodCard from '../../components/food/FoodCard';
import NotificationModal from '../../components/NotificationModal';

export default function RestaurantDashboardScreen({ navigation }) {
  const { user, profile } = useContext(AuthContext);

  const [stats, setStats] = useState({
    restaurantName: profile?.restaurantName || user?.name || 'Restaurant',
    totalMealsDonated: profile?.totalMealsDonated || 0,
    activeListingsCount: 0,
    completedDonationsCount: 0,
    estimatedCO2PreventedKg: '0.0',
    badges: [],
    verificationStatus: user?.verificationStatus || 'pending',
  });
  const [recentListings, setRecentListings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showNotifs, setShowNotifs] = useState(false);

  const loadDashboardData = useCallback(async (showLoading = true) => {
    if (showLoading) setIsLoading(true);
    try {
      const [statsRes, listingsRes] = await Promise.allSettled([
        foodApi.getStats(),
        foodApi.getMyListings(),
      ]);

      if (statsRes.status === 'fulfilled') {
        const statsData = statsRes.value?.data?.data || statsRes.value?.data || statsRes.value;
        if (statsData) setStats(statsData);
      }

      if (listingsRes.status === 'fulfilled') {
        const listingsPayload =
          listingsRes.value?.data?.data?.listings ||
          listingsRes.value?.data?.listings ||
          listingsRes.value?.listings;
        if (Array.isArray(listingsPayload)) {
          setRecentListings(listingsPayload.slice(0, 3));
        }
      }
    } catch (error) {
      console.error('Dashboard Load Error:', error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadDashboardData(false);
    }, [loadDashboardData])
  );

  const onRefresh = () => {
    setIsRefreshing(true);
    loadDashboardData(false);
  };

  const isVerified = stats.verificationStatus === 'approved';

  return (
    <ScreenLayout
      title="FoodSaver Kitchen"
      subtitle={stats.restaurantName || 'Partner Kitchen'}
      refreshing={isRefreshing}
      onRefresh={onRefresh}
      rightActions={
        <View style={styles.headerIconsRow}>
          <TouchableOpacity
            style={styles.headerBtn}
            onPress={() => setShowNotifs(true)}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons name="bell-outline" size={22} color={COLORS.text} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.headerBtn}
            onPress={() => navigation.navigate('Profile')}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons name="account-circle-outline" size={24} color={COLORS.text} />
          </TouchableOpacity>
        </View>
      }
    >
      {/* License Verification Card */}
      <View
        style={[
          styles.statusCard,
          { backgroundColor: isVerified ? COLORS.successLight : COLORS.warningLight },
        ]}
      >
        <MaterialCommunityIcons
          name={isVerified ? 'check-decagram' : 'clock-alert-outline'}
          size={22}
          color={isVerified ? COLORS.success : COLORS.warning}
        />
        <View style={{ flex: 1 }}>
          <Text style={styles.statusTitle}>
            {isVerified ? 'FSSAI License Verified' : 'FSSAI Verification Pending'}
          </Text>
          <Text style={styles.statusSubtitle}>
            {isVerified
              ? 'Your commercial kitchen is certified for active food safety compliance.'
              : 'Account under administrative review. You can preview listings.'}
          </Text>
        </View>
      </View>

      {/* Primary CTA: Donate Food Card */}
      <View style={styles.ctaCard}>
        <View style={styles.ctaTextContainer}>
          <Text style={styles.ctaHeading}>Have Surplus Food Right Now?</Text>
          <Text style={styles.ctaBody}>
            Help feed nearby families and shelters instead of discarding edible meals.
          </Text>
          <TouchableOpacity
            style={styles.ctaButton}
            onPress={() => navigation.navigate('Donate Food')}
            activeOpacity={0.85}
          >
            <MaterialCommunityIcons name="plus-circle" size={18} color="#FFFFFF" />
            <Text style={styles.ctaButtonText}>Donate Surplus Food</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.ctaIconContainer}>
          <MaterialCommunityIcons name="pot-steam" size={44} color={COLORS.primary} />
        </View>
      </View>

      {/* Impact Overview Grid */}
      <Text style={styles.sectionHeader}>Kitchen Impact Overview</Text>
      <View style={styles.statsGrid}>
        <StatCard
          icon="silverware-fork-knife"
          value={stats.totalMealsDonated}
          label="Meals Donated"
          iconColor={COLORS.primary}
          iconBgColor={COLORS.primaryLight}
        />
        <StatCard
          icon="food-takeout-box"
          value={stats.activeListingsCount}
          label="Active Posts"
          iconColor={COLORS.secondary}
          iconBgColor={COLORS.secondaryLight}
        />
        <StatCard
          icon="leaf"
          value={`${stats.estimatedCO2PreventedKg} kg`}
          label="CO₂ Prevented"
          iconColor={COLORS.accent}
          iconBgColor="#E8F5E9"
        />
        <StatCard
          icon="handshake-outline"
          value={stats.completedDonationsCount}
          label="Pickups Done"
          iconColor={COLORS.info}
          iconBgColor="#E3F2FD"
        />
      </View>

      {/* ESG Impact Banner */}
      <EsgImpactBanner
        onPress={() => navigation.navigate('ImpactAnalytics')}
        title="Kitchen ESG & Environmental Report"
        subtitle="Track emissions prevented, water saved, and share sustainability badges."
      />

      {/* Badges & Recognition */}
      {stats.badges && stats.badges.length > 0 ? (
        <View style={styles.badgesContainer}>
          <Text style={styles.sectionHeader}>Sustainability Badges</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.badgeScroll}>
            {stats.badges.map((b) => (
              <View key={b.id || b.badgeName} style={styles.badgeItem}>
                <MaterialCommunityIcons name={b.icon || 'trophy'} size={24} color={b.color || '#FFB300'} />
                <Text style={styles.badgeName}>{b.name || b.badgeName}</Text>
              </View>
            ))}
          </ScrollView>
        </View>
      ) : null}

      {/* Recent Food Listings Section */}
      <View style={styles.recentHeaderRow}>
        <Text style={styles.sectionHeader}>Recent Surplus Listings</Text>
        <TouchableOpacity onPress={() => navigation.navigate('My Listings')}>
          <Text style={styles.seeAllText}>View All</Text>
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <View style={styles.loaderWrap}>
          <ActivityIndicator size="small" color={COLORS.primary} />
        </View>
      ) : recentListings.length === 0 ? (
        <View style={styles.emptyRecentCard}>
          <MaterialCommunityIcons name="clipboard-text-outline" size={32} color={COLORS.textSecondary} />
          <Text style={styles.emptyRecentTitle}>No surplus food listed yet</Text>
          <Text style={styles.emptyRecentSubtitle}>
            When you post surplus meals, they will appear here and become discoverable by local verified NGOs.
          </Text>
        </View>
      ) : (
        recentListings.map((listing) => (
          <FoodCard
            key={listing._id}
            item={listing}
            onPress={() => navigation.navigate('My Listings')}
          />
        ))
      )}

      {/* In-App Notifications Modal */}
      <NotificationModal
        visible={showNotifs}
        onClose={() => setShowNotifs(false)}
        navigation={navigation}
      />
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  headerIconsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerBtn: {
    width: 36,
    height: 36,
    borderRadius: SIZES.radiusFull,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: SIZES.radiusSm,
    marginBottom: 16,
    gap: 12,
  },
  statusTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.text,
  },
  statusSubtitle: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
    lineHeight: 15,
  },
  ctaCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.radiusMd,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    shadowColor: COLORS.cardShadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  ctaTextContainer: {
    flex: 1,
    paddingRight: 10,
  },
  ctaHeading: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 4,
  },
  ctaBody: {
    fontSize: 11,
    color: COLORS.textSecondary,
    lineHeight: 16,
    marginBottom: 12,
  },
  ctaButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: SIZES.radiusSm,
    alignSelf: 'flex-start',
  },
  ctaButtonText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  ctaIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeader: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 10,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 16,
  },
  badgesContainer: {
    marginBottom: 20,
  },
  badgeScroll: {
    marginTop: 4,
  },
  badgeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: SIZES.radiusFull,
    marginRight: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  badgeName: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.text,
  },
  recentHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  seeAllText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  loaderWrap: {
    padding: 30,
    alignItems: 'center',
  },
  emptyRecentCard: {
    alignItems: 'center',
    padding: 24,
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.radiusSm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyRecentTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 8,
    marginBottom: 4,
  },
  emptyRecentSubtitle: {
    fontSize: 11,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 16,
  },
});
