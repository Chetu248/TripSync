export type UserRole = 'USER' | 'ADMIN';
export type AccountStatus = 'ACTIVE' | 'DISABLED';

export interface UserResponse {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
  status: AccountStatus;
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
