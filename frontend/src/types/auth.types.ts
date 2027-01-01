import { UserResponse } from './user.types';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthConfigResponse {
  googleOAuthEnabled: boolean;
  googleClientId: string | null;
}

export interface GoogleOAuthRequest {
  idToken: string;
}

export interface AuthResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  password: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface AuthUser extends UserResponse {
  // Client-side convenient cached fields
}
