/**
 * Global auth context — provides real user state, token validation, and auth actions.
 */
import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  apiGetMe,
  apiLogin,
  apiLogout,
  apiRegister,
  clearToken,
  getCachedUser,
  getToken,
  type User,
  type RegisterPayload,
} from '../api/client';

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<{ user: User | null; message?: string; error: string | null }>;
  register: (payload: RegisterPayload) => Promise<{
    user: User | null;
    message?: string;
    email_delivery?: { sent: boolean; status: string; recipient: string };
    error: string | null;
  }>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(getCachedUser());
  const [isLoading, setIsLoading] = useState(true);

  // On mount: validate the stored token with the backend
  useEffect(() => {
    const validate = async () => {
      const token = getToken();
      if (!token) {
        setIsLoading(false);
        return;
      }
      try {
        const me = await apiGetMe();
        if (me) {
          setUser(me);
        } else {
          clearToken();
          setUser(null);
        }
      } catch {
        // Keep cached user if network is momentarily slow
      } finally {
        setIsLoading(false);
      }
    };
    validate();
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await apiLogin(email, password);
    if (res.user) setUser(res.user);
    return res;
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    const res = await apiRegister(payload);
    if (res.user) setUser(res.user);
    return res;
  }, []);

  const logout = useCallback(async () => {
    await apiLogout();
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const me = await apiGetMe();
    if (me) setUser(me);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
