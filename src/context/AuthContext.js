import React, { createContext, useContext, useState, useEffect } from 'react';
import * as SecureStore from 'expo-secure-store';
import api from '../services/api';
import { getCurrencySymbol, DEFAULT_CURRENCY } from '../utils/helpers';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadUser(); }, []);

  const loadUser = async () => {
    try {
      const storedToken = await SecureStore.getItemAsync('token');
      if (storedToken) {
        setToken(storedToken);
        const res = await api.get('/user/me');
        setUser(res.data.user);
      }
    } catch (err) {
      await SecureStore.deleteItemAsync('token');
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    await SecureStore.setItemAsync('token', res.data.token);
    setToken(res.data.token);
    setUser(res.data.user);
    return res.data.user;
  };

  const register = async (name, email, password, currency = DEFAULT_CURRENCY) => {
    const res = await api.post('/auth/register', { name, email, password, currency });
    await SecureStore.setItemAsync('token', res.data.token);
    setToken(res.data.token);
    setUser(res.data.user);
    return res.data.user;
  };

  const updateProfile = async (profile) => {
    const res = await api.put('/user/profile', { profile });
    setUser(res.data.user);
    return res.data.user;
  };

  const updateCurrency = async (currency) => {
    const res = await api.put('/user/update', { currency });
    setUser(res.data.user);
    return res.data.user;
  };

  const updateUserInfo = async (data) => {
    const res = await api.put('/user/update', data);
    setUser(res.data.user);
    return res.data.user;
  };

  const logout = async () => {
    await SecureStore.deleteItemAsync('token');
    setToken(null);
    setUser(null);
  };

  const deleteAccount = async (password) => {
    const res = await api.delete('/user/account', { data: { password } });
    await SecureStore.deleteItemAsync('token');
    setToken(null);
    setUser(null);
    return res.data;
  };

  const refreshUser = async () => {
    const res = await api.get('/user/me');
    setUser(res.data.user);
    return res.data.user;
  };

  const currency = user?.currency || DEFAULT_CURRENCY;
  const currencySymbol = getCurrencySymbol(currency);

  return (
    <AuthContext.Provider value={{
      user, token, loading, currency, currencySymbol,
      login, register, logout, deleteAccount, updateProfile, updateCurrency, updateUserInfo, refreshUser,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
