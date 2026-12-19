import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, RefreshControl } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { COLORS, SPACING, RADIUS, SHADOWS } from '../utils/theme';
import { useAuth } from '../context/AuthContext';
import { useFinance } from '../context/FinanceContext';
import { formatCurrency, getCategoryEmoji, CATEGORIES } from '../utils/helpers';
import GradientCard from '../components/GradientCard';
import PrimaryButton from '../components/PrimaryButton';

const ESSENTIAL_CATS = ['rent', 'groceries', 'transportation', 'utilities', 'healthcare'];

export default function BudgetScreen({ navigation }) {
  const { user, currency } = useAuth();
  const { budget, summary, fetchBudget, fetchSummary, updateBudget } = useFinance();
  const [editing, setEditing] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);

  useFocusEffect(
    useCallback(() => {
      Promise.all([fetchBudget(), fetchSummary()]);
    }, [fetchBudget, fetchSummary])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([fetchBudget(), fetchSummary()]);
    setRefreshing(false);
  };

  const resetForm = useCallback(() => {
    if (budget) {
      setForm({
        totalBudget: budget.totalBudget ? String(budget.totalBudget) : '',
        categories: Object.fromEntries(CATEGORIES.map(c => [c, budget.categories?.[c] ? String(budget.categories[c]) : ''])),
      });
    }
  }, [budget]);

  useEffect(() => {
    resetForm();
  }, [resetForm]);

  const handleToggleEdit = () => {
    if (editing) resetForm();
    setEditing(!editing);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const categories = Object.fromEntries(
        CATEGORIES.map(c => [c, Math.max(0, parseFloat(String(form.categories?.[c] || '').replace(/,/g, '')) || 0)])
      );
      const rawTotal = Math.max(0, parseFloat(String(form.totalBudget || '').replace(/,/g, '')) || 0);
      const catSum = Object.values(categories).reduce((s, v) => s + v, 0);
      await updateBudget({
        totalBudget: rawTotal > 0 ? rawTotal : catSum,
        categories,
      });
      setEditing(false);
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Could not save budget.');
    } finally {
      setSaving(false);
    }
  };

  // Match Dashboard's active period so numbers always agree across screens
  const hasMonthData = (summary.count || 0) > 0 || (summary.income || 0) > 0 || (summary.expenses || 0) > 0;
  const activeSummary = (!hasMonthData && (summary.allTime?.count || 0) > 0) ? summary.allTime : summary;
  const periodLabel = (!hasMonthData && (summary.allTime?.count || 0) > 0) ? 'ALL TIME' : 'THIS MONTH';

  const totalSpent = activeSummary.expenses || 0;
  const totalBudget = budget?.totalBudget || 0;
  const budgetProgress = totalBudget > 0 ? Math.min(1, totalSpent / totalBudget) : 0;
  const budgetColor = budgetProgress > 0.9 ? COLORS.expense : budgetProgress > 0.7 ? COLORS.warning : COLORS.primary;

  // Kip-style 3-segment paycheck allocation
  const essentialsSpend = ESSENTIAL_CATS.reduce((s, c) => s + (activeSummary.byCategory?.[c] || 0), 0);
  const otherSpend = Math.max(0, totalSpent - essentialsSpend);
  const paycheckBase = Math.max(activeSummary.income || 0, user?.profile?.monthlyIncome || 0, totalSpent);
  const savingsAmt = Math.max(0, paycheckBase - totalSpent);
  const essPct = paycheckBase > 0 ? (essentialsSpend / paycheckBase) * 100 : 34;
  const savPct = paycheckBase > 0 ? (savingsAmt / paycheckBase) * 100 : 33;
  const spendPct = paycheckBase > 0 ? (otherSpend / paycheckBase) * 100 : 33;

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
        <Text style={styles.title}>Your paycheck</Text>
        <TouchableOpacity onPress={handleToggleEdit} style={styles.iconBtn}>
          <Ionicons name={editing ? 'close' : 'pencil'} size={19} color={COLORS.primaryDark} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primaryDark} />}
      >
        {/* 3-segment Paycheck Allocation Bar */}
        <GradientCard style={styles.allocCard}>
          <Text style={styles.allocEyebrow}>PAYCHECK SPLIT • {periodLabel}</Text>
          <View style={styles.allocBar}>
            <View style={[styles.allocSeg, { flex: Math.max(essPct, 4), backgroundColor: COLORS.primary }]} />
            <View style={[styles.allocSeg, { flex: Math.max(savPct, 4), backgroundColor: COLORS.lavender }]} />
            <View style={[styles.allocSeg, { flex: Math.max(spendPct, 4), backgroundColor: COLORS.yellow }]} />
          </View>
          <View style={styles.legendRow}>
            <LegendItem color={COLORS.primary} label="Essentials" value={formatCurrency(essentialsSpend, currency)} />
            <LegendItem color={COLORS.lavender} label="Savings" value={formatCurrency(savingsAmt, currency)} />
            <LegendItem color={COLORS.yellow} label="Spending" value={formatCurrency(otherSpend, currency)} />
          </View>
        </GradientCard>

        {/* Overall Monthly Budget */}
        <View style={styles.overallCard}>
          <Text style={styles.overallLabel}>Monthly Budget</Text>
          {editing ? (
            <TextInput
              style={styles.budgetInput}
              value={form.totalBudget}
              onChangeText={v => setForm(f => ({ ...f, totalBudget: v }))}
              keyboardType="numeric"
              placeholder="Set budget"
              placeholderTextColor="rgba(0, 77, 70, 0.45)"
            />
          ) : (
            <Text style={styles.overallAmount}>{formatCurrency(totalBudget, currency)}</Text>
          )}
          <View style={styles.progressBg}>
            <View style={[styles.progressFill, { width: `${budgetProgress * 100}%`, backgroundColor: budgetColor }]} />
          </View>
          <View style={styles.overallRow}>
            <Text style={styles.overallSub}>Spent: {formatCurrency(totalSpent, currency)}</Text>
            <Text style={[styles.overallSub, { fontWeight: '800' }]}>
              {totalBudget > 0 ? `${(budgetProgress * 100).toFixed(0)}% used` : 'No budget set'}
            </Text>
            <Text style={styles.overallSub}>Left: {formatCurrency(Math.max(0, totalBudget - totalSpent), currency)}</Text>
          </View>
        </View>

        {/* Category Budgets */}
        <Text style={styles.sectionTitle}>Category budgets</Text>
        {CATEGORIES.map(cat => {
          const catBudget = budget?.categories?.[cat] || 0;
          const catSpent = activeSummary.byCategory?.[cat] || 0;
          const catProgress = catBudget > 0 ? Math.min(1, catSpent / catBudget) : 0;
          const catColor = catProgress > 0.9 ? COLORS.expense : catProgress > 0.7 ? COLORS.warning : COLORS.categories[cat] || COLORS.primary;

          return (
            <GradientCard key={cat} style={styles.catCard}>
              <View style={styles.catHeader}>
                <View style={styles.catLeft}>
                  <View style={[styles.catEmojiWrap, { backgroundColor: (COLORS.categories[cat] || COLORS.primary) + '22' }]}>
                    <Text style={styles.catEmoji}>{getCategoryEmoji(cat)}</Text>
                  </View>
                  <Text style={styles.catName}>{cat.charAt(0).toUpperCase() + cat.slice(1)}</Text>
                </View>
                {editing ? (
                  <TextInput
                    style={styles.catInput}
                    value={form.categories?.[cat] || ''}
                    onChangeText={v => setForm(f => ({ ...f, categories: { ...f.categories, [cat]: v } }))}
                    keyboardType="numeric"
                    placeholder="0"
                    placeholderTextColor={COLORS.textMuted}
                  />
                ) : (
                  <View style={styles.catAmounts}>
                    <Text style={styles.catSpent}>{formatCurrency(catSpent, currency)}</Text>
                    <Text style={styles.catBudget}>/ {formatCurrency(catBudget, currency)}</Text>
                  </View>
                )}
              </View>
              {catBudget > 0 && (
                <View style={styles.catProgressBg}>
                  <View style={[styles.catProgressFill, { width: `${catProgress * 100}%`, backgroundColor: catColor }]} />
                </View>
              )}
            </GradientCard>
          );
        })}

        {editing && (
          <PrimaryButton title="Save Budget" onPress={handleSave} loading={saving} style={styles.saveBtn} />
        )}

        <View style={{ height: 110 }} />
      </ScrollView>
    </LinearGradient>
  );
}

