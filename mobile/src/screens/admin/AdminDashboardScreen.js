import React, { useState, useEffect, useContext, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AuthContext } from '../../context/AuthContext';
import { COLORS, SIZES } from '../../constants/theme';
import adminApi from '../../services/adminApi';

export default function AdminDashboardScreen({ navigation }) {
  const { user, logout } = useContext(AuthContext);

  const [stats, setStats] = useState({
    pendingVerifications: 0,
    pendingRestaurantsCount: 0,
    approvedRestaurantsCount: 0,
    pendingNgosCount: 0,
    approvedNgosCount: 0,
    totalUsersCount: 0,
    activeListingsCount: 0,
    completedListingsCount: 0,
    totalMealsDonated: 0,
    estimatedCO2PreventedKg: '0.0',
  });

  const [pendingQueue, setPendingQueue] = useState([]);
  const [recentLogs, setRecentLogs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadDashboardData = useCallback(async (showLoading = true) => {
    if (showLoading) setIsLoading(true);
    try {
      const [statsRes, pendingRestRes, pendingNgoRes, logsRes] = await Promise.allSettled([
        adminApi.getStats(),
        adminApi.getRestaurants({ status: 'pending', limit: 2 }),
        adminApi.getNgos({ status: 'pending', limit: 2 }),
        adminApi.getActivityLogs({ limit: 4 }),
      ]);

      if (statsRes.status === 'fulfilled' && statsRes.value?.data?.data) {
        setStats(statsRes.value.data.data);
      }

      const queue = [];
      if (pendingRestRes.status === 'fulfilled' && pendingRestRes.value?.data?.data?.restaurants) {
        pendingRestRes.value.data.data.restaurants.forEach((r) =>
          queue.push({ ...r, type: 'restaurant', displayName: r.restaurantName })
        );
      }
      if (pendingNgoRes.status === 'fulfilled' && pendingNgoRes.value?.data?.data?.ngos) {
        pendingNgoRes.value.data.data.ngos.forEach((n) =>
          queue.push({ ...n, type: 'ngo', displayName: n.organizationName })
        );
      }
      setPendingQueue(queue);

      if (logsRes.status === 'fulfilled' && logsRes.value?.data?.data?.logs) {
        setRecentLogs(logsRes.value.data.data.logs);
      }
    } catch (error) {
      console.error('Admin Dashboard Load Error:', error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDashboardData(true);
  }, [loadDashboardData]);

  const onRefresh = () => {
    setIsRefreshing(true);
    loadDashboardData(false);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      {/* Top Header */}
      <View style={styles.topHeader}>
        <View style={styles.brandRow}>
          <View style={styles.logoBadge}>
            <MaterialCommunityIcons name="shield-account" size={20} color="#FFFFFF" />
          </View>
          <View>
            <Text style={styles.appName}>FoodSaver Admin</Text>
            <Text style={styles.orgName}>{user?.name || 'Super Administrator'}</Text>
          </View>
        </View>

        <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
          <MaterialCommunityIcons name="logout" size={18} color={COLORS.danger} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }
      >
        {/* Security / Moderator Banner */}
        <View style={styles.adminBanner}>
          <MaterialCommunityIcons name="shield-check" size={24} color="#FFFFFF" />
          <View style={{ flex: 1 }}>
            <Text style={styles.adminBannerTitle}>Compliance & Moderation Portal</Text>
            <Text style={styles.adminBannerSubtitle}>
              Full governance authority over FSSAI verifications and NGO certifications.
            </Text>
          </View>
        </View>

        {/* Pending Review Alert Banner */}
        {stats.pendingVerifications > 0 && (
          <TouchableOpacity
            style={styles.pendingAlertCard}
            onPress={() =>
              stats.pendingRestaurantsCount > 0
                ? navigation.navigate('Restaurants')
                : navigation.navigate('NGOs')
            }
            activeOpacity={0.85}
          >
            <MaterialCommunityIcons name="bell-ring" size={22} color={COLORS.secondary} />
            <View style={{ flex: 1 }}>
              <Text style={styles.pendingAlertTitle}>
                {stats.pendingVerifications} Verification Request{stats.pendingVerifications > 1 ? 's' : ''} Pending
              </Text>
              <Text style={styles.pendingAlertSubtitle}>
                {stats.pendingRestaurantsCount} Restaurant{stats.pendingRestaurantsCount !== 1 ? 's' : ''} •{' '}
                {stats.pendingNgosCount} NGO{stats.pendingNgosCount !== 1 ? 's' : ''} awaiting review.
              </Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={20} color={COLORS.textSecondary} />
          </TouchableOpacity>
        )}

        {/* Quick Navigation Cards */}
        <View style={styles.shortcutsRow}>
          <TouchableOpacity
            style={styles.shortcutBtn}
            onPress={() => navigation.navigate('Restaurants')}
          >
            <MaterialCommunityIcons name="storefront-check" size={20} color={COLORS.primary} />
            <Text style={styles.shortcutBtnText}>Verify Kitchens</Text>
            {stats.pendingRestaurantsCount > 0 && (
              <View style={styles.miniBadge}>
                <Text style={styles.miniBadgeText}>{stats.pendingRestaurantsCount}</Text>
              </View>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.shortcutBtn}
            onPress={() => navigation.navigate('NGOs')}
          >
            <MaterialCommunityIcons name="shield-account" size={20} color={COLORS.secondary} />
            <Text style={styles.shortcutBtnText}>Verify NGOs</Text>
            {stats.pendingNgosCount > 0 && (
              <View style={[styles.miniBadge, { backgroundColor: COLORS.secondary }]}>
                <Text style={styles.miniBadgeText}>{stats.pendingNgosCount}</Text>
              </View>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.shortcutBtn}
            onPress={() => navigation.navigate('Users')}
          >
            <MaterialCommunityIcons name="account-group" size={20} color={COLORS.info} />
            <Text style={styles.shortcutBtnText}>Manage Users</Text>
          </TouchableOpacity>
        </View>

        {/* Platform Overview Metrics */}
        <Text style={styles.sectionHeader}>System Overview & Impact</Text>
        <View style={styles.statsGrid}>
          {/* Total Users */}
          <View style={styles.statCard}>
            <View style={[styles.statIconCircle, { backgroundColor: '#E3F2FD' }]}>
              <MaterialCommunityIcons name="account-multiple" size={22} color={COLORS.info} />
            </View>
            <Text style={styles.statValue}>{stats.totalUsersCount}</Text>
            <Text style={styles.statLabel}>Total User Accounts</Text>
          </View>

          {/* Approved Restaurants */}
          <View style={styles.statCard}>
            <View style={[styles.statIconCircle, { backgroundColor: COLORS.primaryLight }]}>
              <MaterialCommunityIcons name="storefront" size={22} color={COLORS.primary} />
            </View>
            <Text style={styles.statValue}>{stats.approvedRestaurantsCount}</Text>
            <Text style={styles.statLabel}>Verified Kitchens</Text>
          </View>

          {/* Approved NGOs */}
          <View style={styles.statCard}>
            <View style={[styles.statIconCircle, { backgroundColor: COLORS.secondaryLight }]}>
              <MaterialCommunityIcons name="hand-heart" size={22} color={COLORS.secondary} />
            </View>
            <Text style={styles.statValue}>{stats.approvedNgosCount}</Text>
            <Text style={styles.statLabel}>Approved NGOs</Text>
          </View>

          {/* Total Meals Rescued */}
          <View style={styles.statCard}>
            <View style={[styles.statIconCircle, { backgroundColor: '#E8F5E9' }]}>
              <MaterialCommunityIcons name="leaf" size={22} color={COLORS.accent} />
            </View>
            <Text style={styles.statValue}>{stats.totalMealsDonated}</Text>
            <Text style={styles.statLabel}>Total Meals Saved</Text>
          </View>
        </View>

        {/* Pending Verification Queue Preview */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionHeader}>Pending Review Queue</Text>
          <TouchableOpacity onPress={() => navigation.navigate('Restaurants')}>
            <Text style={styles.seeAllText}>Review All</Text>
          </TouchableOpacity>
        </View>

        {isLoading ? (
          <View style={styles.loaderWrap}>
            <ActivityIndicator size="small" color={COLORS.primary} />
          </View>
        ) : pendingQueue.length === 0 ? (
          <View style={styles.emptyCard}>
            <MaterialCommunityIcons name="check-all" size={32} color={COLORS.success} />
            <Text style={styles.emptyCardTitle}>All organizations verified!</Text>
            <Text style={styles.emptyCardSubtitle}>
              No pending FSSAI licenses or NGO certificates awaiting administrative review.
            </Text>
          </View>
        ) : (
          pendingQueue.map((item, idx) => (
            <TouchableOpacity
              key={idx}
              style={styles.pendingItemCard}
              onPress={() =>
                navigation.navigate(item.type === 'restaurant' ? 'Restaurants' : 'NGOs')
              }
              activeOpacity={0.8}
            >
              <View
                style={[
                  styles.itemIconCircle,
                  {
                    backgroundColor:
                      item.type === 'restaurant' ? COLORS.primaryLight : COLORS.secondaryLight,
                  },
                ]}
              >
                <MaterialCommunityIcons
                  name={item.type === 'restaurant' ? 'silverware-fork-knife' : 'domain'}
                  size={20}
                  color={item.type === 'restaurant' ? COLORS.primary : COLORS.secondary}
                />
              </View>

              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.itemName} numberOfLines={1}>
                  {item.displayName}
                </Text>
                <Text style={styles.itemMeta}>
                  {item.type === 'restaurant'
                    ? `FSSAI: ${item.FSSAILicenseNumber}`
                    : `Reg: ${item.registrationNumber}`} • {item.city}
                </Text>
              </View>

              <View style={styles.pendingPill}>
                <Text style={styles.pendingPillText}>REVIEW</Text>
              </View>
            </TouchableOpacity>
          ))
        )}

        {/* Recent Moderation Logs Preview */}
        <View style={[styles.sectionHeaderRow, { marginTop: 16 }]}>
          <Text style={styles.sectionHeader}>Recent Moderation Actions</Text>
          <TouchableOpacity onPress={() => navigation.navigate('Audit Logs')}>
            <Text style={styles.seeAllText}>All Logs</Text>
          </TouchableOpacity>
        </View>

        {recentLogs.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyCardSubtitle}>No moderation actions recorded yet.</Text>
          </View>
        ) : (
          recentLogs.map((log) => (
            <View key={log._id} style={styles.logCard}>
              <MaterialCommunityIcons
                name={
                  log.action.includes('approve')
                    ? 'check-circle'
                    : log.action.includes('reject')
                    ? 'close-circle'
                    : 'account-cog'
                }
                size={18}
                color={
                  log.action.includes('approve')
                    ? COLORS.success
                    : log.action.includes('reject')
                    ? COLORS.danger
                    : COLORS.secondary
                }
              />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.logActionText}>
                  {log.action.replace('_', ' ').toUpperCase()}: {log.targetName}
                </Text>
                {log.reason ? <Text style={styles.logReasonText}>"{log.reason}"</Text> : null}
                <Text style={styles.logDateText}>
                  By {log.adminName} • {new Date(log.createdAt).toLocaleDateString()}
                </Text>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  appName: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  orgName: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  logoutBtn: {
    padding: 8,
    borderRadius: SIZES.radiusFull,
    backgroundColor: COLORS.dangerLight,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  adminBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.text,
    padding: 16,
    borderRadius: SIZES.radiusMd,
    gap: 12,
    marginBottom: 14,
  },
  adminBannerTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  adminBannerSubtitle: {
    fontSize: 11,
    color: '#CFD8DC',
    marginTop: 2,
    lineHeight: 15,
  },
  pendingAlertCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.secondaryLight,
    padding: 14,
    borderRadius: SIZES.radiusMd,
    borderWidth: 1,
    borderColor: '#FFE0B2',
    gap: 12,
    marginBottom: 16,
  },
  pendingAlertTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.text,
  },
  pendingAlertSubtitle: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  shortcutsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  shortcutBtn: {
    flex: 1,
    backgroundColor: COLORS.surface,
    padding: 12,
    borderRadius: SIZES.radiusSm,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    position: 'relative',
  },
  shortcutBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 6,
  },
  miniBadge: {
    position: 'absolute',
    top: -6,
    right: -6,
    backgroundColor: COLORS.danger,
    borderRadius: 10,
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  sectionHeader: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 12,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  seeAllText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 20,
  },
  statCard: {
    width: '48%',
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.radiusMd,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
  },
  statLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '600',
    marginTop: 2,
  },
  loaderWrap: {
    padding: 20,
    alignItems: 'center',
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.radiusMd,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  emptyCardTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 8,
  },
  emptyCardSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 4,
  },
  pendingItemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    padding: 12,
    borderRadius: SIZES.radiusMd,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 10,
  },
  itemIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemName: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
  },
  itemMeta: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  pendingPill: {
    backgroundColor: COLORS.secondaryLight,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: SIZES.radiusFull,
  },
  pendingPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.secondary,
  },
  logCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.surface,
    padding: 12,
    borderRadius: SIZES.radiusSm,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 8,
  },
  logActionText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.text,
  },
  logReasonText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
    marginTop: 2,
  },
  logDateText: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
});
