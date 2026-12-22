import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, extractApiError, setAccessToken, setOnUnauthorized } from '../services/api.ts';

export interface FarmerUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  district: string;
  state: string;
  preferredLanguage: 'en' | 'kn';
  farmSizeAcres: number | null;
  createdAt: string;
}

interface RegisterPayload {
  name: string;
  email: string;
  phone: string;
  password: string;
  district: string;
  state: string;
  preferredLanguage: 'en' | 'kn';
  farmSizeAcres?: number;
}

interface AuthContextValue {
  user: FarmerUser | null;
  loading: boolean;
  login: (identifier: string, password: string) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (patch: Partial<Pick<FarmerUser, 'name' | 'district' | 'state' | 'preferredLanguage' | 'farmSizeAcres'>>) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<FarmerUser | null>(null);
  const [loading, setLoading] = useState(true);

  const handleUnauthorized = useCallback(() => {
    setAccessToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setOnUnauthorized(handleUnauthorized);
    let mounted = true;

    // Silent session restoration via HttpOnly refresh cookie
    api
      .post('/auth/refresh')
      .then((res) => {
        if (!mounted) return;
        if (res.data?.accessToken && res.data?.user) {
          setAccessToken(res.data.accessToken);
          setUser(res.data.user);
        }
      })
      .catch(() => {
        if (!mounted) return;
        setAccessToken(null);
        setUser(null);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
      setOnUnauthorized(null);
    };
  }, [handleUnauthorized]);

  const login = useCallback(async (identifier: string, password: string) => {
    try {
      const res = await api.post('/auth/login', { identifier, password });
      setAccessToken(res.data.accessToken);
      setUser(res.data.user);
    } catch (err) {
      throw new Error(extractApiError(err, 'Invalid credentials. Please try again.'));
    }
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    try {
      const res = await api.post('/auth/register', payload);
      setAccessToken(res.data.accessToken);
      setUser(res.data.user);
    } catch (err) {
      throw new Error(extractApiError(err, 'Registration failed. Please check your details.'));
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // clear local session regardless
    } finally {
      setAccessToken(null);
      setUser(null);
    }
  }, []);

  const updateProfile = useCallback(
    async (
      patch: Partial<
        Pick<FarmerUser, 'name' | 'district' | 'state' | 'preferredLanguage' | 'farmSizeAcres'>
      >
    ) => {
      const res = await api.put('/auth/profile', patch);
      if (res.data?.user) {
        setUser(res.data.user);
      }
    },
    []
  );

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
