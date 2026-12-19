import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, RADIUS, SHADOWS } from '../utils/theme';
import NemoFace from '../components/NemoFace';
import GradientCard from '../components/GradientCard';
import PrimaryButton from '../components/PrimaryButton';

const TOPICS = [
  'All',
  'Build savings',
  'Manage spending',
  'Reduce debt',
  'Long-term goals',
];

const ADVISORS = [
  {
    id: '1',
    initials: 'ER',
    name: 'Elena Rodriguez, AFC',
    specialty: 'Budgeting & emergency savings',
    summary: 'Clear, calm guidance for building your first cushion and organizing monthly cash flow.',
    format: 'Video session • 45 min',
    topics: ['Build savings', 'Manage spending'],
    avatarBg: COLORS.mint,
    avatarFg: COLORS.mintText,
    styleTag: 'Clear and calm',
  },
  {
    id: '2',
    initials: 'SC',
    name: 'Sarah Chen, CFP',
    specialty: 'Goals, home & long-term planning',
    summary: 'Patient, jargon-free explanations to map major milestones and steady saving habits.',
    format: 'Video session • 60 min',
    topics: ['Build savings', 'Long-term goals'],
    avatarBg: COLORS.yellowBg,
    avatarFg: COLORS.yellowText,
    styleTag: 'Patient explanations',
  },
  {
    id: '3',
    initials: 'MV',
    name: 'Marcus Vance, ChFC',
    specialty: 'Debt payoff & cash flow',
    summary: 'Direct, practical payoff plans that fit comfortably inside your real monthly budget.',
    format: 'Video or phone • 45 min',
    topics: ['Reduce debt', 'Manage spending'],
    avatarBg: COLORS.lavenderBg,
    avatarFg: COLORS.lavenderText,
    styleTag: 'Direct and practical',
  },
];

