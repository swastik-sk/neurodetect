/**
 * Global auth context — provides user state and auth actions to the whole app.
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
} from '../api/client';

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<{ error: string | null }>;
  register: (email: string, name: string, password: string) => Promise<{ error: string | null }>;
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
      const me = await apiGetMe();
      if (me) {
        setUser(me);
      } else {
        // Token expired or invalid — clear it
        clearToken();
        setUser(null);
      }
      setIsLoading(false);
    };
    validate();
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const { user: u, error } = await apiLogin(email, password);
    if (u) setUser(u);
    return { error };
  }, []);

  const register = useCallback(async (email: string, name: string, password: string) => {
    const { user: u, error } = await apiRegister(email, name, password);
    if (u) setUser(u);
    return { error };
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
  if (!ctx) throw new Error('useAuth must be used within <AuthProvider>');
  return ctx;
}
