import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, SIZES } from '../../constants/theme';

export default function FoodCard({
  item,
  onPress,
  actionButton,
  secondaryAction,
  showRestaurant = false,
  showStatus = true,
  style,
}) {
  if (!item) return null;

  const isVeg = item.foodCategory === 'veg' || item.foodCategory === 'vegan';
  const deadlineDate = item.pickupDeadline ? new Date(item.pickupDeadline) : null;
  const now = new Date();
  const isExpiringSoon = deadlineDate && deadlineDate - now < 2 * 60 * 60 * 1000 && deadlineDate > now;

  const getStatusColor = (status) => {
    switch (status) {
      case 'available':
        return { bg: COLORS.successLight, text: COLORS.success, label: 'AVAILABLE' };
      case 'reserved':
        return { bg: COLORS.secondaryLight, text: COLORS.secondary, label: 'RESERVED' };
      case 'completed':
        return { bg: '#E3F2FD', text: COLORS.info, label: 'PICKED UP' };
      case 'expired':
        return { bg: '#FFEBEE', text: COLORS.danger, label: 'EXPIRED' };
      default:
        return { bg: COLORS.border, text: COLORS.textSecondary, label: status?.toUpperCase() };
    }
  };

  const statusStyle = getStatusColor(item.status);

  return (
    <TouchableOpacity
      style={[styles.card, style]}
      onPress={onPress}
      activeOpacity={onPress ? 0.85 : 1}
      disabled={!onPress}
    >
      <View style={styles.cardHeaderRow}>
        {/* Food Thumbnail with dietary dot */}
        <View style={styles.imageWrap}>
          {item.imageURL ? (
            <Image source={{ uri: item.imageURL }} style={styles.foodImage} />
          ) : (
            <View style={styles.placeholderImg}>
              <MaterialCommunityIcons
                name="silverware-fork-knife"
                size={26}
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

        {/* Food Details Column */}
        <View style={styles.detailsWrap}>
          <View style={styles.titleRow}>
            <Text style={styles.foodTitle} numberOfLines={1}>
              {item.foodName}
            </Text>
            {showStatus && (
              <View style={[styles.statusBadge, { backgroundColor: statusStyle.bg }]}>
                <Text style={[styles.statusBadgeText, { color: statusStyle.text }]}>
                  {statusStyle.label}
                </Text>
              </View>
            )}
          </View>

          {showRestaurant && (
            <View style={styles.restaurantRow}>
              <MaterialCommunityIcons name="storefront-outline" size={13} color={COLORS.primary} />
              <Text style={styles.restaurantName} numberOfLines={1}>
                {item.restaurantId?.restaurantName || 'Verified Partner'}
              </Text>
            </View>
          )}

          {item.restaurantId?.pickupAddress && (
            <Text style={styles.addressText} numberOfLines={1}>
              {item.restaurantId.pickupAddress}
            </Text>
          )}

          {/* Badges Ribbon */}
          <View style={styles.badgesRow}>
            <View style={[styles.badgePill, { backgroundColor: COLORS.primaryLight }]}>
              <MaterialCommunityIcons name="scale" size={11} color={COLORS.primaryDark} />
              <Text style={[styles.badgePillText, { color: COLORS.primaryDark, fontWeight: '800' }]}>
                {item.quantity} {item.quantityUnit}
              </Text>
            </View>

            <View style={styles.badgePill}>
              <MaterialCommunityIcons
                name={
                  item.storageCondition === 'refrigerated'
                    ? 'snowflake'
                    : item.storageCondition === 'hot_box'
                    ? 'fire'
                    : 'thermometer'
                }
                size={11}
                color={COLORS.textSecondary}
              />
              <Text style={styles.badgePillText}>
                {item.storageCondition === 'refrigerated'
                  ? '4°C'
                  : item.storageCondition === 'hot_box'
                  ? '60°C'
                  : 'Room'}
              </Text>
            </View>

            {deadlineDate && (
              <View style={[styles.badgePill, isExpiringSoon && { backgroundColor: '#FFF3E0' }]}>
                <MaterialCommunityIcons
                  name="clock-outline"
                  size={11}
                  color={isExpiringSoon ? COLORS.warning : COLORS.textSecondary}
                />
                <Text
                  style={[
                    styles.badgePillText,
                    isExpiringSoon && { color: COLORS.warning, fontWeight: '800' },
                  ]}
                >
                  Pickup by {deadlineDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </Text>
              </View>
            )}
          </View>
        </View>
      </View>

      {/* Optional Action Buttons Footer */}
      {(actionButton || secondaryAction) && (
        <View style={styles.actionsFooterRow}>
          {secondaryAction}
          {actionButton}
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.radiusMd,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: COLORS.cardShadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    gap: 12,
  },
  imageWrap: {
    width: 80,
    height: 80,
    borderRadius: SIZES.radiusSm,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: COLORS.background,
  },
  foodImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  placeholderImg: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
  },
  categoryDot: {
    position: 'absolute',
    top: 5,
    left: 5,
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  detailsWrap: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  foodTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: SIZES.radiusFull,
    marginLeft: 6,
  },
  statusBadgeText: {
    fontSize: 9,
    fontWeight: '800',
  },
  restaurantRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  restaurantName: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  addressText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 6,
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: COLORS.background,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  badgePillText: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  actionsFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
});
