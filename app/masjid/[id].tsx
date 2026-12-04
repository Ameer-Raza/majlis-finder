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
import { getMasjidById, deleteMasjid, isNamazAdmin } from '../../lib/api/masjids';
import { followMasjid, unfollowMasjid, getFollowedMasjidIds } from '../../lib/api/masjidFollows';
import { syncNamazReminders, sendTestReminder } from '../../lib/namazReminders';
import { openNotificationSettings } from '../../lib/notifications';
import { NAMAZ_REMINDER_MINUTES } from '../../constants/config';
import { getUpcomingAmaalForMasjid } from '../../lib/api/amaal';
import { getPlaceDirectionsUrl } from '../../lib/deepLinks';

export default function MasjidDetailsScreen() {
  const colors = useThemeColors();
  const { session } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [masjid, setMasjid] = useState<Masjid | null>(null);
  const [amaal, setAmaal] = useState<Amaal[]>([]);
  const [loading, setLoading] = useState(true);
  const [following, setFollowing] = useState(false);
  const [followBusy, setFollowBusy] = useState(false);

  useFocusEffect(
    useCallback(() => {
      (async () => {
        try {
          const m = await getMasjidById(id);
          setMasjid(m);
          if (m) setAmaal(await getUpcomingAmaalForMasjid(m.id));
          if (m && session) {
            const ids = await getFollowedMasjidIds(session.user.id);
            setFollowing(ids.includes(m.id));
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
  const isAdmin = isNamazAdmin(session);
  const place = [masjid.name, masjid.address].filter(Boolean).join(', ');

  async function handleToggleFollow() {
    if (!session) return;
    setFollowBusy(true);
    try {
      if (following) {
        await unfollowMasjid(session.user.id, masjid!.id);
        setFollowing(false);
      } else {
        await followMasjid(session.user.id, masjid!.id);
        setFollowing(true);
      }
      const sync = await syncNamazReminders(session.user.id);
      if (!following && sync.access === 'denied') {
        Alert.alert(
          'Notifications are turned off',
          'To get namaz reminders, allow notifications for this app in your phone settings.',
          [
            { text: 'Not now', style: 'cancel' },
            { text: 'Open settings', onPress: openNotificationSettings },
          ]
        );
      }
    } catch (err: any) {
      Alert.alert('Unable to update', err.message ?? 'Please try again.');
    } finally {
      setFollowBusy(false);
    }
  }

  async function handleTestNotification() {
    const access = await sendTestReminder();
    if (access === 'granted') {
      Alert.alert('Test sent', 'A test notification will appear in a few seconds. If it does not, check your phone settings for this app.');
    } else if (access === 'denied') {
      Alert.alert('Notifications are turned off', 'Allow notifications for this app in your phone settings.', [
        { text: 'Not now', style: 'cancel' },
        { text: 'Open settings', onPress: openNotificationSettings },
      ]);
    } else {
      Alert.alert('Not available', 'Notifications are not available on this device.');
    }
  }

  function handleRemoveMasjid() {
    Alert.alert('Remove this masjid?', 'Its namaz timings and all of its Amaal will be removed too. This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteMasjid(masjid!.id);
            router.back();
          } catch (err: any) {
            Alert.alert('Unable to remove', err.message ?? 'Please try again.');
          }
        },
      },
    ]);
  }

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
        <Button
          label={following ? 'Following' : 'Follow this masjid'}
          variant={following ? 'secondary' : 'primary'}
          loading={followBusy}
          onPress={handleToggleFollow}
        />
        <ThemedText variant="caption" color="tertiary">
          {following
            ? 'You get a reminder every day before each namaz, and a notification when new Amaal is added.'
            : `Get a reminder ${NAMAZ_REMINDER_MINUTES} minutes before each namaz every day, and a notification when new Amaal is added.`}
        </ThemedText>
        {following && (
          <ThemedText variant="label" color="accent" onPress={handleTestNotification}>
            Send a test notification
          </ThemedText>
        )}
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
        {isAdmin && <Button label="Remove masjid (admin)" variant="danger" onPress={handleRemoveMasjid} />}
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
