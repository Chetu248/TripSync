import { apiClient } from '@/lib/api-client';
import { NotificationResponse } from '@/types/notification.types';

export const notificationService = {
  getMyNotifications: async (): Promise<NotificationResponse[]> => {
    const response = await apiClient.get<NotificationResponse[]>('/api/notifications');
    return response.data;
  },

  markAsRead: async (notificationId: number): Promise<NotificationResponse> => {
    const response = await apiClient.patch<NotificationResponse>(
      `/api/notifications/${notificationId}/read`
    );
    return response.data;
  },
};
