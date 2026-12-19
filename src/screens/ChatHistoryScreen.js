import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, RefreshControl } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { COLORS, SPACING, RADIUS, SHADOWS } from '../utils/theme';
import api from '../services/api';
import GradientCard from '../components/GradientCard';

export default function ChatHistoryScreen({ navigation }) {
  const [conversations, setConversations] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadConversations = useCallback(async () => {
    try {
      const res = await api.get('/ai');
      setConversations(res.data.conversations || []);
    } catch (err) {
      console.error(err);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadConversations();
    }, [loadConversations])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadConversations();
    setRefreshing(false);
  };

  const handleDelete = (id) => {
    Alert.alert('Delete Conversation', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.delete(`/ai/${id}`);
            setConversations(prev => prev.filter(c => c._id !== id));
          } catch (err) {
            Alert.alert('Error', 'Could not delete conversation.');
          }
        },
      },
    ]);
  };

  const startNewChat = () => {
    navigation.navigate('Main', {
      screen: 'Chat',
      params: { conversationId: null, newChat: Date.now() },
    });
  };

  return (
    <LinearGradient colors={COLORS.bgGradient} style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={20} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Chat History</Text>
        <TouchableOpacity onPress={startNewChat} style={styles.iconBtn}>
          <Ionicons name="add" size={22} color={COLORS.primaryDark} />
        </TouchableOpacity>
      </View>

      <FlatList
        data={conversations}
        keyExtractor={item => item._id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primaryDark} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyEmoji}>💬</Text>
            <Text style={styles.emptyText}>No conversations yet</Text>
            <TouchableOpacity onPress={startNewChat} style={styles.emptyBtn}>
              <Text style={styles.emptyBtnText}>Start chatting with Nemo</Text>
            </TouchableOpacity>
          </View>
        }
        renderItem={({ item }) => (
          <GradientCard
            style={styles.convCard}
            onPress={() => navigation.navigate('Main', { screen: 'Chat', params: { conversationId: item._id } })}
          >
            <View style={styles.convIcon}>
              <Ionicons name="chatbubble-ellipses" size={20} color={COLORS.mintText} />
            </View>
            <View style={styles.convInfo}>
              <Text style={styles.convTitle} numberOfLines={1}>{item.title}</Text>
              <Text style={styles.convDate}>
                {new Date(item.updatedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
              </Text>
            </View>
            <TouchableOpacity onPress={() => handleDelete(item._id)} style={styles.deleteBtn}>
              <Ionicons name="trash-outline" size={18} color={COLORS.textMuted} />
            </TouchableOpacity>
          </GradientCard>
        )}
      />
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
  list: { paddingHorizontal: SPACING.lg, paddingBottom: 40 },
  convCard: { flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.sm, gap: SPACING.sm + 2 },
  convIcon: { width: 42, height: 42, borderRadius: RADIUS.md, backgroundColor: COLORS.mint, alignItems: 'center', justifyContent: 'center' },
  convInfo: { flex: 1, minWidth: 0 },
  convTitle: { color: COLORS.text, fontSize: 15, fontWeight: '700' },
  convDate: { color: COLORS.textMuted, fontSize: 12, marginTop: 2 },
  deleteBtn: { padding: 6 },
  empty: { alignItems: 'center', paddingTop: 80, gap: SPACING.md },
  emptyEmoji: { fontSize: 48 },
  emptyText: { color: COLORS.textSecondary, fontSize: 16, fontWeight: '600' },
  emptyBtn: { backgroundColor: COLORS.primary, paddingHorizontal: 24, paddingVertical: 12, borderRadius: RADIUS.full },
  emptyBtnText: { color: COLORS.text, fontWeight: '800' },
});