export default function AdvisorScreen({ navigation }) {
  const [selectedTopic, setSelectedTopic] = useState('All');
  const [activeAdvisor, setActiveAdvisor] = useState(null);

  const filtered = selectedTopic === 'All'
    ? ADVISORS
    : ADVISORS.filter(a => a.topics.includes(selectedTopic));

  const handleRequestSession = (advisor) => {
    setActiveAdvisor(null);
    Alert.alert(
      'Preview Feature',
      `Live sessions with ${advisor.name} are available on Premium. These sample profiles preview how matching works.`
    );
  };

  return (
    <LinearGradient colors={COLORS.bgGradient} style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={20} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.eyebrow}>FIND AN ADVISOR</Text>
        <View style={styles.iconBtnSpacer} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>People who fit what you asked for.</Text>
        <Text style={styles.subtitle}>
          Open a profile to see how they work. Preview is free — live sessions use Premium.
        </Text>

        {/* Nemo helper banner */}
        <View style={styles.nemoBanner}>
          <NemoFace variant="wave" size={44} animate={false} />
          <Text style={styles.nemoBannerText}>
            A human advisor is the last step, not the first. Use Nemo's free tools anytime.
          </Text>
        </View>

        {/* Topic filters */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.topicScroll}>
          {TOPICS.map(topic => {
            const active = selectedTopic === topic;
            return (
              <TouchableOpacity
                key={topic}
                onPress={() => setSelectedTopic(topic)}
                style={[styles.topicChip, active && styles.topicChipActive]}
              >
                <Text style={[styles.topicText, active && styles.topicTextActive]}>{topic}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Advisor cards */}
        {filtered.map(advisor => (
          <GradientCard
            key={advisor.id}
            style={styles.advisorCard}
            onPress={() => setActiveAdvisor(advisor)}
          >
            <View style={styles.advisorTop}>
              <View style={[styles.avatar, { backgroundColor: advisor.avatarBg }]}>
                <Text style={[styles.avatarText, { color: advisor.avatarFg }]}>{advisor.initials}</Text>
              </View>
              <View style={styles.advisorInfo}>
                <Text style={styles.advisorName}>{advisor.name}</Text>
                <Text style={styles.advisorSpec}>{advisor.specialty}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
            </View>
            <Text style={styles.advisorMeta}>
              {advisor.styleTag} • {advisor.format}
            </Text>
          </GradientCard>
        ))}

        <Text style={styles.footnote}>Sample profiles shown for preview.</Text>
        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Advisor detail modal */}
      <Modal
        visible={Boolean(activeAdvisor)}
        animationType="slide"
        transparent
        onRequestClose={() => setActiveAdvisor(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHandle} />
            {activeAdvisor && (
              <>
                <View style={styles.modalTop}>
                  <View style={[styles.avatarLg, { backgroundColor: activeAdvisor.avatarBg }]}>
                    <Text style={[styles.avatarLgText, { color: activeAdvisor.avatarFg }]}>{activeAdvisor.initials}</Text>
                  </View>
                  <TouchableOpacity onPress={() => setActiveAdvisor(null)} style={styles.closeBtn}>
                    <Ionicons name="close" size={20} color={COLORS.text} />
                  </TouchableOpacity>
                </View>

                <Text style={styles.modalName}>{activeAdvisor.name}</Text>
                <Text style={styles.modalSpec}>{activeAdvisor.specialty}</Text>
                <Text style={styles.modalSummary}>{activeAdvisor.summary}</Text>

                <View style={styles.tagRow}>
                  {activeAdvisor.topics.map(t => (
                    <View key={t} style={styles.tagPill}>
                      <Text style={styles.tagText}>{t}</Text>
                    </View>
                  ))}
                </View>

                <View style={styles.formatBox}>
                  <Ionicons name="videocam-outline" size={18} color={COLORS.primaryDark} />
                  <Text style={styles.formatText}>{activeAdvisor.format}</Text>
                </View>

                <PrimaryButton
                  title="Request Preview Session"
                  onPress={() => handleRequestSession(activeAdvisor)}
                  style={{ marginTop: SPACING.md }}
                />
              </>
            )}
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
  eyebrow: { color: COLORS.primaryDark, fontSize: 12, fontWeight: '800', letterSpacing: 1.2 },
  scroll: { paddingHorizontal: SPACING.lg, paddingTop: SPACING.sm, paddingBottom: 40 },
  title: { color: COLORS.text, fontSize: 28, fontWeight: '800', letterSpacing: -0.6, lineHeight: 34, marginBottom: 8 },
  subtitle: { color: COLORS.textSecondary, fontSize: 14, lineHeight: 21, marginBottom: SPACING.md },
  nemoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.mintSoft,
    borderWidth: 1,
    borderColor: COLORS.mint,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  nemoBannerText: { flex: 1, color: COLORS.mintText, fontSize: 13, fontWeight: '600', lineHeight: 19 },
  topicScroll: { marginBottom: SPACING.md },
  topicChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 8,
  },
  topicChipActive: { backgroundColor: COLORS.mint, borderColor: COLORS.primary },
  topicText: { color: COLORS.textSecondary, fontSize: 13, fontWeight: '700' },
  topicTextActive: { color: COLORS.mintText },
  advisorCard: { marginBottom: SPACING.sm + 2, gap: 10 },
  advisorTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 16, fontWeight: '800' },
  advisorInfo: { flex: 1 },
  advisorName: { color: COLORS.text, fontSize: 16, fontWeight: '800' },
  advisorSpec: { color: COLORS.textSecondary, fontSize: 13, marginTop: 2 },
  advisorMeta: { color: COLORS.text, fontSize: 12, fontWeight: '700' },
  footnote: { color: COLORS.textMuted, fontSize: 12, textAlign: 'center', marginTop: SPACING.md, fontWeight: '600' },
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
  modalTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: SPACING.md },
  avatarLg: { width: 64, height: 64, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  avatarLgText: { fontSize: 22, fontWeight: '800' },
  closeBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: COLORS.background, alignItems: 'center', justifyContent: 'center' },
  modalName: { color: COLORS.text, fontSize: 22, fontWeight: '800', marginBottom: 4 },
  modalSpec: { color: COLORS.primaryDark, fontSize: 14, fontWeight: '700', marginBottom: SPACING.md },
  modalSummary: { color: COLORS.textSecondary, fontSize: 15, lineHeight: 22, marginBottom: SPACING.md },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: SPACING.md },
  tagPill: { backgroundColor: COLORS.lavenderBg, paddingHorizontal: 12, paddingVertical: 6, borderRadius: RADIUS.full },
  tagText: { color: COLORS.lavenderText, fontSize: 12, fontWeight: '700' },
  formatBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.mintSoft,
    borderRadius: RADIUS.md,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.mint,
  },
  formatText: { color: COLORS.mintText, fontSize: 13, fontWeight: '700' },
});
