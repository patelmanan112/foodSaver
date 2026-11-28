import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Image,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, SIZES } from '../../constants/theme';
import { hapticSuccess, hapticImpact } from '../../utils/haptics';

export default function PickupPassModal({
  visible,
  listing,
  pickupPass,
  isLoading,
  onClose,
}) {
  const [copied, setCopied] = useState(false);

  if (!listing) return null;

  const codeToCopy = pickupPass?.pickupCode || listing.pickupCode || '';

  const handleCopy = async () => {
    if (!codeToCopy) return;
    hapticImpact('light');
    await Clipboard.setStringAsync(codeToCopy);
    setCopied(true);
    hapticSuccess();
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          <View style={styles.modalHeader}>
            <View style={styles.modalHeaderTitleRow}>
              <MaterialCommunityIcons name="qrcode-scan" size={24} color={COLORS.primary} />
              <Text style={styles.modalTitle}>NGO Pickup Pass</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <MaterialCommunityIcons name="close" size={20} color={COLORS.text} />
            </TouchableOpacity>
          </View>

          <Text style={styles.modalDesc}>
            Present this QR code or 6-digit PIN to the kitchen manager when collecting the surplus food.
          </Text>

          {isLoading ? (
            <View style={styles.loaderWrap}>
              <ActivityIndicator size="large" color={COLORS.primary} />
              <Text style={styles.loaderText}>Generating secure pass...</Text>
            </View>
          ) : (
            <>
              {/* QR Code Container */}
              <View style={styles.qrCodeContainer}>
                {pickupPass?.qrImageUrl ? (
                  <Image
                    source={{ uri: pickupPass.qrImageUrl }}
                    style={styles.qrImage}
                    resizeMode="contain"
                  />
                ) : (
                  <View style={styles.qrPlaceholder}>
                    <MaterialCommunityIcons name="qrcode" size={120} color={COLORS.primary} />
                  </View>
                )}
              </View>

              {/* High Contrast Verification PIN with One-Tap Copy */}
              <TouchableOpacity
                style={styles.pinBadgeContainer}
                onPress={handleCopy}
                activeOpacity={0.8}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                  <Text style={styles.pinBadgeLabel}>VERIFICATION PIN</Text>
                  <MaterialCommunityIcons
                    name={copied ? 'check-bold' : 'content-copy'}
                    size={14}
                    color={COLORS.primary}
                  />
                </View>
                <Text style={styles.pinBadgeValue}>
                  {codeToCopy || 'FS-PENDING'}
                </Text>
                <Text style={styles.tapToCopyNotice}>
                  {copied ? '✓ Copied to clipboard!' : 'Tap PIN to copy'}
                </Text>
              </TouchableOpacity>

              {/* Listing Details Preview */}
              <View style={styles.listingSummaryBox}>
                <Text style={styles.summaryFoodName}>{listing.foodName}</Text>
                <Text style={styles.summaryRestaurant}>
                  <MaterialCommunityIcons name="storefront-outline" size={13} color={COLORS.primary} />{' '}
                  {listing.restaurantId?.restaurantName || 'Partner Kitchen'}
                </Text>
                <Text style={styles.summaryAddress}>
                  {listing.restaurantId?.pickupAddress || 'Address on file'}
                </Text>
              </View>
            </>
          )}

          <TouchableOpacity
            style={styles.doneBtn}
            onPress={onClose}
            activeOpacity={0.85}
          >
            <Text style={styles.doneBtnText}>Close Pass</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.radiusLg,
    padding: 22,
    width: '100%',
    maxWidth: 380,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    marginBottom: 8,
  },
  modalHeaderTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
  },
  closeBtn: {
    padding: 4,
  },
  modalDesc: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 16,
    marginBottom: 16,
  },
  loaderWrap: {
    padding: 40,
    alignItems: 'center',
  },
  loaderText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 8,
  },
  qrCodeContainer: {
    width: 200,
    height: 200,
    backgroundColor: '#FFFFFF',
    borderRadius: SIZES.radiusMd,
    padding: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: COLORS.primaryLight,
    marginBottom: 14,
  },
  qrImage: {
    width: '100%',
    height: '100%',
  },
  qrPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinBadgeContainer: {
    backgroundColor: '#E8F5E9',
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: SIZES.radiusSm,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    alignItems: 'center',
    marginBottom: 14,
    width: '100%',
  },
  pinBadgeLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.primaryDark,
    letterSpacing: 1.2,
  },
  pinBadgeValue: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.primary,
    letterSpacing: 3,
    marginTop: 2,
  },
  tapToCopyNotice: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.primaryDark,
    marginTop: 2,
  },
  listingSummaryBox: {
    width: '100%',
    backgroundColor: COLORS.background,
    borderRadius: SIZES.radiusSm,
    padding: 10,
    marginBottom: 16,
  },
  summaryFoodName: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.text,
  },
  summaryRestaurant: {
    fontSize: 11,
    color: COLORS.primary,
    fontWeight: '700',
    marginTop: 2,
  },
  summaryAddress: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  doneBtn: {
    width: '100%',
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    borderRadius: SIZES.radiusSm,
    alignItems: 'center',
  },
  doneBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
