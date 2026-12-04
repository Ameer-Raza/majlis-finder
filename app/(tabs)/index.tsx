import { useEffect, useState, useCallback } from 'react';
import { View, StyleSheet, TextInput, Pressable, FlatList, ActivityIndicator, RefreshControl } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '../../components/ui/Screen';
import { ThemedText } from '../../components/ui/ThemedText';
import { MajlisCard } from '../../components/majlis/MajlisCard';
import { FilterBar } from '../../components/filters/FilterBar';
import { useThemeColors } from '../../hooks/useThemeColors';
import { spacing, radius } from '../../constants/theme';
import { APP_NAME, EVENT_TYPES } from '../../constants/config';
import { useAuth } from '../../lib/AuthContext';
import { Majlis, MajlisFilters, Anjuman, EventType } from '../../types/database';
import { getMajalisForDate, getMajalisForAnjumans, getUpcomingOtherEvents, applyFilters, isMajlisFinished } from '../../lib/api/majalis';
import { getFollowedAnjumans } from '../../lib/api/follows';
import { getDisplayHijriDate } from '../../lib/hijri';
import { localTodayIso } from '../../lib/time';

export default function HomeScreen() {
  const colors = useThemeColors();
  const { session, profile } = useAuth();

  const [page, setPage] = useState<'majlis' | 'others'>('majlis');
  const [others, setOthers] = useState<Majlis[]>([]);
  const [otherType, setOtherType] = useState<'all' | EventType>('all');
  const [hijriDate, setHijriDate] = useState('');
  const [todaysMajalis, setTodaysMajalis] = useState<Majlis[]>([]);
  const [followedMajalis, setFollowedMajalis] = useState<Majlis[]>([]);
  const [filters, setFilters] = useState<MajlisFilters>({});
  const [selectedAnjumans, setSelectedAnjumans] = useState<Anjuman[]>([]);
  const [searchText, setSearchText] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const today = localTodayIso();
    const [hijri, todays, otherEvents] = await Promise.all([
      getDisplayHijriDate(new Date()),
      getMajalisForDate(today),
      getUpcomingOtherEvents(),
    ]);
    setHijriDate(hijri);
    setTodaysMajalis(todays);
    setOthers(otherEvents);

    if (session) {
      const followed = await getFollowedAnjumans(session.user.id);
      if (followed.length > 0) {
        const followedIds = followed.map((f) => f.anjuman_id);
        const majalis = await getMajalisForAnjumans(followedIds);
        // only future-or-today, so the section doesn't fill with old events
        setFollowedMajalis(majalis.filter((m) => m.gregorian_date >= today));
      } else {
        setFollowedMajalis([]);
      }
    }
  }, [session]);

  useEffect(() => {
    setLoading(true);
    load().finally(() => setLoading(false));
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  async function handleRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  function handleSearchSubmit() {
    if (searchText.trim()) {
      router.push({ pathname: '/search', params: { q: searchText.trim() } });
    }
  }

  // The "Majlis Finder" page shows Majalis only; Jashan, Nazar and Others live on the "Others" page.
  const filteredToday = applyFilters(
    todaysMajalis.filter((m) => m.event_type === 'majlis'),
    filters
  ).filter((m) => !isMajlisFinished(m));
  const activeFollowedMajalis = followedMajalis
    .filter((m) => m.event_type === 'majlis')
    .filter((m) => !isMajlisFinished(m));
  const othersShown = others.filter((m) => otherType === 'all' || m.event_type === otherType);

  return (
    <Screen>
      <View style={styles.header}>
        <ThemedText variant="h2">{APP_NAME}</ThemedText>
        <View style={styles.headerIcons}>
          <Pressable onPress={() => router.push('/notifications')} style={styles.iconButton}>
            <Ionicons name="notifications-outline" size={22} color={colors.textPrimary} />
          </Pressable>
          <Pressable onPress={() => router.push('/profile')} style={styles.iconButton}>
            <Ionicons name="person-circle-outline" size={24} color={colors.textPrimary} />
          </Pressable>
        </View>
      </View>

      <FlatList
        data={page === 'majlis' ? filteredToday : othersShown}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: spacing.lg }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.accent} />}
        ListHeaderComponent={
          <View>
            <View style={[styles.segment, { backgroundColor: colors.surfaceMuted, borderRadius: radius.pill }]}>
              {([
                { key: 'majlis', label: 'Majlis Finder' },
                { key: 'others', label: 'Others' },
              ] as const).map((t) => (
                <Pressable
                  key={t.key}
                  onPress={() => setPage(t.key)}
                  style={[
                    styles.segmentItem,
                    { borderRadius: radius.pill, backgroundColor: page === t.key ? colors.accent : 'transparent' },
                  ]}
                >
                  <ThemedText variant="bodyMedium" style={{ color: page === t.key ? colors.surface : colors.textPrimary }}>
                    {t.label}
                  </ThemedText>
                </Pressable>
              ))}
            </View>

            {page === 'others' && (
              <View style={{ marginTop: spacing.lg }}>
                <View style={styles.chips}>
                  {([{ value: 'all', label: 'All' }, ...EVENT_TYPES.filter((e) => e.value !== 'majlis')] as { value: 'all' | EventType; label: string }[]).map((c) => (
                    <Pressable
                      key={c.value}
                      onPress={() => setOtherType(c.value)}
                      style={[
                        styles.chip,
                        { borderRadius: radius.pill, backgroundColor: otherType === c.value ? colors.accentMuted : colors.surfaceMuted },
                      ]}
                    >
                      <ThemedText variant="label" color={otherType === c.value ? 'accent' : 'secondary'}>
                        {c.label}
                      </ThemedText>
                    </Pressable>
                  ))}
                </View>
                <ThemedText variant="h3" style={{ marginTop: spacing.lg, marginBottom: spacing.sm }}>
                  Upcoming
                </ThemedText>
              </View>
            )}

            {page === 'majlis' && (
            <View>
            <View style={styles.dateBlock}>
              <ThemedText variant="h1">
                {new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
              </ThemedText>
              <ThemedText variant="bodyMedium" color="secondary">
                {hijriDate}
              </ThemedText>
            </View>

            <TextInput
              placeholder="Search zakir, anjuman, location..."
              placeholderTextColor={colors.textTertiary}
              value={searchText}
              onChangeText={setSearchText}
              onSubmitEditing={handleSearchSubmit}
              returnKeyType="search"
              style={[
                styles.search,
                { backgroundColor: colors.surfaceMuted, color: colors.textPrimary, borderRadius: radius.md },
              ]}
            />

            <Pressable
              onPress={() => router.push('/profile/followed')}
              style={[styles.followButton, { backgroundColor: colors.accentMuted, borderRadius: radius.md }]}
            >
              <Ionicons name="heart-outline" size={18} color={colors.accent} />
              <ThemedText variant="bodyMedium" color="accent" style={{ marginLeft: spacing.sm }}>
                Follow an Anjuman
              </ThemedText>
            </Pressable>

            <View style={{ marginTop: spacing.md }}>
              <FilterBar filters={filters} selectedAnjumans={selectedAnjumans} onApply={(f, a) => { setFilters(f); setSelectedAnjumans(a); }} />
            </View>

            {activeFollowedMajalis.length > 0 && (
              <View style={{ marginTop: spacing.xl }}>
                <ThemedText variant="h3">From Anjumans you follow</ThemedText>
                {activeFollowedMajalis.slice(0, 5).map((m) => (
                  <View key={m.id} style={{ marginTop: spacing.md }}>
                    <MajlisCard majlis={m} />
                  </View>
                ))}
              </View>
            )}

            <ThemedText variant="h3" style={{ marginTop: spacing.xl, marginBottom: spacing.sm }}>
              Today's Majalis
            </ThemedText>

            </View>
            )}

            {loading && <ActivityIndicator color={colors.accent} style={{ marginTop: spacing.lg }} />}
          </View>
        }
        renderItem={({ item }) => <MajlisCard majlis={item} />}
        ListEmptyComponent={
          !loading ? (
            <ThemedText variant="body" color="tertiary">
              {page === 'majlis' ? 'No Majalis found for today.' : 'No upcoming events here yet.'}
            </ThemedText>
          ) : null
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  headerIcons: { flexDirection: 'row', gap: spacing.sm },
  iconButton: { padding: spacing.xs },
  dateBlock: { marginBottom: spacing.lg },
  segment: { flexDirection: 'row', padding: 4 },
  segmentItem: { flex: 1, alignItems: 'center', paddingVertical: spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  search: { paddingHorizontal: spacing.md, paddingVertical: spacing.md, fontSize: 15 },
  followButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    marginTop: spacing.md,
  },
});
