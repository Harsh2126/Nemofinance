import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Switch, Alert, Modal, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, RADIUS, SHADOWS } from '../utils/theme';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { formatCurrency, getCurrencyByCode } from '../utils/helpers';
import NemoFace from '../components/NemoFace';
import GradientCard from '../components/GradientCard';
import PrimaryButton from '../components/PrimaryButton';
import CurrencyPicker from '../components/CurrencyPicker';

export default function SettingsScreen({ navigation }) {
  const { user, currency, logout, deleteAccount, updateCurrency, updateUserInfo } = useAuth();
  const [editingProfile, setEditingProfile] = useState(false);
  const [showCurrencyPicker, setShowCurrencyPicker] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [showDeletePassword, setShowDeletePassword] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [saving, setSaving] = useState(false);
  const selectedCurrency = getCurrencyByCode(currency);
  const [notifications, setNotifications] = useState(user?.notificationPreferences || {
    budgetReminders: true, savingsReminders: true, spendingAlerts: true, monthlySummary: true,
  });

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setEmail(user.email || '');
      if (user.notificationPreferences) {
        setNotifications(user.notificationPreferences);
      }
    }
  }, [user]);

  const handleSaveProfile = async () => {
    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedName || !trimmedEmail) {
      Alert.alert('Missing fields', 'Name and email cannot be empty.');
      return;
    }
    setSaving(true);
    try {
      await updateUserInfo({ name: trimmedName, email: trimmedEmail });
      setEditingProfile(false);
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleCurrencySelect = async (newCode) => {
    if (newCode === currency) return;
    try {
      await updateCurrency(newCode);
      Alert.alert('Currency Updated', `Your currency is now set to ${newCode}.`);
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Could not update currency.');
    }
  };

  const handleNotificationToggle = async (key) => {
    const previous = notifications;
    const updated = { ...notifications, [key]: !notifications[key] };
    setNotifications(updated);
    try {
      await api.put('/user/notifications', { notificationPreferences: updated });
    } catch (err) {
      setNotifications(previous);
      Alert.alert('Error', 'Could not update notification preference.');
    }
  };

  const handleLogout = () => {
    Alert.alert('Log Out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log Out',
        style: 'destructive',
        onPress: async () => {
          await logout();
          navigation.reset({ index: 0, routes: [{ name: 'Auth' }] });
        },
      },
    ]);
  };

  const handleDeleteAccount = () => {
    setDeletePassword('');
    setDeleteError('');
    setShowDeletePassword(false);
    setShowDeleteModal(true);
  };

  const confirmDeleteAccount = async () => {
    if (!deletePassword) {
      setDeleteError('Please enter your password to confirm.');
      return;
    }
    setDeleting(true);
    setDeleteError('');
    try {
      await deleteAccount(deletePassword);
      setShowDeleteModal(false);
      setDeletePassword('');
      navigation.reset({ index: 0, routes: [{ name: 'Auth' }] });
      Alert.alert('Account Deleted', 'Your account and all data have been permanently deleted.');
    } catch (err) {
      setDeleteError(err.response?.data?.message || 'Could not delete account. Please try again.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <LinearGradient colors={COLORS.bgGradient} style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>PROFILE</Text>
        <Text style={styles.title}>Settings</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.profileRow}>
            <NemoFace variant="wave" size={62} animate={false} />
            <View style={styles.profileInfo}>
              <Text style={styles.profileName}>{user?.name}</Text>
              <Text style={styles.profileEmail}>{user?.email}</Text>
              <View style={styles.profileBadge}>
                <Text style={styles.profileBadgeText}>
                  {user?.profile?.onboardingCompleted ? '✅ Profile Complete' : '⚠️ Setup Incomplete'}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Profile Information */}
        <SettingsSection title="Profile Information">
          {editingProfile ? (
            <View style={styles.editForm}>
              <TextInput style={styles.editInput} value={name} onChangeText={setName} placeholder="Full name" placeholderTextColor={COLORS.textMuted} />
              <TextInput style={styles.editInput} value={email} onChangeText={setEmail} placeholder="Email" placeholderTextColor={COLORS.textMuted} keyboardType="email-address" autoCapitalize="none" />
              <View style={styles.editBtns}>
                <TouchableOpacity onPress={() => setEditingProfile(false)} style={styles.cancelBtn}>
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>
                <PrimaryButton title="Save" onPress={handleSaveProfile} loading={saving} style={styles.saveBtn} />
              </View>
            </View>
          ) : (
            <>
              <SettingsRow icon="person-outline" label="Name" value={user?.name} />
              <SettingsRow icon="mail-outline" label="Email" value={user?.email} />
              <TouchableOpacity
                onPress={() => {
                  setName(user?.name || '');
                  setEmail(user?.email || '');
                  setEditingProfile(true);
                }}
                style={styles.editProfileBtn}
              >
                <Text style={styles.editProfileBtnText}>Edit Profile</Text>
              </TouchableOpacity>
            </>
          )}
        </SettingsSection>

        {/* Financial Information */}
        <SettingsSection title="Financial Information">
          <TouchableOpacity onPress={() => setShowCurrencyPicker(true)} style={styles.settingsBtn}>
            <Ionicons name="globe-outline" size={20} color={COLORS.primaryDark} />
            <Text style={styles.settingsBtnText}>Currency</Text>
            <Text style={styles.settingsValue}>
              {selectedCurrency.flag} {selectedCurrency.code} ({selectedCurrency.symbol.trim()})
            </Text>
            <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>
          <SettingsRow icon="cash-outline" label="Monthly Income" value={formatCurrency(user?.profile?.monthlyIncome || 0, currency)} />
          <SettingsRow icon="trending-up-outline" label="Current Savings" value={formatCurrency(user?.profile?.savings || 0, currency)} />
          <TouchableOpacity onPress={() => navigation.navigate('FinancialSetup', { initialStep: 5 })} style={styles.settingsBtn}>
            <Ionicons name="document-attach-outline" size={20} color={COLORS.primaryDark} />
            <Text style={styles.settingsBtnText}>Upload Bank Statement (PDF)</Text>
            <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => navigation.navigate('FinancialSetup', { initialStep: 0 })} style={styles.editProfileBtn}>
            <Text style={styles.editProfileBtnText}>Update Financial Info</Text>
          </TouchableOpacity>
        </SettingsSection>

        {/* Guidance */}
        <SettingsSection title="Guidance">
          <TouchableOpacity onPress={() => navigation.navigate('Advisor')} style={styles.settingsBtn}>
            <Ionicons name="people-outline" size={20} color={COLORS.yellowText} />
            <Text style={styles.settingsBtnText}>Find an Advisor</Text>
            <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => navigation.navigate('ChatHistory')} style={[styles.settingsBtn, { borderBottomWidth: 0 }]}>
            <Ionicons name="chatbubbles-outline" size={20} color={COLORS.lavenderText} />
            <Text style={styles.settingsBtnText}>View Chat History</Text>
            <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>
        </SettingsSection>

        {/* Notifications */}
        <SettingsSection title="Notifications">
          {[
            { key: 'budgetReminders', label: 'Budget Reminders', icon: 'wallet-outline' },
            { key: 'savingsReminders', label: 'Savings Reminders', icon: 'flag-outline' },
            { key: 'spendingAlerts', label: 'Spending Alerts', icon: 'alert-circle-outline' },
            { key: 'monthlySummary', label: 'Monthly Summary', icon: 'bar-chart-outline' },
          ].map((item, idx, arr) => (
            <View key={item.key} style={[styles.notifRow, idx === arr.length - 1 && { borderBottomWidth: 0 }]}>
              <View style={styles.notifLeft}>
                <Ionicons name={item.icon} size={20} color={COLORS.textSecondary} />
                <Text style={styles.notifLabel}>{item.label}</Text>
              </View>
              <Switch
                value={notifications[item.key]}
                onValueChange={() => handleNotificationToggle(item.key)}
                trackColor={{ false: COLORS.border, true: COLORS.primary }}
                thumbColor="#FFFFFF"
              />
            </View>
          ))}
        </SettingsSection>

        {/* Account */}
        <SettingsSection title="Account">
          <TouchableOpacity onPress={handleLogout} style={styles.settingsBtn}>
            <Ionicons name="log-out-outline" size={20} color={COLORS.error} />
            <Text style={[styles.settingsBtnText, { color: COLORS.error }]}>Log Out</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={handleDeleteAccount} style={[styles.settingsBtn, { borderBottomWidth: 0 }]}>
            <Ionicons name="trash-outline" size={20} color={COLORS.error} />
            <Text style={[styles.settingsBtnText, { color: COLORS.error }]}>Delete Account</Text>
          </TouchableOpacity>
        </SettingsSection>

        <Text style={styles.version}>Nemo Finance v1.0.0</Text>
        <View style={{ height: 110 }} />
      </ScrollView>

      <CurrencyPicker
        visible={showCurrencyPicker}
        selectedCode={currency}
        onSelect={handleCurrencySelect}
        onClose={() => setShowCurrencyPicker(false)}
        title="Change Currency"
      />

      {/* Delete Account Password Confirmation Modal */}
      <Modal
        visible={showDeleteModal}
        transparent
        animationType="fade"
        onRequestClose={() => !deleting && setShowDeleteModal(false)}
      >
        <View style={styles.delOverlay}>
          <View style={styles.delBox}>
            <View style={styles.delIconWrap}>
              <Ionicons name="warning-outline" size={28} color={COLORS.error} />
            </View>
            <Text style={styles.delTitle}>Delete Account Permanently?</Text>
            <Text style={styles.delSub}>
              This will permanently remove your account, transactions, budgets, savings goals, and chat history. Enter your password to confirm.
            </Text>

            {deleteError ? (
              <Text style={styles.delError}>{deleteError}</Text>
            ) : null}

            <View style={styles.delInputWrap}>
              <TextInput
                style={styles.delInput}
                placeholder="Enter your password"
                placeholderTextColor={COLORS.textMuted}
                value={deletePassword}
                onChangeText={(v) => { setDeletePassword(v); if (deleteError) setDeleteError(''); }}
                secureTextEntry={!showDeletePassword}
                autoCapitalize="none"
                autoCorrect={false}
                editable={!deleting}
                autoFocus
              />
              <TouchableOpacity
                onPress={() => setShowDeletePassword(!showDeletePassword)}
                style={styles.delEyeBtn}
              >
                <Ionicons
                  name={showDeletePassword ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={COLORS.textMuted}
                />
              </TouchableOpacity>
            </View>

            <View style={styles.delBtns}>
              <TouchableOpacity
                onPress={() => { setShowDeleteModal(false); setDeletePassword(''); setDeleteError(''); }}
                disabled={deleting}
                style={styles.delCancelBtn}
              >
                <Text style={styles.delCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={confirmDeleteAccount}
                disabled={deleting}
                style={[styles.delConfirmBtn, deleting && { opacity: 0.7 }]}
              >
                {deleting ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.delConfirmText}>Delete Forever</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </LinearGradient>
  );
}

