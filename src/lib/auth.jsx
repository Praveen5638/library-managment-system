import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const AuthContext = createContext(null);

async function requestJson(url, options = {}) {
  const res = await fetch(url, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });
  let data = {};
  try {
    data = await res.json();
  } catch {
    data = {};
  }
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [serverError, setServerError] = useState(null);

  const refreshSession = useCallback(async () => {
    setLoading(true);
    setServerError(null);
    try {
      const data = await requestJson('/api/auth/me');
      setUser(data.user || null);
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        setUser(null);
      } else {
        setUser(null);
        setServerError('Authentication server unavailable.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const login = useCallback(async ({ email, password, remember }) => {
    const data = await requestJson('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, remember })
    });
    setUser(data.user);
    setServerError(null);
    return data.user;
  }, []);

  const changePassword = useCallback(async ({ currentPassword, newPassword }) => {
    const data = await requestJson('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword })
    });
    setUser(data.user);
    return data.user;
  }, []);

  const forgotPassword = useCallback(async ({ email }) => {
    return requestJson('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email })
    });
  }, []);

  const logout = useCallback(async () => {
    try {
      await requestJson('/api/auth/logout', { method: 'POST' });
    } finally {
      setUser(null);
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      serverError,
      isManager: Boolean(user && (user.role === 'manager' || user.role === 'admin')),
      login,
      changePassword,
      forgotPassword,
      logout,
      refreshSession
    }),
    [user, loading, serverError, login, changePassword, forgotPassword, logout, refreshSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
