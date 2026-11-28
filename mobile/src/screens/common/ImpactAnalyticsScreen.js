import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Share,
  TouchableOpacity,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, SIZES } from '../../constants/theme';
import ScreenLayout from '../../components/layout/ScreenLayout';
import analyticsApi from '../../services/analyticsApi';
import { hapticSuccess, hapticImpact } from '../../utils/haptics';

export default function ImpactAnalyticsScreen({ navigation }) {
  const [orgData, setOrgData] = useState(null);
  const [platformData, setPlatformData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchImpactData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [orgRes, platformRes] = await Promise.all([
        analyticsApi.getOrganizationImpact(),
        analyticsApi.getPlatformImpact(),
      ]);

      if (orgRes.data?.status === 'success') {
        setOrgData(orgRes.data.data);
      }
      if (platformRes.data?.status === 'success') {
        setPlatformData(platformRes.data.data);
      }
    } catch (error) {
      console.error('Fetch Impact Error:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchImpactData();
  }, [fetchImpactData]);

  const handleShareCertificate = async () => {
    if (!orgData) return;
    hapticImpact('light');
    const certText = `🌱 FoodSaver Environmental Impact Certificate 🌱\n\nOrganization: ${orgData.organizationName}\nMeals Rescued: ${orgData.impact?.mealsCount || 0} meals\nCO2e Prevented: ${orgData.impact?.co2DivertedKg || 0} kg\nWater Conserved: ${orgData.impact?.waterConservedLiters || 0} Liters\nUN SDG 12.3 Target: Halve per capita food waste\n\nVerified via FoodSaver Platform: Save Food. Feed People. Reduce Waste.`;
    try {
      await Share.share({
        message: certText,
        title: 'FoodSaver Impact Certificate',
      });
      hapticSuccess();
    } catch (err) {
      console.warn('Share error:', err);
    }
  };

  const impact = orgData?.impact || {};
  const badges = orgData?.badges || [];

  const rightActions = (
    <TouchableOpacity
      style={styles.refreshBtn}
      onPress={fetchImpactData}
      activeOpacity={0.8}
    >
      <MaterialCommunityIcons name="refresh" size={20} color={COLORS.primary} />
    </TouchableOpacity>
  );

  return (
    <ScreenLayout
      title="Environmental Impact"
      subtitle="Verified ESG & carbon footprint"
      onBack={() => navigation.goBack()}
      rightActions={rightActions}
    >
      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Computing ESG & environmental footprint metrics...</Text>
        </View>
      ) : (
        <>
          {/* Hero Impact Card with Linear Gradient */}
          <LinearGradient
            colors={['#1B5E20', '#2E7D32', '#388E3C']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.heroCard}
          >
            <View style={styles.heroHeader}>
              <MaterialCommunityIcons name="earth" size={28} color="#FFFFFF" />
              <View style={{ flex: 1 }}>
                <Text style={styles.heroSubtitle}>Verified Sustainability Footprint</Text>
                <Text style={styles.heroTitle}>{orgData?.organizationName || 'Partner Hub'}</Text>
              </View>
              <View style={styles.verifiedPill}>
                <MaterialCommunityIcons name="check-decagram" size={14} color={COLORS.primaryDark} />
                <Text style={styles.verifiedPillText}>ESG Active</Text>
              </View>
            </View>

            <View style={styles.heroGrid}>
              <View style={styles.heroMetricItem}>
                <Text style={styles.heroMetricValue}>{impact.mealsCount || 0}</Text>
                <Text style={styles.heroMetricLabel}>Meals Rescued</Text>
              </View>

              <View style={styles.heroMetricDivider} />

              <View style={styles.heroMetricItem}>
                <Text style={styles.heroMetricValue}>{impact.co2DivertedKg || 0} kg</Text>
                <Text style={styles.heroMetricLabel}>CO₂e Prevented</Text>
              </View>

              <View style={styles.heroMetricDivider} />

              <View style={styles.heroMetricItem}>
                <Text style={styles.heroMetricValue}>
                  {impact.waterConservedLiters ? (impact.waterConservedLiters / 1000).toFixed(1) + 'k' : '0'} L
                </Text>
                <Text style={styles.heroMetricLabel}>Water Conserved</Text>
              </View>
            </View>
          </LinearGradient>

          {/* Environmental Equivalents Section */}
          <Text style={styles.sectionTitle}>Real-World Equivalents</Text>
          <View style={styles.equivalentsRow}>
            <View style={styles.equivalentCard}>
              <View style={[styles.equivIconWrap, { backgroundColor: '#E3F2FD' }]}>
                <MaterialCommunityIcons name="car-electric" size={24} color="#1976D2" />
              </View>
              <Text style={styles.equivValue}>{impact.carKmEquivalent || 0} km</Text>
              <Text style={styles.equivDesc}>Vehicle emissions offset</Text>
            </View>

            <View style={styles.equivalentCard}>
              <View style={[styles.equivIconWrap, { backgroundColor: '#E8F5E9' }]}>
                <MaterialCommunityIcons name="tree" size={24} color="#2E7D32" />
              </View>
              <Text style={styles.equivValue}>{impact.treeYearsEquivalent || 0}</Text>
              <Text style={styles.equivDesc}>Tree-years carbon absorb</Text>
            </View>

            <View style={styles.equivalentCard}>
              <View style={[styles.equivIconWrap, { backgroundColor: '#FFF3E0' }]}>
                <MaterialCommunityIcons name="dump-truck" size={24} color="#E65100" />
              </View>
              <Text style={styles.equivValue}>{impact.totalKgSaved || 0} kg</Text>
              <Text style={styles.equivDesc}>Landfill waste saved</Text>
            </View>
          </View>

          {/* Achievement Badges */}
          <Text style={styles.sectionTitle}>Sustainability Milestone Badges</Text>
          <View style={styles.badgesContainer}>
            {badges.length > 0 ? (
              badges.map((b, idx) => (
                <View key={idx} style={styles.badgeCard}>
                  <View style={styles.badgeIconWrap}>
                    <MaterialCommunityIcons
                      name={
                        b.badgeName.includes('Champion')
                          ? 'trophy'
                          : b.badgeName.includes('Hero')
                          ? 'shield-star'
                          : 'medal'
                      }
                      size={22}
                      color="#FFB300"
                    />
                  </View>
                  <View style={styles.badgeTextWrap}>
                    <Text style={styles.badgeName}>{b.badgeName}</Text>
                    <Text style={styles.badgeDesc}>{b.description}</Text>
                  </View>
                </View>
              ))
            ) : (
              <View style={styles.emptyBadgesCard}>
                <MaterialCommunityIcons name="medal-outline" size={32} color={COLORS.textSecondary} />
                <Text style={styles.emptyBadgesText}>
                  Complete your first food rescue handover to unlock milestone badges!
                </Text>
              </View>
            )}
          </View>

          {/* Digital Impact Certificate */}
          <View style={styles.certificateCard}>
            <View style={styles.certHeader}>
              <MaterialCommunityIcons name="certificate" size={24} color={COLORS.primary} />
              <Text style={styles.certHeading}>Official FoodSaver Certificate</Text>
            </View>
            <Text style={styles.certSubtext}>
              Awarded in recognition of dedicated contribution towards United Nations Sustainable Development Goal 12.3 (Halving Global Food Waste) and Zero Hunger (SDG 2).
            </Text>

            <View style={styles.certMetaRow}>
              <Text style={styles.certMetaLabel}>Issued To:</Text>
              <Text style={styles.certMetaValue}>{orgData?.organizationName}</Text>
            </View>
            <View style={styles.certMetaRow}>
              <Text style={styles.certMetaLabel}>Certificate ID:</Text>
              <Text style={styles.certMetaValue}>
                FS-ESG-{Date.now().toString().slice(-6)}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.shareCertBtn}
              onPress={handleShareCertificate}
              activeOpacity={0.8}
            >
              <MaterialCommunityIcons name="share-variant" size={18} color="#FFFFFF" />
              <Text style={styles.shareCertBtnText}>Share & Download Certificate</Text>
            </TouchableOpacity>
          </View>

          {/* Platform Community Impact */}
          {platformData && (
            <View style={styles.platformCard}>
              <Text style={styles.platformTitle}>Collective Platform Movement</Text>
              <Text style={styles.platformSubtitle}>
                Across all registered restaurants and verified NGOs:
              </Text>

              <View style={styles.platformGrid}>
                <View style={styles.platformItem}>
                  <Text style={styles.platformItemVal}>
                    {platformData.impact?.totalMealsRescued || 0}
                  </Text>
                  <Text style={styles.platformItemLbl}>Total Meals Rescued</Text>
                </View>
                <View style={styles.platformItem}>
                  <Text style={styles.platformItemVal}>
                    {platformData.ecosystem?.activeRestaurantsCount || 0}
                  </Text>
                  <Text style={styles.platformItemLbl}>Partner Kitchens</Text>
                </View>
                <View style={styles.platformItem}>
                  <Text style={styles.platformItemVal}>
                    {platformData.ecosystem?.verifiedNgosCount || 0}
                  </Text>
                  <Text style={styles.platformItemLbl}>Verified NGOs</Text>
                </View>
              </View>
            </View>
          )}
        </>
      )}
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  refreshBtn: {
    width: 36,
    height: 36,
    borderRadius: SIZES.radiusFull,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingContainer: {
    paddingVertical: 80,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: SIZES.body3,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  heroCard: {
    backgroundColor: COLORS.primaryDark,
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
    shadowColor: COLORS.primaryDark,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 20,
  },
  heroSubtitle: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.75)',
    fontWeight: '600',
  },
  heroTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  verifiedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  verifiedPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  heroGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 10,
  },
  heroMetricItem: {
    flex: 1,
    alignItems: 'center',
  },
  heroMetricValue: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  heroMetricLabel: {
    fontSize: 10,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 4,
    textAlign: 'center',
  },
  heroMetricDivider: {
    width: 1,
    height: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 12,
  },
  equivalentsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  equivalentCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  equivIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  equivValue: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
    textAlign: 'center',
  },
  equivDesc: {
    fontSize: 10,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 13,
  },
  badgesContainer: {
    gap: 10,
    marginBottom: 20,
  },
  badgeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  badgeIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFF8E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeTextWrap: {
    flex: 1,
  },
  badgeName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  badgeDesc: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  emptyBadgesCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyBadgesText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 8,
  },
  certificateCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    borderWidth: 2,
    borderColor: COLORS.primaryLight,
    marginBottom: 20,
  },
  certHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  certHeading: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  certSubtext: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 17,
    marginBottom: 14,
  },
  certMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  certMetaLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  certMetaValue: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
  },
  shareCertBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    paddingVertical: 12,
    marginTop: 14,
  },
  shareCertBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  platformCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 30,
  },
  platformTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
  },
  platformSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
    marginBottom: 12,
  },
  platformGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  platformItem: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  platformItemVal: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  platformItemLbl: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 4,
    textAlign: 'center',
  },
});
