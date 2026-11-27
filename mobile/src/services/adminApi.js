import api from './api';

export const adminApi = {
  // Get administrative system stats
  getStats: async () => {
    return api.get('/admin/stats');
  },

  // Get restaurants for verification review
  getRestaurants: async (params = {}) => {
    const queryParams = new URLSearchParams();
    if (params.status && params.status !== 'all') queryParams.append('status', params.status);
    if (params.search) queryParams.append('search', params.search);
    if (params.page) queryParams.append('page', params.page);
    if (params.limit) queryParams.append('limit', params.limit);

    const queryStr = queryParams.toString();
    const endpoint = queryStr ? `/admin/restaurants?${queryStr}` : '/admin/restaurants';
    return api.get(endpoint);
  },

  // Approve or reject restaurant.
  verifyRestaurant: async (id, action, rejectionReason = '') => {
    return api.put(`/admin/restaurants/${id}/verify`, { action, rejectionReason });
  },

  // Get NGOs for verification review
  getNgos: async (params = {}) => {
    const queryParams = new URLSearchParams();
    if (params.status && params.status !== 'all') queryParams.append('status', params.status);
    if (params.search) queryParams.append('search', params.search);
    if (params.page) queryParams.append('page', params.page);
    if (params.limit) queryParams.append('limit', params.limit);

    const queryStr = queryParams.toString();
    const endpoint = queryStr ? `/admin/ngos?${queryStr}` : '/admin/ngos';
    return api.get(endpoint);
  },

  // Approve or reject NGO
  verifyNgo: async (id, action, rejectionReason = '') => {
    return api.put(`/admin/ngos/${id}/verify`, { action, rejectionReason });
  },

  // Get users list
  getUsers: async (params = {}) => {
    const queryParams = new URLSearchParams();
    if (params.role && params.role !== 'all') queryParams.append('role', params.role);
    if (params.status && params.status !== 'all') queryParams.append('status', params.status);
    if (params.search) queryParams.append('search', params.search);
    if (params.page) queryParams.append('page', params.page);
    if (params.limit) queryParams.append('limit', params.limit);

    const queryStr = queryParams.toString();
    const endpoint = queryStr ? `/admin/users?${queryStr}` : '/admin/users';
    return api.get(endpoint);
  },

  // Toggle user account activation status
  toggleUserStatus: async (id, isActive, reason = '') => {
    return api.put(`/admin/users/${id}/toggle-status`, { isActive, reason });
  },

  // Get moderation audit logs
  getActivityLogs: async (params = {}) => {
    const queryParams = new URLSearchParams();
    if (params.page) queryParams.append('page', params.page);
    if (params.limit) queryParams.append('limit', params.limit);

    const queryStr = queryParams.toString();
    const endpoint = queryStr ? `/admin/activity-logs?${queryStr}` : '/admin/activity-logs';
    return api.get(endpoint);
  },
};

export default adminApi;
