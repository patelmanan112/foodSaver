import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  StatusBar,
  RefreshControl,
  ActivityIndicator,
  Modal,
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, SIZES } from '../../constants/theme';
import adminApi from '../../services/adminApi';

const STATUS_TABS = [
  { id: 'pending', label: 'Pending Review' },
  { id: 'approved', label: 'Approved' },
  { id: 'rejected', label: 'Rejected' },
];

export default function NgoVerificationScreen() {
  const [activeTab, setActiveTab] = useState('pending');
  const [search, setSearch] = useState('');
  const [ngos, setNgos] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Reject Modal State
  const [rejectModalVisible, setRejectModalVisible] = useState(false);
  const [selectedNgo, setSelectedNgo] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchNgos = useCallback(
    async (showLoading = true) => {
      if (showLoading) setIsLoading(true);
      try {
        const response = await adminApi.getNgos({
          status: activeTab,
          search: search.trim(),
        });
        if (response.data && response.data.status === 'success') {
          setNgos(response.data.data.ngos || []);
        }
      } catch (error) {
        console.error('Fetch NGOs Error:', error);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [activeTab, search]
  );

  useEffect(() => {
    fetchNgos(true);
  }, [fetchNgos]);

  const onRefresh = () => {
    setIsRefreshing(true);
    fetchNgos(false);
  };

  const handleApprove = (item) => {
    const doApprove = async () => {
      try {
        const response = await adminApi.verifyNgo(item._id, 'approve');
        if (response.data && response.data.status === 'success') {
          const msg = `"${item.organizationName}" has been verified and approved to claim surplus food.`;
          if (Platform.OS === 'web') alert(msg);
          else Alert.alert('Approved', msg);
          fetchNgos(false);
        }
      } catch (error) {
        console.error('Approve Error:', error);
        const err = error.response?.data?.message || 'Approval failed.';
        if (Platform.OS === 'web') alert(err);
        else Alert.alert('Error', err);
      }
    };

    if (Platform.OS === 'web') {
      if (
        window.confirm(
          `Approve NGO registration (${item.registrationNumber}) for "${item.organizationName}"?`
        )
      ) {
        doApprove();
      }
    } else {
      Alert.alert(
        'Approve NGO',
        `Confirm that registration document "${item.registrationNumber}" has been verified for "${item.organizationName}".`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Approve', onPress: doApprove },
        ]
      );
    }
  };

  const handleOpenRejectModal = (item) => {
    setSelectedNgo(item);
    setRejectionReason('');
    setRejectModalVisible(true);
  };

  const handleConfirmReject = async () => {
    if (!rejectionReason.trim()) {
      const err = 'Please enter a reason for rejecting this verification request.';
      if (Platform.OS === 'web') alert(err);
      else Alert.alert('Validation Error', err);
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await adminApi.verifyNgo(
        selectedNgo._id,
        'reject',
        rejectionReason.trim()
      );
      if (response.data && response.data.status === 'success') {
        setRejectModalVisible(false);
        const msg = `"${selectedNgo.organizationName}" verification rejected. Feedback provided to NGO.`;
        if (Platform.OS === 'web') alert(msg);
        else Alert.alert('Verification Rejected', msg);
        fetchNgos(false);
      }
    } catch (error) {
      console.error('Reject Error:', error);
      const err = error.response?.data?.message || 'Rejection failed.';
      if (Platform.OS === 'web') alert(err);
      else Alert.alert('Error', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderNgoCard = ({ item }) => {
    const isPending = item.verificationStatus === 'pending';
    const isApproved = item.verificationStatus === 'approved';

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.orgTitle}>{item.organizationName}</Text>
            <Text style={styles.locationText}>
              {item.city}, {item.state} • Radius: {item.operationalRadius || 15} km
            </Text>
          </View>

          <View
            style={[
              styles.statusPill,
              {
                backgroundColor: isApproved
                  ? COLORS.successLight
                  : isPending
                  ? COLORS.warningLight
                  : COLORS.dangerLight,
              },
            ]}
          >
            <Text
              style={[
                styles.statusPillText,
                {
                  color: isApproved
                    ? COLORS.success
                    : isPending
                    ? COLORS.warning
                    : COLORS.danger,
                },
              ]}
            >
              {item.verificationStatus.toUpperCase()}
            </Text>
          </View>
        </View>

        {/* Registration & Certificate Card */}
        <View style={styles.regCard}>
          <MaterialCommunityIcons name="shield-account" size={20} color={COLORS.secondary} />
          <View style={{ flex: 1 }}>
            <Text style={styles.regLabel}>Official NGO Registration ID</Text>
            <Text style={styles.regValue}>{item.registrationNumber}</Text>
          </View>
        </View>

        {/* 80G Tax Exemption Note */}
        <View style={styles.taxBadgeRow}>
          <MaterialCommunityIcons
            name={item.taxExemption80G ? 'file-check-outline' : 'file-remove-outline'}
            size={16}
            color={item.taxExemption80G ? COLORS.primary : COLORS.textSecondary}
          />
          <Text style={styles.taxBadgeText}>
            {item.taxExemption80G
              ? `80G Tax Exemption: ${item.taxExemption80GNumber || 'Registered'}`
              : '80G Tax Exemption: Not Registered'}
          </Text>
        </View>

        {/* Contact Person & Address */}
        <View style={styles.metaRow}>
          <MaterialCommunityIcons name="account-outline" size={16} color={COLORS.textSecondary} />
          <Text style={styles.metaText}>
            Representative: {item.contactPerson || 'N/A'} • {item.phone}
          </Text>
        </View>

        <View style={styles.metaRow}>
          <MaterialCommunityIcons name="map-marker-outline" size={16} color={COLORS.textSecondary} />
          <Text style={styles.metaText} numberOfLines={1}>
            {item.officeAddress}
          </Text>
        </View>

        {/* Rejection Note Display */}
        {item.verificationStatus === 'rejected' && item.rejectionReason ? (
          <View style={styles.rejectionNotice}>
            <MaterialCommunityIcons name="alert-circle" size={16} color={COLORS.danger} />
            <Text style={styles.rejectionNoticeText}>"{item.rejectionReason}"</Text>
          </View>
        ) : null}

        {/* Action Buttons for Pending or Status Changes */}
        <View style={styles.cardActions}>
          {!isApproved && (
            <TouchableOpacity
              style={styles.approveBtn}
              onPress={() => handleApprove(item)}
            >
              <MaterialCommunityIcons name="check-bold" size={14} color="#FFFFFF" />
              <Text style={styles.approveBtnText}>Approve NGO</Text>
            </TouchableOpacity>
          )}

          {item.verificationStatus !== 'rejected' && (
            <TouchableOpacity
              style={styles.rejectBtn}
              onPress={() => handleOpenRejectModal(item)}
            >
              <MaterialCommunityIcons name="close-circle-outline" size={14} color={COLORS.danger} />
              <Text style={styles.rejectBtnText}>Reject with Reason</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>NGO Verification</Text>
        <Text style={styles.headerSubtitle}>
          Review registration documents and 80G tax exemptions
        </Text>
      </View>

      {/* Search Bar */}
      <View style={styles.searchBar}>
        <MaterialCommunityIcons name="magnify" size={20} color={COLORS.textSecondary} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by NGO name, registration number, city..."
          placeholderTextColor={COLORS.textSecondary}
          value={search}
          onChangeText={setSearch}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')}>
            <MaterialCommunityIcons name="close-circle" size={18} color={COLORS.textSecondary} />
          </TouchableOpacity>
        )}
      </View>

      {/* Status Filter Tabs */}
      <View style={styles.tabsRow}>
        {STATUS_TABS.map((tab) => {
          const isSelected = activeTab === tab.id;
          return (
            <TouchableOpacity
              key={tab.id}
              style={[styles.tabButton, isSelected && styles.tabButtonActive]}
              onPress={() => setActiveTab(tab.id)}
            >
              <Text style={[styles.tabButtonText, isSelected && styles.tabButtonTextActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Listings List */}
      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading NGOs...</Text>
        </View>
      ) : ngos.length === 0 ? (
        <View style={styles.emptyContainer}>
          <MaterialCommunityIcons name="domain" size={48} color={COLORS.textSecondary} />
          <Text style={styles.emptyTitle}>No NGOs found</Text>
          <Text style={styles.emptySubtitle}>
            {search
              ? 'No NGOs match your search query.'
              : `No NGOs in the "${activeTab}" status list.`}
          </Text>
        </View>
      ) : (
        <FlatList
          data={ngos}
          keyExtractor={(item) => item._id}
          renderItem={renderNgoCard}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={onRefresh}
              colors={[COLORS.primary]}
              tintColor={COLORS.primary}
            />
          }
        />
      )}

      {/* Rejection Reason Modal */}
      <Modal
        visible={rejectModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setRejectModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <MaterialCommunityIcons name="alert-circle" size={24} color={COLORS.danger} />
              <Text style={styles.modalTitle}>Reject NGO Verification</Text>
            </View>

            <Text style={styles.modalBody}>
              Provide feedback for rejecting{' '}
              <Text style={{ fontWeight: '800' }}>{selectedNgo?.organizationName}</Text>. The
              organization will be notified to correct their registration papers.
            </Text>

            <Text style={styles.inputLabel}>Reason for Rejection *</Text>
            <TextInput
              style={styles.textArea}
              placeholder="e.g. Registration document illegible or 80G certificate invalid."
              placeholderTextColor={COLORS.textSecondary}
              value={rejectionReason}
              onChangeText={setRejectionReason}
              multiline
              numberOfLines={3}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setRejectModalVisible(false)}
                disabled={isSubmitting}
              >
                <Text style={styles.modalCancelBtnText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalRejectBtn, isSubmitting && { opacity: 0.7 }]}
                onPress={handleConfirmReject}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.modalRejectBtnText}>Confirm Rejection</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: COLORS.surface,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.text,
  },
  headerSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 8,
    paddingHorizontal: 12,
    borderRadius: SIZES.radiusSm,
    borderWidth: 1,
    borderColor: COLORS.border,
    height: 40,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 13,
    color: COLORS.text,
  },
  tabsRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    paddingHorizontal: 16,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 8,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: SIZES.radiusSm,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tabButtonActive: {
    backgroundColor: COLORS.secondary,
    borderColor: COLORS.secondary,
  },
  tabButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  tabButtonTextActive: {
    color: '#FFFFFF',
  },
  listContent: {
    padding: 16,
    paddingBottom: 40,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  loadingText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 10,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 12,
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.radiusMd,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: COLORS.cardShadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  orgTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  locationText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: SIZES.radiusFull,
  },
  statusPillText: {
    fontSize: 10,
    fontWeight: '800',
  },
  regCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.secondaryLight,
    padding: 10,
    borderRadius: SIZES.radiusSm,
    gap: 10,
    marginBottom: 8,
  },
  regLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.secondary,
  },
  regValue: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: 0.5,
    marginTop: 1,
  },
  taxBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  taxBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.text,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  metaText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    flex: 1,
  },
  rejectionNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.dangerLight,
    padding: 8,
    borderRadius: SIZES.radiusSm,
    marginTop: 8,
  },
  rejectionNoticeText: {
    fontSize: 11,
    color: COLORS.danger,
    fontStyle: 'italic',
    flex: 1,
  },
  cardActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  approveBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingVertical: 8,
    borderRadius: SIZES.radiusSm,
  },
  approveBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  rejectBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.dangerLight,
    paddingVertical: 8,
    borderRadius: SIZES.radiusSm,
  },
  rejectBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.danger,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.radiusMd,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  modalBody: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 18,
    marginBottom: 12,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 6,
  },
  textArea: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: SIZES.radiusSm,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    color: COLORS.text,
    height: 70,
    textAlignVertical: 'top',
    marginBottom: 16,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  modalCancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: SIZES.radiusSm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  modalCancelBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  modalRejectBtn: {
    backgroundColor: COLORS.danger,
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: SIZES.radiusSm,
  },
  modalRejectBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
