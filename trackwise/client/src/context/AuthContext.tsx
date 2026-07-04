import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

interface UserSettings {
  theme: 'light' | 'dark';
  dailyGoalMinutes: number;
  weeklySummaryEnabled: boolean;
}

interface User {
  id: string;
  name: string;
  email: string;
  settings: UserSettings;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  updateSettings: (settings: Partial<UserSettings>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initializeAuth = async () => {
      const token = localStorage.getItem('trackwise_token');
      if (token) {
        try {
          const res = await api.get('/auth/profile');
          if (res.data.success) {
            setUser(res.data.user);
          }
        } catch (error) {
          console.error('Failed to load profile', error);
          localStorage.removeItem('trackwise_token');
        }
      }
      setLoading(false);
    };

    initializeAuth();
  }, []);

  const login = async (email: string, password: string) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { email, password });
      if (res.data.success) {
        localStorage.setItem('trackwise_token', res.data.token);
        setUser(res.data.user);
      }
    } finally {
      setLoading(false);
    }
  };

  const register = async (name: string, email: string, password: string) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/register', { name, email, password });
      if (res.data.success) {
        localStorage.setItem('trackwise_token', res.data.token);
        setUser(res.data.user);
      }
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('trackwise_token');
    setUser(null);
  };

  const updateSettings = async (settings: Partial<UserSettings>) => {
    if (!user) return;
    try {
      // Mock or call settings update endpoint (can be part of user profile settings)
      const updatedUser = { ...user, settings: { ...user.settings, ...settings } };
      setUser(updatedUser);
      // Optional: sync settings with backend
      // await api.put('/auth/settings', { settings });
    } catch (error) {
      console.error('Failed to update settings', error);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateSettings }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
