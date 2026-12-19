import React, { useRef, useState } from 'react';
import { View, Text, StyleSheet, Dimensions, TouchableOpacity, Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, RADIUS, SPACING, SHADOWS } from '../utils/theme';
import NemoFace from '../components/NemoFace';
import PrimaryButton from '../components/PrimaryButton';

const { width } = Dimensions.get('window');

const SLIDES = [
  {
    id: '1',
    variant: 'wave',
    eyebrow: 'DISCOVER',
    title: 'Meet Nemo, your calm money buddy',
    subtitle: 'Free tools to understand your income, spending, and savings without the overwhelm.',
    pills: [
      { label: 'Free money tools', bg: COLORS.mint, fg: COLORS.mintText },
      { label: 'AI in plain language', bg: COLORS.lavenderBg, fg: COLORS.lavenderText },
      { label: 'Advisors when you ask', bg: COLORS.yellowBg, fg: COLORS.yellowText },
    ],
  },
  {
    id: '2',
    variant: 'jar',
    eyebrow: 'SAVINGS & GOALS',
    title: 'Grow your savings step by step',
    subtitle: 'Set clear goals, track every deposit, and celebrate progress with Nemo by your side.',
    pills: [
      { label: 'Goal jars', bg: COLORS.yellowBg, fg: COLORS.yellowText },
      { label: 'Monthly progress', bg: COLORS.mint, fg: COLORS.mintText },
    ],
  },
  {
    id: '3',
    variant: 'wave',
    eyebrow: 'SMART STATEMENTS',
    title: 'Upload PDFs, unlock insights',
    subtitle: 'Import unlocked or password-protected bank statements and let Nemo sort every transaction.',
    pills: [
      { label: 'PDF decryption', bg: COLORS.lavenderBg, fg: COLORS.lavenderText },
      { label: 'Auto categories', bg: COLORS.coralBg, fg: COLORS.coralText },
    ],
  },
  {
    id: '4',
    variant: 'jar',
    eyebrow: 'ASK NEMO & ADVISORS',
    title: 'Guidance when you need it',
    subtitle: 'Ask quick money questions anytime, or connect with human advisors when you want a second view.',
    pills: [
      { label: 'Plain-language AI', bg: COLORS.mint, fg: COLORS.mintText },
      { label: 'Matched advisors', bg: COLORS.lavenderBg, fg: COLORS.lavenderText },
    ],
  },
];

export default function OnboardingScreen({ navigation }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const flatListRef = useRef(null);
  const scrollX = useRef(new Animated.Value(0)).current;

  const handleNext = () => {
    if (currentIndex < SLIDES.length - 1) {
      flatListRef.current?.scrollToIndex({ index: currentIndex + 1 });
      setCurrentIndex(currentIndex + 1);
    } else {
      navigation.replace('Auth');
    }
  };

  const renderSlide = ({ item }) => (
    <View style={styles.slide}>
      <Text style={styles.eyebrow}>{item.eyebrow}</Text>
      <View style={styles.nemoContainer}>
        <NemoFace variant={item.variant} size={172} animate={true} />
      </View>
      <Text style={styles.title}>{item.title}</Text>
      <Text style={styles.subtitle}>{item.subtitle}</Text>
      <View style={styles.pillRow}>
        {item.pills.map((pill) => (
          <View key={pill.label} style={[styles.pill, { backgroundColor: pill.bg }]}>
            <Text style={[styles.pillText, { color: pill.fg }]}>{pill.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );

  return (
    <LinearGradient colors={['#EAFBF6', '#FFFCF8', '#F4F0FF']} style={styles.container}>
      <View style={styles.topRow}>
        <View style={styles.brandBadge}>
          <View style={styles.brandDot} />
          <Text style={styles.brandText}>nemo</Text>
        </View>
        {currentIndex < SLIDES.length - 1 && (
          <TouchableOpacity onPress={() => navigation.replace('Auth')} style={styles.skipBtn}>
            <Text style={styles.skipText}>Skip</Text>
          </TouchableOpacity>
        )}
      </View>

      <Animated.FlatList
        ref={flatListRef}
        data={SLIDES}
        renderItem={renderSlide}
        keyExtractor={item => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], { useNativeDriver: false })}
        onMomentumScrollEnd={e => setCurrentIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
      />

      <View style={styles.footer}>
        <View style={styles.dotsRow}>
          {SLIDES.map((_, i) => {
            const inputRange = [(i - 1) * width, i * width, (i + 1) * width];
            const dotWidth = scrollX.interpolate({ inputRange, outputRange: [7, 24, 7], extrapolate: 'clamp' });
            const opacity = scrollX.interpolate({ inputRange, outputRange: [0.35, 1, 0.35], extrapolate: 'clamp' });
            return <Animated.View key={i} style={[styles.dot, { width: dotWidth, opacity }]} />;
          })}
        </View>

        <PrimaryButton
          title={currentIndex === SLIDES.length - 1 ? 'Get Started' : 'Continue'}
          onPress={handleNext}
          style={styles.btn}
        />

        <TouchableOpacity onPress={() => navigation.replace('Auth')} style={styles.existingBtn}>
          <Text style={styles.existingText}>I already use Nemo</Text>
        </TouchableOpacity>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingTop: 56,
  },
  brandBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  brandDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: COLORS.primary },
  brandText: { color: COLORS.text, fontSize: 16, fontWeight: '800', letterSpacing: -0.3 },
  skipBtn: { paddingVertical: 6, paddingHorizontal: 10 },
  skipText: { color: COLORS.textSecondary, fontSize: 15, fontWeight: '700' },
  slide: { width, flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  eyebrow: {
    color: COLORS.primaryDark,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginBottom: 18,
  },
  nemoContainer: { marginBottom: 32 },
  title: {
    fontSize: 29,
    fontWeight: '800',
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: 12,
    letterSpacing: -0.6,
    lineHeight: 35,
  },
  subtitle: {
    fontSize: 15,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 23,
    marginBottom: 20,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  footer: {
    paddingBottom: 42,
    paddingHorizontal: SPACING.lg,
    alignItems: 'center',
    gap: 14,
  },
  dotsRow: { flexDirection: 'row', gap: 6, alignItems: 'center', marginBottom: 4 },
  dot: { height: 7, borderRadius: 4, backgroundColor: COLORS.primary },
  btn: { width: '100%' },
  existingBtn: { paddingVertical: 6 },
  existingText: { color: COLORS.primaryDark, fontSize: 14, fontWeight: '700' },
});
