export type UserRole = 'USER' | 'ADMIN';
export type AccountStatus = 'ACTIVE' | 'DISABLED';
export type AuthProvider = 'LOCAL' | 'GOOGLE';

export interface UserResponse {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
  status: AccountStatus;
  authProvider?: AuthProvider;
  avatarUrl?: string | null;
  upiId?: string | null;
  hasPassword?: boolean;
}

export interface UpdateProfileRequest {
  fullName?: string;
  upiId?: string;
  avatarUrl?: string;
}

export interface UpdateUserRequest {
  fullName: string;
  email: string;
}

export interface UpdateUserStatusRequest {
  status: AccountStatus;
}

export interface AdminResetPasswordRequest {
  newPassword: string;
}
