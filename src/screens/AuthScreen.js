import React, { useState, useRef } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView,
  Animated, KeyboardAvoidingView, Platform, Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, RADIUS, SHADOWS } from '../utils/theme';
import { useAuth } from '../context/AuthContext';
import { getCurrencyByCode } from '../utils/helpers';
import NemoFace from '../components/NemoFace';
import PrimaryButton from '../components/PrimaryButton';
import CurrencyPicker from '../components/CurrencyPicker';

export default function AuthScreen({ navigation }) {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [showCurrencyPicker, setShowCurrencyPicker] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login, register } = useAuth();
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const selectedCurrency = getCurrencyByCode(currency);

  const shake = () => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 10, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 60, useNativeDriver: true }),
    ]).start();
  };

  const handleSubmit = async () => {
    if (!email || !password || (!isLogin && !name)) {
      shake();
      Alert.alert('Missing fields', 'Please fill in all required fields.');
      return;
    }
    setLoading(true);
    try {
      if (isLogin) {
        const user = await login(email, password);
        navigation.replace(user.profile?.onboardingCompleted ? 'Main' : 'FinancialSetup');
      } else {
        await register(name, email, password, currency);
        navigation.replace('FinancialSetup');
      }
    } catch (err) {
      shake();
      Alert.alert('Error', err.response?.data?.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient colors={['#EAFBF6', '#FFFCF8', '#F6F1EA']} style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.kav}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <View style={styles.nemoRow}>
            <NemoFace variant={isLogin ? 'wave' : 'jar'} size={104} animate={true} />
          </View>

          <Text style={styles.eyebrow}>{isLogin ? 'WELCOME BACK' : 'CREATE ACCOUNT'}</Text>
          <Text style={styles.title}>{isLogin ? 'Good to see you!' : 'Start fresh with Nemo'}</Text>
          <Text style={styles.subtitle}>
            {isLogin ? 'Sign in to check your money picture' : 'Free, calm, and built around your currency'}
          </Text>

          <Animated.View style={[styles.card, { transform: [{ translateX: shakeAnim }] }]}>
            {!isLogin && (
              <View style={styles.inputWrapper}>
                <Ionicons name="person-outline" size={20} color={COLORS.textMuted} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Full name"
                  placeholderTextColor={COLORS.textMuted}
                  value={name}
                  onChangeText={setName}
                  autoCapitalize="words"
                />
              </View>
            )}

            <View style={styles.inputWrapper}>
              <Ionicons name="mail-outline" size={20} color={COLORS.textMuted} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Email address"
                placeholderTextColor={COLORS.textMuted}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            <View style={styles.inputWrapper}>
              <Ionicons name="lock-closed-outline" size={20} color={COLORS.textMuted} style={styles.inputIcon} />
              <TextInput
                style={[styles.input, { flex: 1 }]}
                placeholder="Password"
                placeholderTextColor={COLORS.textMuted}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeBtn}>
                <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={COLORS.textMuted} />
              </TouchableOpacity>
            </View>

            {!isLogin && (
              <TouchableOpacity
                style={styles.currencyRow}
                onPress={() => setShowCurrencyPicker(true)}
                activeOpacity={0.8}
              >
                <Ionicons name="globe-outline" size={20} color={COLORS.primaryDark} style={styles.inputIcon} />
                <Text style={styles.currencyText}>
                  {selectedCurrency.flag}  {selectedCurrency.code} ({selectedCurrency.symbol.trim()}) — {selectedCurrency.name}
                </Text>
                <Ionicons name="chevron-down" size={18} color={COLORS.textMuted} />
              </TouchableOpacity>
            )}

            <PrimaryButton
              title={isLogin ? 'Sign In' : 'Create Account'}
              onPress={handleSubmit}
              loading={loading}
              style={styles.submitBtn}
            />
          </Animated.View>

          <CurrencyPicker
            visible={showCurrencyPicker}
            selectedCode={currency}
            onSelect={setCurrency}
            onClose={() => setShowCurrencyPicker(false)}
            title="Choose Your Currency"
          />

          <TouchableOpacity onPress={() => setIsLogin(!isLogin)} style={styles.switchBtn}>
            <Text style={styles.switchText}>
              {isLogin ? "Don't have an account? " : 'Already have an account? '}
              <Text style={styles.switchLink}>{isLogin ? 'Sign up' : 'Sign in'}</Text>
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  kav: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: SPACING.lg },
  nemoRow: { alignItems: 'center', marginBottom: SPACING.md },
  eyebrow: {
    color: COLORS.primaryDark,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.5,
    textAlign: 'center',
    marginBottom: 6,
  },
  title: { fontSize: 28, fontWeight: '800', color: COLORS.text, textAlign: 'center', marginBottom: 6, letterSpacing: -0.5 },
  subtitle: { fontSize: 15, color: COLORS.textSecondary, textAlign: 'center', marginBottom: SPACING.lg },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.lg,
    gap: SPACING.sm + 4,
    ...SHADOWS.card,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.paper,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.md,
  },
  inputIcon: { marginRight: SPACING.sm },
  input: { flex: 1, color: COLORS.text, fontSize: 16, paddingVertical: 14 },
  eyeBtn: { padding: SPACING.sm },
  currencyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.mintSoft,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.mint,
    paddingHorizontal: SPACING.md,
    paddingVertical: 14,
  },
  currencyText: { flex: 1, color: COLORS.text, fontSize: 14, fontWeight: '700' },
  submitBtn: { marginTop: SPACING.sm },
  switchBtn: { marginTop: SPACING.lg, alignItems: 'center' },
  switchText: { color: COLORS.textSecondary, fontSize: 15 },
  switchLink: { color: COLORS.primaryDark, fontWeight: '800' },
});
