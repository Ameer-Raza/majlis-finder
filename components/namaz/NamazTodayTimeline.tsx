import { View, Pressable, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { ThemedText } from '../ui/ThemedText';
import { useThemeColors } from '../../hooks/useThemeColors';
import { spacing } from '../../constants/theme';
import { PRAYERS } from '../../constants/config';
import { Masjid } from '../../types/database';
import { formatTime } from '../../lib/time';

type Item = { key: string; time: string; label: string; masjid: Masjid };

/** Today's namaz at every followed masjid, in time order, as a vertical timeline. */
export function NamazTodayTimeline({ masjids }: { masjids: Masjid[] }) {
  const colors = useThemeColors();

  const items: Item[] = [];
  for (const masjid of masjids) {
    for (const prayer of PRAYERS) {
      const time = masjid[prayer.key];
      if (time) items.push({ key: `${masjid.id}-${prayer.key}`, time, label: prayer.label, masjid });
    }
  }
  items.sort((a, b) => a.time.localeCompare(b.time));

  const now = new Date();
  const nowText = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:00`;
  const nextIndex = items.findIndex((i) => i.time >= nowText);

  if (items.length === 0) {
    return (
      <ThemedText variant="body" color="tertiary">
        The masjids you follow have not added their timings yet.
      </ThemedText>
    );
  }

  return (
    <View>
      {items.map((item, index) => {
        const passed = nextIndex === -1 || index < nextIndex;
        const isNext = index === nextIndex;
        const isLast = index === items.length - 1;
        return (
          <Pressable
            key={item.key}
            onPress={() => router.push({ pathname: '/masjid/[id]', params: { id: item.masjid.id } })}
            style={styles.row}
          >
            <View style={styles.rail}>
              <View
                style={[
                  styles.dot,
                  {
                    backgroundColor: isNext ? colors.accent : passed ? colors.surfaceMuted : colors.surface,
                    borderColor: passed ? colors.border : colors.accent,
                  },
                ]}
              />
              {!isLast && <View style={[styles.line, { backgroundColor: colors.border }]} />}
            </View>
            <View style={[styles.content, isLast && { paddingBottom: 0 }]}>
              <ThemedText variant="h3" color={passed ? 'tertiary' : 'primary'}>
                {formatTime(item.time)}
              </ThemedText>
              <ThemedText variant="body" color={passed ? 'tertiary' : 'secondary'}>
                {item.label} · {item.masjid.name}
              </ThemedText>
              {isNext && (
                <ThemedText variant="caption" color="accent">
                  Next
                </ThemedText>
              )}
            </View>
          </Pressable>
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
