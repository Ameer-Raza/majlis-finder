import { useEffect, useState } from 'react';
import { View, Pressable, Switch, StyleSheet } from 'react-native';
import { Screen } from '../components/ui/Screen';
import { ThemedText } from '../components/ui/ThemedText';
import { useThemeColors } from '../hooks/useThemeColors';
import { spacing, radius } from '../constants/theme';
import { REMINDER_OPTIONS, DEFAULT_REMINDER_MINUTES } from '../constants/config';
import { useAuth } from '../lib/AuthContext';
import { registerForPushNotifications } from '../lib/notifications';

export default function NotificationSettingsScreen() {
  const colors = useThemeColors();
  const { session } = useAuth();
  const [enabled, setEnabled] = useState(true);
  const [defaultReminder, setDefaultReminder] = useState(DEFAULT_REMINDER_MINUTES);

  useEffect(() => {
    if (session && enabled) {
      registerForPushNotifications(session.user.id);
    }
  }, [session, enabled]);

  return (
    <Screen scroll>
      <ThemedText variant="h2">Notifications</ThemedText>

      <View style={[styles.row, { borderColor: colors.border }]}>
        <ThemedText variant="body" style={{ flex: 1 }}>
          Enable notifications
        </ThemedText>
        <Switch value={enabled} onValueChange={setEnabled} trackColor={{ true: colors.accent }} />
      </View>

      <ThemedText variant="label" color="secondary" style={{ marginTop: spacing.xl }}>
        Default reminder time for scheduled Majalis
      </ThemedText>
      <View style={styles.pillRow}>
        {REMINDER_OPTIONS.map((minutes) => (
          <Pressable
            key={minutes}
            onPress={() => setDefaultReminder(minutes)}
            style={[
              styles.pill,
              { backgroundColor: defaultReminder === minutes ? colors.accent : colors.surfaceMuted, borderRadius: radius.pill },
            ]}
          >
            <ThemedText variant="label" style={{ color: defaultReminder === minutes ? colors.surface : colors.textPrimary }}>
              {minutes} min before
            </ThemedText>
          </Pressable>
        ))}
      </View>

      <ThemedText variant="body" color="tertiary" style={{ marginTop: spacing.xl }}>
        You'll also get a notification whenever an Anjuman you follow posts a new Majlis — manage
        that from Followed Anjumans in your profile.
      </ThemedText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md, borderBottomWidth: StyleSheet.hairlineWidth },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.sm },
  pill: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
});
