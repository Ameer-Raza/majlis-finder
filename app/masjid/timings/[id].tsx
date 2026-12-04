import { useEffect, useState } from 'react';
import { View, Alert, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Screen } from '../../../components/ui/Screen';
import { ThemedText } from '../../../components/ui/ThemedText';
import { Button } from '../../../components/ui/Button';
import { DateTimeField } from '../../../components/ui/DateTimeField';
import { useThemeColors } from '../../../hooks/useThemeColors';
import { spacing } from '../../../constants/theme';
import { PRAYERS } from '../../../constants/config';
import { useAuth } from '../../../lib/AuthContext';
import { Masjid, PrayerKey, PrayerTimes } from '../../../types/database';
import { getMasjidById, updateMasjidTimings } from '../../../lib/api/masjids';
import { toDbTime } from '../../../lib/time';
import { syncNamazReminders } from '../../../lib/namazReminders';

const EMPTY: Record<PrayerKey, string> = { fajr: '', zohar: '', asar: '', maghrib: '', isha: '' };

export default function EditTimingsScreen() {
  const colors = useThemeColors();
  const { session } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [masjid, setMasjid] = useState<Masjid | null>(null);
  const [values, setValues] = useState<Record<PrayerKey, string>>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const m = await getMasjidById(id);
        setMasjid(m);
        if (m) {
          const next = { ...EMPTY };
          PRAYERS.forEach((p) => {
            next[p.key] = m[p.key]?.slice(0, 5) ?? '';
          });
          setValues(next);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  if (loading) {
    return (
      <Screen>
        <ActivityIndicator style={{ marginTop: spacing.xxl }} color={colors.accent} />
      </Screen>
    );
  }

  if (!masjid || masjid.manager_id !== session?.user.id) {
    return (
      <Screen scroll>
        <ThemedText variant="h2">Not available</ThemedText>
        <ThemedText variant="body" color="secondary" style={{ marginTop: spacing.sm }}>
          Only the approved manager of this masjid can change its timings.
        </ThemedText>
      </Screen>
    );
  }

  async function handleSave() {
    setSaving(true);
    try {
      const times = {} as PrayerTimes;
      PRAYERS.forEach((p) => {
        times[p.key] = toDbTime(values[p.key]);
      });
      await updateMasjidTimings(masjid!.id, times);
      if (session) syncNamazReminders(session.user.id);
      router.back();
    } catch (err: any) {
      Alert.alert('Unable to save timings', err.message ?? 'Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen scroll>
      <ThemedText variant="h2">{masjid.name}</ThemedText>
      <ThemedText variant="body" color="secondary" style={{ marginTop: spacing.xs }}>
        Set the time for each namaz. Leave a time empty to show "Not set".
      </ThemedText>

      <View style={{ marginTop: spacing.xl, gap: spacing.lg }}>
        {PRAYERS.map((p) => (
          <DateTimeField
            key={p.key}
            label={p.label}
            mode="time"
            value={values[p.key]}
            onChange={(v) => setValues((prev) => ({ ...prev, [p.key]: v }))}
          />
        ))}
        <Button label="Save timings" onPress={handleSave} loading={saving} />
      </View>
    </Screen>
  );
}
