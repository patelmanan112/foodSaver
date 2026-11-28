import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, SIZES } from '../../constants/theme';
import { hapticSuccess, hapticImpact } from '../../utils/haptics';

export default function PickupVerificationModal({
  visible,
  listing,
  inputCode,
  setInputCode,
  isVerifying,
  onConfirm,
  onClose,
}) {
  if (!listing) return null;

  const handlePasteFromClipboard = async () => {
    try {
      hapticImpact('light');
      const text = await Clipboard.getStringAsync();
      if (text && text.trim()) {
        const cleaned = text.trim().toUpperCase();
        setInputCode(cleaned);
        hapticSuccess();
      }
    } catch (e) {
      console.warn('Clipboard read error:', e);
    }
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
              <MaterialCommunityIcons name="shield-check" size={24} color={COLORS.primary} />
              <Text style={styles.modalTitle}>Verify NGO Food Pickup</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <MaterialCommunityIcons name="close" size={20} color={COLORS.text} />
            </TouchableOpacity>
          </View>

          <Text style={styles.modalDesc}>
            Ask the collecting NGO representative to show their 6-digit FoodSaver Pickup Pass PIN or scan their QR code to verify this handoff.
          </Text>

          <View style={styles.targetListingBox}>
            <Text style={styles.targetFoodName}>{listing.foodName}</Text>
            <Text style={styles.targetQty}>
              {listing.quantity} {listing.quantityUnit} • {listing.foodCategory}
            </Text>
            <Text style={styles.claimedByText}>
              Claimed by: {listing.claimedBy?.organizationName || 'Verified Partner NGO'}
            </Text>
          </View>

          <Text style={styles.pinLabel}>Enter 6-Digit Pickup PIN</Text>
          <TextInput
            style={styles.pinInput}
            placeholder="e.g. 960303 or FS-960303"
            placeholderTextColor={COLORS.textSecondary}
            value={inputCode}
            onChangeText={setInputCode}
            autoCapitalize="characters"
            maxLength={10}
            textAlign="center"
          />

          <TouchableOpacity
            style={styles.pasteBtn}
            onPress={handlePasteFromClipboard}
            activeOpacity={0.7}
          >
            <MaterialCommunityIcons name="content-paste" size={14} color={COLORS.primary} />
            <Text style={styles.pasteBtnText}>Paste PIN from Clipboard</Text>
          </TouchableOpacity>

          <View style={styles.modalActionsRow}>
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={onClose}
              disabled={isVerifying}
            >
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.confirmVerifyBtn}
              onPress={onConfirm}
              disabled={isVerifying}
              activeOpacity={0.85}
            >
              {isVerifying ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <MaterialCommunityIcons name="check-decagram" size={18} color="#FFFFFF" />
                  <Text style={styles.confirmVerifyBtnText}>Confirm Handshake</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.radiusLg,
    padding: 20,
    width: '100%',
    maxWidth: 420,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 6,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  modalHeaderTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.text,
  },
  closeBtn: {
    padding: 4,
  },
  modalDesc: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 17,
    marginBottom: 14,
  },
  targetListingBox: {
    backgroundColor: COLORS.background,
    borderRadius: SIZES.radiusSm,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  targetFoodName: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
  },
  targetQty: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  claimedByText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primaryDark,
    marginTop: 4,
  },
  pinLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 6,
  },
  pinInput: {
    backgroundColor: COLORS.background,
    borderWidth: 2,
    borderColor: COLORS.primary,
    borderRadius: SIZES.radiusSm,
    paddingVertical: 12,
    paddingHorizontal: 16,
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 4,
    color: COLORS.text,
    marginBottom: 6,
  },
  pasteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    alignSelf: 'center',
    paddingVertical: 4,
    paddingHorizontal: 8,
    marginBottom: 16,
  },
  pasteBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
  },
  modalActionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: SIZES.radiusSm,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  confirmVerifyBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: SIZES.radiusSm,
    backgroundColor: COLORS.primary,
  },
  confirmVerifyBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
