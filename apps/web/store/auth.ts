'use client';

import { create } from 'zustand';

interface AuthState {
  accessToken?: string;
  refreshToken?: string;
  setTokens: (tokens: { accessToken: string; refreshToken: string }) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  accessToken:
    typeof window !== 'undefined' ? (localStorage.getItem('accessToken') ?? undefined) : undefined,
  refreshToken:
    typeof window !== 'undefined' ? (localStorage.getItem('refreshToken') ?? undefined) : undefined,
  setTokens: (tokens) => {
    localStorage.setItem('accessToken', tokens.accessToken);
    localStorage.setItem('refreshToken', tokens.refreshToken);
    set(tokens);
  },
  logout: () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    set({ accessToken: undefined, refreshToken: undefined });
  },
}));
