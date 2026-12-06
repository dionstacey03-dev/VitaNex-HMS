import React, { createContext, useContext, useEffect, useState } from 'react';
import { User } from '../types';
import { api } from '../services/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  role: string;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  switchRole: (targetRole: string) => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('vitanex_token'));
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const initAuth = async () => {
    setIsLoading(true);
    const storedToken = localStorage.getItem('vitanex_token');
    
    if (storedToken) {
      try {
        const currentUser = await api.getMe();
        setUser(currentUser);
        setToken(storedToken);
      } catch (err) {
        console.warn('Stored token is invalid or expired:', err);
        localStorage.removeItem('vitanex_token');
        setToken(null);
        setUser(null);
      }
    }
    setIsLoading(false);
  };

  const autoDemoLogin = async () => {
    try {
      const res = await api.login({ username_or_email: 'admin', password: 'vitanex123' });
      localStorage.setItem('vitanex_token', res.access_token);
      setToken(res.access_token);
      setUser(res.user);
    } catch (e) {
      console.error('Demo auto-login error:', e);
      localStorage.removeItem('vitanex_token');
      setToken(null);
      setUser(null);
    }
  };

  useEffect(() => {
    initAuth();
  }, []);

  const login = async (username_or_email: string, password: string) => {
    setIsLoading(true);
    try {
      const res = await api.login({ username_or_email, password });
      localStorage.setItem('vitanex_token', res.access_token);
      setToken(res.access_token);
      setUser(res.user);
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('vitanex_token');
    setToken(null);
    setUser(null);
  };

  const switchRole = async (targetRole: string) => {
    setIsLoading(true);
    try {
      const res = await api.switchRole(targetRole);
      localStorage.setItem('vitanex_token', res.access_token);
      setToken(res.access_token);
      setUser(res.user);
    } catch (err) {
      console.error('Switch role failed:', err);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const refreshUser = async () => {
    try {
      const currentUser = await api.getMe();
      setUser(currentUser);
    } catch (e) {
      console.error('Failed to refresh user:', e);
    }
  };

  const role = user?.role?.name || 'guest';

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        role,
        isAuthenticated: !!user && !!token,
        isLoading,
        login,
        logout,
        switchRole,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
