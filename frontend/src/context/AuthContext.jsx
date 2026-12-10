import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi } from '../api/authApi';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('jp_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('jp_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('jp_token')));

  const clearSession = useCallback(() => {
    localStorage.removeItem('jp_token');
    localStorage.removeItem('jp_user');
    setToken(null);
    setUser(null);
  }, []);

  const persistSession = useCallback((accessToken, userData) => {
    localStorage.setItem('jp_token', accessToken);
    localStorage.setItem('jp_user', JSON.stringify(userData));
    setToken(accessToken);
    setUser(userData);
  }, []);

  const refreshUser = useCallback(async () => {
    if (!localStorage.getItem('jp_token')) {
      setLoading(false);
      return null;
    }
    try {
      const data = await authApi.getMe();
      setUser(data.user);
      localStorage.setItem('jp_user', JSON.stringify(data.user));
      return data.user;
    } catch {
      clearSession();
      return null;
    } finally {
      setLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    const onUnauthorized = () => clearSession();
    window.addEventListener('jp:unauthorized', onUnauthorized);
    return () => window.removeEventListener('jp:unauthorized', onUnauthorized);
  }, [clearSession]);

  const login = async (credentials) => {
    const data = await authApi.login(credentials);
    persistSession(data.access_token, data.user);
    return data.user;
  };

  const register = async (payload) => {
    const data = await authApi.register(payload);
    persistSession(data.access_token, data.user);
    return data.user;
  };

  const logout = useCallback(async () => {
    const activeToken = localStorage.getItem('jp_token');
    try {
      if (activeToken) {
        await authApi.logout();
      }
    } catch {
      // Ignore network/expired token errors during client logout
    } finally {
      clearSession();
    }
  }, [clearSession]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(token && user),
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

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
