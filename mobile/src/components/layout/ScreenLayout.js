import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, SIZES } from '../../constants/theme';
import OfflineBanner from '../OfflineBanner';

/**
 * ScreenLayout - Universal Responsive Layout Wrapper
 * Ensures proper SafeAreaView, responsive web container (centered max-width on desktop),
 * consistent headers, optional scroll view with pull-to-refresh, and offline alert.
 */
export default function ScreenLayout({
  children,
  title,
  subtitle,
  badgeText,
  badgeIcon = 'shield-check',
  onBack,
  rightActions,
  scrollable = true,
  refreshing = false,
  onRefresh,
  scrollViewRef,
  contentContainerStyle,
  style,
  isOffline = false,
}) {
  const hasHeader = title || onBack || rightActions;

  const renderContent = () => {
    if (scrollable) {
      return (
        <ScrollView
          ref={scrollViewRef}
          contentContainerStyle={[styles.scrollContent, contentContainerStyle]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={[COLORS.primary]}
                tintColor={COLORS.primary}
              />
            ) : undefined
          }
        >
          {children}
        </ScrollView>
      );
    }
    return <View style={[styles.staticContent, contentContainerStyle]}>{children}</View>;
  };

  return (
    <SafeAreaView style={[styles.safeArea, style]}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
      <OfflineBanner isOffline={isOffline} />

      {/* Responsive Shell: Centers content with max-width on Desktop/Web while 100% on Mobile */}
      <View style={styles.webShellContainer}>
        {hasHeader && (
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              {onBack && (
                <TouchableOpacity
                  style={styles.backButton}
                  onPress={onBack}
                  activeOpacity={0.8}
                >
                  <MaterialCommunityIcons name="arrow-left" size={22} color={COLORS.text} />
                </TouchableOpacity>
              )}
              <View style={styles.titleColumn}>
                {title && <Text style={styles.headerTitle} numberOfLines={1}>{title}</Text>}
                {subtitle && <Text style={styles.headerSubtitle} numberOfLines={1}>{subtitle}</Text>}
              </View>
            </View>

            <View style={styles.headerRight}>
              {badgeText && (
                <View style={styles.headerBadge}>
                  <MaterialCommunityIcons name={badgeIcon} size={15} color={COLORS.primary} />
                  <Text style={styles.headerBadgeText}>{badgeText}</Text>
                </View>
              )}
              {rightActions}
            </View>
          </View>
        )}

        {renderContent()}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    height: '100%',
    backgroundColor: Platform.OS === 'web' ? '#EDF3EC' : COLORS.background,
  },
  webShellContainer: {
    flex: 1,
    height: '100%',
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 580 : undefined,
    alignSelf: 'center',
    backgroundColor: COLORS.background,
    overflow: 'hidden',
    ...Platform.select({
      web: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 16,
      },
    }),
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    zIndex: 10,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: SIZES.radiusFull,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleColumn: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
  },
  headerSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: SIZES.radiusFull,
  },
  headerBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 90, // Generous padding so submit button never clips under bottom tabs
  },
  staticContent: {
    flex: 1,
  },
});
