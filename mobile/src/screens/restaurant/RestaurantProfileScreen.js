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
import foodApi from '../../services/foodApi';

const formatOperationalHours = (hours) => {
  if (!hours) return '10:00 AM - 11:00 PM';
  if (typeof hours === 'string') return hours;
  if (typeof hours === 'object') {
    const open = hours.openTime || '09:00';
    const close = hours.closeTime || '23:00';
    return `${open} - ${close}`;
  }
  return '10:00 AM - 11:00 PM';
};

export default function RestaurantProfileScreen() {
  const { user, logout } = useContext(AuthContext);

  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [restaurantData, setRestaurantData] = useState(null);

  // Editable form state
  const [restaurantName, setRestaurantName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [phone, setPhone] = useState('');
  const [pickupAddress, setPickupAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [operationalHours, setOperationalHours] = useState('');

  const fetchProfile = async () => {
    setIsLoading(true);
    try {
      const response = await foodApi.getProfile();
      if (response.data && response.data.status === 'success') {
        const rest = response.data.data.restaurant;
        setRestaurantData(rest);
        setRestaurantName(rest.restaurantName || '');
        setContactPerson(rest.contactPerson || rest.ownerName || '');
        setPhone(rest.phone || '');
        setPickupAddress(rest.pickupAddress || '');
        setCity(rest.city || '');
        setState(rest.state || '');
        setPostalCode(rest.postalCode || '');
        setOperationalHours(formatOperationalHours(rest.operationalHours));
      }
    } catch (error) {
      console.error('Fetch Profile Error:', error);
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
        restaurantName: restaurantName.trim(),
        contactPerson: contactPerson.trim(),
        phone: phone.trim(),
        pickupAddress: pickupAddress.trim(),
        city: city.trim(),
        state: state.trim(),
        postalCode: postalCode.trim(),
        operationalHours: operationalHours.trim(),
      };

      const response = await foodApi.updateProfile(payload);
      if (response.data && response.data.status === 'success') {
        setRestaurantData(response.data.data.restaurant);
        setIsEditing(false);
        const msg = 'Restaurant profile updated successfully.';
        if (Platform.OS === 'web') {
          alert(msg);
        } else {
          Alert.alert('Success', msg);
        }
      }
    } catch (error) {
      console.error('Update Profile Error:', error);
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
          <Text style={styles.loadingText}>Loading restaurant profile...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const isVerified = restaurantData?.verificationStatus === 'approved';

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Restaurant Profile</Text>
          <Text style={styles.headerSubtitle}>Manage your commercial kitchen credentials</Text>
        </View>
        <TouchableOpacity
          style={[styles.editToggleBtn, isEditing && styles.editToggleActive]}
          onPress={() => {
            if (isEditing) {
              // Cancel edits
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
          <Text
            style={[
              styles.editToggleText,
              isEditing && { color: COLORS.textSecondary },
            ]}
          >
            {isEditing ? 'Cancel' : 'Edit'}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Profile Card Header */}
        <View style={styles.profileHeroCard}>
          <View style={styles.avatarCircle}>
            <MaterialCommunityIcons name="silverware-fork-knife" size={32} color="#FFFFFF" />
          </View>
          <View style={styles.heroText}>
            <Text style={styles.heroRestaurantName}>
              {restaurantData?.restaurantName || user?.name || 'Restaurant'}
            </Text>
            <View style={styles.fssaiRow}>
              <MaterialCommunityIcons
                name={isVerified ? 'check-decagram' : 'clock-alert-outline'}
                size={16}
                color={isVerified ? COLORS.success : COLORS.warning}
              />
              <Text style={styles.fssaiText}>
                FSSAI: {restaurantData?.FSSAILicenseNumber || 'Under Review'}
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

        {/* Impact Highlights */}
        <View style={styles.impactRow}>
          <View style={styles.impactCard}>
            <MaterialCommunityIcons name="food" size={20} color={COLORS.primary} />
            <Text style={styles.impactValue}>
              {restaurantData?.totalMealsDonated || 0}
            </Text>
            <Text style={styles.impactLabel}>Meals Donated</Text>
          </View>

          <View style={styles.impactCard}>
            <MaterialCommunityIcons name="leaf" size={20} color={COLORS.accent} />
            <Text style={styles.impactValue}>
              {((restaurantData?.totalMealsDonated || 0) * 1.5).toFixed(0)} kg
            </Text>
            <Text style={styles.impactLabel}>CO2 Prevented</Text>
          </View>

          <View style={styles.impactCard}>
            <MaterialCommunityIcons name="medal" size={20} color={COLORS.secondary} />
            <Text style={styles.impactValue}>
              {(restaurantData?.totalMealsDonated || 0) >= 50
                ? 'Silver'
                : (restaurantData?.totalMealsDonated || 0) >= 10
                ? 'Bronze'
                : 'Starter'}
            </Text>
            <Text style={styles.impactLabel}>Badge Tier</Text>
          </View>
        </View>

        {/* Details Form Card */}
        <View style={styles.card}>
          <Text style={styles.cardSectionTitle}>Establishment & Contact Details</Text>

          <Text style={styles.fieldLabel}>Restaurant Name</Text>
          {isEditing ? (
            <TextInput
              style={styles.fieldInput}
              value={restaurantName}
              onChangeText={setRestaurantName}
            />
          ) : (
            <Text style={styles.fieldValue}>{restaurantData?.restaurantName || 'N/A'}</Text>
          )}

          <Text style={styles.fieldLabel}>Contact Person / Manager</Text>
          {isEditing ? (
            <TextInput
              style={styles.fieldInput}
              value={contactPerson}
              onChangeText={setContactPerson}
            />
          ) : (
            <Text style={styles.fieldValue}>{restaurantData?.contactPerson || restaurantData?.ownerName || 'N/A'}</Text>
          )}

          <Text style={styles.fieldLabel}>Registered Email</Text>
          <Text style={[styles.fieldValue, { color: COLORS.textSecondary }]}>
            {user?.email || 'N/A'} (Fixed login identifier)
          </Text>

          <Text style={styles.fieldLabel}>Contact Phone</Text>
          {isEditing ? (
            <TextInput
              style={styles.fieldInput}
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
            />
          ) : (
            <Text style={styles.fieldValue}>{restaurantData?.phone || 'N/A'}</Text>
          )}

          <Text style={styles.fieldLabel}>Operational Hours</Text>
          {isEditing ? (
            <TextInput
              style={styles.fieldInput}
              placeholder="e.g. 10:00 AM - 11:30 PM"
              value={operationalHours}
              onChangeText={setOperationalHours}
            />
          ) : (
            <Text style={styles.fieldValue}>{formatOperationalHours(restaurantData?.operationalHours)}</Text>
          )}
        </View>

        {/* Location & Pickup Address Card */}
        <View style={styles.card}>
          <Text style={styles.cardSectionTitle}>Surplus Food Pickup Location</Text>

          <Text style={styles.fieldLabel}>Street / Building Address</Text>
          {isEditing ? (
            <TextInput
              style={[styles.fieldInput, { height: 60, textAlignVertical: 'top' }]}
              value={pickupAddress}
              onChangeText={setPickupAddress}
              multiline
            />
          ) : (
            <Text style={styles.fieldValue}>{restaurantData?.pickupAddress || 'N/A'}</Text>
          )}

          <View style={styles.addressGrid}>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>City</Text>
              {isEditing ? (
                <TextInput style={styles.fieldInput} value={city} onChangeText={setCity} />
              ) : (
                <Text style={styles.fieldValue}>{restaurantData?.city || 'N/A'}</Text>
              )}
            </View>

            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={styles.fieldLabel}>State</Text>
              {isEditing ? (
                <TextInput style={styles.fieldInput} value={state} onChangeText={setState} />
              ) : (
                <Text style={styles.fieldValue}>{restaurantData?.state || 'N/A'}</Text>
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
                <Text style={styles.fieldValue}>{restaurantData?.postalCode || 'N/A'}</Text>
              )}
            </View>
          </View>
        </View>

        {/* Save button if editing */}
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
  profileHeroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    padding: 16,
    borderRadius: SIZES.radiusMd,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 16,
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
  heroRestaurantName: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.text,
  },
  fssaiRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 3,
  },
  fssaiText: {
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
  impactRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  impactCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.radiusMd,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  impactValue: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 6,
  },
  impactLabel: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 2,
    fontWeight: '600',
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.radiusMd,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 16,
  },
  cardSectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 12,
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
    marginBottom: 16,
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
