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
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, SIZES } from '../../constants/theme';

export default function ClaimModal({
  visible,
  listing,
  claimNotes,
  setClaimNotes,
  isClaiming,
  onClose,
  onConfirm,
}) {
  if (!listing) return null;

  const deadlineDate = new Date(listing.pickupDeadline);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.modalBackdrop}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <View style={styles.titleIconRow}>
              <MaterialCommunityIcons name="hand-heart" size={24} color={COLORS.primary} />
              <Text style={styles.modalTitle}>Confirm Food Claim</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <MaterialCommunityIcons name="close" size={20} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>

          <Text style={styles.modalBody}>
            You are reserving <Text style={{ fontWeight: '800', color: COLORS.text }}>{listing.foodName}</Text> (
            {listing.quantity} {listing.quantityUnit}) from{' '}
            <Text style={{ fontWeight: '700' }}>{listing.restaurantId?.restaurantName || 'Restaurant'}</Text>.
          </Text>

          <View style={styles.modalWarningBox}>
            <MaterialCommunityIcons name="clock-alert-outline" size={18} color={COLORS.danger} />
            <Text style={styles.modalWarningText}>
              Strict Pickup Cutoff: You must collect food before{' '}
              {deadlineDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} today.
            </Text>
          </View>

          <Text style={styles.modalInputLabel}>Optional Distribution Notes</Text>
          <TextInput
            style={styles.modalInput}
            placeholder="e.g. Van en route, estimated arrival in 30 mins"
            placeholderTextColor={COLORS.textSecondary}
            value={claimNotes}
            onChangeText={setClaimNotes}
          />

          <View style={styles.modalButtonsRow}>
            <TouchableOpacity
              style={styles.modalCancelBtn}
              onPress={onClose}
              disabled={isClaiming}
            >
              <Text style={styles.modalCancelBtnText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.modalConfirmBtn, isClaiming && { opacity: 0.7 }]}
              onPress={onConfirm}
              disabled={isClaiming}
            >
              {isClaiming ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.modalConfirmBtnText}>Confirm Claim</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SIZES.padding * 1.5,
  },
  modalContent: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  titleIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  closeBtn: {
    padding: 4,
  },
  modalTitle: {
    fontSize: SIZES.h3,
    fontWeight: '800',
    color: COLORS.text,
  },
  modalBody: {
    fontSize: SIZES.body3,
    color: COLORS.textSecondary,
    lineHeight: 22,
    marginBottom: 14,
  },
  modalWarningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.dangerLight,
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
    gap: 8,
  },
  modalWarningText: {
    fontSize: SIZES.body4,
    color: COLORS.danger,
    fontWeight: '600',
    flex: 1,
    lineHeight: 18,
  },
  modalInputLabel: {
    fontSize: SIZES.body4,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 6,
  },
  modalInput: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 12,
    fontSize: SIZES.body3,
    color: COLORS.text,
    marginBottom: 20,
  },
  modalButtonsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  modalCancelBtnText: {
    fontSize: SIZES.body3,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  modalConfirmBtn: {
    flex: 1.5,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
  },
  modalConfirmBtnText: {
    fontSize: SIZES.body3,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
