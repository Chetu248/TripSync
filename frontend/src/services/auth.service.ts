import { apiClient } from '@/lib/api-client';
import {
  AuthConfigResponse,
  AuthResponse,
  ChangePasswordRequest,
  GoogleOAuthRequest,
  LoginRequest,
  RegisterRequest,
} from '@/types/auth.types';
import { UpdateProfileRequest, UserResponse } from '@/types/user.types';

export const authService = {
  getConfig: async (): Promise<AuthConfigResponse> => {
    const response = await apiClient.get<AuthConfigResponse>('/auth/config');
    return response.data;
  },

  login: async (payload: LoginRequest): Promise<AuthResponse> => {
    const response = await apiClient.post<AuthResponse>('/auth/login', payload);
    return response.data;
  },

  loginWithGoogle: async (payload: GoogleOAuthRequest): Promise<AuthResponse> => {
    const response = await apiClient.post<AuthResponse>('/auth/oauth/google', payload);
    return response.data;
  },

  register: async (payload: RegisterRequest): Promise<UserResponse> => {
    const response = await apiClient.post<UserResponse>('/auth/register', payload);
    return response.data;
  },

  getMyProfile: async (): Promise<UserResponse> => {
    const response = await apiClient.get<UserResponse>('/api/users/me');
    return response.data;
  },

  updateMyProfile: async (payload: UpdateProfileRequest): Promise<UserResponse> => {
    const response = await apiClient.patch<UserResponse>('/api/users/me', payload);
    return response.data;
  },

  changePassword: async (payload: ChangePasswordRequest): Promise<void> => {
    await apiClient.patch('/auth/change-password', payload);
  },
};
