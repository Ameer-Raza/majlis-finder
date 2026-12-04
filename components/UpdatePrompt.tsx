import { useCallback, useEffect, useRef, useState } from 'react';
import { View, Modal, Alert, Linking, AppState, ActivityIndicator, StyleSheet } from 'react-native';
import { ThemedText } from './ui/ThemedText';
import { Button } from './ui/Button';
import { useThemeColors } from '../hooks/useThemeColors';
import { spacing, radius } from '../constants/theme';
import { APP_NAME } from '../constants/config';
import {
  AvailableUpdate,
  checkForUpdate,
  downloadAndInstall,
  snoozeUpdatePrompt,
} from '../lib/appUpdate';

const RECHECK_MS = 6 * 60 * 60 * 1000; // at most one GitHub check every 6 hours

/** Checks GitHub for a newer version and offers to install it. */
export function UpdatePrompt() {
  const colors = useThemeColors();
  const [update, setUpdate] = useState<AvailableUpdate | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState(0);
  const lastCheck = useRef(0);

  const runCheck = useCallback(async () => {
    if (Date.now() - lastCheck.current < RECHECK_MS) return;
    lastCheck.current = Date.now();
    const found = await checkForUpdate();
    if (found) setUpdate(found);
  }, []);

  useEffect(() => {
    runCheck();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') runCheck();
    });
    return () => sub.remove();
  }, [runCheck]);

  async function handleUpdate() {
    if (!update) return;
    setDownloading(true);
    setProgress(0);
    try {
      await downloadAndInstall(update, setProgress);
      setUpdate(null);
    } catch {
      Alert.alert(
        'Could not install the update here',
        'You can download it in your browser instead.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open download', onPress: () => Linking.openURL(update.apkUrl) },
        ]
      );
    } finally {
      setDownloading(false);
    }
  }

  async function handleLater() {
    await snoozeUpdatePrompt();
    setUpdate(null);
  }

  return (
    <Modal visible={!!update} transparent animationType="fade" onRequestClose={handleLater}>
      <View style={styles.backdrop}>
        <View style={[styles.card, { backgroundColor: colors.surface, borderRadius: radius.lg }]}>
          <ThemedText variant="h3">Update available</ThemedText>
          <ThemedText variant="body" color="secondary" style={{ marginTop: spacing.sm }}>
            Version {update?.version} of {APP_NAME} is ready. It installs over the app you have now, so you stay
            signed in and do not need to delete anything.
          </ThemedText>
          {!!update?.notes && (
            <ThemedText variant="body" style={{ marginTop: spacing.md }} numberOfLines={6}>
              {update.notes}
            </ThemedText>
          )}

          {downloading ? (
            <View style={{ marginTop: spacing.lg, alignItems: 'center' }}>
              <ActivityIndicator color={colors.accent} />
              <ThemedText variant="caption" color="secondary" style={{ marginTop: spacing.sm }}>
                Downloading {Math.round(progress * 100)}%
              </ThemedText>
            </View>
          ) : (
            <View style={styles.buttons}>
              <Button label="Later" variant="secondary" onPress={handleLater} style={{ flex: 1 }} />
              <Button label="Update now" onPress={handleUpdate} style={{ flex: 1 }} />
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: spacing.lg },
  card: { padding: spacing.lg },
  buttons: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg },
});
