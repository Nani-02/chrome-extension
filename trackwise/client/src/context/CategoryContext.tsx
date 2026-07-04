import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';

export interface CategoryItem {
  _id?: string;
  domain: string;
  type: 'productive' | 'neutral' | 'unproductive';
  name: string;
  color: string;
  isDefault: boolean;
}

interface CategoryContextType {
  categories: CategoryItem[];
  loading: boolean;
  fetchCategories: () => Promise<void>;
  addCategory: (domain: string, type: 'productive' | 'neutral' | 'unproductive', name: string, color?: string) => Promise<void>;
  updateCategory: (id: string, updates: { type?: 'productive' | 'neutral' | 'unproductive'; name?: string; color?: string }) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
}

const CategoryContext = createContext<CategoryContextType | undefined>(undefined);

export const CategoryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchCategories = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await api.get('/categories');
      if (res.data.success) {
        setCategories(res.data.categories);
      }
    } catch (error) {
      console.error('Failed to fetch categories', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchCategories();
    } else {
      setCategories([]);
    }
  }, [user]);

  const addCategory = async (domain: string, type: 'productive' | 'neutral' | 'unproductive', name: string, color?: string) => {
    try {
      const res = await api.post('/categories', { domain, type, name, color });
      if (res.data.success) {
        await fetchCategories();
      }
    } catch (error) {
      console.error('Failed to add category mapping', error);
      throw error;
    }
  };

  const updateCategory = async (id: string, updates: { type?: 'productive' | 'neutral' | 'unproductive'; name?: string; color?: string }) => {
    try {
      const res = await api.put(`/categories/${id}`, updates);
      if (res.data.success) {
        await fetchCategories();
      }
    } catch (error) {
      console.error('Failed to update category', error);
      throw error;
    }
  };

  const deleteCategory = async (id: string) => {
    try {
      const res = await api.delete(`/categories/${id}`);
      if (res.data.success) {
        await fetchCategories();
      }
    } catch (error) {
      console.error('Failed to delete category', error);
      throw error;
    }
  };

  return (
    <CategoryContext.Provider value={{ categories, loading, fetchCategories, addCategory, updateCategory, deleteCategory }}>
      {children}
    </CategoryContext.Provider>
  );
};

export const useCategory = () => {
  const context = useContext(CategoryContext);
  if (!context) {
    throw new Error('useCategory must be used within a CategoryProvider');
  }
  return context;
};
