import React, { useState, useContext, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AuthContext } from '../../context/AuthContext';
import { COLORS, SIZES } from '../../constants/theme';
import ngoApi from '../../services/ngoApi';
import ScreenLayout from '../../components/layout/ScreenLayout';
import StatCard from '../../components/common/StatCard';
import EsgImpactBanner from '../../components/common/EsgImpactBanner';
import FoodCard from '../../components/food/FoodCard';
import NotificationModal from '../../components/NotificationModal';

export default function NgoDashboardScreen({ navigation }) {
  const { user, profile } = useContext(AuthContext);

  const [stats, setStats] = useState({
    organizationName: profile?.organizationName || user?.name || 'NGO Partner',
    activeClaimsCount: 0,
    completedPickupsCount: 0,
    availableNearbyCount: 0,
    urgentDonationsCount: 0,
    estimatedMealsReceived: 0,
    operationalRadiusKm: profile?.operationalRadius || 15,
    verificationStatus: user?.verificationStatus || 'pending',
  });
  const [activeClaims, setActiveClaims] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showNotifs, setShowNotifs] = useState(false);

  const loadDashboardData = useCallback(async (showLoading = true) => {
    if (showLoading) setIsLoading(true);
    try {
      const [statsRes, claimsRes] = await Promise.allSettled([
        ngoApi.getNgoStats(),
        ngoApi.getMyClaims('reserved'),
      ]);

      if (statsRes.status === 'fulfilled') {
        const statsData = statsRes.value?.data?.data || statsRes.value?.data || statsRes.value;
        if (statsData) setStats(statsData);
      }

      if (claimsRes.status === 'fulfilled') {
        const claimsData =
          claimsRes.value?.data?.data?.claims ||
          claimsRes.value?.data?.claims ||
          claimsRes.value?.claims;
        if (Array.isArray(claimsData)) {
          setActiveClaims(claimsData.slice(0, 3));
        }
      }
    } catch (error) {
      console.error('NGO Dashboard Load Error:', error);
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
      title="FoodSaver NGO"
      subtitle={stats.organizationName}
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
      {/* Verification Status Card */}
      <View
        style={[
          styles.statusCard,
          { backgroundColor: isVerified ? COLORS.successLight : COLORS.warningLight },
        ]}
      >
        <MaterialCommunityIcons
          name={isVerified ? 'shield-check' : 'shield-alert-outline'}
          size={22}
          color={isVerified ? COLORS.success : COLORS.warning}
        />
        <View style={{ flex: 1 }}>
          <Text style={styles.statusTitle}>
            {isVerified ? 'Verified Food Distribution Partner' : 'Verification Under Review'}
          </Text>
          <Text style={styles.statusSubtitle}>
            {isVerified
              ? 'Your NGO is authorized to claim commercial surplus food donations.'
              : 'Our compliance team is verifying your registration documents.'}
          </Text>
        </View>
      </View>

      {/* Urgent Surplus Alert Banner */}
      {stats.urgentDonationsCount > 0 && (
        <TouchableOpacity
          style={styles.urgentBanner}
          onPress={() => navigation.navigate('Discover')}
          activeOpacity={0.85}
        >
          <MaterialCommunityIcons name="clock-alert-outline" size={22} color="#FFFFFF" />
          <View style={{ flex: 1, marginHorizontal: 8 }}>
            <Text style={styles.urgentTitle}>Urgent Surplus Alert!</Text>
            <Text style={styles.urgentSubtitle}>
              {stats.urgentDonationsCount} donation{stats.urgentDonationsCount > 1 ? 's' : ''} expiring soon. Rescue before cutoff!
            </Text>
          </View>
          <MaterialCommunityIcons name="arrow-right-circle" size={20} color="#FFFFFF" />
        </TouchableOpacity>
      )}

      {/* Primary CTA: Discover Food */}
      <View style={styles.ctaCard}>
        <View style={styles.ctaTextContainer}>
          <Text style={styles.ctaHeading}>Ready to Rescue Food?</Text>
          <Text style={styles.ctaBody}>
            Browse nearby fresh meals, bread, and groceries donated by commercial kitchens.
          </Text>
          <TouchableOpacity
            style={styles.ctaButton}
            onPress={() => navigation.navigate('Discover')}
            activeOpacity={0.85}
          >
            <MaterialCommunityIcons name="compass" size={18} color="#FFFFFF" />
            <Text style={styles.ctaButtonText}>Discover Available Food</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.ctaIconContainer}>
          <MaterialCommunityIcons name="food-drumstick" size={44} color={COLORS.primary} />
        </View>
      </View>

      {/* Impact Overview Grid */}
      <Text style={styles.sectionHeader}>Distribution & Impact Metrics</Text>
      <View style={styles.statsGrid}>
        <StatCard
          icon="food-variant"
          value={stats.availableNearbyCount}
          label="Available Now"
          iconColor={COLORS.primary}
          iconBgColor={COLORS.primaryLight}
        />
        <StatCard
          icon="truck-delivery"
          value={stats.activeClaimsCount}
          label="Active Pickups"
          iconColor={COLORS.secondary}
          iconBgColor={COLORS.secondaryLight}
        />
        <StatCard
          icon="check-decagram"
          value={stats.completedPickupsCount}
          label="Completed"
          iconColor={COLORS.accent}
          iconBgColor="#E8F5E9"
        />
        <StatCard
          icon="hand-heart"
          value={stats.estimatedMealsReceived}
          label="Meals Rescued"
          iconColor={COLORS.info}
          iconBgColor="#E3F2FD"
        />
      </View>

      {/* ESG Impact Banner */}
      <EsgImpactBanner
        onPress={() => navigation.navigate('ImpactAnalytics')}
        title="Environmental Impact & ESG"
        subtitle="Track CO₂ emissions prevented, fresh water saved, and download certificates."
      />

      {/* Active Pickups Preview Section */}
      <View style={styles.recentHeaderRow}>
        <Text style={styles.sectionHeader}>Your Active Pickups</Text>
        <TouchableOpacity onPress={() => navigation.navigate('My Claims')}>
          <Text style={styles.seeAllText}>View All</Text>
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <View style={styles.loaderWrap}>
          <ActivityIndicator size="small" color={COLORS.primary} />
        </View>
      ) : activeClaims.length === 0 ? (
        <View style={styles.emptyRecentCard}>
          <MaterialCommunityIcons name="truck-outline" size={32} color={COLORS.textSecondary} />
          <Text style={styles.emptyRecentTitle}>No active pickups right now</Text>
          <Text style={styles.emptyRecentSubtitle}>
            Claim available surplus food from the Discover feed to schedule a distribution pickup.
          </Text>
        </View>
      ) : (
        activeClaims.map((item) => (
          <FoodCard
            key={item._id}
            item={item}
            showRestaurant={true}
            onPress={() => navigation.navigate('My Claims')}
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
  urgentBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.secondary,
    padding: 12,
    borderRadius: SIZES.radiusSm,
    marginBottom: 16,
  },
  urgentTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  urgentSubtitle: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.9)',
    marginTop: 1,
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
