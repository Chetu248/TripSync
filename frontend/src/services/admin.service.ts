import { apiClient } from '@/lib/api-client';
import {
  AdminResetPasswordRequest,
  UpdateUserRequest,
  UpdateUserStatusRequest,
  UserResponse,
} from '@/types/user.types';

export const adminService = {
  getAllUsers: async (): Promise<UserResponse[]> => {
    const response = await apiClient.get<UserResponse[]>('/api/admin/users');
    return response.data;
  },

  getUserById: async (id: number): Promise<UserResponse> => {
    const response = await apiClient.get<UserResponse>(`/api/admin/users/${id}`);
    return response.data;
  },

  updateUser: async (id: number, payload: UpdateUserRequest): Promise<UserResponse> => {
    const response = await apiClient.patch<UserResponse>(`/api/admin/users/${id}`, payload);
    return response.data;
  },

  updateUserStatus: async (
    id: number,
    payload: UpdateUserStatusRequest
  ): Promise<UserResponse> => {
    const response = await apiClient.patch<UserResponse>(
      `/api/admin/users/${id}/status`,
      payload
    );
    return response.data;
  },

  resetPassword: async (
    id: number,
    payload: AdminResetPasswordRequest
  ): Promise<void> => {
    await apiClient.patch(`/api/admin/users/${id}/reset-password`, payload);
  },

  deleteUser: async (id: number): Promise<void> => {
    await apiClient.delete(`/api/admin/users/${id}`);
  },
};
