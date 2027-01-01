import { apiClient } from '@/lib/api-client';
import { NotificationResponse } from '@/types/notification.types';

export const notificationService = {
  getMyNotifications: async (): Promise<NotificationResponse[]> => {
    const response = await apiClient.get<NotificationResponse[]>('/api/notifications');
    return response.data;
  },

  getUnreadCount: async (): Promise<number> => {
    const response = await apiClient.get<{ count: number }>('/api/notifications/unread-count');
    return response.data.count;
  },

  markAsRead: async (notificationId: number): Promise<NotificationResponse> => {
    const response = await apiClient.patch<NotificationResponse>(
      `/api/notifications/${notificationId}/read`
    );
    return response.data;
  },

  markAllAsRead: async (): Promise<number> => {
    const response = await apiClient.patch<{ updated: number }>('/api/notifications/read-all');
    return response.data.updated;
  },
};
