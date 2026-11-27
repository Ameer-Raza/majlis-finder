import { useCallback, useState } from 'react';
import { View, FlatList, ActivityIndicator } from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import { Screen } from '../../components/ui/Screen';
import { ThemedText } from '../../components/ui/ThemedText';
import { Button } from '../../components/ui/Button';
import { MajlisCard } from '../../components/majlis/MajlisCard';
import { useThemeColors } from '../../hooks/useThemeColors';
import { spacing } from '../../constants/theme';
import { useAuth } from '../../lib/AuthContext';
import { ScheduledMajlis } from '../../types/database';
import { getMySchedule } from '../../lib/api/schedule';

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export default function ScheduleScreen() {
  const colors = useThemeColors();
  const { session } = useAuth();
  const [items, setItems] = useState<ScheduledMajlis[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      if (!session) {
        setLoading(false);
        return;
      }
      setLoading(true);
      getMySchedule(session.user.id)
        .then(setItems)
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

  const today = todayIso();
  const todays = items.filter((i) => i.majlis?.gregorian_date === today);
  const upcoming = items
    .filter((i) => i.majlis && i.majlis.gregorian_date > today)
    .sort((a, b) => (a.majlis!.gregorian_date > b.majlis!.gregorian_date ? 1 : -1));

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
              Today
            </ThemedText>
            {todays.length === 0 ? (
              <ThemedText variant="body" color="tertiary">
                No Majalis scheduled for today.
              </ThemedText>
            ) : (
              todays.map((i) => i.majlis && <MajlisCard key={i.id} majlis={i.majlis} />)
            )}

            <ThemedText variant="h3" style={{ marginTop: spacing.xl, marginBottom: spacing.sm }}>
              Upcoming
            </ThemedText>
            {upcoming.length === 0 ? (
              <ThemedText variant="body" color="tertiary">
                You haven't added any Majalis to your schedule yet.
              </ThemedText>
            ) : (
              upcoming.map((i) => i.majlis && <MajlisCard key={i.id} majlis={i.majlis} />)
            )}
          </View>
        }
      />
    </Screen>
  );
}
