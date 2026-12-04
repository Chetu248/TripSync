import { AuthUser } from '@/types/auth.types';

/**
 * Storage management for authentication state.
 *
 * Security Note:
 * Tokens are stored in browser localStorage because the backend issues bearer JWTs
 * without an HttpOnly cookie-based exchange endpoint.
 * Sensitive credentials (passwords) are NEVER stored.
 */

const TOKEN_KEY = 'tripsync_access_token';
const USER_KEY = 'tripsync_user_profile';

export const storage = {
  getToken: (): string | null => {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },

  setToken: (token: string): void => {
    try {
      localStorage.setItem(TOKEN_KEY, token);
    } catch (err) {
      console.error('Failed to save access token in storage:', err);
    }
  },

  clearToken: (): void => {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch (err) {
      console.error('Failed to clear access token from storage:', err);
    }
  },

  getUser: (): AuthUser | null => {
    try {
      const data = localStorage.getItem(USER_KEY);
      return data ? (JSON.parse(data) as AuthUser) : null;
    } catch {
      return null;
    }
  },

  setUser: (user: AuthUser): void => {
    try {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } catch (err) {
      console.error('Failed to save user in storage:', err);
    }
  },

  clearUser: (): void => {
    try {
      localStorage.removeItem(USER_KEY);
    } catch (err) {
      console.error('Failed to clear user from storage:', err);
    }
  },

  clearAll: (): void => {
    storage.clearToken();
    storage.clearUser();
  },
};
