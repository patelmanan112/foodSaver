import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  Image,
  Linking,
  Platform,
  Alert,
} from 'react-native';
import * as Location from 'expo-location';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, SIZES } from '../../constants/theme';
import ScreenLayout from '../../components/layout/ScreenLayout';
import ngoApi from '../../services/ngoApi';
import { hapticSuccess, hapticImpact } from '../../utils/haptics';

const RADIUS_OPTIONS = [5, 10, 25, 50];
const CATEGORY_OPTIONS = [
  { id: 'all', label: 'All Foods' },
  { id: 'veg', label: 'Veg' },
  { id: 'non_veg', label: 'Non-Veg' },
  { id: 'vegan', label: 'Vegan' },
];

export default function FoodMapScreen({ navigation }) {
  const [selectedRadius, setSelectedRadius] = useState(25);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [pins, setPins] = useState([]);
  const [selectedPin, setSelectedPin] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [zoomLevel, setZoomLevel] = useState(1);

  // Live Location & Coordinates
  const [coords, setCoords] = useState({ latitude: 28.6139, longitude: 77.2090 });
  const [locationName, setLocationName] = useState('New Delhi');
  const [isUsingGps, setIsUsingGps] = useState(false);
  const [isLocating, setIsLocating] = useState(false);

  const handleLocateMe = async () => {
    try {
      hapticImpact('light');
      setIsLocating(true);
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        const msg = 'Location permission is required to detect surplus food near your real position.';
        if (Platform.OS === 'web') alert(msg);
        else Alert.alert('Location Permission Required', msg);
        setIsLocating(false);
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const userLat = location.coords.latitude;
      const userLng = location.coords.longitude;
      setCoords({ latitude: userLat, longitude: userLng });
      setIsUsingGps(true);

      try {
        const reverse = await Location.reverseGeocodeAsync({
          latitude: userLat,
          longitude: userLng,
        });
        if (reverse && reverse.length > 0) {
          const place = reverse[0];
          setLocationName(place.city || place.subregion || place.name || 'My Location');
        } else {
          setLocationName('GPS Location');
        }
      } catch (e) {
        setLocationName('GPS Location');
      }

      hapticSuccess();
    } catch (error) {
      console.warn('GPS location error:', error);
    } finally {
      setIsLocating(false);
    }
  };

  const fetchPins = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await ngoApi.getMapPins({
        latitude: coords.latitude,
        longitude: coords.longitude,
        radiusKm: selectedRadius,
        category: selectedCategory,
      });

      if (response.data && response.data.status === 'success') {
        const fetchedPins = response.data.data.pins || [];
        setPins(fetchedPins);
        if (fetchedPins.length > 0) {
          setSelectedPin(fetchedPins[0]);
        } else {
          setSelectedPin(null);
        }
      }
    } catch (error) {
      console.error('Fetch Map Pins Error:', error);
    } finally {
      setIsLoading(false);
    }
  }, [selectedRadius, selectedCategory, coords]);

  useEffect(() => {
    fetchPins();
  }, [fetchPins]);

  const openDirections = (pin) => {
    if (!pin || !pin.coordinates) return;
    const [lng, lat] = pin.coordinates;
    const url = Platform.select({
      ios: `maps:0,0?q=${lat},${lng}`,
      android: `geo:0,0?q=${lat},${lng}`,
      default: `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`,
    });
    Linking.openURL(url).catch((err) => {
      console.warn('Could not open map url:', err);
      Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`);
    });
  };

  const rightActions = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <TouchableOpacity
        style={[styles.gpsActionBtn, isUsingGps && styles.gpsActionBtnActive]}
        onPress={handleLocateMe}
        disabled={isLocating}
        activeOpacity={0.8}
      >
        {isLocating ? (
          <ActivityIndicator size="small" color={isUsingGps ? '#FFF' : COLORS.primary} />
        ) : (
          <>
            <MaterialCommunityIcons
              name={isUsingGps ? 'crosshairs-gps' : 'crosshairs'}
              size={16}
              color={isUsingGps ? '#FFF' : COLORS.primary}
            />
            <Text style={[styles.gpsActionText, isUsingGps && styles.gpsActionTextActive]}>
              {isUsingGps ? 'GPS' : 'Locate'}
            </Text>
          </>
        )}
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.switchFeedBtn}
        onPress={() => navigation.navigate('DiscoveryFeed')}
        activeOpacity={0.8}
      >
        <MaterialCommunityIcons name="view-list" size={18} color={COLORS.primary} />
        <Text style={styles.switchFeedBtnText}>List</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <ScreenLayout
      title="Surplus Food Map"
      subtitle={`${pins.length} donation${pins.length === 1 ? '' : 's'} within ${selectedRadius} km • ${locationName}`}
      onBack={() => navigation.goBack()}
      rightActions={rightActions}
      scrollable={false}
      style={{ flex: 1 }}
      contentContainerStyle={{ flex: 1 }}
    >
      {/* Filter Ribbon: Radius & Categories */}
      <View style={styles.filterRibbon}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScroll}
        >
          {/* Radius selector buttons */}
          <View style={styles.filterGroup}>
            <MaterialCommunityIcons name="radius-outline" size={16} color={COLORS.textSecondary} style={{ marginRight: 4 }} />
            {RADIUS_OPTIONS.map((r) => (
              <TouchableOpacity
                key={r}
                style={[styles.radiusPill, selectedRadius === r && styles.radiusPillActive]}
                onPress={() => setSelectedRadius(r)}
              >
                <Text
                  style={[
                    styles.radiusPillText,
                    selectedRadius === r && styles.radiusPillTextActive,
                  ]}
                >
                  {r}km
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.filterDivider} />

          {/* Category Chips */}
          <View style={styles.filterGroup}>
            {CATEGORY_OPTIONS.map((cat) => (
              <TouchableOpacity
                key={cat.id}
                style={[
                  styles.categoryPill,
                  selectedCategory === cat.id && styles.categoryPillActive,
                ]}
                onPress={() => setSelectedCategory(cat.id)}
              >
                <Text
                  style={[
                    styles.categoryPillText,
                    selectedCategory === cat.id && styles.categoryPillTextActive,
                  ]}
                >
                  {cat.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </View>

      {/* Main Interactive Map Canvas */}
      <View style={styles.mapCanvasContainer}>
        {isLoading ? (
          <View style={styles.loaderCenter}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.loaderText}>Scanning area for fresh donations...</Text>
          </View>
        ) : (
          <View style={styles.visualMapArea}>
            {/* Background Map Grid & Visual Concentric Radius Rings */}
            <View style={styles.mapGridLayer}>
              <View style={[styles.radiusCircle, { width: 320 * zoomLevel, height: 320 * zoomLevel }]} />
              <View style={[styles.radiusCircle, { width: 210 * zoomLevel, height: 210 * zoomLevel }]} />
              <View style={[styles.radiusCircle, { width: 100 * zoomLevel, height: 100 * zoomLevel }]} />

              {/* Center User Pin */}
              <View style={styles.userLocationMarker}>
                <View style={styles.userLocationPulse} />
                <View style={styles.userLocationDot} />
                <Text style={styles.userLocationLabel}>You (NGO Hub)</Text>
              </View>

              {/* Donation Pins Scatter Display */}
              {pins.map((pin, index) => {
                const isSelected = selectedPin?._id === pin._id;
                const angle = (index * (360 / Math.max(pins.length, 1)) * Math.PI) / 180;
                const distanceFactor = Math.min((pin.distanceKm || 3) / selectedRadius, 0.9);
                const radiusPx = 110 * distanceFactor * zoomLevel;
                const offsetX = Math.cos(angle) * radiusPx;
                const offsetY = Math.sin(angle) * radiusPx;

                const isVeg = pin.foodCategory === 'veg' || pin.foodCategory === 'vegan';

                return (
                  <TouchableOpacity
                    key={pin._id}
                    style={[
                      styles.pinMarkerWrap,
                      {
                        transform: [{ translateX: offsetX }, { translateY: offsetY }],
                      },
                      isSelected && styles.pinMarkerWrapSelected,
                    ]}
                    onPress={() => setSelectedPin(pin)}
                    activeOpacity={0.8}
                  >
                    <View
                      style={[
                        styles.pinBadge,
                        isVeg ? styles.pinVeg : styles.pinNonVeg,
                        pin.isUrgent && styles.pinUrgent,
                        isSelected && styles.pinBadgeActive,
                      ]}
                    >
                      <MaterialCommunityIcons
                        name={
                          pin.isUrgent
                            ? 'clock-alert'
                            : isVeg
                            ? 'leaf'
                            : 'food-drumstick'
                        }
                        size={14}
                        color={COLORS.surface}
                      />
                      <Text style={styles.pinQtyText}>{pin.quantity}</Text>
                    </View>
                    <View style={styles.pinTail} />
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Map Floating Tools (Zoom & Refresh) */}
            <View style={styles.mapToolsCol}>
              <TouchableOpacity
                style={styles.mapToolBtn}
                onPress={() => setZoomLevel((z) => Math.min(z + 0.25, 2.0))}
              >
                <MaterialCommunityIcons name="plus" size={20} color={COLORS.text} />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.mapToolBtn}
                onPress={() => setZoomLevel((z) => Math.max(z - 0.25, 0.75))}
              >
                <MaterialCommunityIcons name="minus" size={20} color={COLORS.text} />
              </TouchableOpacity>
              <TouchableOpacity style={styles.mapToolBtn} onPress={fetchPins}>
                <MaterialCommunityIcons name="refresh" size={18} color={COLORS.primary} />
              </TouchableOpacity>
            </View>

            {/* Map Legend Overlay */}
            <View style={styles.mapLegend}>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: COLORS.success }]} />
                <Text style={styles.legendText}>Veg</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: COLORS.danger }]} />
                <Text style={styles.legendText}>Non-Veg</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: COLORS.warning }]} />
                <Text style={styles.legendText}>Urgent (&lt;2h)</Text>
              </View>
            </View>
          </View>
        )}

        {/* Selected Donation Floating Preview Card */}
        {selectedPin && (
          <View style={styles.previewCard}>
            <View style={styles.previewCardTop}>
              <View style={styles.previewImgWrap}>
                {selectedPin.imageURL ? (
                  <Image source={{ uri: selectedPin.imageURL }} style={styles.previewImg} />
                ) : (
                  <View style={styles.previewPlaceholder}>
                    <MaterialCommunityIcons
                      name="silverware-fork-knife"
                      size={24}
                      color={COLORS.textSecondary}
                    />
                  </View>
                )}
                <View
                  style={[
                    styles.previewDietDot,
                    {
                      backgroundColor:
                        selectedPin.foodCategory === 'veg' || selectedPin.foodCategory === 'vegan'
                          ? COLORS.success
                          : COLORS.danger,
                    },
                  ]}
                />
              </View>

              <View style={styles.previewDetails}>
                <View style={styles.previewHeaderRow}>
                  <Text style={styles.previewFoodTitle} numberOfLines={1}>
                    {selectedPin.foodName}
                  </Text>
                  {selectedPin.distanceKm !== null && (
                    <View style={styles.distanceBadge}>
                      <MaterialCommunityIcons name="navigation-variant" size={11} color={COLORS.primary} />
                      <Text style={styles.distanceText}>{selectedPin.distanceKm} km</Text>
                    </View>
                  )}
                </View>

                <Text style={styles.previewRestName} numberOfLines={1}>
                  <MaterialCommunityIcons name="storefront-outline" size={13} color={COLORS.primary} />{' '}
                  {selectedPin.restaurant?.restaurantName || 'Verified Restaurant'}
                </Text>

                <Text style={styles.previewAddress} numberOfLines={1}>
                  {selectedPin.restaurant?.pickupAddress || 'Address on file'}
                </Text>

                <View style={styles.previewPillsRow}>
                  <View style={styles.previewPill}>
                    <Text style={styles.previewPillText}>
                      {selectedPin.quantity} {selectedPin.quantityUnit}
                    </Text>
                  </View>
                  {selectedPin.isUrgent ? (
                    <View style={[styles.previewPill, { backgroundColor: '#FFF3E0' }]}>
                      <MaterialCommunityIcons name="clock-alert" size={11} color={COLORS.warning} />
                      <Text style={[styles.previewPillText, { color: COLORS.warning, fontWeight: '700' }]}>
                        Expiring in {selectedPin.urgencyMinutes}m
                      </Text>
                    </View>
                  ) : (
                    <View style={styles.previewPill}>
                      <MaterialCommunityIcons name="shield-check" size={11} color={COLORS.success} />
                      <Text style={[styles.previewPillText, { color: COLORS.success }]}>Safe for pickup</Text>
                    </View>
                  )}
                </View>
              </View>
            </View>

            {/* Bottom Actions Row */}
            <View style={styles.previewActionsRow}>
              <TouchableOpacity
                style={styles.directionsBtn}
                onPress={() => openDirections(selectedPin)}
                activeOpacity={0.8}
              >
                <MaterialCommunityIcons name="directions" size={16} color={COLORS.primary} />
                <Text style={styles.directionsBtnText}>Directions</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.claimDetailBtn}
                onPress={() =>
                  navigation.navigate('FoodDetail', { listingId: selectedPin._id })
                }
                activeOpacity={0.8}
              >
                <Text style={styles.claimDetailBtnText}>View & Claim Food</Text>
                <MaterialCommunityIcons name="arrow-right" size={16} color={COLORS.surface} />
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  switchFeedBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: SIZES.radiusFull,
    backgroundColor: COLORS.primaryLight,
  },
  switchFeedBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  filterRibbon: {
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingVertical: 8,
  },
  filterScroll: {
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  filterGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  filterDivider: {
    width: 1,
    height: 20,
    backgroundColor: COLORS.border,
    marginHorizontal: 4,
  },
  radiusPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: SIZES.radiusFull,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  radiusPillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  radiusPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  radiusPillTextActive: {
    color: COLORS.surface,
  },
  categoryPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: SIZES.radiusFull,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  categoryPillActive: {
    backgroundColor: COLORS.secondary,
    borderColor: COLORS.secondary,
  },
  categoryPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  categoryPillTextActive: {
    color: COLORS.surface,
  },
  mapCanvasContainer: {
    flex: 1,
    position: 'relative',
    overflow: 'hidden',
  },
  loaderCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loaderText: {
    marginTop: 10,
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  visualMapArea: {
    flex: 1,
    backgroundColor: '#EDF5EC',
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  mapGridLayer: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  radiusCircle: {
    position: 'absolute',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(36, 139, 69, 0.15)',
    borderStyle: 'dashed',
  },
  userLocationMarker: {
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  userLocationPulse: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(36, 139, 69, 0.25)',
  },
  userLocationDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: COLORS.primary,
    borderWidth: 2,
    borderColor: COLORS.surface,
  },
  userLocationLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.primaryDark,
    marginTop: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  pinMarkerWrap: {
    position: 'absolute',
    alignItems: 'center',
    zIndex: 5,
  },
  pinMarkerWrapSelected: {
    zIndex: 20,
    transform: [{ scale: 1.15 }],
  },
  pinBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  pinBadgeActive: {
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  pinVeg: {
    backgroundColor: COLORS.success,
  },
  pinNonVeg: {
    backgroundColor: COLORS.danger,
  },
  pinUrgent: {
    backgroundColor: COLORS.warning,
  },
  pinQtyText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.surface,
  },
  pinTail: {
    width: 0,
    height: 0,
    borderLeftWidth: 4,
    borderRightWidth: 4,
    borderTopWidth: 5,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: COLORS.text,
    opacity: 0.7,
  },
  mapToolsCol: {
    position: 'absolute',
    top: 12,
    right: 12,
    gap: 8,
    zIndex: 25,
  },
  mapToolBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  mapLegend: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
    gap: 4,
    zIndex: 25,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.text,
  },
  previewCard: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    right: 12,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 8,
    zIndex: 30,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  previewCardTop: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 10,
  },
  previewImgWrap: {
    width: 70,
    height: 70,
    borderRadius: 10,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: COLORS.background,
  },
  previewImg: {
    width: '100%',
    height: '100%',
  },
  previewPlaceholder: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewDietDot: {
    position: 'absolute',
    top: 6,
    left: 6,
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  previewDetails: {
    flex: 1,
  },
  previewHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  previewFoodTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    flex: 1,
    marginRight: 6,
  },
  distanceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  distanceText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  previewRestName: {
    fontSize: 12,
    color: COLORS.primaryDark,
    fontWeight: '600',
  },
  previewAddress: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginBottom: 6,
  },
  previewPillsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  previewPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.background,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  previewPillText: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.text,
  },
  previewActionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  directionsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: COLORS.primaryLight,
  },
  directionsBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  claimDetailBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    borderRadius: 8,
    paddingVertical: 8,
  },
  claimDetailBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.surface,
  },
  gpsActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.surface,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: SIZES.radiusSm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  gpsActionBtnActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  gpsActionText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  gpsActionTextActive: {
    color: '#FFFFFF',
  },
});
