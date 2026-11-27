import { useEffect, useState } from 'react';
import { View, FlatList, ActivityIndicator, Linking, StyleSheet } from 'react-native';
import { Screen } from '../components/ui/Screen';
import { ThemedText } from '../components/ui/ThemedText';
import { Button } from '../components/ui/Button';
import { useThemeColors } from '../hooks/useThemeColors';
import { spacing, radius } from '../constants/theme';
import { Majlis } from '../types/database';
import { getLiveMajalis } from '../lib/api/majalis';

function formatTime(t: string) {
  const [h, m] = t.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

function LiveRow({ majlis }: { majlis: Majlis }) {
  const colors = useThemeColors();
  return (
    <View style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <ThemedText variant="h3">{majlis.title}</ThemedText>
      <ThemedText variant="body" color="secondary" style={{ marginTop: spacing.xs }}>
        {formatTime(majlis.start_time)} · {majlis.zakir_name ?? ''}
      </ThemedText>
      <ThemedText variant="caption" color="tertiary" style={{ marginTop: spacing.xs }}>
        {majlis.location_name || majlis.address}
      </ThemedText>
      <Button
        label="Watch on YouTube"
        onPress={() => majlis.youtube_url && Linking.openURL(majlis.youtube_url)}
        style={{ marginTop: spacing.md }}
      />
    </View>
  );
}

export default function MajlisLiveScreen() {
  const colors = useThemeColors();
  const [liveNow, setLiveNow] = useState<Majlis[]>([]);
  const [upcoming, setUpcoming] = useState<Majlis[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getLiveMajalis()
      .then(({ liveNow, upcoming }) => {
        setLiveNow(liveNow);
        setUpcoming(upcoming);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <Screen>
        <ActivityIndicator style={{ marginTop: spacing.xxl }} color={colors.accent} />
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <ThemedText variant="h2">Majlis Live</ThemedText>

      <ThemedText variant="h3" style={{ marginTop: spacing.xl, marginBottom: spacing.sm }}>
        Live Now
      </ThemedText>
      {liveNow.length === 0 ? (
        <ThemedText variant="body" color="tertiary">No live Majalis right now.</ThemedText>
      ) : (
        liveNow.map((m) => <LiveRow key={m.id} majlis={m} />)
      )}

      <ThemedText variant="h3" style={{ marginTop: spacing.xl, marginBottom: spacing.sm }}>
        Upcoming
      </ThemedText>
      {upcoming.length === 0 ? (
        <ThemedText variant="body" color="tertiary">No upcoming livestreams found.</ThemedText>
      ) : (
        upcoming.map((m) => <LiveRow key={m.id} majlis={m} />)
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
