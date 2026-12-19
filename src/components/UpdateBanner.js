import React, { useEffect, useState, useRef } from 'react';
import {
  Modal, View, Text, TouchableOpacity, StyleSheet, AppState, ActivityIndicator,
} from 'react-native';
import * as Updates from 'expo-updates';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, RADIUS, SHADOWS } from '../utils/theme';

export default function UpdateBanner() {
  const [updateReady, setUpdateReady] = useState(false);
  const [reloading, setReloading] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const checkingRef = useRef(false);

  const checkAndDownloadUpdate = async () => {
    if (__DEV__ || !Updates.isEnabled || checkingRef.current) return;
    checkingRef.current = true;
    try {
      const update = await Updates.checkForUpdateAsync();
      if (update.isAvailable) {
        const result = await Updates.fetchUpdateAsync();
        if (result.isNew) {
          setDismissed(false);
          setUpdateReady(true);
        }
      }
    } catch (err) {
      // Ignore network/offline update errors quietly so UX is never interrupted
    } finally {
      checkingRef.current = false;
    }
  };

  useEffect(() => {
    checkAndDownloadUpdate();

    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        checkAndDownloadUpdate();
      }
    });

    return () => sub.remove();
  }, []);

  const handleRestart = async () => {
    setReloading(true);
    try {
      await Updates.reloadAsync();
    } catch (err) {
      setReloading(false);
      setUpdateReady(false);
    }
  };

  if (!updateReady || dismissed) return null;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={() => !reloading && setDismissed(true)}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.iconWrap}>
            <Ionicons name="sparkles" size={26} color={COLORS.primaryDark} />
          </View>
          <Text style={styles.title}>New version available!</Text>
          <Text style={styles.subtitle}>
            A fresh update of Nemo Finance has been downloaded. Tap below to restart and install it now.
          </Text>

          <View style={styles.btnRow}>
            <TouchableOpacity
              onPress={() => setDismissed(true)}
              disabled={reloading}
              style={styles.laterBtn}
            >
              <Text style={styles.laterText}>Later</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleRestart}
              disabled={reloading}
              style={[styles.updateBtn, reloading && { opacity: 0.75 }]}
            >
              {reloading ? (
                <ActivityIndicator color={COLORS.text} size="small" />
              ) : (
                <Text style={styles.updateText}>Install & Restart</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(37, 50, 56, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  card: {
    width: '100%',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.lg,
    alignItems: 'center',
    ...SHADOWS.soft,
  },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.mint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm + 4,
  },
  title: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 6,
  },
  subtitle: {
    color: COLORS.textSecondary,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: SPACING.lg,
  },
  btnRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    width: '100%',
  },
  laterBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.paper,
    alignItems: 'center',
  },
  laterText: {
    color: COLORS.textSecondary,
    fontSize: 14,
    fontWeight: '700',
  },
  updateBtn: {
    flex: 1.5,
    paddingVertical: 13,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  updateText: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '800',
  },
});
