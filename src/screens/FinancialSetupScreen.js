import React, { useState, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Animated, Alert, ActivityIndicator, Modal,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import { COLORS, SPACING, RADIUS, SHADOWS } from '../utils/theme';
import { useAuth } from '../context/AuthContext';
import { useFinance } from '../context/FinanceContext';
import { API_URL } from '../services/api';
import NemoFace from '../components/NemoFace';
import PrimaryButton from '../components/PrimaryButton';
import {
  EMPLOYMENT_STATUSES, PAY_FREQUENCIES, FINANCIAL_GOALS,
  FINANCIAL_CHALLENGES, INCOME_SOURCES, formatCurrency,
} from '../utils/helpers';

const TOTAL_STEPS = 6;

const NEMO_MESSAGES = [
  "Hi! I'm Nemo 👋 Let's get to know you a little better.",
  'Great! Now tell me about your income 💰',
  "Let's look at your monthly essentials 📊",
  'How about your savings and debts? 🏦',
  'What are your financial goals? 🎯',
  'Almost done! Upload your bank statement for instant insights 📄',
];

const DEFAULT_EXPENSES = {
  rent: '', groceries: '', food: '', transportation: '', travel: '', utilities: '',
  shopping: '', entertainment: '', subscriptions: '', healthcare: '',
  friends: '', gifts: '', other: '',
};

const formatFileSize = (bytes) => {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const toStr = (val) => (val !== undefined && val !== null && val !== 0 ? String(val) : '');

export default function FinancialSetupScreen({ navigation, route }) {
  const { user, currency, currencySymbol, updateProfile } = useAuth();
  const { refreshAll } = useFinance();
  const isEditingExisting = Boolean(user?.profile?.onboardingCompleted);
  const existing = user?.profile || {};
  const startStep = typeof route?.params?.initialStep === 'number'
    ? Math.max(0, Math.min(TOTAL_STEPS - 1, route.params.initialStep))
    : 0;
  const [step, setStep] = useState(startStep);
  const [loading, setLoading] = useState(false);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);
  const [pendingFile, setPendingFile] = useState(null);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [pdfPassword, setPdfPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const progressAnim = useRef(new Animated.Value((startStep + 1) / TOTAL_STEPS)).current;

  const [profile, setProfile] = useState({
    age: existing.age || '',
    employmentStatus: existing.employmentStatus || '',
    occupation: existing.occupation || '',
    monthlyIncome: toStr(existing.monthlyIncome),
    primaryIncomeSource: existing.primaryIncomeSource || '',
    payFrequency: existing.payFrequency || '',
    expenses: Object.fromEntries(
      Object.keys(DEFAULT_EXPENSES).map((k) => [k, toStr(existing.expenses?.[k])])
    ),
    savings: toStr(existing.savings),
    existingDebt: toStr(existing.existingDebt),
    monthlyDebtRepayments: toStr(existing.monthlyDebtRepayments),
    financialGoals: existing.financialGoals || [],
    financialChallenges: existing.financialChallenges || [],
  });

  const updateField = (key, value) => setProfile(p => ({ ...p, [key]: value }));
  const updateExpense = (key, value) => setProfile(p => ({ ...p, expenses: { ...p.expenses, [key]: value } }));
  const toggleArray = (key, value) => setProfile(p => {
    const arr = p[key] || [];
    return { ...p, [key]: arr.includes(value) ? arr.filter(v => v !== value) : [...arr, value] };
  });

  const animateProgress = (toStep) => {
    Animated.timing(progressAnim, {
      toValue: (toStep + 1) / TOTAL_STEPS,
      duration: 350,
      useNativeDriver: false,
    }).start();
  };

  const nextStep = () => {
    const next = step + 1;
    setStep(next);
    animateProgress(next);
  };

  const prevStep = () => {
    if (step > 0) {
      setStep(step - 1);
      animateProgress(step - 1);
    }
  };

  const handlePickPdf = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: 'application/pdf' });
      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];
      setPendingFile(asset);
      setUploadResult(null);
      setPdfPassword('');
      setPasswordError('');
    } catch (err) {
      Alert.alert('Error', 'Could not pick PDF file. Please try again.');
    }
  };

  const handleContinueWithPdf = async () => {
    if (!pendingFile) return;
    await uploadFile(pendingFile, '');
  };

  const uploadFile = async (file, password) => {
    setUploadLoading(true);
    try {
      const formData = new FormData();
      formData.append('statement', { uri: file.uri, name: file.name || 'statement.pdf', type: 'application/pdf' });
      if (password) formData.append('password', password);
      const token = await SecureStore.getItemAsync('token');
      const res = await axios.post(`${API_URL}/bank-statement/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data', Authorization: `Bearer ${token}` },
        timeout: 90000,
      });
      setShowPasswordModal(false);
      setPdfPassword('');
      setPasswordError('');
      setUploadResult(res.data.summary);
      await refreshAll();
      const total = res.data.summary?.total || 0;
      Alert.alert(
        '✅ Done!',
        total > 0
          ? `Nemo extracted ${total} transactions from your statement!`
          : 'Statement uploaded. No transactions found — add them manually.'
      );
    } catch (err) {
      const data = err.response?.data;
      if (data?.requiresPassword) {
        setPasswordError(data.message || 'Enter PDF password');
        setShowPasswordModal(true);
        return;
      }
      Alert.alert('Upload Failed', data?.message || 'Could not process. Please try again.');
    } finally {
      setUploadLoading(false);
    }
  };

  const handlePasswordSubmit = () => {
    if (!pdfPassword.trim()) {
      setPasswordError('Please enter the PDF password');
      return;
    }
    setPasswordError('');
    setShowPasswordModal(false);
    uploadFile(pendingFile, pdfPassword);
  };

  const handleFinish = async () => {
    setLoading(true);
    try {
      const cleanProfile = {
        ...profile,
        monthlyIncome: parseFloat(profile.monthlyIncome) || 0,
        savings: parseFloat(profile.savings) || 0,
        existingDebt: parseFloat(profile.existingDebt) || 0,
        monthlyDebtRepayments: parseFloat(profile.monthlyDebtRepayments) || 0,
        expenses: Object.fromEntries(Object.entries(profile.expenses).map(([k, v]) => [k, parseFloat(v) || 0])),
        onboardingCompleted: true,
      };
      await updateProfile(cleanProfile);
      await refreshAll();
      navigation.replace('Main');
    } catch (err) {
      Alert.alert('Error', 'Could not save your profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const progressWidth = progressAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

  return (
    <LinearGradient colors={COLORS.bgGradient} style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        {step > 0 ? (
          <TouchableOpacity onPress={prevStep} style={styles.iconBtn}>
            <Ionicons name="arrow-back" size={20} color={COLORS.text} />
          </TouchableOpacity>
        ) : (
          <View style={styles.iconBtnSpacer} />
        )}
        <Text style={styles.stepText}>STEP {step + 1} OF {TOTAL_STEPS}</Text>
        <TouchableOpacity onPress={() => navigation.replace('Main')} style={styles.skipBtn}>
          <Text style={styles.skipText}>Skip</Text>
        </TouchableOpacity>
      </View>

      {/* Progress bar */}
      <View style={styles.progressBg}>
        <Animated.View style={[styles.progressFill, { width: progressWidth }]} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Nemo helper banner */}
        <View style={styles.nemoRow}>
          <NemoFace variant={step === 3 || step === 4 || step === 5 ? 'jar' : 'wave'} size={62} animate={true} />
          <View style={styles.bubble}>
            <Text style={styles.bubbleText}>{NEMO_MESSAGES[step]}</Text>
          </View>
        </View>

        <View style={styles.card}>
          {step === 0 && (
            <View style={styles.stepContent}>
              <Text style={styles.sectionTitle}>Personal Information</Text>
              <InputField label="Age or age range" value={profile.age} onChangeText={v => updateField('age', v)} placeholder="e.g. 25-30" />
              <Text style={styles.label}>Employment Status</Text>
              <ChipSelector options={EMPLOYMENT_STATUSES} selected={profile.employmentStatus} onSelect={v => updateField('employmentStatus', v)} />
              <InputField label="Occupation (optional)" value={profile.occupation} onChangeText={v => updateField('occupation', v)} placeholder="e.g. Software Engineer" />
            </View>
          )}

          {step === 1 && (
            <View style={styles.stepContent}>
              <Text style={styles.sectionTitle}>Income Information</Text>
              <InputField label={`Monthly Income (${currencySymbol})`} value={profile.monthlyIncome} onChangeText={v => updateField('monthlyIncome', v)} placeholder="0.00" keyboardType="numeric" prefix={currencySymbol} />
              <Text style={styles.label}>Primary Income Source</Text>
              <ChipSelector options={INCOME_SOURCES} selected={profile.primaryIncomeSource} onSelect={v => updateField('primaryIncomeSource', v)} />
              <Text style={styles.label}>Pay Frequency</Text>
              <ChipSelector options={PAY_FREQUENCIES} selected={profile.payFrequency} onSelect={v => updateField('payFrequency', v)} />
            </View>
          )}

          {step === 2 && (
            <View style={styles.stepContent}>
              <Text style={styles.sectionTitle}>Monthly Expenses</Text>
              {Object.keys(profile.expenses).map(key => (
                <InputField key={key} label={key.charAt(0).toUpperCase() + key.slice(1)} value={profile.expenses[key]} onChangeText={v => updateExpense(key, v)} placeholder="0.00" keyboardType="numeric" prefix={currencySymbol} />
              ))}
            </View>
          )}

          {step === 3 && (
            <View style={styles.stepContent}>
              <Text style={styles.sectionTitle}>Savings & Commitments</Text>
              <InputField label={`Current Savings (${currencySymbol})`} value={profile.savings} onChangeText={v => updateField('savings', v)} placeholder="0.00" keyboardType="numeric" prefix={currencySymbol} />
              <InputField label={`Existing Debt (${currencySymbol})`} value={profile.existingDebt} onChangeText={v => updateField('existingDebt', v)} placeholder="0.00" keyboardType="numeric" prefix={currencySymbol} />
              <InputField label={`Monthly Debt Repayments (${currencySymbol})`} value={profile.monthlyDebtRepayments} onChangeText={v => updateField('monthlyDebtRepayments', v)} placeholder="0.00" keyboardType="numeric" prefix={currencySymbol} />
            </View>
          )}

          {step === 4 && (
            <View style={styles.stepContent}>
              <Text style={styles.sectionTitle}>Financial Goals</Text>
              <Text style={styles.hint}>Select all that apply</Text>
              <MultiChipSelector options={FINANCIAL_GOALS} selected={profile.financialGoals} onToggle={v => toggleArray('financialGoals', v)} />
              <Text style={[styles.sectionTitle, { marginTop: SPACING.md }]}>Current Challenges</Text>
              <MultiChipSelector options={FINANCIAL_CHALLENGES} selected={profile.financialChallenges} onToggle={v => toggleArray('financialChallenges', v)} />
            </View>
          )}

          {step === 5 && (
            <View style={styles.stepContent}>
              <Text style={styles.sectionTitle}>Bank Statement Upload</Text>
              <Text style={styles.hint}>Upload your latest PDF statement. Password-protected PDFs are supported too.</Text>

              {uploadLoading ? (
                <View style={styles.uploadBox}>
                  <ActivityIndicator color={COLORS.primaryDark} size="large" />
                  <Text style={styles.uploadSuccessText}>Reading your statement...</Text>
                  {pendingFile?.name ? (
                    <Text style={styles.uploadMeta} numberOfLines={2}>{pendingFile.name}</Text>
                  ) : null}
                </View>
              ) : uploadResult ? (
                <View style={styles.selectedPdfCard}>
                  <View style={styles.uploadSuccess}>
                    <Ionicons name="checkmark-circle" size={44} color={COLORS.success} />
                    <Text style={styles.uploadSuccessText}>{uploadResult.total} transactions extracted</Text>
                    {pendingFile?.name ? (
                      <Text style={styles.pdfNameText} numberOfLines={2}>📄 {pendingFile.name}</Text>
                    ) : null}
                    <Text style={styles.uploadMeta}>
                      Income: {formatCurrency(uploadResult.income, currency)} • Expenses: {formatCurrency(uploadResult.expenses, currency)}
                    </Text>
                  </View>
                  <TouchableOpacity onPress={handlePickPdf} style={styles.changePdfBtn}>
                    <Ionicons name="swap-horizontal" size={16} color={COLORS.primaryDark} />
                    <Text style={styles.changePdfText}>Choose different PDF</Text>
                  </TouchableOpacity>
                </View>
              ) : pendingFile ? (
                <View style={styles.selectedPdfCard}>
                  <View style={styles.pdfPreviewRow}>
                    <View style={styles.pdfIconWrap}>
                      <Ionicons name="document-text" size={26} color={COLORS.primaryDark} />
                    </View>
                    <View style={styles.pdfInfo}>
                      <Text style={styles.pdfLabel}>SELECTED PDF</Text>
                      <Text style={styles.pdfNameText} numberOfLines={2}>
                        {pendingFile.name || 'statement.pdf'}
                      </Text>
                      {pendingFile.size ? (
                        <Text style={styles.pdfSizeText}>{formatFileSize(pendingFile.size)}</Text>
                      ) : null}
                    </View>
                  </View>

                  <PrimaryButton
                    title="Continue with this PDF"
                    onPress={handleContinueWithPdf}
                    style={styles.continuePdfBtn}
                  />

                  <TouchableOpacity onPress={handlePickPdf} style={styles.changePdfBtn}>
                    <Ionicons name="swap-horizontal" size={16} color={COLORS.primaryDark} />
                    <Text style={styles.changePdfText}>Choose different PDF</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity style={styles.uploadBox} onPress={handlePickPdf} disabled={uploadLoading}>
                  <View style={styles.uploadIconWrap}>
                    <Ionicons name="document-attach-outline" size={32} color={COLORS.primaryDark} />
                  </View>
                  <Text style={styles.uploadText}>Tap to upload PDF bank statement</Text>
                  <Text style={styles.uploadHint}>Max 15MB • Unlocked or password-protected PDF</Text>
                </TouchableOpacity>
              )}

              <Text style={styles.orText}>— or continue without uploading —</Text>
            </View>
          )}
        </View>

        <View style={styles.navRow}>
          {step < TOTAL_STEPS - 1 ? (
            <PrimaryButton title="Continue" onPress={nextStep} style={styles.navBtn} />
          ) : (
            <PrimaryButton
              title={isEditingExisting ? 'Save Changes' : 'Complete Setup 🎉'}
              onPress={handleFinish}
              loading={loading}
              style={styles.navBtn}
            />
          )}
        </View>
      </ScrollView>

      {/* Password Modal */}
      <Modal visible={showPasswordModal} transparent animationType="fade">
        <View style={styles.pwdOverlay}>
          <View style={styles.pwdBox}>
            <Text style={styles.pwdTitle}>🔒 Password Protected PDF</Text>
            {pendingFile?.name ? (
              <Text style={styles.pwdFileName} numberOfLines={2}>📄 {pendingFile.name}</Text>
            ) : null}
            <Text style={styles.pwdSubtitle}>{passwordError || 'Enter your bank statement password'}</Text>
            <Text style={styles.pwdHint}>Usually your Date of Birth (e.g. 01011990) or mobile number</Text>
            <TextInput
              style={styles.pwdInput}
              placeholder="Enter PDF password"
              placeholderTextColor={COLORS.textMuted}
              value={pdfPassword}
              onChangeText={setPdfPassword}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              autoFocus
            />
            <View style={styles.pwdBtns}>
              <TouchableOpacity
                onPress={() => { setShowPasswordModal(false); setPdfPassword(''); setPasswordError(''); }}
                style={styles.pwdCancel}
              >
                <Text style={styles.pwdCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handlePasswordSubmit} style={styles.pwdSubmit}>
                <Text style={styles.pwdSubmitText}>Unlock & Upload</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </LinearGradient>
  );
}

const InputField = ({ label, value, onChangeText, placeholder, keyboardType, prefix }) => (
  <View style={styles.inputGroup}>
    <Text style={styles.label}>{label}</Text>
    <View style={styles.inputWrapper}>
      {prefix && <Text style={styles.prefix}>{prefix}</Text>}
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={COLORS.textMuted}
        keyboardType={keyboardType || 'default'}
      />
    </View>
  </View>
);

const ChipSelector = ({ options, selected, onSelect }) => (
  <View style={styles.chips}>
    {options.map(opt => (
      <TouchableOpacity key={opt} onPress={() => onSelect(opt)} style={[styles.chip, selected === opt && styles.chipActive]}>
        <Text style={[styles.chipText, selected === opt && styles.chipTextActive]}>{opt}</Text>
      </TouchableOpacity>
    ))}
  </View>
);

const MultiChipSelector = ({ options, selected, onToggle }) => (
  <View style={styles.chips}>
    {options.map(opt => (
      <TouchableOpacity key={opt} onPress={() => onToggle(opt)} style={[styles.chip, selected?.includes(opt) && styles.chipActive]}>
        <Text style={[styles.chipText, selected?.includes(opt) && styles.chipTextActive]}>{opt}</Text>
      </TouchableOpacity>
    ))}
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
    paddingBottom: SPACING.sm,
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
  stepText: { color: COLORS.primaryDark, fontSize: 12, fontWeight: '800', letterSpacing: 1.2 },
  skipBtn: { paddingVertical: 6, paddingHorizontal: 8 },
  skipText: { color: COLORS.textSecondary, fontSize: 14, fontWeight: '700' },
  progressBg: { height: 6, backgroundColor: COLORS.border, marginHorizontal: SPACING.lg, borderRadius: 3, marginTop: 6 },
  progressFill: { height: 6, backgroundColor: COLORS.primary, borderRadius: 3 },
  scroll: { padding: SPACING.lg, paddingBottom: 40 },
  nemoRow: { flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.lg, gap: SPACING.md },
  bubble: {
    flex: 1,
    backgroundColor: COLORS.mintSoft,
    borderRadius: RADIUS.lg,
    borderTopLeftRadius: 6,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.mint,
  },
  bubbleText: { color: COLORS.mintText, fontSize: 14, fontWeight: '600', lineHeight: 20 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.lg,
    ...SHADOWS.card,
  },
  stepContent: { gap: SPACING.sm },
  sectionTitle: { fontSize: 21, fontWeight: '800', color: COLORS.text, marginBottom: 4, letterSpacing: -0.4 },
  hint: { color: COLORS.textSecondary, fontSize: 13, marginBottom: SPACING.sm, lineHeight: 19 },
  label: { color: COLORS.textSecondary, fontSize: 13, fontWeight: '700', marginBottom: 6, marginTop: SPACING.sm },
  inputGroup: { marginBottom: 4 },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.paper,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.md,
  },
  prefix: { color: COLORS.primaryDark, fontSize: 16, fontWeight: '800', marginRight: 6 },
  input: { flex: 1, color: COLORS.text, fontSize: 16, fontWeight: '600', paddingVertical: 13 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.paper,
  },
  chipActive: { backgroundColor: COLORS.mint, borderColor: COLORS.primary },
  chipText: { color: COLORS.textSecondary, fontSize: 13, fontWeight: '600' },
  chipTextActive: { color: COLORS.mintText, fontWeight: '800' },
  uploadBox: {
    borderWidth: 2,
    borderColor: COLORS.primary,
    borderStyle: 'dashed',
    borderRadius: RADIUS.lg,
    padding: SPACING.xl,
    alignItems: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.mintSoft,
    marginVertical: SPACING.md,
  },
  uploadIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.card,
  },
  uploadText: { color: COLORS.text, fontSize: 15, fontWeight: '800', textAlign: 'center' },
  uploadHint: { color: COLORS.textSecondary, fontSize: 12, textAlign: 'center' },
  uploadSuccess: { alignItems: 'center', gap: SPACING.sm },
  uploadSuccessText: { color: COLORS.primaryDark, fontSize: 16, fontWeight: '800' },
  uploadMeta: { color: COLORS.textSecondary, fontSize: 13, textAlign: 'center', fontWeight: '600' },
  selectedPdfCard: {
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    borderRadius: RADIUS.lg,
    padding: SPACING.md + 2,
    backgroundColor: COLORS.mintSoft,
    marginVertical: SPACING.md,
    gap: SPACING.sm + 2,
  },
  pdfPreviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm + 2,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.md,
  },
  pdfIconWrap: {
    width: 46,
    height: 46,
    borderRadius: RADIUS.sm + 2,
    backgroundColor: COLORS.mint,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  pdfInfo: { flex: 1, minWidth: 0 },
  pdfLabel: { color: COLORS.primaryDark, fontSize: 10, fontWeight: '800', letterSpacing: 1, marginBottom: 2 },
  pdfNameText: { color: COLORS.text, fontSize: 14, fontWeight: '700' },
  pdfSizeText: { color: COLORS.textMuted, fontSize: 12, marginTop: 2, fontWeight: '600' },
  continuePdfBtn: { width: '100%' },
  changePdfBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  changePdfText: { color: COLORS.primaryDark, fontSize: 14, fontWeight: '800' },
  pwdFileName: { color: COLORS.text, fontSize: 13, fontWeight: '700', marginBottom: 6 },
  orText: { color: COLORS.textMuted, textAlign: 'center', fontSize: 13, marginTop: SPACING.xs },
  navRow: { marginTop: SPACING.lg },
  navBtn: { width: '100%' },
  pwdOverlay: { flex: 1, backgroundColor: 'rgba(37, 50, 56, 0.4)', justifyContent: 'center', alignItems: 'center', padding: SPACING.lg },
  pwdBox: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    width: '100%',
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.soft,
  },
  pwdTitle: { color: COLORS.text, fontSize: 19, fontWeight: '800', marginBottom: 6 },
  pwdSubtitle: { color: COLORS.error, fontSize: 13, fontWeight: '600', marginBottom: 6 },
  pwdHint: { color: COLORS.textSecondary, fontSize: 12, marginBottom: SPACING.md, lineHeight: 18 },
  pwdInput: {
    backgroundColor: COLORS.paper,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    color: COLORS.text,
    paddingHorizontal: SPACING.md,
    paddingVertical: 14,
    fontSize: 16,
    marginBottom: SPACING.md,
    letterSpacing: 2,
  },
  pwdBtns: { flexDirection: 'row', gap: SPACING.sm },
  pwdCancel: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.paper,
    alignItems: 'center',
  },
  pwdCancelText: { color: COLORS.textSecondary, fontWeight: '700' },
  pwdSubmit: {
    flex: 2,
    paddingVertical: 13,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
  },
  pwdSubmitText: { color: COLORS.text, fontWeight: '800' },
});
