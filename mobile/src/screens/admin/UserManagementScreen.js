import React, { useState, useEffect, useCallback, useContext } from 'react';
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
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AuthContext } from '../../context/AuthContext';
import { COLORS, SIZES } from '../../constants/theme';
import adminApi from '../../services/adminApi';

const ROLE_FILTERS = [
  { id: 'all', label: 'All Roles' },
  { id: 'restaurant', label: 'Restaurants' },
  { id: 'ngo', label: 'NGOs' },
  { id: 'admin', label: 'Admins' },
];

export default function UserManagementScreen() {
  const { user: currentAdmin } = useContext(AuthContext);

  const [selectedRole, setSelectedRole] = useState('all');
  const [search, setSearch] = useState('');
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [togglingId, setTogglingId] = useState(null);

  const fetchUsers = useCallback(
    async (showLoading = true) => {
      if (showLoading) setIsLoading(true);
      try {
        const response = await adminApi.getUsers({
          role: selectedRole,
          search: search.trim(),
        });
        if (response.data && response.data.status === 'success') {
          setUsers(response.data.data.users || []);
        }
      } catch (error) {
        console.error('Fetch Users Error:', error);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [selectedRole, search]
  );

  useEffect(() => {
    fetchUsers(true);
  }, [fetchUsers]);

  const onRefresh = () => {
    setIsRefreshing(true);
    fetchUsers(false);
  };

  const handleToggleStatus = (targetUser) => {
    const isCurrentlyActive = targetUser.isActive;
    const newStatus = !isCurrentlyActive;
    const actionWord = newStatus ? 'Reactivate' : 'Deactivate';

    const doToggle = async () => {
      setTogglingId(targetUser._id);
      try {
        const response = await adminApi.toggleUserStatus(
          targetUser._id,
          newStatus,
          `Administrative ${actionWord.toLowerCase()} action`
        );
        if (response.data && response.data.status === 'success') {
          setUsers((prev) =>
            prev.map((u) => (u._id === targetUser._id ? { ...u, isActive: newStatus } : u))
          );
          const msg = `User account "${targetUser.name}" has been ${actionWord.toLowerCase()}d.`;
          if (Platform.OS === 'web') alert(msg);
          else Alert.alert('Account Updated', msg);
        }
      } catch (error) {
        console.error('Toggle Status Error:', error);
        const err = error.response?.data?.message || 'Operation failed.';
        if (Platform.OS === 'web') alert(err);
        else Alert.alert('Error', err);
      } finally {
        setTogglingId(null);
      }
    };

    if (Platform.OS === 'web') {
      if (
        window.confirm(
          `Are you sure you want to ${actionWord.toLowerCase()} account "${targetUser.name}" (${targetUser.email})?`
        )
      ) {
        doToggle();
      }
    } else {
      Alert.alert(
        `${actionWord} User Account`,
        `Are you sure you want to ${actionWord.toLowerCase()} "${targetUser.name}"? ${
          !newStatus ? 'They will not be able to log in or use the platform.' : ''
        }`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: actionWord,
            style: newStatus ? 'default' : 'destructive',
            onPress: doToggle,
          },
        ]
      );
    }
  };

  const renderUserCard = ({ item }) => {
    const isSelf = currentAdmin?._id === item._id;
    const roleColor =
      item.role === 'restaurant'
        ? COLORS.primary
        : item.role === 'ngo'
        ? COLORS.secondary
        : COLORS.text;

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={{ flex: 1 }}>
            <View style={styles.nameRow}>
              <Text style={styles.userName}>{item.name}</Text>
              {isSelf && (
                <View style={styles.selfBadge}>
                  <Text style={styles.selfBadgeText}>YOU</Text>
                </View>
              )}
            </View>
            <Text style={styles.userEmail}>{item.email}</Text>
          </View>

          <View style={[styles.roleBadge, { backgroundColor: roleColor + '15' }]}>
            <Text style={[styles.roleBadgeText, { color: roleColor }]}>
              {item.role.toUpperCase()}
            </Text>
          </View>
        </View>

        {/* Status Indicators */}
        <View style={styles.statusRow}>
          <View
            style={[
              styles.statusPill,
              { backgroundColor: item.isActive ? COLORS.successLight : COLORS.dangerLight },
            ]}
          >
            <View
              style={[
                styles.statusDot,
                { backgroundColor: item.isActive ? COLORS.success : COLORS.danger },
              ]}
            />
            <Text
              style={[
                styles.statusPillText,
                { color: item.isActive ? COLORS.success : COLORS.danger },
              ]}
            >
              {item.isActive ? 'ACTIVE' : 'SUSPENDED'}
            </Text>
          </View>

          <View style={styles.verifiedPill}>
            <MaterialCommunityIcons
              name={
                item.verificationStatus === 'approved'
                  ? 'check-circle'
                  : item.verificationStatus === 'rejected'
                  ? 'close-circle'
                  : 'clock-outline'
              }
              size={12}
              color={
                item.verificationStatus === 'approved'
                  ? COLORS.success
                  : item.verificationStatus === 'rejected'
                  ? COLORS.danger
                  : COLORS.warning
              }
            />
            <Text style={styles.verifiedPillText}>
              {item.verificationStatus.toUpperCase()}
            </Text>
          </View>

          <Text style={styles.phoneText}>📞 {item.phone || 'No phone'}</Text>
        </View>

        {/* Action Toggle Button */}
        {!isSelf && (
          <View style={styles.cardFooter}>
            <TouchableOpacity
              style={[
                styles.toggleBtn,
                {
                  backgroundColor: item.isActive ? COLORS.dangerLight : COLORS.successLight,
                },
              ]}
              onPress={() => handleToggleStatus(item)}
              disabled={togglingId === item._id}
            >
              {togglingId === item._id ? (
                <ActivityIndicator
                  size="small"
                  color={item.isActive ? COLORS.danger : COLORS.success}
                />
              ) : (
                <>
                  <MaterialCommunityIcons
                    name={item.isActive ? 'account-cancel' : 'account-check'}
                    size={16}
                    color={item.isActive ? COLORS.danger : COLORS.success}
                  />
                  <Text
                    style={[
                      styles.toggleBtnText,
                      { color: item.isActive ? COLORS.danger : COLORS.success },
                    ]}
                  >
                    {item.isActive ? 'Suspend User Access' : 'Reactivate User Account'}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>User Management</Text>
        <Text style={styles.headerSubtitle}>
          Govern multi-role user accounts and account security
        </Text>
      </View>

      {/* Search Bar */}
      <View style={styles.searchBar}>
        <MaterialCommunityIcons name="magnify" size={20} color={COLORS.textSecondary} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search users by name, email, phone..."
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

      {/* Role Filter Chips */}
      <View style={styles.roleChipsRow}>
        {ROLE_FILTERS.map((r) => {
          const isSelected = selectedRole === r.id;
          return (
            <TouchableOpacity
              key={r.id}
              style={[styles.roleChip, isSelected && styles.roleChipActive]}
              onPress={() => setSelectedRole(r.id)}
            >
              <Text style={[styles.roleChipText, isSelected && styles.roleChipTextActive]}>
                {r.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Users List */}
      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading user directory...</Text>
        </View>
      ) : users.length === 0 ? (
        <View style={styles.emptyContainer}>
          <MaterialCommunityIcons name="account-search-outline" size={48} color={COLORS.textSecondary} />
          <Text style={styles.emptyTitle}>No users found</Text>
          <Text style={styles.emptySubtitle}>No users matched your role filter or search term.</Text>
        </View>
      ) : (
        <FlatList
          data={users}
          keyExtractor={(item) => item._id}
          renderItem={renderUserCard}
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
  roleChipsRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    paddingHorizontal: 16,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 8,
  },
  roleChip: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: SIZES.radiusSm,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  roleChipActive: {
    backgroundColor: COLORS.text,
    borderColor: COLORS.text,
  },
  roleChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  roleChipTextActive: {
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
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.radiusMd,
    padding: 14,
    marginBottom: 12,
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
    marginBottom: 8,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  userName: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
  },
  selfBadge: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: SIZES.radiusFull,
  },
  selfBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  userEmail: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  roleBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: SIZES.radiusFull,
  },
  roleBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginVertical: 4,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: SIZES.radiusFull,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusPillText: {
    fontSize: 10,
    fontWeight: '800',
  },
  verifiedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.background,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: SIZES.radiusFull,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  verifiedPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  phoneText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginLeft: 'auto',
  },
  cardFooter: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  toggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: SIZES.radiusSm,
  },
  toggleBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
