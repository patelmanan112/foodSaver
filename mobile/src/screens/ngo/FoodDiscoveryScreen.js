import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  Platform,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import * as Location from 'expo-location';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, SIZES } from '../../constants/theme';
import ngoApi from '../../services/ngoApi';
import ScreenLayout from '../../components/layout/ScreenLayout';
import FoodCard from '../../components/food/FoodCard';
import { hapticSuccess, hapticImpact } from '../../utils/haptics';

const DIETARY_FILTERS = [
  { id: 'all', label: 'All Foods' },
  { id: 'veg', label: 'Vegetarian' },
  { id: 'non_veg', label: 'Non-Veg' },
  { id: 'vegan', label: 'Vegan' },
];

const STORAGE_FILTERS = [
  { id: 'all', label: 'All Storage' },
  { id: 'room_temp', label: 'Room Temp' },
  { id: 'refrigerated', label: 'Cold 4°C' },
  { id: 'hot_box', label: 'Hot Box 60°C' },
];

export default function FoodDiscoveryScreen({ navigation }) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedStorage, setSelectedStorage] = useState('all');

  const [listings, setListings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [totalCount, setTotalCount] = useState(0);

  // GPS Location Filter State
  const [userCoords, setUserCoords] = useState(null);
  const [isNearMeActive, setIsNearMeActive] = useState(false);
  const [isLocating, setIsLocating] = useState(false);

  const handleToggleNearMe = async () => {
    if (isNearMeActive) {
      setIsNearMeActive(false);
      setUserCoords(null);
      hapticImpact('light');
      return;
    }

    try {
      hapticImpact('light');
      setIsLocating(true);
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        const msg = 'Location permission is required to sort surplus donations by distance.';
        if (Platform.OS === 'web') alert(msg);
        else Alert.alert('Permission Denied', msg);
        setIsLocating(false);
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      setUserCoords({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });
      setIsNearMeActive(true);
      hapticSuccess();
    } catch (err) {
      console.warn('GPS discovery error:', err);
    } finally {
      setIsLocating(false);
    }
  };

  const fetchAvailableFood = useCallback(
    async (showLoading = true) => {
      if (showLoading) setIsLoading(true);
      try {
        const queryParams = {
          search: search.trim(),
          category: selectedCategory,
          storageCondition: selectedStorage,
        };

        if (isNearMeActive && userCoords) {
          queryParams.latitude = userCoords.latitude;
          queryParams.longitude = userCoords.longitude;
          queryParams.radiusKm = 30;
        }

        const response = await ngoApi.getAvailableFood(queryParams);

        if (response.data && response.data.status === 'success') {
          setListings(response.data.data.listings || []);
          setTotalCount(response.data.totalCount || 0);
        }
      } catch (error) {
        console.error('Fetch Available Food Error:', error);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [search, selectedCategory, selectedStorage, isNearMeActive, userCoords]
  );

  useFocusEffect(
    useCallback(() => {
      fetchAvailableFood(false);
    }, [fetchAvailableFood])
  );

  const onRefresh = () => {
    setIsRefreshing(true);
    fetchAvailableFood(false);
  };

  return (
    <ScreenLayout
      title="Discover Surplus Food"
      subtitle={`${totalCount} available donation${totalCount === 1 ? '' : 's'}`}
      scrollable={false}
      rightActions={
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <TouchableOpacity
            style={[styles.nearMeBtn, isNearMeActive && styles.nearMeBtnActive]}
            onPress={handleToggleNearMe}
            disabled={isLocating}
            activeOpacity={0.8}
          >
            {isLocating ? (
              <ActivityIndicator size="small" color={isNearMeActive ? '#FFF' : COLORS.primary} />
            ) : (
              <>
                <MaterialCommunityIcons
                  name={isNearMeActive ? 'crosshairs-gps' : 'crosshairs'}
                  size={15}
                  color={isNearMeActive ? '#FFF' : COLORS.primary}
                />
                <Text style={[styles.nearMeBtnText, isNearMeActive && styles.nearMeBtnTextActive]}>
                  {isNearMeActive ? 'Near Me' : 'Near Me'}
                </Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.mapToggleBtn}
            onPress={() => navigation.navigate('FoodMap')}
            activeOpacity={0.8}
          >
            <MaterialCommunityIcons name="map-marker-radius" size={15} color="#FFFFFF" />
            <Text style={styles.mapToggleBtnText}>Map</Text>
          </TouchableOpacity>
        </View>
      }
    >
      {/* Search Bar */}
      <View style={styles.searchBarContainer}>
        <MaterialCommunityIcons name="magnify" size={20} color={COLORS.textSecondary} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by food name, rice, bread, meals..."
          placeholderTextColor={COLORS.textSecondary}
          value={search}
          onChangeText={setSearch}
          onSubmitEditing={() => fetchAvailableFood(true)}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')}>
            <MaterialCommunityIcons name="close-circle" size={18} color={COLORS.textSecondary} />
          </TouchableOpacity>
        )}
      </View>

      {/* Filter Horizontal Scroll */}
      <View style={styles.filtersScrollContainer}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={DIETARY_FILTERS}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => {
            const isSelected = selectedCategory === item.id;
            return (
              <TouchableOpacity
                style={[styles.filterChip, isSelected && styles.filterChipActive]}
                onPress={() => setSelectedCategory(item.id)}
              >
                <Text style={[styles.filterChipText, isSelected && styles.filterChipTextActive]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          }}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
        />
      </View>

      {/* Storage Filter Scroll */}
      <View style={styles.storageFilterContainer}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={STORAGE_FILTERS}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => {
            const isSelected = selectedStorage === item.id;
            return (
              <TouchableOpacity
                style={[styles.storageChip, isSelected && styles.storageChipActive]}
                onPress={() => setSelectedStorage(item.id)}
              >
                <Text style={[styles.storageChipText, isSelected && styles.storageChipTextActive]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          }}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
        />
      </View>

      {/* Feed List */}
      {isLoading ? (
        <View style={styles.loaderCenter}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loaderText}>Scanning area for fresh surplus food...</Text>
        </View>
      ) : (
        <FlatList
          data={listings}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshing={isRefreshing}
          onRefresh={onRefresh}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <MaterialCommunityIcons name="food-off" size={48} color={COLORS.textSecondary} />
              <Text style={styles.emptyTitle}>No surplus food available</Text>
              <Text style={styles.emptySubtitle}>
                No listings matched your criteria. Try adjusting dietary filters or check back shortly.
              </Text>
              {(selectedCategory !== 'all' || selectedStorage !== 'all' || search.length > 0) && (
                <TouchableOpacity
                  style={styles.resetFiltersBtn}
                  onPress={() => {
                    setSelectedCategory('all');
                    setSelectedStorage('all');
                    setSearch('');
                  }}
                >
                  <Text style={styles.resetFiltersBtnText}>Reset All Filters</Text>
                </TouchableOpacity>
              )}
            </View>
          }
          renderItem={({ item }) => (
            <FoodCard
              item={item}
              showRestaurant={true}
              onPress={() => navigation.navigate('FoodDetail', { listingId: item._id })}
              actionButton={
                <TouchableOpacity
                  style={styles.claimNowBtn}
                  onPress={() => navigation.navigate('FoodDetail', { listingId: item._id })}
                  activeOpacity={0.85}
                >
                  <Text style={styles.claimNowBtnText}>View Details & Claim</Text>
                  <MaterialCommunityIcons name="arrow-right" size={14} color="#FFFFFF" />
                </TouchableOpacity>
              }
            />
          )}
        />
      )}
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  mapToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: SIZES.radiusFull,
  },
  mapToggleBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  searchBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    marginHorizontal: 16,
    marginTop: 10,
    marginBottom: 8,
    paddingHorizontal: 12,
    borderRadius: SIZES.radiusSm,
    borderWidth: 1,
    borderColor: COLORS.border,
    height: 42,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 13,
    color: COLORS.text,
  },
  filtersScrollContainer: {
    backgroundColor: COLORS.surface,
    paddingVertical: 4,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: SIZES.radiusFull,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  filterChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  storageFilterContainer: {
    backgroundColor: COLORS.surface,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  storageChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: SIZES.radiusSm,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  storageChipActive: {
    backgroundColor: COLORS.secondary,
    borderColor: COLORS.secondary,
  },
  storageChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  storageChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  listContent: {
    padding: 16,
    paddingBottom: 40,
  },
  loaderCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
  },
  loaderText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 10,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 20,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 12,
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 16,
  },
  resetFiltersBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: SIZES.radiusFull,
    backgroundColor: COLORS.primaryLight,
  },
  resetFiltersBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  claimNowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primary,
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: SIZES.radiusSm,
  },
  claimNowBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  nearMeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.surface,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: SIZES.radiusSm,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  nearMeBtnActive: {
    backgroundColor: COLORS.primary,
  },
  nearMeBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  nearMeBtnTextActive: {
    color: '#FFFFFF',
  },
});
