import React, { useState, useEffect, useContext } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  StatusBar,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AuthContext } from '../../context/AuthContext';
import { COLORS, SIZES } from '../../constants/theme';
import ngoApi from '../../services/ngoApi';

export default function NgoProfileScreen() {
  const { user, logout } = useContext(AuthContext);

  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [ngoData, setNgoData] = useState(null);

  // Form fields
  const [organizationName, setOrganizationName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [phone, setPhone] = useState('');
  const [officeAddress, setOfficeAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [operationalRadius, setOperationalRadius] = useState('15');

  const fetchProfile = async () => {
    setIsLoading(true);
    try {
      const response = await ngoApi.getProfile();
      if (response.data && response.data.status === 'success') {
        const ngo = response.data.data.ngo;
        setNgoData(ngo);
        setOrganizationName(ngo.organizationName || '');
        setContactPerson(ngo.contactPerson || '');
        setPhone(ngo.phone || '');
        setOfficeAddress(ngo.officeAddress || '');
        setCity(ngo.city || '');
        setState(ngo.state || '');
        setPostalCode(ngo.postalCode || '');
        setOperationalRadius(String(ngo.operationalRadius || 15));
      }
    } catch (error) {
      console.error('Fetch NGO Profile Error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const payload = {
        organizationName: organizationName.trim(),
        contactPerson: contactPerson.trim(),
        phone: phone.trim(),
        officeAddress: officeAddress.trim(),
        city: city.trim(),
        state: state.trim(),
        postalCode: postalCode.trim(),
        operationalRadius: Number(operationalRadius) || 15,
      };

      const response = await ngoApi.updateProfile(payload);
      if (response.data && response.data.status === 'success') {
        setNgoData(response.data.data.ngo);
        setIsEditing(false);
        const msg = 'NGO profile updated successfully.';
        if (Platform.OS === 'web') {
          alert(msg);
        } else {
          Alert.alert('Success', msg);
        }
      }
    } catch (error) {
      console.error('Update NGO Profile Error:', error);
      const msg = error.response?.data?.message || 'Could not update profile.';
      if (Platform.OS === 'web') {
        alert(msg);
      } else {
        Alert.alert('Error', msg);
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = () => {
    if (Platform.OS === 'web') {
      if (window.confirm('Are you sure you want to log out of FoodSaver?')) {
        logout();
      }
    } else {
      Alert.alert('Sign Out', 'Are you sure you want to log out?', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Log Out', style: 'destructive', onPress: logout },
      ]);
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading NGO profile...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const isVerified = ngoData?.verificationStatus === 'approved';

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>NGO Profile</Text>
          <Text style={styles.headerSubtitle}>Organization verification & distribution setup</Text>
        </View>

        <TouchableOpacity
          style={[styles.editToggleBtn, isEditing && styles.editToggleActive]}
          onPress={() => {
            if (isEditing) {
              setIsEditing(false);
              fetchProfile();
            } else {
              setIsEditing(true);
            }
          }}
        >
          <MaterialCommunityIcons
            name={isEditing ? 'close' : 'pencil-outline'}
            size={16}
            color={isEditing ? COLORS.textSecondary : COLORS.primary}
          />
          <Text style={[styles.editToggleText, isEditing && { color: COLORS.textSecondary }]}>
            {isEditing ? 'Cancel' : 'Edit'}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Organization Hero Card */}
        <View style={styles.heroCard}>
          <View style={styles.avatarCircle}>
            <MaterialCommunityIcons name="domain" size={32} color="#FFFFFF" />
          </View>
          <View style={styles.heroText}>
            <Text style={styles.heroOrgName}>
              {ngoData?.organizationName || user?.name || 'NGO Organization'}
            </Text>
            <View style={styles.regRow}>
              <MaterialCommunityIcons
                name={isVerified ? 'shield-check' : 'shield-alert-outline'}
                size={16}
                color={isVerified ? COLORS.success : COLORS.warning}
              />
              <Text style={styles.regText}>
                Reg: {ngoData?.registrationNumber || 'Under Review'}
              </Text>
            </View>
          </View>
          <View
            style={[
              styles.statusPill,
              { backgroundColor: isVerified ? COLORS.successLight : COLORS.warningLight },
            ]}
          >
            <Text
              style={[
                styles.statusPillText,
                { color: isVerified ? COLORS.success : COLORS.warning },
              ]}
            >
              {isVerified ? 'VERIFIED' : 'PENDING'}
            </Text>
          </View>
        </View>

        {/* 80G Tax Exemption Banner */}
        <View style={styles.taxCard}>
          <MaterialCommunityIcons
            name={ngoData?.taxExemption80G ? 'file-check-outline' : 'file-document-outline'}
            size={22}
            color={ngoData?.taxExemption80G ? COLORS.primary : COLORS.textSecondary}
          />
          <View style={{ flex: 1 }}>
            <Text style={styles.taxTitle}>
              80G Tax Exemption:{' '}
              {ngoData?.taxExemption80G ? 'Active & Recognized' : 'Not Registered'}
            </Text>
            {ngoData?.taxExemption80GNumber ? (
              <Text style={styles.taxSubtitle}>Certificate: {ngoData.taxExemption80GNumber}</Text>
            ) : null}
          </View>
        </View>

        {/* Details Form Card */}
        <View style={styles.card}>
          <Text style={styles.cardSectionTitle}>Authorized Representative</Text>

          <Text style={styles.fieldLabel}>Organization Name</Text>
          {isEditing ? (
            <TextInput
              style={styles.fieldInput}
              value={organizationName}
              onChangeText={setOrganizationName}
            />
          ) : (
            <Text style={styles.fieldValue}>{ngoData?.organizationName || 'N/A'}</Text>
          )}

          <Text style={styles.fieldLabel}>Contact Person</Text>
          {isEditing ? (
            <TextInput
              style={styles.fieldInput}
              value={contactPerson}
              onChangeText={setContactPerson}
            />
          ) : (
            <Text style={styles.fieldValue}>{ngoData?.contactPerson || 'N/A'}</Text>
          )}

          <Text style={styles.fieldLabel}>Contact Phone</Text>
          {isEditing ? (
            <TextInput
              style={styles.fieldInput}
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
            />
          ) : (
            <Text style={styles.fieldValue}>{ngoData?.phone || 'N/A'}</Text>
          )}

          <Text style={styles.fieldLabel}>Registered Email</Text>
          <Text style={[styles.fieldValue, { color: COLORS.textSecondary }]}>
            {user?.email || 'N/A'} (Fixed login identifier)
          </Text>

          <Text style={styles.fieldLabel}>Operational Radius (km)</Text>
          {isEditing ? (
            <TextInput
              style={styles.fieldInput}
              value={operationalRadius}
              onChangeText={setOperationalRadius}
              keyboardType="numeric"
            />
          ) : (
            <Text style={styles.fieldValue}>
              Within {ngoData?.operationalRadius || 15} km of registered office
            </Text>
          )}
        </View>

        {/* Office Address Card */}
        <View style={styles.card}>
          <Text style={styles.cardSectionTitle}>Registered Office Address</Text>

          <Text style={styles.fieldLabel}>Office Address</Text>
          {isEditing ? (
            <TextInput
              style={[styles.fieldInput, { height: 60, textAlignVertical: 'top' }]}
              value={officeAddress}
              onChangeText={setOfficeAddress}
              multiline
            />
          ) : (
            <Text style={styles.fieldValue}>{ngoData?.officeAddress || 'N/A'}</Text>
          )}

          <View style={styles.addressGrid}>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>City</Text>
              {isEditing ? (
                <TextInput style={styles.fieldInput} value={city} onChangeText={setCity} />
              ) : (
                <Text style={styles.fieldValue}>{ngoData?.city || 'N/A'}</Text>
              )}
            </View>

            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={styles.fieldLabel}>State</Text>
              {isEditing ? (
                <TextInput style={styles.fieldInput} value={state} onChangeText={setState} />
              ) : (
                <Text style={styles.fieldValue}>{ngoData?.state || 'N/A'}</Text>
              )}
            </View>

            <View style={{ width: 80, marginLeft: 10 }}>
              <Text style={styles.fieldLabel}>PIN Code</Text>
              {isEditing ? (
                <TextInput
                  style={styles.fieldInput}
                  value={postalCode}
                  onChangeText={setPostalCode}
                  keyboardType="numeric"
                />
              ) : (
                <Text style={styles.fieldValue}>{ngoData?.postalCode || 'N/A'}</Text>
              )}
            </View>
          </View>
        </View>

        {/* Save Button if Editing */}
        {isEditing && (
          <TouchableOpacity
            style={[styles.saveBtn, isSaving && { opacity: 0.7 }]}
            onPress={handleSave}
            disabled={isSaving}
          >
            {isSaving ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <>
                <MaterialCommunityIcons name="content-save-outline" size={18} color="#FFFFFF" />
                <Text style={styles.saveBtnText}>Save Profile Updates</Text>
              </>
            )}
          </TouchableOpacity>
        )}

        {/* Logout Button */}
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout} activeOpacity={0.8}>
          <MaterialCommunityIcons name="logout" size={18} color={COLORS.danger} />
          <Text style={styles.logoutBtnText}>Sign Out from FoodSaver</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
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
  editToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: SIZES.radiusFull,
    backgroundColor: COLORS.primaryLight,
  },
  editToggleActive: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  editToggleText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 10,
  },
  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    padding: 16,
    borderRadius: SIZES.radiusMd,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  avatarCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroText: {
    flex: 1,
    marginLeft: 12,
  },
  heroOrgName: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  regRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 3,
  },
  regText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '600',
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
  taxCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    padding: 12,
    borderRadius: SIZES.radiusMd,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
    marginBottom: 14,
  },
  taxTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  taxSubtitle: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.radiusMd,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  cardSectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 10,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginTop: 8,
    marginBottom: 4,
  },
  fieldValue: {
    fontSize: 14,
    color: COLORS.text,
    fontWeight: '600',
    marginBottom: 6,
  },
  fieldInput: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: SIZES.radiusSm,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    color: COLORS.text,
    marginBottom: 6,
  },
  addressGrid: {
    flexDirection: 'row',
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: SIZES.radiusMd,
    marginBottom: 14,
  },
  saveBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.dangerLight,
    paddingVertical: 14,
    borderRadius: SIZES.radiusMd,
    borderWidth: 1,
    borderColor: '#FFCDD2',
  },
  logoutBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.danger,
  },
});
