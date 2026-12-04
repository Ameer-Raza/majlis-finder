import { useCallback, useState } from 'react';
import { View, FlatList, ActivityIndicator } from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import { Screen } from '../../components/ui/Screen';
import { ThemedText } from '../../components/ui/ThemedText';
import { Button } from '../../components/ui/Button';
import { MajlisCard } from '../../components/majlis/MajlisCard';
import { AmaalCard } from '../../components/namaz/AmaalCard';
import { NamazTodayTimeline } from '../../components/namaz/NamazTodayTimeline';
import { useThemeColors } from '../../hooks/useThemeColors';
import { spacing } from '../../constants/theme';
import { useAuth } from '../../lib/AuthContext';
import { ScheduledMajlis, ScheduledAmaal, Masjid } from '../../types/database';
import { getMySchedule } from '../../lib/api/schedule';
import { getMyScheduledAmaal } from '../../lib/api/amaal';
import { getFollowedMasjids } from '../../lib/api/masjidFollows';
import { localTodayIso } from '../../lib/time';

export default function ScheduleScreen() {
  const colors = useThemeColors();
  const { session } = useAuth();
  const [items, setItems] = useState<ScheduledMajlis[]>([]);
  const [amaalItems, setAmaalItems] = useState<ScheduledAmaal[]>([]);
  const [followedMasjids, setFollowedMasjids] = useState<Masjid[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      if (!session) {
        setLoading(false);
        return;
      }
      setLoading(true);
      Promise.all([
        getMySchedule(session.user.id),
        getMyScheduledAmaal(session.user.id),
        getFollowedMasjids(session.user.id),
      ])
        .then(([majalis, amaal, masjids]) => {
          setItems(majalis);
          setAmaalItems(amaal);
          setFollowedMasjids(masjids);
        })
        .finally(() => setLoading(false));
    }, [session])
  );

  if (!session) {
    return (
      <Screen scroll>
        <ThemedText variant="h2">My Schedule</ThemedText>
        <ThemedText variant="body" color="secondary" style={{ marginTop: spacing.md }}>
          Sign in to build your Majlis schedule.
        </ThemedText>
        <Button label="Sign in" onPress={() => router.push('/auth/sign-in')} style={{ marginTop: spacing.lg }} />
      </Screen>
    );
  }

  if (loading) {
    return (
      <Screen>
        <ActivityIndicator style={{ marginTop: spacing.xxl }} color={colors.accent} />
      </Screen>
    );
  }

  const today = localTodayIso();
  const todaysMajalis = items.filter((i) => i.majlis?.gregorian_date === today);
  const upcomingMajalis = items
    .filter((i) => i.majlis && i.majlis.gregorian_date > today)
    .sort((a, b) => (a.majlis!.gregorian_date > b.majlis!.gregorian_date ? 1 : -1));

  const todaysAmaal = amaalItems.filter((i) => i.amaal?.amaal_date === today);
  const upcomingAmaal = amaalItems
    .filter((i) => i.amaal && i.amaal.amaal_date > today)
    .sort((a, b) => (a.amaal!.amaal_date > b.amaal!.amaal_date ? 1 : -1));

  const nothingToday = todaysMajalis.length === 0 && todaysAmaal.length === 0;
  const nothingUpcoming = upcomingMajalis.length === 0 && upcomingAmaal.length === 0;

  return (
    <Screen>
      <FlatList
        data={[]}
        renderItem={null}
        contentContainerStyle={{ padding: spacing.lg }}
        ListHeaderComponent={
          <View>
            <ThemedText variant="h2">My Schedule</ThemedText>

            <ThemedText variant="h3" style={{ marginTop: spacing.xl, marginBottom: spacing.sm }}>
              Namaz today
            </ThemedText>
            {followedMasjids.length === 0 ? (
              <ThemedText variant="body" color="tertiary">
                Follow a masjid from the Namaz tab to see its namaz times here.
              </ThemedText>
            ) : (
              <NamazTodayTimeline masjids={followedMasjids} />
            )}

            <ThemedText variant="h3" style={{ marginTop: spacing.xl, marginBottom: spacing.sm }}>
              Today
            </ThemedText>
            {nothingToday ? (
              <ThemedText variant="body" color="tertiary">
                Nothing scheduled for today.
              </ThemedText>
            ) : (
              <>
                {todaysMajalis.map((i) => i.majlis && <MajlisCard key={i.id} majlis={i.majlis} />)}
                {todaysAmaal.map((i) => i.amaal && <AmaalCard key={i.id} amaal={i.amaal} />)}
              </>
            )}

            <ThemedText variant="h3" style={{ marginTop: spacing.xl, marginBottom: spacing.sm }}>
              Upcoming
            </ThemedText>
            {nothingUpcoming ? (
              <ThemedText variant="body" color="tertiary">
                You haven't added any Majalis or Amaal to your schedule yet.
              </ThemedText>
            ) : (
              <>
                {upcomingMajalis.map((i) => i.majlis && <MajlisCard key={i.id} majlis={i.majlis} />)}
                {upcomingAmaal.map((i) => i.amaal && <AmaalCard key={i.id} amaal={i.amaal} />)}
              </>
            )}
          </View>
        }
      />
    </Screen>
  );
}
