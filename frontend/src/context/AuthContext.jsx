import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getMeRequest, googleLoginRequest, loginRequest, logoutRequest } from '../api/auth';

const AuthContext = createContext(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const { data } = await getMeRequest();
      if (data.authenticated && data.user) {
        setUser(data.user);
        setIsAuthenticated(true);
      } else {
        setUser(null);
        setIsAuthenticated(false);
      }
      return data;
    } catch {
      setUser(null);
      setIsAuthenticated(false);
      return { authenticated: false, user: null };
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (credentials) => {
    const { data } = await loginRequest(credentials);
    setUser(data.user);
    setIsAuthenticated(Boolean(data.authenticated));
    return data.user;
  };

  const loginWithGoogle = async (credential) => {
    const { data } = await googleLoginRequest(credential);
    setUser(data.user);
    setIsAuthenticated(Boolean(data.authenticated));
    return data.user;
  };

  const logout = async () => {
    try {
      await logoutRequest();
    } finally {
      setUser(null);
      setIsAuthenticated(false);
      await getMeRequest().catch(() => null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated, loading, login, loginWithGoogle, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}
