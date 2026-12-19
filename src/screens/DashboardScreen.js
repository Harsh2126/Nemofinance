import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Animated, RefreshControl,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import Svg, { Circle, G } from 'react-native-svg';
import { COLORS, SPACING, RADIUS, SHADOWS } from '../utils/theme';
import { useAuth } from '../context/AuthContext';
import { useFinance } from '../context/FinanceContext';
import { formatCurrency, formatShortDate, getCategoryEmoji } from '../utils/helpers';
import NemoFace from '../components/NemoFace';
import GradientCard from '../components/GradientCard';

const INSIGHTS = [
  (s, p, curr) => s.expenses > s.income
    ? `You're spending ${formatCurrency(s.expenses - s.income, curr)} more than you earn in this period. Check your top categories below.`
    : null,
  (s, p, curr) => s.balance > 0
    ? `You have ${formatCurrency(s.balance, curr)} left. Moving a portion into a goal jar builds calm momentum.`
    : null,
  (s, p, curr) => s.byCategory?.subscriptions > 50
    ? `Subscriptions total ${formatCurrency(s.byCategory.subscriptions, curr)}. Worth a quick check?`
    : null,
  (s, p, curr) => p?.savings > 0
    ? `Your savings stand at ${formatCurrency(p.savings, curr)}. Nice steady progress!`
    : null,
];

