import { useCallback, useState } from 'react';
import { View, Share, Linking, Alert, ActivityIndicator, StyleSheet } from 'react-native';
import { useLocalSearchParams, useFocusEffect, router } from 'expo-router';
import { Screen } from '../../components/ui/Screen';
import { ThemedText } from '../../components/ui/ThemedText';
import { Button } from '../../components/ui/Button';
import { useThemeColors } from '../../hooks/useThemeColors';
import { spacing } from '../../constants/theme';
import { DEFAULT_REMINDER_MINUTES } from '../../constants/config';
import { useAuth } from '../../lib/AuthContext';
import { Amaal } from '../../types/database';
import {
  getAmaalById,
  deleteAmaal,
  addAmaalToSchedule,
  removeAmaalFromSchedule,
  isAmaalScheduled,
} from '../../lib/api/amaal';
import { getMasjidById, isNamazAdmin } from '../../lib/api/masjids';
import { getDisplayHijriDate } from '../../lib/hijri';
import { getPlaceDirectionsUrl } from '../../lib/deepLinks';
import { scheduleReminderNotification } from '../../lib/notifications';
import { formatTime, formatDateLong } from '../../lib/time';

export default function AmaalDetailsScreen() {
  const colors = useThemeColors();
  const { session } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [amaal, setAmaal] = useState<Amaal | null>(null);
  const [isManager, setIsManager] = useState(false);
  const [hijriDate, setHijriDate] = useState('');
  const [scheduled, setScheduled] = useState(false);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      (async () => {
        try {
          const data = await getAmaalById(id);
          setAmaal(data);
          if (data) {
            setHijriDate(await getDisplayHijriDate(new Date(data.amaal_date)));
            if (session) {
              setScheduled(await isAmaalScheduled(session.user.id, data.id));
              const masjid = await getMasjidById(data.masjid_id);
              setIsManager(masjid?.manager_id === session.user.id);
            }
          }
        } finally {
          setLoading(false);
        }
      })();
    }, [id, session])
  );

  if (loading) {
    return (
      <Screen>
        <ActivityIndicator style={{ marginTop: spacing.xxl }} color={colors.accent} />
      </Screen>
    );
  }

  if (!amaal) {
    return (
      <Screen scroll>
        <ThemedText variant="h2">Not found</ThemedText>
        <ThemedText variant="body" color="secondary" style={{ marginTop: spacing.sm }}>
          This Amaal may have been removed.
        </ThemedText>
      </Screen>
    );
  }

  const masjidName = amaal.masjid?.name ?? '';
  const isAdmin = isNamazAdmin(session);

  async function handleToggleSchedule() {
    if (!session) return;
    try {
      if (scheduled) {
        await removeAmaalFromSchedule(session.user.id, amaal!.id);
        setScheduled(false);
      } else {
        await addAmaalToSchedule(session.user.id, amaal!.id);
        setScheduled(true);
        const start = new Date(`${amaal!.amaal_date}T${amaal!.start_time}`);
        await scheduleReminderNotification(amaal!.id, amaal!.title, start, DEFAULT_REMINDER_MINUTES, 'Amaal');
      }
    } catch (err: any) {
      Alert.alert('Unable to update schedule', err.message ?? 'Please try again.');
    }
  }

  async function handleShare() {
    const lines = [
      amaal!.title,
      masjidName,
      `${formatDateLong(amaal!.amaal_date)}, ${formatTime(amaal!.start_time)}${amaal!.end_time ? ` to ${formatTime(amaal!.end_time)}` : ''}`,
      amaal!.qibla_name ? `Qibla ${amaal!.qibla_name}` : null,
    ].filter(Boolean);
    try {
      await Share.share({ message: lines.join('\n') });
    } catch {
      // person cancelled
    }
  }

  function handleDirections() {
    const place = [amaal!.masjid?.name, amaal!.masjid?.address].filter(Boolean).join(', ');
    Linking.openURL(getPlaceDirectionsUrl(place, amaal!.masjid?.maps_link)).catch(() =>
      Alert.alert('Could not open directions.')
    );
  }

  function handleDelete() {
    Alert.alert('Delete this Amaal?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteAmaal(amaal!.id);
            router.back();
          } catch (err: any) {
            Alert.alert('Unable to delete', err.message ?? 'Please try again.');
          }
        },
      },
    ]);
  }

  return (
    <Screen scroll>
      <ThemedText variant="h1">{amaal.title}</ThemedText>

      {amaal.masjid && (
        <ThemedText
          variant="bodyMedium"
          color="accent"
          style={{ marginTop: spacing.sm }}
          onPress={() => router.push({ pathname: '/masjid/[id]', params: { id: amaal.masjid_id } })}
        >
          {masjidName}
        </ThemedText>
      )}

      <View style={{ marginTop: spacing.sm }}>
        <ThemedText variant="bodyMedium" color="accent">
          {formatDateLong(amaal.amaal_date)} · {hijriDate}
        </ThemedText>
        <ThemedText variant="body" color="secondary" style={{ marginTop: spacing.xs }}>
          {formatTime(amaal.start_time)}
          {amaal.end_time ? ` to ${formatTime(amaal.end_time)}` : ''}
        </ThemedText>
      </View>

      {amaal.qibla_name && <DetailRow label="Qibla" value={amaal.qibla_name} />}
      {amaal.contact_number && (
        <View style={{ marginTop: spacing.md }}>
          <ThemedText variant="label" color="tertiary">
            Contact
          </ThemedText>
          <ThemedText
            variant="body"
            color="accent"
            style={{ marginTop: 2 }}
            onPress={() => Linking.openURL(`tel:${amaal.contact_number}`)}
          >
            {amaal.contact_number}
          </ThemedText>
        </View>
      )}
      {amaal.additional_info && <DetailRow label="Additional information" value={amaal.additional_info} />}

      <View style={{ marginTop: spacing.xl, gap: spacing.sm }}>
        <Button
          label={scheduled ? 'Remove from My Schedule' : 'Add to My Schedule'}
          onPress={handleToggleSchedule}
          variant={scheduled ? 'secondary' : 'primary'}
        />
        <View style={styles.row}>
          <Button label="Share" variant="secondary" onPress={handleShare} style={{ flex: 1 }} />
          <Button label="Directions" variant="secondary" onPress={handleDirections} style={{ flex: 1 }} />
        </View>
        {isManager && (
          <View style={styles.row}>
            <Button
              label="Edit"
              variant="secondary"
              onPress={() => router.push({ pathname: '/amaal/form', params: { id: amaal.id } })}
              style={{ flex: 1 }}
            />
            <Button label="Delete" variant="danger" onPress={handleDelete} style={{ flex: 1 }} />
          </View>
        )}
        {isAdmin && !isManager && <Button label="Remove (admin)" variant="danger" onPress={handleDelete} />}
      </View>
    </Screen>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ marginTop: spacing.md }}>
      <ThemedText variant="label" color="tertiary">
        {label}
      </ThemedText>
      <ThemedText variant="body" style={{ marginTop: 2 }}>
        {value}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm },
});