const SettingsSection = ({ title, children }) => (
  <View style={styles.section}>
    <Text style={styles.sectionTitle}>{title}</Text>
    <GradientCard style={styles.sectionCard}>
      {children}
    </GradientCard>
  </View>
);

const SettingsRow = ({ icon, label, value }) => (
  <View style={styles.settingsRow}>
    <Ionicons name={icon} size={20} color={COLORS.textSecondary} />
    <Text style={styles.settingsLabel}>{label}</Text>
    <Text style={styles.settingsValue} numberOfLines={1}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: SPACING.lg, paddingTop: 56, paddingBottom: SPACING.sm },
  eyebrow: { color: COLORS.primaryDark, fontSize: 11, fontWeight: '800', letterSpacing: 1.2, marginBottom: 2 },
  title: { color: COLORS.text, fontSize: 28, fontWeight: '800', letterSpacing: -0.5 },
  scroll: { padding: SPACING.lg, paddingTop: SPACING.sm },
  profileCard: {
    marginBottom: SPACING.lg,
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.mint,
    borderWidth: 1,
    borderColor: '#BCEFE4',
    padding: SPACING.lg,
    ...SHADOWS.card,
  },
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  profileInfo: { flex: 1 },
  profileName: { color: COLORS.mintText, fontSize: 20, fontWeight: '800' },
  profileEmail: { color: COLORS.primaryDark, fontSize: 13, marginTop: 2, fontWeight: '600' },
  profileBadge: {
    marginTop: 8,
    backgroundColor: 'rgba(255,255,255,0.85)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    alignSelf: 'flex-start',
  },
  profileBadgeText: { color: COLORS.mintText, fontSize: 11, fontWeight: '700' },
  section: { marginBottom: SPACING.lg },
  sectionTitle: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '800',
    marginBottom: SPACING.sm,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  sectionCard: { gap: 0, padding: 0 },
  settingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  settingsLabel: { flex: 1, color: COLORS.text, fontSize: 15, fontWeight: '600' },
  settingsValue: { color: COLORS.textSecondary, fontSize: 14, fontWeight: '700', maxWidth: 150 },
  settingsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  settingsBtnText: { flex: 1, color: COLORS.text, fontSize: 15, fontWeight: '600' },
  notifRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  notifLeft: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  notifLabel: { color: COLORS.text, fontSize: 15, fontWeight: '600' },
  editForm: { padding: SPACING.md, gap: SPACING.sm },
  editInput: {
    backgroundColor: COLORS.paper,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    color: COLORS.text,
    paddingHorizontal: SPACING.md,
    paddingVertical: 13,
    fontSize: 15,
  },
  editBtns: { flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.xs },
  cancelBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.paper,
    alignItems: 'center',
  },
  cancelBtnText: { color: COLORS.textSecondary, fontWeight: '700' },
  saveBtn: { flex: 1 },
  editProfileBtn: { padding: SPACING.md, alignItems: 'center' },
  editProfileBtnText: { color: COLORS.primaryDark, fontSize: 14, fontWeight: '800' },
  version: { color: COLORS.textMuted, fontSize: 12, textAlign: 'center', marginTop: SPACING.sm, fontWeight: '600' },
  delOverlay: {
    flex: 1,
    backgroundColor: 'rgba(37, 50, 56, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  delBox: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    width: '100%',
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.soft,
  },
  delIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: COLORS.coralBg,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: SPACING.sm + 2,
  },
  delTitle: { color: COLORS.text, fontSize: 19, fontWeight: '800', textAlign: 'center', marginBottom: 8 },
  delSub: { color: COLORS.textSecondary, fontSize: 13, lineHeight: 19, textAlign: 'center', marginBottom: SPACING.md },
  delError: {
    color: COLORS.error,
    backgroundColor: COLORS.coralBg,
    fontSize: 13,
    fontWeight: '700',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.sm,
    marginBottom: SPACING.sm,
    textAlign: 'center',
  },
  delInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.paper,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.md,
  },
  delInput: { flex: 1, color: COLORS.text, fontSize: 15, paddingVertical: 13 },
  delEyeBtn: { padding: 6 },
  delBtns: { flexDirection: 'row', gap: SPACING.sm },
  delCancelBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.paper,
    alignItems: 'center',
  },
  delCancelText: { color: COLORS.textSecondary, fontWeight: '700' },
  delConfirmBtn: {
    flex: 1.3,
    paddingVertical: 13,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.error,
    alignItems: 'center',
    justifyContent: 'center',
  },
  delConfirmText: { color: '#FFFFFF', fontWeight: '800' },
});
