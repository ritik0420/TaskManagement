'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { User } from '@/types';
import { api, setTokens, clearTokens, getStoredToken } from '@/lib/api';
import { connectSocket, disconnectSocket } from '@/lib/socket';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<string | null>;
  signup: (email: string, password: string, name: string, role?: User['role']) => Promise<string | null>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const { data } = await api.auth.me();
    if (data?.user) setUser(data.user);
    else setUser(null);
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const { data } = await api.auth.me();
      if (mounted && data?.user) {
        setUser(data.user);
        const token = getStoredToken();
        if (token) connectSocket(token);
      } else setUser(null);
      setLoading(false);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const { data, error } = await api.auth.login(email, password);
    if (error || !data) return error || 'Login failed';
    setTokens(data.accessToken, data.refreshToken);
    setUser(data.user);
    connectSocket(data.accessToken);
    return null;
  }, []);

  const signup = useCallback(async (email: string, password: string, name: string, role?: User['role']) => {
    const { data, error } = await api.auth.signup(email, password, name, role);
    if (error || !data) return error || 'Signup failed';
    setTokens(data.accessToken, data.refreshToken);
    setUser(data.user);
    connectSocket(data.accessToken);
    return null;
  }, []);

  const logout = useCallback(() => {
    clearTokens();
    setUser(null);
    disconnectSocket();
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
