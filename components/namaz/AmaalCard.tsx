import { View, Pressable, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { ThemedText } from '../ui/ThemedText';
import { useThemeColors } from '../../hooks/useThemeColors';
import { spacing, radius } from '../../constants/theme';
import { Amaal } from '../../types/database';
import { formatTime, formatDateLong } from '../../lib/time';

export function AmaalCard({ amaal }: { amaal: Amaal }) {
  const colors = useThemeColors();

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/amaal/[id]', params: { id: amaal.id } })}
      style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
    >
      <ThemedText variant="h3" numberOfLines={2}>
        {amaal.title}
      </ThemedText>
      {amaal.masjid && (
        <ThemedText variant="bodyMedium" color="accent" style={{ marginTop: spacing.xs }} numberOfLines={1}>
          {amaal.masjid.name}
        </ThemedText>
      )}
      <View style={{ marginTop: spacing.xs }}>
        <ThemedText variant="body" color="secondary">
          {formatDateLong(amaal.amaal_date)}, {formatTime(amaal.start_time)}
          {amaal.end_time ? ` to ${formatTime(amaal.end_time)}` : ''}
        </ThemedText>
        {amaal.qibla_name && (
          <ThemedText variant="caption" color="tertiary" style={{ marginTop: spacing.xs }}>
            Qibla {amaal.qibla_name}
          </ThemedText>
        )}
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
});
