import { View, StyleSheet } from 'react-native';
import { ThemedText } from '../ui/ThemedText';
import { useThemeColors } from '../../hooks/useThemeColors';
import { spacing } from '../../constants/theme';
import { PRAYERS } from '../../constants/config';
import { PrayerTimes } from '../../types/database';
import { formatTime } from '../../lib/time';

/** The five daily prayers as a vertical timeline, morning to night. */
export function PrayerTimeline({ times }: { times: PrayerTimes }) {
  const colors = useThemeColors();

  return (
    <View>
      {PRAYERS.map((prayer, index) => {
        const value = times[prayer.key];
        const isLast = index === PRAYERS.length - 1;
        return (
          <View key={prayer.key} style={styles.row}>
            <View style={styles.rail}>
              <View
                style={[
                  styles.dot,
                  { backgroundColor: value ? colors.accent : colors.surfaceMuted, borderColor: colors.accent },
                ]}
              />
              {!isLast && <View style={[styles.line, { backgroundColor: colors.border }]} />}
            </View>
            <View style={[styles.content, isLast && { paddingBottom: 0 }]}>
              <ThemedText variant="body" color="secondary">
                {prayer.label}
              </ThemedText>
              <ThemedText variant="h3" color={value ? 'primary' : 'tertiary'}>
                {value ? formatTime(value) : 'Not set'}
              </ThemedText>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  rail: { width: 24, alignItems: 'center' },
  dot: { width: 12, height: 12, borderRadius: 6, borderWidth: 2, marginTop: 6 },
  line: { width: 2, flex: 1, marginTop: 2 },
  content: { flex: 1, paddingLeft: spacing.md, paddingBottom: spacing.lg },
});
