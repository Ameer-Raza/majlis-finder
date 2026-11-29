import { useCallback, useState } from 'react';
import { View, Linking, ActivityIndicator, Alert } from 'react-native';
import { useLocalSearchParams, useFocusEffect, router } from 'expo-router';
import { Screen } from '../../components/ui/Screen';
import { ThemedText } from '../../components/ui/ThemedText';
import { Button } from '../../components/ui/Button';
import { PrayerTimeline } from '../../components/namaz/PrayerTimeline';
import { AmaalCard } from '../../components/namaz/AmaalCard';
import { useThemeColors } from '../../hooks/useThemeColors';
import { spacing } from '../../constants/theme';
import { useAuth } from '../../lib/AuthContext';
import { Masjid, Amaal } from '../../types/database';
import { getMasjidById } from '../../lib/api/masjids';
import { getUpcomingAmaalForMasjid } from '../../lib/api/amaal';
import { getPlaceDirectionsUrl } from '../../lib/deepLinks';

export default function MasjidDetailsScreen() {
  const colors = useThemeColors();
  const { session } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [masjid, setMasjid] = useState<Masjid | null>(null);
  const [amaal, setAmaal] = useState<Amaal[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      (async () => {
        try {
          const m = await getMasjidById(id);
          setMasjid(m);
          if (m) setAmaal(await getUpcomingAmaalForMasjid(m.id));
        } finally {
          setLoading(false);
        }
      })();
    }, [id])
  );

  if (loading) {
    return (
      <Screen>
        <ActivityIndicator style={{ marginTop: spacing.xxl }} color={colors.accent} />
      </Screen>
    );
  }

  if (!masjid) {
    return (
      <Screen scroll>
        <ThemedText variant="h2">Not found</ThemedText>
        <ThemedText variant="body" color="secondary" style={{ marginTop: spacing.sm }}>
          This masjid may have been removed.
        </ThemedText>
      </Screen>
    );
  }

  const isManager = !!session && masjid.manager_id === session.user.id;
  const place = [masjid.name, masjid.address].filter(Boolean).join(', ');

  function handleDirections() {
    Linking.openURL(getPlaceDirectionsUrl(place, masjid!.maps_link)).catch(() =>
      Alert.alert('Could not open directions.')
    );
  }

  return (
    <Screen scroll>
      <ThemedText variant="h1">{masjid.name}</ThemedText>
      {masjid.address && (
        <ThemedText variant="body" color="secondary" style={{ marginTop: spacing.xs }}>
          {masjid.address}
        </ThemedText>
      )}
      {masjid.contact_number && (
        <ThemedText
          variant="bodyMedium"
          color="accent"
          style={{ marginTop: spacing.xs }}
          onPress={() => Linking.openURL(`tel:${masjid.contact_number}`)}
        >
          {masjid.contact_number}
        </ThemedText>
      )}

      <ThemedText variant="h3" style={{ marginTop: spacing.xl, marginBottom: spacing.md }}>
        Namaz timings
      </ThemedText>
      <PrayerTimeline times={masjid} />

      {masjid.timings_updated_at && (
        <ThemedText variant="caption" color="tertiary" style={{ marginTop: spacing.md }}>
          Timings updated {new Date(masjid.timings_updated_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
        </ThemedText>
      )}

      <View style={{ marginTop: spacing.lg, gap: spacing.sm }}>
        <Button label="Directions" variant="secondary" onPress={handleDirections} />
        {isManager && (
          <>
            <Button
              label="Edit namaz timings"
              onPress={() => router.push({ pathname: '/masjid/timings/[id]', params: { id: masjid.id } })}
            />
            <Button
              label="Add Amaal"
              variant="secondary"
              onPress={() => router.push({ pathname: '/amaal/form', params: { masjidId: masjid.id } })}
            />
          </>
        )}
      </View>

      <ThemedText variant="h3" style={{ marginTop: spacing.xl, marginBottom: spacing.md }}>
        Amaal at this masjid
      </ThemedText>
      {amaal.length === 0 ? (
        <ThemedText variant="body" color="tertiary">
          No upcoming Amaal.
        </ThemedText>
      ) : (
        amaal.map((a) => <AmaalCard key={a.id} amaal={a} />)
      )}
    </Screen>
  );
}
