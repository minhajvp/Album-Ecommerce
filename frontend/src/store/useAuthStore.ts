import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { authService } from '@/services/authService';
import { useCartStore } from '@/store/useCartStore';
import { LoginPayload, RegisterPayload, UserProfile } from '@/types/auth';

interface AuthState {
  user: UserProfile | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (payload: LoginPayload) => Promise<boolean>;
  register: (payload: RegisterPayload) => Promise<boolean>;
  guestLogin: (payload: { email: string; full_name: string; phone_number: string }) => Promise<boolean>;
  upgradeGuestSession: () => void;
  logout: (skipBackendCall?: boolean) => Promise<void>;
  refreshAccessToken: () => Promise<boolean>;
  fetchProfile: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      clearError: () => set({ error: null }),

      login: async (payload) => {
        set({ isLoading: true, error: null });
        try {
          const data = await authService.login(payload);
          set({
            accessToken: data.access,
            refreshToken: data.refresh,
            user: data.user,
            isAuthenticated: true,
            isLoading: false,
          });
          return true;
        } catch (err: any) {
          const errMsg = err.response?.data?.error?.message || err.message || 'Login failed. Please verify credentials.';
          set({ error: errMsg, isLoading: false });
          return false;
        }
      },

      register: async (payload) => {
        set({ isLoading: true, error: null });
        try {
          const data = await authService.register(payload);
          set({
            accessToken: data.access,
            refreshToken: data.refresh,
            user: data.user,
            isAuthenticated: true,
            isLoading: false,
          });
          return true;
        } catch (err: any) {
          const errMsg = err.response?.data?.error?.message || err.message || 'Registration failed. Please try again.';
          set({ error: errMsg, isLoading: false });
          return false;
        }
      },

      guestLogin: async (payload) => {
        set({ isLoading: true, error: null });
        try {
          const data = await authService.guestRegister(payload);
          set({
            accessToken: data.access,
            refreshToken: data.refresh,
            user: {
              ...data.user,
              is_guest: true
            },
            isAuthenticated: true,
            isLoading: false,
          });
          return true;
        } catch (err: any) {
          const errMsg = err.response?.data?.error?.message || err.message || 'Guest session initialization failed.';
          set({ error: errMsg, isLoading: false });
          return false;
        }
      },

      upgradeGuestSession: () => {
        const currentUser = get().user;
        if (currentUser) {
          set({
            user: {
              ...currentUser,
              is_guest: false
            }
          });
        }
      },

      logout: async (skipBackendCall = false) => {
        // Wipe local cart on logout instantly
        useCartStore.getState().clearCart();
        try {
          localStorage.removeItem('aurum-cart-store');
        } catch (e) {
          // Suppress storage clear errors
        }

        const refresh = get().refreshToken;

        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          isAuthenticated: false,
          error: null,
        });

        if (refresh && !skipBackendCall) {
          try {
            await authService.logout(refresh);
          } catch (e) {
            // Suppress error during logout calls to ensure client session clears anyway
          }
        }
      },

      refreshAccessToken: async () => {
        const refresh = get().refreshToken;
        if (!refresh) return false;

        try {
          const data = await authService.refresh(refresh);
          set({ accessToken: data.access });
          return true;
        } catch (err) {
          get().logout(true); // Skip backend call since we know the refresh token is already expired/invalid
          return false;
        }
      },

      fetchProfile: async () => {
        set({ isLoading: true, error: null });
        try {
          const user = await authService.getProfile();
          set({ user, isLoading: false });
        } catch (err: any) {
          set({ error: err.message, isLoading: false });
        }
      },
    }),
    {
      name: 'auth-store', // LocalStorage item key name
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
