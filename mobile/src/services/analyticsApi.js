import api from './api';

export const analyticsApi = {
  // Get platform-wide aggregate environmental and rescue impact
  getPlatformImpact: async () => {
    return api.get('/analytics/platform-impact');
  },

  // Get personalized environmental footprint and impact for authenticated organization
  getOrganizationImpact: async () => {
    return api.get('/analytics/organization-impact');
  },
};

export default analyticsApi;
