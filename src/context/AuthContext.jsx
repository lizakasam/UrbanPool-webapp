import { createContext, useContext, useState, useCallback } from 'react';
import { api } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('urbanpool_user')); } catch { return null; }
  });

  const saveUser = useCallback((u) => {
    localStorage.setItem('urbanpool_user', JSON.stringify(u));
    setUser(u);
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const fresh = await api.getMe();
      saveUser(fresh);
    } catch { /* token expired – stay logged in with cached data */ }
  }, [saveUser]);

  const login = useCallback(async (email, password) => {
    const data = await api.login({ email, password });
    api.saveToken(data.token);
    saveUser(data.user);
    return { ok: true, user: data.user };
  }, [saveUser]);

  const signup = useCallback(async (formData) => {
    const data = await api.register(formData);
    api.saveToken(data.token);
    saveUser(data.user);
    return { ok: true, user: data.user };
  }, [saveUser]);

  const logout = useCallback(() => {
    api.clearToken();
    localStorage.removeItem('urbanpool_user');
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, signup, logout, refreshUser, saveUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() { return useContext(AuthContext); }
