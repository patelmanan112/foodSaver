import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, SIZES } from '../../constants/theme';

export default function WelcomeScreen({ navigation }) {
  const highlights = [
    {
      id: '1',
      icon: 'silverware-fork-knife',
      title: 'Restaurants Donate',
      desc: 'List fresh surplus meals easily with pickup deadlines & storage info.',
      color: COLORS.primary,
    },
    {
      id: '2',
      icon: 'hand-heart',
      title: 'Verified NGOs Distribute',
      desc: 'Claim nearby food donations and feed vulnerable communities swiftly.',
      color: COLORS.secondary,
    },
    {
      id: '3',
      icon: 'shield-check',
      title: 'Verified & Safe',
      desc: 'Strict food safety standards, time-tracking and verified credentials.',
      color: COLORS.accent,
    },
  ];

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Brand Header */}
        <View style={styles.headerContainer}>
          <View style={styles.logoBadge}>
            <MaterialCommunityIcons name="tree" size={42} color={COLORS.primary} />
          </View>
          <Text style={styles.appName}>FoodSaver</Text>
          <Text style={styles.tagline}>Save Food. Feed People. Reduce Waste.</Text>
        </View>

        {/* Hero Card Banner */}
        <View style={styles.heroCard}>
          <View style={styles.heroBadge}>
            <MaterialCommunityIcons name="fire" size={18} color="#FF6F00" />
            <Text style={styles.heroBadgeText}>Community Mission</Text>
          </View>
          <Text style={styles.heroTitle}>
            Bridging Surplus Food to Hungry Hearts
          </Text>
          <Text style={styles.heroSubtitle}>
            Every meal saved prevents environmental waste and brings nourishment to someone in need.
          </Text>
        </View>

        {/* Highlights Section */}
        <View style={styles.featuresSection}>
          <Text style={styles.sectionHeading}>How FoodSaver Works</Text>
          {highlights.map((item) => (
            <View key={item.id} style={styles.featureCard}>
              <View style={[styles.iconWrapper, { backgroundColor: item.color + '15' }]}>
                <MaterialCommunityIcons name={item.icon} size={26} color={item.color} />
              </View>
              <View style={styles.featureTextWrapper}>
                <Text style={styles.featureTitle}>{item.title}</Text>
                <Text style={styles.featureDesc}>{item.desc}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Action Buttons */}
        <View style={styles.actionsContainer}>
          <TouchableOpacity
            style={styles.primaryButton}
            activeOpacity={0.88}
            onPress={() => navigation.navigate('RoleSelect')}
          >
            <Text style={styles.primaryButtonText}>Get Started</Text>
            <MaterialCommunityIcons name="arrow-right" size={20} color="#FFFFFF" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryButton}
            activeOpacity={0.85}
            onPress={() => navigation.navigate('Login')}
          >
            <Text style={styles.secondaryButtonText}>I already have an account · Sign In</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 40,
  },
  headerContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  logoBadge: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 2,
    borderColor: '#C8E6C9',
  },
  appName: {
    fontSize: 32,
    fontWeight: '800',
    color: COLORS.primaryDark,
    letterSpacing: -0.5,
  },
  tagline: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginTop: 4,
    textAlign: 'center',
  },
  heroCard: {
    backgroundColor: COLORS.primaryDark,
    borderRadius: SIZES.radiusLg,
    padding: 22,
    marginBottom: 28,
    shadowColor: COLORS.primaryDark,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 4,
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#FFE082',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: SIZES.radiusFull,
    marginBottom: 10,
    gap: 4,
  },
  heroBadgeText: {
    color: '#E65100',
    fontSize: 12,
    fontWeight: '700',
  },
  heroTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    lineHeight: 27,
    marginBottom: 8,
  },
  heroSubtitle: {
    fontSize: 14,
    color: '#D8F3DC',
    lineHeight: 20,
  },
  featuresSection: {
    marginBottom: 32,
  },
  sectionHeading: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 16,
  },
  featureCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    padding: 16,
    borderRadius: SIZES.radiusMd,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: COLORS.cardShadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.6,
    shadowRadius: 8,
    elevation: 1.5,
  },
  iconWrapper: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  featureTextWrapper: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 3,
  },
  featureDesc: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  actionsContainer: {
    gap: 12,
  },
  primaryButton: {
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: SIZES.radiusMd,
    gap: 8,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 3,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    color: COLORS.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
});
