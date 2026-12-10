import { create } from 'zustand';
import type { Role, User } from '@/types';
import type { LoginInput, Session } from '@/types/api';
import { authApi } from '@/api/auth';
import { setAccessToken } from '@/api/client';
import {
  clearRefreshToken,
  isRemembered,
  readRefreshToken,
  saveRefreshToken,
} from '@/lib/auth-storage';

export type AuthStatus = 'idle' | 'loading' | 'authenticated' | 'unauthenticated';

interface AuthState {
  status: AuthStatus;
  user: User | null;
  initialize: () => Promise<void>;
  login: (input: LoginInput) => Promise<void>;
  devLogin: (role: Role) => Promise<void>;
  logout: () => Promise<void>;
  forceLogout: () => void;
  setUser: (user: User) => void;
}

function applySession(
  session: Session,
  rememberMe: boolean,
  set: (partial: Partial<AuthState>) => void,
) {
  setAccessToken(session.accessToken);
  saveRefreshToken(session.refreshToken, rememberMe);
  set({ user: session.user, status: 'authenticated' });
}

export const useAuthStore = create<AuthState>((set) => ({
  status: 'idle',
  user: null,

  initialize: async () => {
    if (useAuthStore.getState().status === 'loading') return;
    const refreshToken = readRefreshToken();
    if (!refreshToken) {
      set({ status: 'unauthenticated', user: null });
      return;
    }
    set({ status: 'loading' });
    try {
      const session = await authApi.refresh(refreshToken);
      applySession(session, isRemembered(), set);
    } catch {
      clearRefreshToken();
      setAccessToken(null);
      set({ status: 'unauthenticated', user: null });
    }
  },

  login: async (input) => {
    const session = await authApi.login(input);
    applySession(session, input.rememberMe, set);
  },

  devLogin: async (role) => {
    const session = await authApi.devLogin({ role });
    applySession(session, true, set);
  },

  logout: async () => {
    try {
      await authApi.logout();
    } catch {
      // The local session must be cleared even if the server call fails.
    }
    useAuthStore.getState().forceLogout();
  },

  forceLogout: () => {
    setAccessToken(null);
    clearRefreshToken();
    set({ status: 'unauthenticated', user: null });
  },

  setUser: (user) => set({ user }),
}));
