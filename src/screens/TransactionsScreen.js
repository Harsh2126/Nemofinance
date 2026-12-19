import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Modal, Alert, FlatList, RefreshControl,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { COLORS, SPACING, RADIUS, SHADOWS } from '../utils/theme';
import { useAuth } from '../context/AuthContext';
import { useFinance } from '../context/FinanceContext';
import { formatCurrency, formatDate, getCategoryEmoji, CATEGORIES } from '../utils/helpers';
import GradientCard from '../components/GradientCard';
import PrimaryButton from '../components/PrimaryButton';

const FILTER_TYPES = ['All', 'Income', 'Expense'];

const normalizeFilter = (raw) => {
  if (!raw) return 'All';
  const lower = String(raw).toLowerCase();
  if (lower === 'income') return 'Income';
  if (lower === 'expense') return 'Expense';
  return 'All';
};

const toDateInput = (date) => {
  const d = date ? new Date(date) : new Date();
  if (isNaN(d.getTime())) return new Date().toISOString().split('T')[0];
  return d.toISOString().split('T')[0];
};

export default function TransactionsScreen({ navigation, route }) {
  const { currency, currencySymbol } = useAuth();
  const { transactions, fetchTransactions, fetchSummary, addTransaction, updateTransaction, deleteTransaction } = useFinance();
  const [filter, setFilter] = useState(normalizeFilter(route.params?.type));
  const [refreshing, setRefreshing] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingTx, setEditingTx] = useState(null);
  const [form, setForm] = useState({
    description: '',
    amount: '',
    type: route.params?.type || 'expense',
    category: 'other',
    date: toDateInput(),
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (route.params?.type) {
      setFilter(normalizeFilter(route.params.type));
      setForm(f => ({ ...f, type: String(route.params.type).toLowerCase() === 'income' ? 'income' : 'expense' }));
    }
  }, [route.params?.type]);

  useFocusEffect(
    useCallback(() => {
      Promise.all([fetchTransactions(), fetchSummary()]);
    }, [fetchTransactions, fetchSummary])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([fetchTransactions(), fetchSummary()]);
    setRefreshing(false);
  };

  const filtered = transactions.filter(tx => {
    if (filter === 'All') return true;
    return tx.type === filter.toLowerCase();
  });

  const openAdd = (type) => {
    setEditingTx(null);
    setForm({
      description: '',
      amount: '',
      type: type || 'expense',
      category: 'other',
      date: toDateInput(),
    });
    setShowModal(true);
  };

  const openEdit = (tx) => {
    setEditingTx(tx);
    setForm({
      description: tx.description || '',
      amount: tx.amount !== undefined && tx.amount !== null ? String(tx.amount) : '',
      type: tx.type || 'expense',
      category: tx.type === 'income' ? 'income' : (tx.category || 'other'),
      date: toDateInput(tx.date),
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    const numericAmount = parseFloat(String(form.amount).replace(/,/g, ''));
    if (!form.description.trim() || !numericAmount || numericAmount <= 0) {
      return Alert.alert('Missing fields', 'Please enter a valid description and positive amount.');
    }
    const payload = {
      description: form.description.trim(),
      amount: numericAmount,
      type: form.type,
      category: form.type === 'income' ? 'income' : form.category,
      date: isNaN(new Date(form.date)) ? new Date() : new Date(form.date),
    };
    setSaving(true);
    try {
      if (editingTx) {
        await updateTransaction(editingTx._id, payload);
      } else {
        await addTransaction(payload);
      }
      setShowModal(false);
      setEditingTx(null);
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Could not save transaction.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (id) => {
    Alert.alert('Delete Transaction', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteTransaction(id);
          } catch (err) {
            Alert.alert('Error', err.response?.data?.message || 'Could not delete transaction.');
          }
        },
      },
    ]);
  };

  return (
    <LinearGradient colors={COLORS.bgGradient} style={styles.container}>
      <View style={styles.header}>
        {navigation.canGoBack() ? (
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconBtn}>
            <Ionicons name="arrow-back" size={20} color={COLORS.text} />
          </TouchableOpacity>
        ) : (
          <View style={styles.iconBtnSpacer} />
        )}
        <Text style={styles.title}>Transactions</Text>
        <TouchableOpacity onPress={() => openAdd()} style={styles.iconBtn}>
          <Ionicons name="add" size={22} color={COLORS.primaryDark} />
        </TouchableOpacity>
      </View>

      {/* Filter pills */}
      <View style={styles.filterRow}>
        {FILTER_TYPES.map(f => (
          <TouchableOpacity
            key={f}
            onPress={() => setFilter(f)}
            style={[styles.filterBtn, filter === f && styles.filterBtnActive]}
          >
            <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>{f}</Text>
          </TouchableOpacity>
        ))}
        <Text style={styles.countText}>{filtered.length} items</Text>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={item => item._id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primaryDark} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyEmoji}>🧾</Text>
            <Text style={styles.emptyText}>No transactions yet</Text>
            <TouchableOpacity onPress={() => openAdd()} style={styles.emptyBtn}>
              <Text style={styles.emptyBtnText}>Add your first transaction</Text>
            </TouchableOpacity>
          </View>
        }
        renderItem={({ item }) => (
          <GradientCard style={styles.txCard} onPress={() => openEdit(item)}>
            <View style={[styles.txIcon, { backgroundColor: (COLORS.categories[item.category] || COLORS.textMuted) + '22' }]}>
              <Text style={styles.txEmoji}>{getCategoryEmoji(item.category)}</Text>
            </View>
            <View style={styles.txInfo}>
              <Text style={styles.txDesc} numberOfLines={1}>{item.description}</Text>
              <Text style={styles.txMeta} numberOfLines={1}>
                {formatDate(item.date)} • {item.category.charAt(0).toUpperCase() + item.category.slice(1)}
                {item.source === 'bank_statement' ? ' • PDF' : ''}
              </Text>
            </View>
            <Text style={[styles.txAmount, { color: item.type === 'income' ? COLORS.income : COLORS.expense }]}>
              {item.type === 'income' ? '+' : '-'}{formatCurrency(item.amount, currency)}
            </Text>
            <TouchableOpacity onPress={() => openEdit(item)} style={styles.deleteBtn}>
              <Ionicons name="pencil-outline" size={16} color={COLORS.primaryDark} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => handleDelete(item._id)} style={styles.deleteBtn}>
              <Ionicons name="trash-outline" size={16} color={COLORS.textMuted} />
            </TouchableOpacity>
          </GradientCard>
        )}
      />

      {/* FABs */}
      <View style={styles.fabs}>
        <TouchableOpacity onPress={() => openAdd('income')} style={[styles.fab, { backgroundColor: COLORS.mint, borderColor: COLORS.primary }]}>
          <Ionicons name="arrow-down" size={16} color={COLORS.mintText} />
          <Text style={[styles.fabText, { color: COLORS.mintText }]}>Income</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => openAdd('expense')} style={[styles.fab, { backgroundColor: COLORS.coralBg, borderColor: COLORS.coral }]}>
          <Ionicons name="arrow-up" size={16} color={COLORS.coralText} />
          <Text style={[styles.fabText, { color: COLORS.coralText }]}>Expense</Text>
        </TouchableOpacity>
      </View>

      {/* Add Modal */}
      <Modal visible={showModal} animationType="slide" transparent onRequestClose={() => setShowModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{editingTx ? 'Edit Transaction' : 'Add Transaction'}</Text>
              <TouchableOpacity onPress={() => { setShowModal(false); setEditingTx(null); }} style={styles.modalClose}>
                <Ionicons name="close" size={20} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.typeToggle}>
              {['income', 'expense'].map(t => (
                <TouchableOpacity
                  key={t}
                  onPress={() => setForm(f => ({ ...f, type: t }))}
                  style={[
                    styles.typeBtn,
                    form.type === t && {
                      backgroundColor: t === 'income' ? COLORS.mint : COLORS.coralBg,
                      borderColor: t === 'income' ? COLORS.primary : COLORS.coral,
                    },
                  ]}
                >
                  <Text style={[
                    styles.typeBtnText,
                    form.type === t && { color: t === 'income' ? COLORS.mintText : COLORS.coralText },
                  ]}>
                    {t.charAt(0).toUpperCase() + t.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TextInput style={styles.modalInput} placeholder="Description" placeholderTextColor={COLORS.textMuted} value={form.description} onChangeText={v => setForm(f => ({ ...f, description: v }))} />
            <TextInput style={styles.modalInput} placeholder={`Amount (${currencySymbol})`} placeholderTextColor={COLORS.textMuted} value={form.amount} onChangeText={v => setForm(f => ({ ...f, amount: v }))} keyboardType="numeric" />
            <TextInput style={styles.modalInput} placeholder="Date (YYYY-MM-DD)" placeholderTextColor={COLORS.textMuted} value={form.date} onChangeText={v => setForm(f => ({ ...f, date: v }))} />

            {form.type === 'expense' && (
              <>
                <Text style={styles.modalLabel}>Category</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catScroll}>
                  {CATEGORIES.map(cat => (
                    <TouchableOpacity
                      key={cat}
                      onPress={() => setForm(f => ({ ...f, category: cat }))}
                      style={[styles.catChip, form.category === cat && styles.catChipActive]}
                    >
                      <Text style={[styles.catChipText, form.category === cat && styles.catChipTextActive]}>
                        {getCategoryEmoji(cat)} {cat}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </>
            )}

            <PrimaryButton
              title={editingTx ? 'Update Transaction' : 'Save Transaction'}
              onPress={handleSave}
              loading={saving}
              style={styles.saveBtn}
            />
          </View>
        </View>
      </Modal>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingTop: 56,
    paddingBottom: SPACING.md,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.card,
  },
  iconBtnSpacer: { width: 38, height: 38 },
  title: { color: COLORS.text, fontSize: 20, fontWeight: '800', letterSpacing: -0.3 },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    gap: 8,
    marginBottom: SPACING.md,
  },
  filterBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  filterBtnActive: { backgroundColor: COLORS.mint, borderColor: COLORS.primary },
  filterText: { color: COLORS.textSecondary, fontSize: 13, fontWeight: '700' },
  filterTextActive: { color: COLORS.mintText },
  countText: { marginLeft: 'auto', color: COLORS.textMuted, fontSize: 12, fontWeight: '600' },
  list: { paddingHorizontal: SPACING.lg, paddingBottom: 160 },
  txCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
    gap: SPACING.sm,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  txIcon: { width: 42, height: 42, borderRadius: RADIUS.md, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  txEmoji: { fontSize: 19 },
  txInfo: { flex: 1, minWidth: 0, justifyContent: 'center' },
  txDesc: { color: COLORS.text, fontSize: 14, fontWeight: '700' },
  txMeta: { color: COLORS.textMuted, fontSize: 12, marginTop: 2, fontWeight: '500' },
  txAmount: { fontSize: 14, fontWeight: '800', flexShrink: 0, textAlign: 'right' },
  deleteBtn: { padding: 6, flexShrink: 0 },
  fabs: { position: 'absolute', bottom: 92, right: SPACING.lg, flexDirection: 'row', gap: 8 },
  fab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    ...SHADOWS.card,
  },
  fabText: { fontSize: 13, fontWeight: '800' },
  empty: { alignItems: 'center', paddingTop: 80, gap: SPACING.md },
  emptyEmoji: { fontSize: 48 },
  emptyText: { color: COLORS.textSecondary, fontSize: 16, fontWeight: '600' },
  emptyBtn: { backgroundColor: COLORS.primary, paddingHorizontal: 24, paddingVertical: 12, borderRadius: RADIUS.full },
  emptyBtnText: { color: COLORS.text, fontWeight: '800' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(37, 50, 56, 0.35)', justifyContent: 'flex-end' },
  modalContent: {
    backgroundColor: COLORS.paper,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    padding: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: 38,
    borderTopWidth: 1,
    borderColor: COLORS.border,
  },
  modalHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: COLORS.border, alignSelf: 'center', marginBottom: SPACING.md },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.md },
  modalTitle: { color: COLORS.text, fontSize: 20, fontWeight: '800' },
  modalClose: { width: 34, height: 34, borderRadius: 17, backgroundColor: COLORS.background, alignItems: 'center', justifyContent: 'center' },
  typeToggle: { flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.md },
  typeBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  typeBtnText: { color: COLORS.textSecondary, fontWeight: '700' },
  modalInput: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    color: COLORS.text,
    paddingHorizontal: SPACING.md,
    paddingVertical: 14,
    marginBottom: SPACING.sm,
    fontSize: 15,
    fontWeight: '600',
  },
  modalLabel: { color: COLORS.textSecondary, fontSize: 13, fontWeight: '700', marginBottom: 8, marginTop: 4 },
  catScroll: { marginBottom: SPACING.md },
  catChip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 8,
  },
  catChipActive: { backgroundColor: COLORS.mint, borderColor: COLORS.primary },
  catChipText: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '600' },
  catChipTextActive: { color: COLORS.mintText, fontWeight: '800' },
  saveBtn: { marginTop: SPACING.sm },
});