const LegendItem = ({ color, label, value }) => (
  <View style={styles.legendItem}>
    <View style={styles.legendTop}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Text style={styles.legendLabel}>{label}</Text>
    </View>
    <Text style={styles.legendValue} numberOfLines={1}>{value}</Text>
  </View>
);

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
  scroll: { paddingHorizontal: SPACING.lg, paddingBottom: 40 },
  allocCard: { marginBottom: SPACING.md, gap: 12 },
  allocEyebrow: { color: COLORS.primaryDark, fontSize: 11, fontWeight: '800', letterSpacing: 1.2 },
  allocBar: { flexDirection: 'row', height: 14, borderRadius: 7, overflow: 'hidden', gap: 3 },
  allocSeg: { borderRadius: 7 },
  legendRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  legendItem: { flex: 1 },
  legendTop: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 2 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendLabel: { color: COLORS.textSecondary, fontSize: 11, fontWeight: '700' },
  legendValue: { color: COLORS.text, fontSize: 13, fontWeight: '800' },
  overallCard: {
    marginBottom: SPACING.lg,
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.mint,
    borderWidth: 1,
    borderColor: '#BCEFE4',
    padding: SPACING.lg,
    ...SHADOWS.card,
  },
  overallLabel: { color: COLORS.mintText, fontSize: 13, fontWeight: '700', marginBottom: 4 },
  overallAmount: { color: COLORS.mintText, fontSize: 34, fontWeight: '800', marginBottom: SPACING.md, letterSpacing: -0.6 },
  budgetInput: {
    color: COLORS.mintText,
    fontSize: 32,
    fontWeight: '800',
    marginBottom: SPACING.md,
    borderBottomWidth: 2,
    borderBottomColor: COLORS.primaryDark,
    paddingVertical: 4,
  },
  progressBg: { height: 8, backgroundColor: 'rgba(255,255,255,0.75)', borderRadius: 4, marginBottom: SPACING.sm },
  progressFill: { height: 8, borderRadius: 4 },
  overallRow: { flexDirection: 'row', justifyContent: 'space-between' },
  overallSub: { color: COLORS.mintText, fontSize: 12, fontWeight: '600' },
  sectionTitle: { color: COLORS.text, fontSize: 18, fontWeight: '800', marginBottom: SPACING.sm, letterSpacing: -0.3 },
  catCard: { marginBottom: SPACING.sm, gap: 10 },
  catHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  catLeft: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  catEmojiWrap: { width: 38, height: 38, borderRadius: RADIUS.sm + 2, alignItems: 'center', justifyContent: 'center' },
  catEmoji: { fontSize: 18 },
  catName: { color: COLORS.text, fontSize: 15, fontWeight: '700' },
  catAmounts: { flexDirection: 'row', alignItems: 'baseline', gap: 4 },
  catSpent: { color: COLORS.text, fontSize: 14, fontWeight: '800' },
  catBudget: { color: COLORS.textMuted, fontSize: 12, fontWeight: '600' },
  catInput: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '800',
    borderBottomWidth: 2,
    borderBottomColor: COLORS.primary,
    minWidth: 84,
    textAlign: 'right',
    paddingVertical: 2,
  },
  catProgressBg: { height: 6, backgroundColor: COLORS.background, borderRadius: 3 },
  catProgressFill: { height: 6, borderRadius: 3 },
  saveBtn: { marginTop: SPACING.md },
});
