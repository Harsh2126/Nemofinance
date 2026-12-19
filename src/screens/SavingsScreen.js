import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Modal, Alert, RefreshControl } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { COLORS, SPACING, RADIUS, SHADOWS } from '../utils/theme';
import { useAuth } from '../context/AuthContext';
import { useFinance } from '../context/FinanceContext';
import { formatCurrency } from '../utils/helpers';
import NemoFace from '../components/NemoFace';
import GradientCard from '../components/GradientCard';
import PrimaryButton from '../components/PrimaryButton';

const GOAL_EMOJIS = ['🎯', '🏠', '🚗', '✈️', '💍', '📱', '🎓', '💰', '🏖️', '🛍️'];
const GOAL_COLORS = ['#00C9B7', '#B69CFF', '#F5C445', '#FF829E', '#56CCF2', '#34D399', '#6C9EFF', '#F2B705'];

export default function SavingsScreen({ navigation }) {
  const { currency, currencySymbol } = useAuth();
  const { savingsGoals, fetchSavingsGoals, addSavingsGoal, updateSavingsGoal, deleteSavingsGoal } = useFinance();
  const [showModal, setShowModal] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState(null);
  const [addAmount, setAddAmount] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ title: '', targetAmount: '', currentAmount: '', emoji: '🎯', color: '#00C9B7' });

  useFocusEffect(
    useCallback(() => {
      fetchSavingsGoals();
    }, [fetchSavingsGoals])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchSavingsGoals();
    setRefreshing(false);
  };

  const openCreateModal = () => {
    setEditingGoal(null);
    setForm({ title: '', targetAmount: '', currentAmount: '', emoji: '🎯', color: '#00C9B7' });
    setShowModal(true);
  };

  const openEditModal = (goal) => {
    setEditingGoal(goal);
    setForm({
      title: goal.title || '',
      targetAmount: goal.targetAmount !== undefined ? String(goal.targetAmount) : '',
      currentAmount: goal.currentAmount !== undefined ? String(goal.currentAmount) : '',
      emoji: goal.emoji || '🎯',
      color: goal.color || '#00C9B7',
    });
    setShowModal(true);
  };

  const handleAdd = async () => {
    const target = parseFloat(String(form.targetAmount).replace(/,/g, ''));
    const current = Math.max(0, parseFloat(String(form.currentAmount).replace(/,/g, '')) || 0);
    if (!form.title.trim() || !Number.isFinite(target) || target <= 0) {
      return Alert.alert('Missing fields', 'Please enter a valid title and positive target amount.');
    }
    const payload = {
      title: form.title.trim(),
      targetAmount: target,
      currentAmount: current,
      emoji: form.emoji,
      color: form.color,
    };
    setSaving(true);
    try {
      if (editingGoal) {
        await updateSavingsGoal(editingGoal._id, payload);
      } else {
        await addSavingsGoal(payload);
      }
      setShowModal(false);
      setEditingGoal(null);
      setForm({ title: '', targetAmount: '', currentAmount: '', emoji: '🎯', color: '#00C9B7' });
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Could not save goal.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddFunds = async () => {
    const amt = parseFloat(String(addAmount).replace(/,/g, ''));
    if (!selectedGoal || !Number.isFinite(amt) || amt <= 0) {
      return Alert.alert('Invalid amount', 'Please enter a positive amount to add.');
    }
    setSaving(true);
    try {
      const newAmount = selectedGoal.currentAmount + amt;
      await updateSavingsGoal(selectedGoal._id, {
        currentAmount: newAmount,
        completed: newAmount >= selectedGoal.targetAmount,
      });
      setShowAddModal(false);
      setAddAmount('');
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Could not update goal.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (id) => {
    Alert.alert('Delete Goal', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteSavingsGoal(id);
          } catch (err) {
            Alert.alert('Error', err.response?.data?.message || 'Could not delete goal.');
          }
        },
      },
    ]);
  };

  const totalSaved = savingsGoals.reduce((s, g) => s + g.currentAmount, 0);
  const totalTarget = savingsGoals.reduce((s, g) => s + g.targetAmount, 0);

  return (
    <LinearGradient colors={COLORS.bgGradient} style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={20} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Savings goals</Text>
        <TouchableOpacity onPress={openCreateModal} style={styles.iconBtn}>
          <Ionicons name="add" size={22} color={COLORS.primaryDark} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primaryDark} />}
      >
        {/* Summary card with Nemo Jar mascot */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.summaryLabel}>TOTAL SAVED</Text>
              <Text style={styles.summaryAmount}>{formatCurrency(totalSaved, currency)}</Text>
              <Text style={styles.summaryTarget}>of {formatCurrency(totalTarget, currency)} target</Text>
            </View>
            <NemoFace variant="jar" size={76} animate={true} />
          </View>
          {totalTarget > 0 && (
            <View style={styles.summaryProgressBg}>
              <View style={[styles.summaryProgressFill, { width: `${Math.min(100, (totalSaved / totalTarget) * 100)}%` }]} />
            </View>
          )}
        </View>

        {savingsGoals.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyEmoji}>🫙</Text>
            <Text style={styles.emptyText}>No savings goals yet</Text>
            <TouchableOpacity onPress={openCreateModal} style={styles.emptyBtn}>
              <Text style={styles.emptyBtnText}>Create your first goal</Text>
            </TouchableOpacity>
          </View>
        ) : (
          savingsGoals.map(goal => {
            const progress = goal.targetAmount > 0 ? Math.min(1, goal.currentAmount / goal.targetAmount) : 0;
            return (
              <GradientCard key={goal._id} style={styles.goalCard}>
                <View style={styles.goalHeader}>
                  <View style={styles.goalLeft}>
                    <View style={[styles.goalEmojiBox, { backgroundColor: (goal.color || COLORS.primary) + '24' }]}>
                      <Text style={styles.goalEmoji}>{goal.emoji}</Text>
                    </View>
                    <View>
                      <Text style={styles.goalTitle}>{goal.title}</Text>
                      {goal.completed && <Text style={styles.completedBadge}>✅ Completed!</Text>}
                    </View>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <TouchableOpacity onPress={() => openEditModal(goal)} style={{ padding: 4 }}>
                      <Ionicons name="pencil-outline" size={18} color={COLORS.primaryDark} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleDelete(goal._id)} style={{ padding: 4 }}>
                      <Ionicons name="trash-outline" size={18} color={COLORS.textMuted} />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.goalProgressBg}>
                  <View style={[styles.goalProgressFill, { width: `${progress * 100}%`, backgroundColor: goal.color || COLORS.primary }]} />
                </View>

                <View style={styles.goalFooter}>
                  <Text style={styles.goalCurrent}>{formatCurrency(goal.currentAmount, currency)}</Text>
                  <Text style={styles.goalPercent}>{(progress * 100).toFixed(0)}%</Text>
                  <Text style={styles.goalTarget}>{formatCurrency(goal.targetAmount, currency)}</Text>
                </View>

                {!goal.completed && (
                  <TouchableOpacity
                    onPress={() => { setSelectedGoal(goal); setShowAddModal(true); }}
                    style={[styles.addFundsBtn, { borderColor: goal.color || COLORS.primary }]}
                  >
                    <Ionicons name="add" size={16} color={goal.color || COLORS.primaryDark} />
                    <Text style={[styles.addFundsText, { color: COLORS.text }]}>Add Funds</Text>
                  </TouchableOpacity>
                )}
              </GradientCard>
            );
          })
        )}
        <View style={{ height: 60 }} />
      </ScrollView>

      {/* Create Goal Modal */}
      <Modal visible={showModal} animationType="slide" transparent onRequestClose={() => setShowModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{editingGoal ? 'Edit Savings Goal' : 'New Savings Goal'}</Text>
              <TouchableOpacity onPress={() => { setShowModal(false); setEditingGoal(null); }} style={styles.modalClose}>
                <Ionicons name="close" size={20} color={COLORS.text} />
              </TouchableOpacity>
            </View>
            <TextInput style={styles.modalInput} placeholder="Goal title" placeholderTextColor={COLORS.textMuted} value={form.title} onChangeText={v => setForm(f => ({ ...f, title: v }))} />
            <TextInput style={styles.modalInput} placeholder={`Target amount (${currencySymbol})`} placeholderTextColor={COLORS.textMuted} value={form.targetAmount} onChangeText={v => setForm(f => ({ ...f, targetAmount: v }))} keyboardType="numeric" />
            <TextInput style={styles.modalInput} placeholder={`Current savings (${currencySymbol})`} placeholderTextColor={COLORS.textMuted} value={form.currentAmount} onChangeText={v => setForm(f => ({ ...f, currentAmount: v }))} keyboardType="numeric" />
            <Text style={styles.modalLabel}>Choose Emoji</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.emojiScroll}>
              {GOAL_EMOJIS.map(e => (
                <TouchableOpacity key={e} onPress={() => setForm(f => ({ ...f, emoji: e }))} style={[styles.emojiBtn, form.emoji === e && styles.emojiBtnActive]}>
                  <Text style={styles.emojiText}>{e}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <Text style={styles.modalLabel}>Choose Color</Text>
            <View style={styles.colorRow}>
              {GOAL_COLORS.map(c => (
                <TouchableOpacity key={c} onPress={() => setForm(f => ({ ...f, color: c }))} style={[styles.colorBtn, { backgroundColor: c }, form.color === c && styles.colorBtnActive]} />
              ))}
            </View>
            <PrimaryButton
              title={editingGoal ? 'Update Goal' : 'Create Goal'}
              onPress={handleAdd}
              loading={saving}
              style={styles.saveBtn}
            />
          </View>
        </View>
      </Modal>

      {/* Add Funds Modal */}
      <Modal visible={showAddModal} animationType="slide" transparent onRequestClose={() => setShowAddModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add to {selectedGoal?.title}</Text>
              <TouchableOpacity onPress={() => setShowAddModal(false)} style={styles.modalClose}>
                <Ionicons name="close" size={20} color={COLORS.text} />
              </TouchableOpacity>
            </View>
            <TextInput style={styles.modalInput} placeholder={`Amount to add (${currencySymbol})`} placeholderTextColor={COLORS.textMuted} value={addAmount} onChangeText={setAddAmount} keyboardType="numeric" autoFocus />
            <PrimaryButton title="Add Funds" onPress={handleAddFunds} loading={saving} style={styles.saveBtn} />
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
  title: { color: COLORS.text, fontSize: 20, fontWeight: '800', letterSpacing: -0.3 },
  scroll: { paddingHorizontal: SPACING.lg, paddingBottom: 40 },
  summaryCard: {
    marginBottom: SPACING.lg,
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.mint,
    borderWidth: 1,
    borderColor: '#BCEFE4',
    padding: SPACING.lg,
    ...SHADOWS.card,
  },
  summaryRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  summaryLabel: { color: COLORS.primaryDark, fontSize: 11, fontWeight: '800', letterSpacing: 1.2, marginBottom: 4 },
  summaryAmount: { color: COLORS.mintText, fontSize: 32, fontWeight: '800', letterSpacing: -0.6 },
  summaryTarget: { color: COLORS.primaryDark, fontSize: 13, fontWeight: '600', marginTop: 2 },
  summaryProgressBg: { height: 8, backgroundColor: 'rgba(255,255,255,0.8)', borderRadius: 4, marginTop: SPACING.md },
  summaryProgressFill: { height: 8, backgroundColor: COLORS.primary, borderRadius: 4 },
  empty: { alignItems: 'center', paddingTop: 60, gap: SPACING.md },
  emptyEmoji: { fontSize: 48 },
  emptyText: { color: COLORS.textSecondary, fontSize: 16, fontWeight: '600' },
  emptyBtn: { backgroundColor: COLORS.primary, paddingHorizontal: 24, paddingVertical: 12, borderRadius: RADIUS.full },
  emptyBtnText: { color: COLORS.text, fontWeight: '800' },
  goalCard: { marginBottom: SPACING.md, gap: 10 },
  goalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  goalLeft: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  goalEmojiBox: { width: 44, height: 44, borderRadius: RADIUS.md, alignItems: 'center', justifyContent: 'center' },
  goalEmoji: { fontSize: 22 },
  goalTitle: { color: COLORS.text, fontSize: 16, fontWeight: '800' },
  completedBadge: { color: COLORS.primaryDark, fontSize: 12, fontWeight: '700' },
  goalProgressBg: { height: 8, backgroundColor: COLORS.background, borderRadius: 4 },
  goalProgressFill: { height: 8, borderRadius: 4 },
  goalFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  goalCurrent: { color: COLORS.text, fontSize: 14, fontWeight: '800' },
  goalPercent: { color: COLORS.primaryDark, fontSize: 13, fontWeight: '700' },
  goalTarget: { color: COLORS.textMuted, fontSize: 13, fontWeight: '600' },
  addFundsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 9,
    borderRadius: RADIUS.full,
    borderWidth: 1.5,
    backgroundColor: COLORS.paper,
    marginTop: 4,
  },
  addFundsText: { fontSize: 13, fontWeight: '800' },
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
  modalTitle: { color: COLORS.text, fontSize: 19, fontWeight: '800', flex: 1, paddingRight: 8 },
  modalClose: { width: 34, height: 34, borderRadius: 17, backgroundColor: COLORS.background, alignItems: 'center', justifyContent: 'center' },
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
  modalLabel: { color: COLORS.textSecondary, fontSize: 13, fontWeight: '700', marginBottom: 8, marginTop: SPACING.sm },
  emojiScroll: { marginBottom: SPACING.sm },
  emojiBtn: { width: 44, height: 44, borderRadius: RADIUS.md, alignItems: 'center', justifyContent: 'center', marginRight: 8, backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border },
  emojiBtnActive: { backgroundColor: COLORS.mint, borderColor: COLORS.primary },
  emojiText: { fontSize: 22 },
  colorRow: { flexDirection: 'row', gap: 10, marginBottom: SPACING.md },
  colorBtn: { width: 32, height: 32, borderRadius: 16 },
  colorBtnActive: { borderWidth: 3, borderColor: COLORS.text },
  saveBtn: { marginTop: SPACING.sm },
});
