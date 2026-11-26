import api from './api';

export const ngoApi = {
  // Discover available food feed with filters, search, and pagination
  getAvailableFood: async (params = {}) => {
    const queryParams = new URLSearchParams();
    if (params.search) queryParams.append('search', params.search);
    if (params.category && params.category !== 'all') queryParams.append('category', params.category);
    if (params.storageCondition && params.storageCondition !== 'all') {
      queryParams.append('storageCondition', params.storageCondition);
    }
    if (params.longitude) queryParams.append('longitude', params.longitude);
    if (params.latitude) queryParams.append('latitude', params.latitude);
    if (params.radiusKm) queryParams.append('radiusKm', params.radiusKm);
    if (params.page) queryParams.append('page', params.page);
    if (params.limit) queryParams.append('limit', params.limit);

    const queryStr = queryParams.toString();
    const endpoint = queryStr ? `/food-listings/available?${queryStr}` : '/food-listings/available';
    return api.get(endpoint);
  },

  // Get details of a single food listing
  getListingDetails: async (id) => {
    return api.get(`/food-listings/${id}`);
  },

  // Claim a surplus food listing
  claimFood: async (id, claimNotes = '') => {
    return api.post(`/food-listings/${id}/claim`, { claimNotes });
  },

  // Get NGO's claims (active/reserved or completed)
  getMyClaims: async (status = '') => {
    const endpoint = status ? `/food-listings/ngo/my-claims?status=${status}` : '/food-listings/ngo/my-claims';
    return api.get(endpoint);
  },

  // Cancel an active claim
  cancelClaim: async (id) => {
    return api.post(`/food-listings/${id}/cancel-claim`);
  },

  // Get NGO dashboard statistics
  getNgoStats: async () => {
    return api.get('/food-listings/ngo/stats');
  },

  // Get secure pickup QR pass and PIN code for a reserved claim (Phase 8)
  getPickupPass: async (id) => {
    return api.get(`/food-listings/${id}/pickup-pass`);
  },

  // Get geospatial map pins within radius (Phase 9)
  getMapPins: async (params = {}) => {
    const queryParams = new URLSearchParams();
    if (params.latitude !== undefined) queryParams.append('latitude', params.latitude);
    if (params.longitude !== undefined) queryParams.append('longitude', params.longitude);
    if (params.radiusKm) queryParams.append('radiusKm', params.radiusKm);
    if (params.category && params.category !== 'all') queryParams.append('category', params.category);
    if (params.storageCondition && params.storageCondition !== 'all') {
      queryParams.append('storageCondition', params.storageCondition);
    }
    const queryStr = queryParams.toString();
    return api.get(queryStr ? `/food-listings/map-pins?${queryStr}` : '/food-listings/map-pins');
  },

  // Get nearby verified partner NGOs
  getNearbyNgos: async (params = {}) => {
    const queryParams = new URLSearchParams();
    if (params.latitude !== undefined) queryParams.append('latitude', params.latitude);
    if (params.longitude !== undefined) queryParams.append('longitude', params.longitude);
    if (params.radiusKm) queryParams.append('radiusKm', params.radiusKm);
    const queryStr = queryParams.toString();
    return api.get(queryStr ? `/food-listings/nearby-ngos?${queryStr}` : '/food-listings/nearby-ngos');
  },

  // Get NGO profile
  getProfile: async () => {
    return api.get('/ngos/profile');
  },

  // Update NGO profile
  updateProfile: async (profileData) => {
    return api.put('/ngos/profile', profileData);
  },
};

export default ngoApi;
