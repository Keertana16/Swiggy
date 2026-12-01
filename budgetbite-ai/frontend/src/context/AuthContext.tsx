import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, getApiErrorMessage } from '../services/api';
import { User } from '../types';
import { useToast } from './ToastContext';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    collegeName?: string;
    hostelOrArea?: string;
    dailyBudget?: number;
  }) => Promise<void>;
  demoLogin: () => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  login: async () => {},
  register: async () => {},
  demoLogin: async () => {},
  logout: () => {},
  refreshUser: async () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem('budgetbite_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const res = await api.get<{ user: User }>('/auth/me');
      setUser(res.data.user);
    } catch {
      localStorage.removeItem('budgetbite_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (email: string, password: string) => {
    const res = await api.post<{ token: string; user: User }>('/auth/login', { email, password });
    localStorage.setItem('budgetbite_token', res.data.token);
    setUser(res.data.user);
    showToast(`Welcome back, ${res.data.user.name.split(' ')[0]}!`, 'success');
  };

  const register = async (payload: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    collegeName?: string;
    hostelOrArea?: string;
    dailyBudget?: number;
  }) => {
    const res = await api.post<{ token: string; user: User }>('/auth/register', payload);
    localStorage.setItem('budgetbite_token', res.data.token);
    setUser(res.data.user);
    showToast('Student account created! Your daily budget is ready.', 'success');
  };

  const demoLogin = async () => {
    try {
      const res = await api.post<{ token: string; user: User }>('/auth/demo-login');
      localStorage.setItem('budgetbite_token', res.data.token);
      setUser(res.data.user);
      showToast('Signed in to Student Demo Account (Aarav Sharma)!', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Demo login failed'), 'error');
      throw err;
    }
  };

  const logout = () => {
    localStorage.removeItem('budgetbite_token');
    setUser(null);
    showToast('Logged out successfully.', 'info');
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, demoLogin, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
