import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity,
  KeyboardAvoidingView, Platform, Animated, ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, RADIUS, SHADOWS } from '../utils/theme';
import api from '../services/api';
import NemoFace from '../components/NemoFace';

const QUICK_PROMPTS = [
  'How much do I have left this month?',
  'Where am I spending most?',
  'How much should I save?',
  'Review my subscriptions',
];

export default function ChatScreen({ navigation, route }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState(route.params?.conversationId || null);
  const [nemoVariant, setNemoVariant] = useState('wave');
  const flatListRef = useRef(null);
  const typingAnim = useRef(new Animated.Value(0.35)).current;

  useEffect(() => {
    if (route.params?.newChat) {
      setConversationId(null);
      addWelcomeMessage();
    } else if (route.params?.conversationId) {
      setConversationId(route.params.conversationId);
    }
  }, [route.params?.conversationId, route.params?.newChat]);

  useEffect(() => {
    if (conversationId) loadConversation();
    else addWelcomeMessage();
  }, [conversationId]);

  const addWelcomeMessage = () => {
    setMessages([{
      _id: 'welcome',
      role: 'assistant',
      content: "Hi! I'm Nemo 👋 Ask me anything about your income, spending, savings, or budget — in plain language.",
      timestamp: new Date(),
    }]);
  };

  const loadConversation = async () => {
    try {
      const res = await api.get(`/ai/${conversationId}`);
      setMessages(res.data.conversation.messages);
    } catch (err) {
      setConversationId(null);
      addWelcomeMessage();
    }
  };

  const startTypingAnimation = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(typingAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
        Animated.timing(typingAnim, { toValue: 0.35, duration: 500, useNativeDriver: true }),
      ])
    ).start();
  };

  const stopTypingAnimation = () => {
    typingAnim.stopAnimation();
    typingAnim.setValue(0.35);
  };

  const sendMessage = async (text) => {
    const msg = (text || input).trim();
    if (!msg || loading) return;
    setInput('');

    const userMsg = { _id: Date.now().toString(), role: 'user', content: msg, timestamp: new Date() };
    setMessages(prev => [...prev, userMsg]);
    setLoading(true);
    startTypingAnimation();

    try {
      const res = await api.post('/ai', { message: msg, conversationId });
      if (!conversationId) setConversationId(res.data.conversationId);
      const aiMsg = { _id: (Date.now() + 1).toString(), role: 'assistant', content: res.data.reply, timestamp: new Date() };
      setMessages(prev => [...prev, aiMsg]);
      setNemoVariant('jar');
      setTimeout(() => setNemoVariant('wave'), 2500);
    } catch (err) {
      const errMsg = {
        _id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: err.response?.data?.message || "Sorry, I'm having trouble connecting right now. Please try again.",
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errMsg]);
    } finally {
      setLoading(false);
      stopTypingAnimation();
    }
  };

  const renderMessage = ({ item }) => {
    const isUser = item.role === 'user';
    return (
      <View style={[styles.msgRow, isUser && styles.msgRowUser]}>
        {!isUser && <NemoFace variant="wave" size={32} animate={false} />}
        <View style={[styles.bubble, isUser ? styles.userBubble : styles.aiBubble]}>
          <Text style={[styles.bubbleText, isUser && styles.userBubbleText]}>{item.content}</Text>
          <Text style={[styles.timestamp, isUser && styles.timestampUser]}>
            {new Date(item.timestamp).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <LinearGradient colors={COLORS.bgGradient} style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        {navigation.canGoBack() ? (
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconBtn}>
            <Ionicons name="arrow-back" size={20} color={COLORS.text} />
          </TouchableOpacity>
        ) : (
          <View style={styles.iconBtnSpacer} />
        )}
        <View style={styles.headerCenter}>
          <NemoFace variant={nemoVariant} size={38} animate={loading} />
          <View>
            <Text style={styles.headerTitle}>Ask Nemo</Text>
            <Text style={styles.headerSub}>{loading ? 'Thinking...' : 'AI Finance Companion'}</Text>
          </View>
        </View>
        <TouchableOpacity onPress={() => navigation.navigate('ChatHistory')} style={styles.iconBtn}>
          <Ionicons name="time-outline" size={20} color={COLORS.text} />
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.kav}
        keyboardVerticalOffset={0}
      >
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={item => item._id}
          renderItem={renderMessage}
          contentContainerStyle={styles.messageList}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <View style={styles.topInfo}>
              <View style={styles.disclaimer}>
                <Ionicons name="information-circle-outline" size={16} color={COLORS.lavenderText} />
                <Text style={styles.disclaimerText}>
                  General financial guidance only — not regulated financial advice.
                </Text>
              </View>
              {messages.length <= 1 && (
                <View style={styles.quickPromptsContainer}>
                  <Text style={styles.quickPromptsTitle}>Try asking</Text>
                  <View style={styles.quickPrompts}>
                    {QUICK_PROMPTS.map(p => (
                      <TouchableOpacity key={p} onPress={() => sendMessage(p)} style={styles.quickPrompt}>
                        <Text style={styles.quickPromptText}>{p}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )}
            </View>
          }
          ListFooterComponent={
            loading ? (
              <View style={styles.typingRow}>
                <NemoFace variant="wave" size={32} animate={true} />
                <View style={styles.typingBubble}>
                  <Animated.View style={[styles.typingDot, { opacity: typingAnim }]} />
                  <Animated.View style={[styles.typingDot, { opacity: typingAnim }]} />
                  <Animated.View style={[styles.typingDot, { opacity: typingAnim }]} />
                </View>
              </View>
            ) : null
          }
        />

        {/* Composer */}
        <View style={styles.inputWrap}>
          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              value={input}
              onChangeText={setInput}
              placeholder="Ask Nemo anything..."
              placeholderTextColor={COLORS.textMuted}
              multiline
              maxLength={500}
              onSubmitEditing={() => sendMessage()}
            />
            <TouchableOpacity
              onPress={() => sendMessage()}
              disabled={!input.trim() || loading}
              style={[styles.sendBtn, (!input.trim() || loading) && styles.sendBtnDisabled]}
            >
              {loading ? (
                <ActivityIndicator color={COLORS.text} size="small" />
              ) : (
                <Ionicons name="arrow-up" size={20} color={COLORS.text} />
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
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
    backgroundColor: 'rgba(255, 252, 248, 0.92)',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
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
  headerCenter: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerTitle: { color: COLORS.text, fontSize: 16, fontWeight: '800' },
  headerSub: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '600' },
  kav: { flex: 1 },
  messageList: { padding: SPACING.lg, paddingBottom: 24 },
  topInfo: { marginBottom: SPACING.md },
  disclaimer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.lavenderBg,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: SPACING.md,
  },
  disclaimerText: { flex: 1, color: COLORS.lavenderText, fontSize: 12, fontWeight: '600', lineHeight: 17 },
  msgRow: { flexDirection: 'row', alignItems: 'flex-end', marginBottom: SPACING.md, gap: 8 },
  msgRowUser: { flexDirection: 'row-reverse' },
  bubble: { maxWidth: '76%', borderRadius: RADIUS.lg, padding: 13 },
  aiBubble: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderBottomLeftRadius: 6,
    ...SHADOWS.card,
  },
  userBubble: {
    backgroundColor: COLORS.primary,
    borderBottomRightRadius: 6,
  },
  bubbleText: { color: COLORS.text, fontSize: 15, lineHeight: 22, fontWeight: '500' },
  userBubbleText: { color: COLORS.text, fontWeight: '600' },
  timestamp: { color: COLORS.textMuted, fontSize: 10, marginTop: 4, alignSelf: 'flex-end', fontWeight: '600' },
  timestampUser: { color: COLORS.mintText },
  typingRow: { flexDirection: 'row', alignItems: 'flex-end', marginBottom: SPACING.md, gap: 8 },
  typingBubble: {
    flexDirection: 'row',
    gap: 5,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderBottomLeftRadius: 6,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  typingDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.primary },
  quickPromptsContainer: { marginBottom: SPACING.sm },
  quickPromptsTitle: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '800', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.8 },
  quickPrompts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  quickPrompt: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: '#BCEFE4',
    backgroundColor: COLORS.mintSoft,
  },
  quickPromptText: { color: COLORS.mintText, fontSize: 13, fontWeight: '700' },
  inputWrap: {
    paddingHorizontal: SPACING.md,
    paddingTop: 10,
    paddingBottom: Platform.OS === 'ios' ? 92 : 84,
    backgroundColor: 'rgba(255, 252, 248, 0.96)',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingLeft: SPACING.md,
    paddingRight: 6,
    paddingVertical: 6,
    gap: 8,
    ...SHADOWS.card,
  },
  input: {
    flex: 1,
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '500',
    maxHeight: 100,
    paddingVertical: 8,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: { backgroundColor: COLORS.border },
});
