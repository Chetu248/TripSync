import { create } from 'zustand';
import { storage } from '@/lib/storage';
import { AuthUser } from '@/types/auth.types';

interface AuthState {
  token: string | null;
  user: AuthUser | null;
  isAuthenticated: boolean;
  setAuth: (token: string, user: AuthUser) => void;
  updateUser: (updates: Partial<AuthUser>) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => {
  const initialToken = storage.getToken();
  const initialUser = storage.getUser();

  // Listen to 401 unauthorized events from apiClient
  if (typeof window !== 'undefined') {
    window.addEventListener('tripsync:unauthorized', () => {
      set({ token: null, user: null, isAuthenticated: false });
    });
  }

  return {
    token: initialToken,
    user: initialUser,
    isAuthenticated: !!initialToken,

    setAuth: (token: string, user: AuthUser) => {
      storage.setToken(token);
      storage.setUser(user);
      set({ token, user, isAuthenticated: true });
    },

    updateUser: (updates: Partial<AuthUser>) => {
      set((state) => {
        if (!state.user) return state;
        const updated = { ...state.user, ...updates };
        storage.setUser(updated);
        return { user: updated };
      });
    },

    logout: () => {
      storage.clearAll();
      set({ token: null, user: null, isAuthenticated: false });
    },
  };
});
