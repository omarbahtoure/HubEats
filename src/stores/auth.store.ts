import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { clearTokens, setTokens } from '@/api/client';
import {
  fetchCurrentUser,
  login as apiLogin,
  logout as apiLogout,
  loginWithGoogle as apiLoginWithGoogle,
} from '@/api/auth';
import type { AuthUser } from '@/api/types';
import { assertBackOfficeAccess } from '@/lib/auth-guard';

export class BackOfficeAccessDeniedError extends Error {
  constructor() {
    super('BACKOFFICE_ACCESS_DENIED');
    this.name = 'BackOfficeAccessDeniedError';
  }
}

interface AuthState {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (userEmail: string, password: string) => Promise<void>;
  loginGoogle: (idToken: string) => Promise<void>;
  logout: () => Promise<void>;
  hydrate: () => Promise<void>;
  setUser: (user: AuthUser | null) => void;
}

function applyUserOrReject(user: AuthUser): AuthUser {
  const gate = assertBackOfficeAccess(user);
  if (!gate.allowed) {
    throw new BackOfficeAccessDeniedError();
  }
  return gate.user;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      isLoading: false,

      login: async (userEmail, password) => {
        set({ isLoading: true });
        try {
          const { tokens, user } = await apiLogin(userEmail, password);
          const allowedUser = applyUserOrReject(user);
          setTokens(tokens.accessToken, tokens.refreshToken);
          set({ user: allowedUser, isAuthenticated: true, isLoading: false });
        } catch (e) {
          set({ isLoading: false });
          throw e;
        }
      },

      loginGoogle: async (idToken) => {
        set({ isLoading: true });
        try {
          const { tokens, user } = await apiLoginWithGoogle(idToken);
          const allowedUser = applyUserOrReject(user);
          setTokens(tokens.accessToken, tokens.refreshToken);
          set({ user: allowedUser, isAuthenticated: true, isLoading: false });
        } catch (e) {
          set({ isLoading: false });
          throw e;
        }
      },

      logout: async () => {
        const refresh = localStorage.getItem('refreshToken');
        if (refresh) {
          try {
            await apiLogout(refresh);
          } catch {
            /* ignore */
          }
        }
        clearTokens();
        set({ user: null, isAuthenticated: false });
      },

      hydrate: async () => {
        const token = localStorage.getItem('accessToken');
        if (!token) {
          set({ user: null, isAuthenticated: false });
          return;
        }
        set({ isLoading: true });
        try {
          const user = await fetchCurrentUser();
          const allowedUser = applyUserOrReject(user);
          set({ user: allowedUser, isAuthenticated: true, isLoading: false });
        } catch (e) {
          clearTokens();
          set({ user: null, isAuthenticated: false, isLoading: false });
          if (e instanceof BackOfficeAccessDeniedError) {
            throw e;
          }
        }
      },

      setUser: (user) => set({ user, isAuthenticated: !!user }),
    }),
    {
      name: 'hub-eats-auth',
      partialize: (s) => ({ user: s.user, isAuthenticated: s.isAuthenticated }),
    },
  ),
);
