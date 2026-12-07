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

interface PendingChallenge {
  challengeId: string;
  destination: string;
  rememberMe: boolean;
}

interface AuthState {
  status: AuthStatus;
  user: User | null;
  pendingChallenge: PendingChallenge | null;
  initialize: () => Promise<void>;
  login: (input: LoginInput) => Promise<boolean>;
  verifyTwoFactor: (code: string) => Promise<void>;
  devLogin: (role: Role) => Promise<void>;
  logout: () => Promise<void>;
  forceLogout: () => void;
  setUser: (user: User) => void;
  clearChallenge: () => void;
}

function applySession(
  session: Session,
  rememberMe: boolean,
  set: (partial: Partial<AuthState>) => void,
) {
  setAccessToken(session.accessToken);
  saveRefreshToken(session.refreshToken, rememberMe);
  set({ user: session.user, status: 'authenticated', pendingChallenge: null });
}

export const useAuthStore = create<AuthState>((set) => ({
  status: 'idle',
  user: null,
  pendingChallenge: null,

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
    const response = await authApi.login(input);
    if ('requiresTwoFactor' in response) {
      set({
        pendingChallenge: {
          challengeId: response.challengeId,
          destination: response.destination,
          rememberMe: input.rememberMe,
        },
      });
      return true;
    }
    applySession(response, input.rememberMe, set);
    return false;
  },

  verifyTwoFactor: async (code) => {
    const challenge = useAuthStore.getState().pendingChallenge;
    if (!challenge) throw new Error('MISSING_CHALLENGE');
    const session = await authApi.verifyTwoFactor({
      challengeId: challenge.challengeId,
      code,
    });
    applySession(session, challenge.rememberMe, set);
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
    set({ status: 'unauthenticated', user: null, pendingChallenge: null });
  },

  setUser: (user) => set({ user }),
  clearChallenge: () => set({ pendingChallenge: null }),
}));
