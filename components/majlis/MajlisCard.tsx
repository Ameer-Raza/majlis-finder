import { View, Pressable, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { ThemedText } from '../ui/ThemedText';
import { useThemeColors } from '../../hooks/useThemeColors';
import { spacing, radius } from '../../constants/theme';
import { Majlis } from '../../types/database';
import { eventTypeLabel } from '../../lib/eventTypes';

function formatTime(t: string) {
  const [h, m] = t.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

const GENDER_LABEL: Record<string, string> = { mardani: 'Mardani', zanani: 'Zanani', both: 'Mardani & Zanani' };

export function MajlisCard({ majlis }: { majlis: Majlis }) {
  const colors = useThemeColors();

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/majlis/[id]', params: { id: majlis.id } })}
      style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
    >
      <View style={styles.headerRow}>
        <ThemedText variant="h3" style={{ flex: 1 }} numberOfLines={2}>
          {majlis.title}
        </ThemedText>
        {majlis.youtube_url && (
          <View style={[styles.liveBadge, { backgroundColor: colors.goldMuted }]}>
            <ThemedText variant="caption" color="gold">
              LIVE
            </ThemedText>
          </View>
        )}
      </View>

      <ThemedText variant="bodyMedium" color="accent" style={{ marginTop: spacing.xs }}>
        {formatTime(majlis.start_time)}
        {majlis.end_time ? ` – ${formatTime(majlis.end_time)}` : ''}
      </ThemedText>

      {majlis.zakir_name && (
        <ThemedText variant="body" color="secondary" style={{ marginTop: spacing.xs }}>
          Zakir: {majlis.zakir_name}
        </ThemedText>
      )}

      {majlis.anjumans && majlis.anjumans.length > 0 && (
        <ThemedText variant="caption" color="tertiary" style={{ marginTop: spacing.xs }} numberOfLines={1}>
          {majlis.anjumans.map((a) => a.name).join(', ')}
        </ThemedText>
      )}

      <View style={styles.footerRow}>
        <ThemedText variant="caption" color="secondary" numberOfLines={1} style={{ flex: 1 }}>
          {majlis.area || majlis.location_name || majlis.address}
        </ThemedText>
        <ThemedText variant="caption" color="tertiary">
          {majlis.event_type !== 'majlis' ? `${eventTypeLabel(majlis.event_type)} · ` : ''}ID {majlis.majlis_code} · {GENDER_LABEL[majlis.gender_type]}
        </ThemedText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  headerRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  liveBadge: { paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: radius.sm },
  footerRow: { flexDirection: 'row', marginTop: spacing.sm, gap: spacing.sm },
});
