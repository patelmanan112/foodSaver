import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  StatusBar,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, SIZES } from '../../constants/theme';
import adminApi from '../../services/adminApi';

export default function ActivityLogsScreen() {
  const [logs, setLogs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchLogs = useCallback(async (showLoading = true) => {
    if (showLoading) setIsLoading(true);
    try {
      const response = await adminApi.getActivityLogs({ limit: 50 });
      if (response.data && response.data.status === 'success') {
        setLogs(response.data.data.logs || []);
      }
    } catch (error) {
      console.error('Fetch Activity Logs Error:', error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchLogs(true);
  }, [fetchLogs]);

  const onRefresh = () => {
    setIsRefreshing(true);
    fetchLogs(false);
  };

  const getActionTheme = (action) => {
    if (action.includes('approve')) {
      return { color: COLORS.success, bg: COLORS.successLight, icon: 'check-decagram' };
    }
    if (action.includes('reject')) {
      return { color: COLORS.danger, bg: COLORS.dangerLight, icon: 'close-circle' };
    }
    if (action.includes('deactivate')) {
      return { color: COLORS.danger, bg: COLORS.dangerLight, icon: 'account-cancel' };
    }
    if (action.includes('activate')) {
      return { color: COLORS.primary, bg: COLORS.primaryLight, icon: 'account-check' };
    }
    return { color: COLORS.secondary, bg: COLORS.secondaryLight, icon: 'shield-alert' };
  };

  const renderLogItem = ({ item }) => {
    const theme = getActionTheme(item.action);
    const date = new Date(item.createdAt);

    return (
      <View style={styles.logCard}>
        <View style={[styles.iconCircle, { backgroundColor: theme.bg }]}>
          <MaterialCommunityIcons name={theme.icon} size={20} color={theme.color} />
        </View>

        <View style={styles.detailsWrap}>
          <View style={styles.headerRow}>
            <View style={[styles.actionTag, { backgroundColor: theme.bg }]}>
              <Text style={[styles.actionTagText, { color: theme.color }]}>
                {item.action.replace('_', ' ').toUpperCase()}
              </Text>
            </View>
            <Text style={styles.dateText}>
              {date.toLocaleDateString([], { month: 'short', day: 'numeric' })} •{' '}
              {date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </Text>
          </View>

          <Text style={styles.targetName}>Target: {item.targetName}</Text>

          {item.reason ? (
            <Text style={styles.reasonText}>Reason: "{item.reason}"</Text>
          ) : null}

          <Text style={styles.adminMeta}>
            Executed by Administrator: <Text style={{ fontWeight: '700' }}>{item.adminName}</Text>
          </Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Moderation Audit Trail</Text>
        <Text style={styles.headerSubtitle}>
          Immutable record of verification decisions and governance actions
        </Text>
      </View>

      {/* Logs List */}
      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading audit logs...</Text>
        </View>
      ) : logs.length === 0 ? (
        <View style={styles.emptyContainer}>
          <MaterialCommunityIcons name="history" size={48} color={COLORS.textSecondary} />
          <Text style={styles.emptyTitle}>No moderation logs yet</Text>
          <Text style={styles.emptySubtitle}>
            When administrators approve, reject, or modify accounts, entries will appear here.
          </Text>
        </View>
      ) : (
        <FlatList
          data={logs}
          keyExtractor={(item) => item._id}
          renderItem={renderLogItem}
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
  logCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.surface,
    padding: 14,
    borderRadius: SIZES.radiusMd,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 10,
    shadowColor: COLORS.cardShadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 1,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailsWrap: {
    flex: 1,
    marginLeft: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  actionTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: SIZES.radiusSm,
  },
  actionTagText: {
    fontSize: 9,
    fontWeight: '800',
  },
  dateText: {
    fontSize: 10,
    color: COLORS.textSecondary,
  },
  targetName: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 2,
  },
  reasonText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
    marginTop: 3,
  },
  adminMeta: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
});
