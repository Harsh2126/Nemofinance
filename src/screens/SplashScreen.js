import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, RADIUS, SHADOWS } from '../utils/theme';
import { useAuth } from '../context/AuthContext';
import NemoFace from '../components/NemoFace';

const { width, height } = Dimensions.get('window');

export default function SplashScreen({ navigation }) {
  const { user, loading } = useAuth();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.75)).current;
  const textFade = useRef(new Animated.Value(0)).current;
  const taglineFade = useRef(new Animated.Value(0)).current;
  const float1 = useRef(new Animated.Value(0)).current;
  const float2 = useRef(new Animated.Value(0)).current;
  const userRef = useRef(user);
  userRef.current = user;

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.spring(scaleAnim, { toValue: 1, tension: 50, friction: 7, useNativeDriver: true }),
        Animated.timing(fadeAnim, { toValue: 1, duration: 550, useNativeDriver: true }),
      ]),
      Animated.timing(textFade, { toValue: 1, duration: 450, useNativeDriver: true }),
      Animated.timing(taglineFade, { toValue: 1, duration: 450, useNativeDriver: true }),
      Animated.delay(1100),
    ]).start(() => {
      const currentUser = userRef.current;
      if (currentUser) {
        navigation.replace(currentUser.profile?.onboardingCompleted ? 'Main' : 'FinancialSetup');
      } else {
        navigation.replace('Onboarding');
      }
    });

    Animated.loop(
      Animated.sequence([
        Animated.timing(float1, { toValue: 1, duration: 2800, useNativeDriver: true }),
        Animated.timing(float1, { toValue: 0, duration: 2800, useNativeDriver: true }),
      ])
    ).start();
    Animated.loop(
      Animated.sequence([
        Animated.delay(1200),
        Animated.timing(float2, { toValue: 1, duration: 2500, useNativeDriver: true }),
        Animated.timing(float2, { toValue: 0, duration: 2500, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  return (
    <LinearGradient colors={['#E9FAF5', '#FFFCF8', '#F4F0FF']} style={styles.container}>
      {/* Soft pastel ambient blobs */}
      <Animated.View style={[styles.blob, styles.blobMint, {
        transform: [{ translateY: float1.interpolate({ inputRange: [0, 1], outputRange: [0, -18] }) }],
      }]} />
      <Animated.View style={[styles.blob, styles.blobLav, {
        transform: [{ translateY: float2.interpolate({ inputRange: [0, 1], outputRange: [0, 16] }) }],
      }]} />

      <Animated.View style={[styles.content, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
        <View style={styles.speechPill}>
          <Text style={styles.speechText}>Hi, I'm Nemo 👋</Text>
        </View>
        <NemoFace variant="wave" size={160} animate={true} />
      </Animated.View>

      <Animated.View style={[styles.textContainer, { opacity: textFade }]}>
        <Text style={styles.logo}>nemo</Text>
        <Animated.Text style={[styles.tagline, { opacity: taglineFade }]}>
          Calm, clear money wellness
        </Animated.Text>
      </Animated.View>

      <Animated.View style={[styles.dots, { opacity: taglineFade }]}>
        {[0, 1, 2].map(i => (
          <View key={i} style={[styles.dot, i === 1 && styles.dotActive]} />
        ))}
      </Animated.View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  blob: { position: 'absolute', borderRadius: 999, opacity: 0.7 },
  blobMint: { width: 220, height: 220, backgroundColor: COLORS.mint, top: height * 0.08, left: -60 },
  blobLav: { width: 240, height: 240, backgroundColor: COLORS.lavenderBg, bottom: height * 0.1, right: -80 },
  content: { alignItems: 'center', marginBottom: 24 },
  speechPill: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
    ...SHADOWS.card,
  },
  speechText: { color: COLORS.primaryDark, fontSize: 14, fontWeight: '800' },
  textContainer: { alignItems: 'center' },
  logo: { fontSize: 50, fontWeight: '800', color: COLORS.text, letterSpacing: -1, marginBottom: 6 },
  tagline: { fontSize: 16, color: COLORS.textSecondary, fontWeight: '600' },
  dots: { position: 'absolute', bottom: 58, flexDirection: 'row', gap: 8 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: COLORS.border },
  dotActive: { width: 24, backgroundColor: COLORS.primary },
});