const DonutChart = ({ data, total, currency, size = 204 }) => {
  if (!data.length || total <= 0) return null;
  const strokeWidth = 28;
  const radius = (size - strokeWidth) / 2 - 4;
  const cx = size / 2;
  const cy = size / 2;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <View style={donutStyles.wrap}>
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={size} height={size}>
          <G rotation="-90" origin={`${cx},${cy}`}>
            <Circle
              cx={cx}
              cy={cy}
              r={radius}
              fill="none"
              stroke={COLORS.background}
              strokeWidth={strokeWidth}
            />
            {data.map((item) => {
              const pct = item.value / total;
              const dash = pct * circumference;
              const gap = circumference - dash;
              const el = (
                <Circle
                  key={item.key}
                  cx={cx}
                  cy={cy}
                  r={radius}
                  fill="none"
                  stroke={item.color}
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${dash} ${gap}`}
                  strokeDashoffset={-offset * circumference}
                  strokeLinecap="butt"
                />
              );
              offset += pct;
              return el;
            })}
          </G>
        </Svg>
        <View style={donutStyles.center} pointerEvents="none">
          <Text style={donutStyles.centerLabel}>Total spent</Text>
          <Text style={donutStyles.centerValue} numberOfLines={1} adjustsFontSizeToFit>
            {formatCurrency(total, currency)}
          </Text>
          <Text style={donutStyles.centerSub}>{data.length} {data.length === 1 ? 'category' : 'categories'}</Text>
        </View>
      </View>

      <View style={donutStyles.legend}>
        {data.map((item) => {
          const pct = ((item.value / total) * 100).toFixed(0);
          return (
            <View key={item.key} style={donutStyles.legendItem}>
              <View style={[donutStyles.dot, { backgroundColor: item.color }]} />
              <Text style={donutStyles.legendName} numberOfLines={1}>
                {getCategoryEmoji(item.key)} {item.name}
              </Text>
              <Text style={donutStyles.legendAmt}>{formatCurrency(item.value, currency)}</Text>
              <Text style={donutStyles.legendPct}>{pct}%</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
};

const donutStyles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: SPACING.md },
  center: {
    position: 'absolute',
    width: 120,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerLabel: { color: COLORS.textMuted, fontSize: 11, fontWeight: '700', marginBottom: 2 },
  centerValue: { color: COLORS.text, fontSize: 17, fontWeight: '800', letterSpacing: -0.3 },
  centerSub: { color: COLORS.primaryDark, fontSize: 10, fontWeight: '700', marginTop: 2 },
  legend: { width: '100%', gap: 8 },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
  },
  dot: { width: 10, height: 10, borderRadius: 5, flexShrink: 0 },
  legendName: { flex: 1, color: COLORS.text, fontSize: 13, fontWeight: '700' },
  legendAmt: { color: COLORS.text, fontSize: 13, fontWeight: '800', flexShrink: 0 },
  legendPct: { color: COLORS.textMuted, fontSize: 12, fontWeight: '700', width: 34, textAlign: 'right', flexShrink: 0 },
});

export default function DashboardScreen({ navigation }) {
  const { user, currency } = useAuth();
  const { summary, transactions, savingsGoals, refreshAll } = useFinance();
  const [refreshing, setRefreshing] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(18)).current;

  const hasMonthData = (summary.count || 0) > 0 || (summary.income || 0) > 0 || (summary.expenses || 0) > 0;
  const displaySummary = (!hasMonthData && (summary.allTime?.count || 0) > 0) ? summary.allTime : summary;
  const periodLabel = (!hasMonthData && (summary.allTime?.count || 0) > 0) ? 'All Time' : 'This Month';

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 500, useNativeDriver: true }),
    ]).start();
  }, []);

  useFocusEffect(
    useCallback(() => {
      refreshAll();
    }, [refreshAll])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshAll();
    setRefreshing(false);
  };

  const insights = INSIGHTS.map(fn => fn(displaySummary, user?.profile, currency)).filter(Boolean);
  const recentTxs = transactions.slice(0, 5);

  const categoryRows = Object.entries(displaySummary.byCategory || {})
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([key, value]) => ({
      key,
      name: key.charAt(0).toUpperCase() + key.slice(1),
      value,
      color: COLORS.categories[key] || COLORS.textMuted,
    }));

  const totalCatSpend = categoryRows.reduce((s, r) => s + r.value, 0);
  const nemoVariant = displaySummary.balance >= 0 ? 'jar' : 'wave';
  const isNegative = displaySummary.balance < 0;

  return (
    <LinearGradient colors={COLORS.bgGradient} style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primaryDark} />}
      >
        <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <Text style={styles.eyebrow}>DASHBOARD • {periodLabel.toUpperCase()}</Text>
              <Text style={styles.title}>Hello, {user?.name?.split(' ')[0] || 'there'}.</Text>
            </View>
            <TouchableOpacity onPress={() => navigation.navigate('Chat')} activeOpacity={0.85}>
              <NemoFace variant={nemoVariant} size={50} animate={true} />
            </TouchableOpacity>
          </View>

          {/* Kip-style 2-column KPI grid */}
          <View style={styles.kpiGrid}>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>Income</Text>
              <Text style={[styles.kpiValue, { color: COLORS.primaryDark }]} numberOfLines={1}>
                {formatCurrency(displaySummary.income, currency)}
              </Text>
            </View>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>Expenses</Text>
              <Text style={[styles.kpiValue, { color: COLORS.text }]} numberOfLines={1}>
                {formatCurrency(displaySummary.expenses, currency)}
              </Text>
            </View>
          </View>

          {/* Full-width mint "Left" estimate card */}
          <View style={[styles.leftCard, isNegative && styles.leftCardNeg]}>
            <View style={styles.leftCardTop}>
              <Text style={[styles.leftLabel, isNegative && { color: COLORS.coralText }]}>
                {periodLabel === 'This Month' ? 'Left this month' : 'Net balance'}
              </Text>
              <View style={[styles.periodPill, isNegative && { backgroundColor: '#FFFFFF' }]}>
                <Text style={[styles.periodPillText, isNegative && { color: COLORS.coralText }]}>
                  {periodLabel}
                </Text>
              </View>
            </View>
            <Text style={[styles.leftValue, isNegative && { color: COLORS.coralText }]}>
              {isNegative ? '-' : ''}{formatCurrency(Math.abs(displaySummary.balance), currency)}
            </Text>
          </View>

          {/* Yellow insight banner */}
          {insights.length > 0 && (
            <TouchableOpacity
              onPress={() => navigation.navigate('Chat')}
              style={styles.insightCard}
              activeOpacity={0.85}
            >
              <View style={styles.insightIcon}>
                <Ionicons name="sparkles" size={18} color={COLORS.yellowText} />
              </View>
              <View style={styles.insightContent}>
                <Text style={styles.insightTitle}>Nemo's note</Text>
                <Text style={styles.insightText}>{insights[0]}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={COLORS.yellowText} />
            </TouchableOpacity>
          )}

          {/* Quick Actions */}
          <View style={styles.quickActions}>
            {[
              { icon: 'add-circle', label: 'Add Income', bg: COLORS.mint, fg: COLORS.mintText, screen: 'Transactions', params: { type: 'income' } },
              { icon: 'remove-circle', label: 'Add Expense', bg: COLORS.coralBg, fg: COLORS.coralText, screen: 'Transactions', params: { type: 'expense' } },
              { icon: 'wallet', label: 'Budget', bg: COLORS.lavenderBg, fg: COLORS.lavenderText, screen: 'Budget' },
              { icon: 'flag', label: 'Goals', bg: COLORS.yellowBg, fg: COLORS.yellowText, screen: 'Savings' },
            ].map(action => (
              <TouchableOpacity
                key={action.label}
                style={styles.quickAction}
                onPress={() => navigation.navigate(action.screen, action.params)}
                activeOpacity={0.8}
              >
                <View style={[styles.quickActionIcon, { backgroundColor: action.bg }]}>
                  <Ionicons name={action.icon} size={22} color={action.fg} />
                </View>
                <Text style={styles.quickActionLabel}>{action.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Kip-style Spending Doughnut Chart + all categories */}
          {categoryRows.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>
                {periodLabel === 'This Month' ? 'Where the month goes' : 'Spending breakdown'}
              </Text>
              <GradientCard style={styles.breakdownCard}>
                <DonutChart data={categoryRows} total={totalCatSpend} currency={currency} />
              </GradientCard>
            </View>
          )}

          {/* Savings Goals */}
          {savingsGoals.length > 0 && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Savings goals</Text>
                <TouchableOpacity onPress={() => navigation.navigate('Savings')}>
                  <Text style={styles.seeAll}>See all</Text>
                </TouchableOpacity>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.goalsScroll}>
                {savingsGoals.slice(0, 4).map(goal => {
                  const progress = goal.targetAmount > 0 ? Math.min(1, goal.currentAmount / goal.targetAmount) : 0;
                  return (
                    <GradientCard
                      key={goal._id}
                      style={styles.goalCard}
                      onPress={() => navigation.navigate('Savings')}
                    >
                      <Text style={styles.goalEmoji}>{goal.emoji}</Text>
                      <Text style={styles.goalTitle} numberOfLines={1}>{goal.title}</Text>
                      <View style={styles.goalProgressBg}>
                        <View style={[styles.goalProgressFill, { width: `${progress * 100}%`, backgroundColor: goal.color || COLORS.primary }]} />
                      </View>
                      <Text style={styles.goalAmount} numberOfLines={1}>
                        {formatCurrency(goal.currentAmount, currency)} of {formatCurrency(goal.targetAmount, currency)}
                      </Text>
                    </GradientCard>
                  );
                })}
              </ScrollView>
            </View>
          )}

          {/* Recent Transactions */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Recent transactions</Text>
              <TouchableOpacity onPress={() => navigation.navigate('Transactions')}>
                <Text style={styles.seeAll}>See all</Text>
              </TouchableOpacity>
            </View>
            {recentTxs.length === 0 ? (
              <GradientCard style={styles.emptyCard}>
                <Text style={styles.emptyText}>No transactions yet. Add one or upload a PDF statement.</Text>
              </GradientCard>
            ) : (
              recentTxs.map(tx => (
                <GradientCard
                  key={tx._id}
                  style={styles.txCard}
                  onPress={() => navigation.navigate('Transactions')}
                >
                  <View style={[styles.txIcon, { backgroundColor: (COLORS.categories[tx.category] || COLORS.textMuted) + '22' }]}>
                    <Text style={styles.txEmoji}>{getCategoryEmoji(tx.category)}</Text>
                  </View>
                  <View style={styles.txInfo}>
                    <Text style={styles.txDesc} numberOfLines={1}>{tx.description}</Text>
                    <Text style={styles.txDate} numberOfLines={1}>
                      {formatShortDate(tx.date)} • {tx.category.charAt(0).toUpperCase() + tx.category.slice(1)}
                      {tx.source === 'bank_statement' ? ' • PDF' : ''}
                    </Text>
                  </View>
                  <Text style={[styles.txAmount, { color: tx.type === 'income' ? COLORS.income : COLORS.expense }]}>
                    {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount, currency)}
                  </Text>
                </GradientCard>
              ))
            )}
          </View>

          {/* Kip-style Navigation Rows */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Explore</Text>
            <GradientCard style={styles.navRowCard} onPress={() => navigation.navigate('Budget')}>
              <View style={[styles.navRowIcon, { backgroundColor: COLORS.mint }]}>
                <Ionicons name="wallet-outline" size={20} color={COLORS.mintText} />
              </View>
              <View style={styles.navRowInfo}>
                <Text style={styles.navRowTitle}>Your paycheck & budget</Text>
                <Text style={styles.navRowSub}>Essentials, savings, and spending split</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
            </GradientCard>

            <GradientCard style={styles.navRowCard} onPress={() => navigation.navigate('Chat')}>
              <View style={[styles.navRowIcon, { backgroundColor: COLORS.lavenderBg }]}>
                <Ionicons name="chatbubble-ellipses-outline" size={20} color={COLORS.lavenderText} />
              </View>
              <View style={styles.navRowInfo}>
                <Text style={styles.navRowTitle}>Ask Nemo</Text>
                <Text style={styles.navRowSub}>Plain-language answers from your data</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
            </GradientCard>

            <GradientCard style={styles.navRowCard} onPress={() => navigation.navigate('Advisor')}>
              <View style={[styles.navRowIcon, { backgroundColor: COLORS.yellowBg }]}>
                <Ionicons name="people-outline" size={20} color={COLORS.yellowText} />
              </View>
              <View style={styles.navRowInfo}>
                <Text style={styles.navRowTitle}>Find an advisor</Text>
                <Text style={styles.navRowSub}>Matched human specialists when you ask</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
            </GradientCard>
          </View>

          <View style={{ height: 110 }} />
        </Animated.View>
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingTop: 58,
    paddingBottom: SPACING.md,
  },
  headerLeft: { flex: 1, paddingRight: 12 },
  eyebrow: { color: COLORS.primaryDark, fontSize: 11, fontWeight: '800', letterSpacing: 1.2, marginBottom: 4 },
  title: { color: COLORS.text, fontSize: 28, fontWeight: '800', letterSpacing: -0.6 },
  kpiGrid: {
    flexDirection: 'row',
    gap: SPACING.sm + 2,
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.sm + 2,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.md,
    ...SHADOWS.card,
  },
  kpiLabel: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '700', marginBottom: 4 },
  kpiValue: { fontSize: 20, fontWeight: '800', letterSpacing: -0.4 },
  leftCard: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.md,
    backgroundColor: COLORS.mint,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: '#BCEFE4',
    padding: SPACING.md + 2,
    ...SHADOWS.card,
  },
  leftCardNeg: {
    backgroundColor: COLORS.coralBg,
    borderColor: '#FFD1DC',
  },
  leftCardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  leftLabel: { color: COLORS.mintText, fontSize: 13, fontWeight: '700' },
  periodPill: {
    backgroundColor: 'rgba(255,255,255,0.8)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  periodPillText: { color: COLORS.primaryDark, fontSize: 11, fontWeight: '800' },
  leftValue: { color: COLORS.mintText, fontSize: 34, fontWeight: '800', letterSpacing: -0.8 },
  insightCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.md,
    backgroundColor: COLORS.yellowBg,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: '#F5E4A8',
    padding: SPACING.md,
    gap: SPACING.sm,
  },
  insightIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.yellow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  insightContent: { flex: 1 },
  insightTitle: { color: COLORS.yellowText, fontSize: 12, fontWeight: '800', marginBottom: 2 },
  insightText: { color: COLORS.yellowText, fontSize: 13, lineHeight: 18, fontWeight: '500' },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.lg,
    marginTop: 2,
  },
  quickAction: { alignItems: 'center', gap: 6, flex: 1 },
  quickActionIcon: {
    width: 50,
    height: 50,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(37,50,56,0.05)',
  },
  quickActionLabel: { color: COLORS.textSecondary, fontSize: 11, fontWeight: '700' },
  section: { paddingHorizontal: SPACING.lg, marginBottom: SPACING.lg },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.sm },
  sectionTitle: { color: COLORS.text, fontSize: 18, fontWeight: '800', letterSpacing: -0.3, marginBottom: SPACING.sm },
  seeAll: { color: COLORS.primaryDark, fontSize: 13, fontWeight: '800', marginBottom: SPACING.sm },
  breakdownCard: { gap: 14 },
  catRow: { gap: 6 },
  catRowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  catRowLabel: { color: COLORS.text, fontSize: 14, fontWeight: '700' },
  catRowValue: { color: COLORS.text, fontSize: 13, fontWeight: '800' },
  catRowPct: { color: COLORS.textMuted, fontWeight: '600' },
  catBarBg: { height: 8, backgroundColor: COLORS.background, borderRadius: 4, overflow: 'hidden' },
  catBarFill: { height: 8, borderRadius: 4 },
  goalsScroll: { marginHorizontal: -SPACING.lg, paddingHorizontal: SPACING.lg },
  goalCard: { width: 158, marginRight: SPACING.sm, gap: 6 },
  goalEmoji: { fontSize: 26 },
  goalTitle: { color: COLORS.text, fontSize: 14, fontWeight: '800' },
  goalProgressBg: { height: 6, backgroundColor: COLORS.background, borderRadius: 3 },
  goalProgressFill: { height: 6, borderRadius: 3 },
  goalAmount: { color: COLORS.textSecondary, fontSize: 11, fontWeight: '600' },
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
  txDate: { color: COLORS.textMuted, fontSize: 12, marginTop: 2, fontWeight: '500' },
  txAmount: { fontSize: 14, fontWeight: '800', flexShrink: 0, textAlign: 'right' },
  emptyCard: { alignItems: 'center', paddingVertical: SPACING.lg },
  emptyText: { color: COLORS.textSecondary, fontSize: 14, textAlign: 'center', fontWeight: '500' },
  navRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
    gap: SPACING.sm + 2,
    paddingVertical: 14,
    paddingHorizontal: 14,
  },
  navRowIcon: { width: 42, height: 42, borderRadius: RADIUS.md, alignItems: 'center', justifyContent: 'center' },
  navRowInfo: { flex: 1 },
  navRowTitle: { color: COLORS.text, fontSize: 15, fontWeight: '800' },
  navRowSub: { color: COLORS.textSecondary, fontSize: 12, marginTop: 1 },
});
