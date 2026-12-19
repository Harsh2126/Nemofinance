import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';

const FinanceContext = createContext();

const EMPTY_SUMMARY = {
  income: 0,
  expenses: 0,
  balance: 0,
  byCategory: {},
  count: 0,
  allTime: { income: 0, expenses: 0, balance: 0, byCategory: {}, count: 0 },
};

const sortByNewest = (list) =>
  [...list].sort((a, b) => {
    const diff = new Date(b.date) - new Date(a.date);
    if (diff !== 0) return diff;
    return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
  });

export const FinanceProvider = ({ children }) => {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState([]);
  const [summary, setSummary] = useState(EMPTY_SUMMARY);
  const [budget, setBudget] = useState(null);
  const [savingsGoals, setSavingsGoals] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchSummary = useCallback(async () => {
    try {
      const res = await api.get('/transactions/summary');
      setSummary({
        ...EMPTY_SUMMARY,
        ...res.data,
        allTime: res.data.allTime || {
          income: res.data.income || 0,
          expenses: res.data.expenses || 0,
          balance: res.data.balance || 0,
          byCategory: res.data.byCategory || {},
          count: res.data.count || 0,
        },
      });
    } catch (err) {
      console.error(err);
    }
  }, []);

  const fetchTransactions = useCallback(async (params = {}) => {
    try {
      setLoading(true);
      const res = await api.get('/transactions', { params });
      setTransactions(sortByNewest(res.data.transactions || []));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchBudget = useCallback(async () => {
    try {
      const res = await api.get('/budget/current');
      setBudget(res.data.budget);
    } catch (err) {
      console.error(err);
    }
  }, []);

  const fetchSavingsGoals = useCallback(async () => {
    try {
      const res = await api.get('/savings');
      setSavingsGoals(res.data.goals || []);
    } catch (err) {
      console.error(err);
    }
  }, []);

  const refreshAll = useCallback(async () => {
    await Promise.all([
      fetchSummary(),
      fetchTransactions(),
      fetchBudget(),
      fetchSavingsGoals(),
    ]);
  }, [fetchSummary, fetchTransactions, fetchBudget, fetchSavingsGoals]);

  // Reset state on logout / user switch and sync fresh data for the active user
  useEffect(() => {
    if (!user?.id) {
      setTransactions([]);
      setSummary(EMPTY_SUMMARY);
      setBudget(null);
      setSavingsGoals([]);
      return;
    }
    refreshAll();
  }, [user?.id, refreshAll]);

  const addTransaction = async (data) => {
    const res = await api.post('/transactions', data);
    const created = res.data.transaction;
    setTransactions(prev => sortByNewest([created, ...prev.filter(t => t._id !== created._id)]));
    await fetchSummary();
    return created;
  };

  const updateTransaction = async (id, data) => {
    const res = await api.put(`/transactions/${id}`, data);
    const updated = res.data.transaction;
    setTransactions(prev => sortByNewest(prev.map(t => t._id === id ? updated : t)));
    await fetchSummary();
    return updated;
  };

  const deleteTransaction = async (id) => {
    await api.delete(`/transactions/${id}`);
    setTransactions(prev => prev.filter(t => t._id !== id));
    await fetchSummary();
  };

  const updateBudget = async (data) => {
    const res = await api.put('/budget/current', data);
    setBudget(res.data.budget);
    return res.data.budget;
  };

  const addSavingsGoal = async (data) => {
    const res = await api.post('/savings', data);
    setSavingsGoals(prev => [res.data.goal, ...prev]);
    return res.data.goal;
  };

  const updateSavingsGoal = async (id, data) => {
    const res = await api.put(`/savings/${id}`, data);
    setSavingsGoals(prev => prev.map(g => g._id === id ? res.data.goal : g));
    return res.data.goal;
  };

  const deleteSavingsGoal = async (id) => {
    await api.delete(`/savings/${id}`);
    setSavingsGoals(prev => prev.filter(g => g._id !== id));
  };

  return (
    <FinanceContext.Provider value={{
      transactions, summary, budget, savingsGoals, loading,
      refreshAll, fetchSummary, fetchTransactions,
      addTransaction, updateTransaction, deleteTransaction,
      fetchBudget, updateBudget,
      fetchSavingsGoals, addSavingsGoal, updateSavingsGoal, deleteSavingsGoal,
    }}>
      {children}
    </FinanceContext.Provider>
  );
};

export const useFinance = () => useContext(FinanceContext);
