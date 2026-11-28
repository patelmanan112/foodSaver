import React, { useState, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AuthContext } from '../../context/AuthContext';
import { COLORS, SIZES } from '../../constants/theme';

export default function RegisterScreen({ route, navigation }) {
  const initialRole = route.params?.role || 'restaurant';
  const isRestaurant = initialRole === 'restaurant';

  const { register } = useContext(AuthContext);

  // Common User Account State
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Role Specific State
  const [orgName, setOrgName] = useState('');
  const [licenseOrRegNum, setLicenseOrRegNum] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Bengaluru');
  const [stateName, setStateName] = useState('Karnataka');
  const [postalCode, setPostalCode] = useState('560001');

  // NGO Specific Optional
  const [certUrl, setCertUrl] = useState('https://cloudinary.com/sample-cert.pdf');
  const [has80G, setHas80G] = useState(false);
  const [tax80GNum, setTax80GNum] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleRegister = async () => {
    setErrorMessage('');

    // 1. Base validation
    if (!name.trim() || !email.trim() || !phone.trim() || !password) {
      setErrorMessage('Please fill in all account credentials.');
      return;
    }

    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters long.');
      return;
    }

    if (!orgName.trim() || !licenseOrRegNum.trim() || !address.trim()) {
      setErrorMessage(
        isRestaurant
          ? 'Please enter restaurant name, FSSAI license number, and pickup address.'
          : 'Please enter NGO name, registration number, and office address.'
      );
      return;
    }

    if (isRestaurant && licenseOrRegNum.trim().length !== 14) {
      setErrorMessage('FSSAI license number must be exactly 14 digits.');
      return;
    }

    // 2. Prepare payload matching backend authController
    const payload = {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      password,
      role: initialRole,
      city: city.trim(),
      state: stateName.trim(),
      postalCode: postalCode.trim(),
    };

    if (isRestaurant) {
      payload.restaurantName = orgName.trim();
      payload.FSSAILicenseNumber = licenseOrRegNum.trim();
      payload.pickupAddress = address.trim();
      payload.ownerName = name.trim();
      payload.contactPerson = name.trim();
    } else {
      payload.organizationName = orgName.trim();
      payload.registrationNumber = licenseOrRegNum.trim();
      payload.registrationCertificateURL = certUrl.trim() || 'https://cloudinary.com/sample-cert.pdf';
      payload.officeAddress = address.trim();
      payload.contactPerson = name.trim();
      payload.taxExemption80G = has80G;
      payload.taxExemption80GNumber = tax80GNum.trim();
    }

    setIsLoading(true);
    const result = await register(payload);
    setIsLoading(false);

    if (!result.success) {
      setErrorMessage(result.message);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        {/* Top Header */}
        <View style={styles.topBar}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <MaterialCommunityIcons name="arrow-left" size={24} color={COLORS.text} />
          </TouchableOpacity>
          <Text style={styles.topBarTitle}>
            Register as {isRestaurant ? 'Restaurant' : 'NGO'}
          </Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header Badge */}
          <View style={styles.headerBlock}>
            <View
              style={[
                styles.roleBadge,
                { backgroundColor: isRestaurant ? COLORS.primaryLight : COLORS.secondaryLight },
              ]}
            >
              <MaterialCommunityIcons
                name={isRestaurant ? 'silverware-fork-knife' : 'hand-heart'}
                size={22}
                color={isRestaurant ? COLORS.primaryDark : '#E65100'}
              />
              <Text
                style={[
                  styles.roleBadgeText,
                  { color: isRestaurant ? COLORS.primaryDark : '#E65100' },
                ]}
              >
                {isRestaurant ? 'Commercial Food Donor Account' : 'Verified Food Charity Account'}
              </Text>
            </View>
            <Text style={styles.title}>Create Your Account</Text>
            <Text style={styles.subtitle}>
              {isRestaurant
                ? 'Join local food donors eliminating edible waste and feeding communities.'
                : 'Join certified NGOs distributing fresh meals to underserved communities.'}
            </Text>
          </View>

          {/* Error Banner */}
          {errorMessage ? (
            <View style={styles.errorBox}>
              <MaterialCommunityIcons name="alert-circle" size={20} color={COLORS.danger} />
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          ) : null}

          {/* Section 1: Contact Representative Credentials */}
          <View style={styles.sectionCard}>
            <Text style={styles.sectionHeading}>1. Authorized Contact Person</Text>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Full Name / Contact Person</Text>
              <TextInput
                style={styles.textInput}
                placeholder="e.g. Vikram Mehta"
                placeholderTextColor="#9EAFA2"
                value={name}
                onChangeText={setName}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Email Address</Text>
              <TextInput
                style={styles.textInput}
                placeholder="e.g. contact@domain.com"
                placeholderTextColor="#9EAFA2"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Phone Number</Text>
              <TextInput
                style={styles.textInput}
                placeholder="e.g. +91 98765 43210"
                placeholderTextColor="#9EAFA2"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Password</Text>
              <View style={styles.passwordWrapper}>
                <TextInput
                  style={[styles.textInput, { flex: 1, borderWidth: 0, height: '100%' }]}
                  placeholder="At least 6 characters"
                  placeholderTextColor="#9EAFA2"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                />
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <MaterialCommunityIcons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color={COLORS.textSecondary}
                  />
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* Section 2: Organization & Verification Details */}
          <View style={styles.sectionCard}>
            <Text style={styles.sectionHeading}>
              2. {isRestaurant ? 'Restaurant Details' : 'NGO Verification Details'}
            </Text>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>
                {isRestaurant ? 'Restaurant / Entity Name' : 'Organization Name'}
              </Text>
              <TextInput
                style={styles.textInput}
                placeholder={isRestaurant ? 'e.g. Green Leaf Kitchen' : 'e.g. Sunshine Care Trust'}
                placeholderTextColor="#9EAFA2"
                value={orgName}
                onChangeText={setOrgName}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>
                {isRestaurant ? 'FSSAI License Number (14 Digits)' : 'Registration Number (Trust/Society)'}
              </Text>
              <TextInput
                style={styles.textInput}
                placeholder={isRestaurant ? 'e.g. 11223344556677' : 'e.g. NGO-KAR-2026-1234'}
                placeholderTextColor="#9EAFA2"
                value={licenseOrRegNum}
                onChangeText={setLicenseOrRegNum}
                keyboardType={isRestaurant ? 'numeric' : 'default'}
                maxLength={isRestaurant ? 14 : 50}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>
                {isRestaurant ? 'Food Pickup Address' : 'Registered Office Address'}
              </Text>
              <TextInput
                style={[styles.textInput, { height: 72, textAlignVertical: 'top', paddingTop: 10 }]}
                placeholder="Full street address for pickup/inspection"
                placeholderTextColor="#9EAFA2"
                value={address}
                onChangeText={setAddress}
                multiline
              />
            </View>

            {/* City / State / Postal Code Row */}
            <View style={styles.rowInputs}>
              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={styles.label}>City</Text>
                <TextInput
                  style={styles.textInput}
                  value={city}
                  onChangeText={setCity}
                />
              </View>
              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={styles.label}>State</Text>
                <TextInput
                  style={styles.textInput}
                  value={stateName}
                  onChangeText={setStateName}
                />
              </View>
              <View style={[styles.inputGroup, { flex: 0.9 }]}>
                <Text style={styles.label}>PIN Code</Text>
                <TextInput
                  style={styles.textInput}
                  value={postalCode}
                  onChangeText={setPostalCode}
                  keyboardType="numeric"
                />
              </View>
            </View>

            {/* NGO Certificate URL & 80G */}
            {!isRestaurant && (
              <>
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Registration Certificate URL (PDF/Image)</Text>
                  <TextInput
                    style={styles.textInput}
                    placeholder="https://cloudinary.com/your-cert.pdf"
                    placeholderTextColor="#9EAFA2"
                    value={certUrl}
                    onChangeText={setCertUrl}
                    autoCapitalize="none"
                  />
                </View>

                <View style={styles.switchRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.switchLabel}>80G Tax Exemption Certificate</Text>
                    <Text style={styles.switchSub}>Does your NGO offer 80G donor receipts?</Text>
                  </View>
                  <Switch
                    value={has80G}
                    onValueChange={setHas80G}
                    trackColor={{ false: '#E0EBE1', true: COLORS.primaryLight }}
                    thumbColor={has80G ? COLORS.primary : '#FFFFFF'}
                  />
                </View>

                {has80G && (
                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>80G Certificate Number</Text>
                    <TextInput
                      style={styles.textInput}
                      placeholder="e.g. 80G/BLR/2026/8877"
                      placeholderTextColor="#9EAFA2"
                      value={tax80GNum}
                      onChangeText={setTax80GNum}
                    />
                  </View>
                )}
              </>
            )}
          </View>

          {/* Submit Registration Button */}
          <TouchableOpacity
            style={[styles.submitButton, isLoading && styles.buttonDisabled]}
            onPress={handleRegister}
            disabled={isLoading}
            activeOpacity={0.88}
          >
            {isLoading ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <>
                <Text style={styles.submitButtonText}>
                  Complete {isRestaurant ? 'Restaurant' : 'NGO'} Registration
                </Text>
                <MaterialCommunityIcons name="check-circle" size={20} color="#FFFFFF" />
              </>
            )}
          </TouchableOpacity>

          {/* Footer to Login */}
          <View style={styles.footerRow}>
            <Text style={styles.footerText}>Already registered? </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Login')}>
              <Text style={styles.footerLink}>Sign In</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  topBarTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 40,
  },
  headerBlock: {
    marginBottom: 20,
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: SIZES.radiusFull,
    gap: 6,
    marginBottom: 10,
  },
  roleBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.dangerLight,
    padding: 12,
    borderRadius: SIZES.radiusSm,
    borderWidth: 1,
    borderColor: '#FFCDD2',
    gap: 8,
    marginBottom: 16,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.danger,
    lineHeight: 18,
  },
  sectionCard: {
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.radiusMd,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 18,
    gap: 14,
  },
  sectionHeading: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingBottom: 8,
    marginBottom: 4,
  },
  inputGroup: {
    gap: 6,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  textInput: {
    backgroundColor: COLORS.background,
    borderRadius: SIZES.radiusSm,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    height: 48,
    fontSize: 14,
    color: COLORS.text,
  },
  passwordWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: SIZES.radiusSm,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingRight: 12,
    height: 48,
  },
  rowInputs: {
    flexDirection: 'row',
    gap: 8,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  switchLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  switchSub: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  submitButton: {
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: SIZES.radiusMd,
    gap: 8,
    marginTop: 6,
    marginBottom: 20,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 3,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  footerLink: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.primary,
  },
});
