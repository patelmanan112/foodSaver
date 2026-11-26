import api from './api';

export const foodApi = {
  // Create new surplus food listing
  createListing: async (listingData) => {
    return api.post('/food-listings', listingData);
  },

  // Get all listings for currently authenticated restaurant
  getMyListings: async (status = '') => {
    const url = status ? `/food-listings/my-listings?status=${status}` : '/food-listings/my-listings';
    return api.get(url);
  },

  // Get details of a single food listing
  getListingById: async (id) => {
    return api.get(`/food-listings/${id}`);
  },

  // Cancel/delete an available listing
  deleteListing: async (id) => {
    return api.delete(`/food-listings/${id}`);
  },

  // Get restaurant dashboard statistics and impact counters
  getStats: async () => {
    return api.get('/food-listings/restaurant/stats');
  },

  // Get restaurant organization profile
  getProfile: async () => {
    return api.get('/restaurants/profile');
  },

  // Update restaurant organization profile
  updateProfile: async (profileData) => {
    return api.put('/restaurants/profile', profileData);
  },

  // Verify NGO pickup via 6-digit PIN or QR code (Phase 8 Handshake)
  verifyPickup: async (id, code, qrPayload = '') => {
    return api.post(`/food-listings/${id}/verify-pickup`, { code, qrPayload });
  },

  // Get pickup pass & QR payload
  getPickupPass: async (id) => {
    return api.get(`/food-listings/${id}/pickup-pass`);
  },

  // Get nearby verified partner NGOs for distribution network (Phase 9)
  getNearbyNgos: async (params = {}) => {
    const queryParams = new URLSearchParams();
    if (params.latitude !== undefined) queryParams.append('latitude', params.latitude);
    if (params.longitude !== undefined) queryParams.append('longitude', params.longitude);
    if (params.radiusKm) queryParams.append('radiusKm', params.radiusKm);
    const queryStr = queryParams.toString();
    return api.get(queryStr ? `/food-listings/nearby-ngos?${queryStr}` : '/food-listings/nearby-ngos');
  },
};

export default foodApi;
