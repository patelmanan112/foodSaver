import api from './api';

export const notificationApi = {
  // Get chronological notifications with unread count
  getNotifications: async () => {
    return api.get('/notifications');
  },

  // Mark single notification as read
  markAsRead: async (id) => {
    return api.patch(`/notifications/${id}/read`);
  },

  // Mark all notifications as read
  markAllAsRead: async () => {
    return api.patch('/notifications/read-all');
  },
};

export default notificationApi;
