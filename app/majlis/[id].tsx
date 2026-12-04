import { useEffect, useState, useCallback } from 'react';
import { View, ScrollView, Image, Pressable, StyleSheet, Share, Linking, Alert, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Screen } from '../../components/ui/Screen';
import { ThemedText } from '../../components/ui/ThemedText';
import { Button } from '../../components/ui/Button';
import { ReportModal } from '../../components/majlis/ReportModal';
import { useThemeColors } from '../../hooks/useThemeColors';
import { spacing, radius } from '../../constants/theme';
import { useAuth } from '../../lib/AuthContext';
import { Majlis, ReportReason } from '../../types/database';
import { getMajlisById, deleteMajlis } from '../../lib/api/majalis';
import { addToSchedule, removeFromSchedule, isScheduled } from '../../lib/api/schedule';
import { submitReport } from '../../lib/api/reports';
import { getDisplayHijriDate } from '../../lib/hijri';
import { getShareUrl, getShareMessage, getDirectionsUrl } from '../../lib/deepLinks';
import { scheduleReminderNotification } from '../../lib/notifications';
import { isNamazAdmin } from '../../lib/api/masjids';
import { eventTypeLabel, idLabel } from '../../lib/eventTypes';
import { DEFAULT_REMINDER_MINUTES } from '../../constants/config';

function formatTime(t: string) {
  const [h, m] = t.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

const GENDER_LABEL: Record<string, string> = { mardani: 'Mardani', zanani: 'Zanani', both: 'Mardani & Zanani' };

export default function MajlisDetailsScreen() {
  const colors = useThemeColors();
  const { session } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [majlis, setMajlis] = useState<Majlis | null>(null);
  const [hijriDate, setHijriDate] = useState('');
  const [scheduled, setScheduled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [reportVisible, setReportVisible] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const data = await getMajlisById(id);
    setMajlis(data);
    if (data) {
      setHijriDate(await getDisplayHijriDate(new Date(data.gregorian_date)));
      if (session) setScheduled(await isScheduled(session.user.id, data.id));
    }
    setLoading(false);
  }, [id, session]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <Screen>
        <ActivityIndicator style={{ marginTop: spacing.xxl }} color={colors.accent} />
      </Screen>
    );
  }

  if (!majlis) {
    return (
      <Screen scroll>
        <ThemedText variant="h2">Not found</ThemedText>
        <ThemedText variant="body" color="secondary" style={{ marginTop: spacing.sm }}>
          This event may have been removed.
        </ThemedText>
      </Screen>
    );
  }

  const isOwner = session?.user.id === majlis.submitted_by;
  const isAdmin = isNamazAdmin(session);

  async function handleToggleSchedule() {
    if (!session) {
      router.push('/auth/sign-in');
      return;
    }
    try {
      if (scheduled) {
        await removeFromSchedule(session.user.id, majlis!.id);
        setScheduled(false);
      } else {
        await addToSchedule(session.user.id, majlis!.id);
        setScheduled(true);
        const startDateTime = new Date(`${majlis!.gregorian_date}T${majlis!.start_time}`);
        await scheduleReminderNotification(majlis!.id, majlis!.title, startDateTime, DEFAULT_REMINDER_MINUTES);
      }
    } catch (err: any) {
      Alert.alert('Unable to update schedule', err.message ?? 'Please try again.');
    }
  }

  async function handleShare() {
    try {
      await Share.share({ message: getShareMessage(majlis!), url: getShareUrl(majlis!) });
    } catch {
      // user cancelled — no-op
    }
  }

  function handleDirections() {
    Linking.openURL(getDirectionsUrl(majlis!)).catch(() =>
      Alert.alert('Location could not be selected.')
    );
  }

  function handleWatch() {
    if (majlis!.youtube_url) Linking.openURL(majlis!.youtube_url);
  }

  async function handleReportSubmit(reason: ReportReason, details: string) {
    try {
      await submitReport(majlis!.id, session?.user.id ?? null, reason, details);
      Alert.alert('Thank you', 'Your report has been submitted.');
    } catch (err: any) {
      Alert.alert('Unable to submit report', err.message ?? 'Please try again.');
    }
  }

  function handleDelete() {
    Alert.alert(`Delete this ${eventTypeLabel(majlis!.event_type)}?`, 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteMajlis(majlis!.id);
          router.back();
        },
      },
    ]);
  }

  return (
    <Screen scroll>
      {majlis.poster_url && (
        <Image source={{ uri: majlis.poster_url }} style={styles.poster} resizeMode="cover" />
      )}

      <ThemedText variant="h1" style={{ marginTop: spacing.md }}>
        {majlis.title}
      </ThemedText>

      <View style={{ marginTop: spacing.sm }}>
        <ThemedText variant="bodyMedium" color="accent">
          {majlis.gregorian_date} · {hijriDate}
        </ThemedText>
        <ThemedText variant="body" color="secondary" style={{ marginTop: spacing.xs }}>
          {formatTime(majlis.start_time)}
          {majlis.end_time ? ` – ${formatTime(majlis.end_time)}` : ''} · {GENDER_LABEL[majlis.gender_type]}
        </ThemedText>
      </View>

      {majlis.event_type !== 'majlis' && <DetailRow label="Type" value={eventTypeLabel(majlis.event_type)} />}
      <DetailRow label={idLabel(majlis.event_type)} value={majlis.majlis_code} />

      {majlis.zakir_name && (
        <DetailRow label="Zakir" value={majlis.zakir_name} />
      )}

      {majlis.anjumans && majlis.anjumans.length > 0 && (
        <DetailRow label="Anjumans" value={majlis.anjumans.map((a) => a.name).join(', ')} />
      )}

      <DetailRow label="Location" value={[majlis.location_name, majlis.address].filter(Boolean).join(' — ')} />

      {majlis.organiser_name && (
        <DetailRow
          label="Organiser"
          value={[majlis.organiser_name, majlis.organiser_phone].filter(Boolean).join(' · ')}
        />
      )}

      {majlis.additional_info && (
        <DetailRow label="Additional information" value={majlis.additional_info} />
      )}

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
        {majlis.youtube_url && <Button label="Watch on YouTube" onPress={handleWatch} />}
        <Button label="Report" variant="secondary" onPress={() => setReportVisible(true)} />
        {isOwner && (
          <View style={styles.row}>
            <Button
              label="Edit"
              variant="secondary"
              onPress={() => router.push({ pathname: '/majlis/edit/[id]', params: { id: majlis.id } })}
              style={{ flex: 1 }}
            />
            <Button label="Delete" variant="danger" onPress={handleDelete} style={{ flex: 1 }} />
          </View>
        )}
        {isAdmin && !isOwner && <Button label="Remove (admin)" variant="danger" onPress={handleDelete} />}
      </View>

      <ReportModal
        visible={reportVisible}
        onClose={() => setReportVisible(false)}
        onSubmit={handleReportSubmit}
      />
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
  poster: { width: '100%', height: 200, borderRadius: radius.md },
  row: { flexDirection: 'row', gap: spacing.sm },
});
