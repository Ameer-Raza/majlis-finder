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
import { APP_NAME } from '../../constants/config';
import { useAuth } from '../../lib/AuthContext';
import { Majlis, MajlisFilters, Anjuman } from '../../types/database';
import { getMajalisForDate, getMajalisForAnjumans, getUpcomingMajalis, applyFilters, isMajlisFinished } from '../../lib/api/majalis';
import { getFollowedAnjumans } from '../../lib/api/follows';
import { getDisplayHijriDate } from '../../lib/hijri';
import { localTodayIso } from '../../lib/time';

export default function HomeScreen() {
  const colors = useThemeColors();
  const { session, profile } = useAuth();

  const [upcoming, setUpcoming] = useState<Majlis[]>([]);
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
    const [hijri, todays, comingUp] = await Promise.all([
      getDisplayHijriDate(new Date()),
      getMajalisForDate(today),
      getUpcomingMajalis(7),
    ]);
    setHijriDate(hijri);
    setTodaysMajalis(todays);
    setUpcoming(comingUp);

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

  // Everything (Majlis, Jashan, Nazar, Others) is on this one page. Use the
  // Filters button to narrow it down by type, gender, area or Anjuman.
  const filteredToday = applyFilters(todaysMajalis, filters).filter((m) => !isMajlisFinished(m));
  const filteredUpcoming = applyFilters(upcoming, filters);
  const activeFollowedMajalis = followedMajalis.filter((m) => !isMajlisFinished(m));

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
        data={filteredToday}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: spacing.lg }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.accent} />}
        ListHeaderComponent={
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
              Today
            </ThemedText>

            {loading && <ActivityIndicator color={colors.accent} style={{ marginTop: spacing.lg }} />}
          </View>
        }
        renderItem={({ item }) => <MajlisCard majlis={item} />}
        ListEmptyComponent={
          !loading ? (
            <ThemedText variant="body" color="tertiary">
              Nothing is scheduled for today.
            </ThemedText>
          ) : null
        }
        ListFooterComponent={
          !loading && filteredUpcoming.length > 0 ? (
            <View style={{ marginTop: spacing.xl }}>
              <ThemedText variant="h3" style={{ marginBottom: spacing.sm }}>
                Coming up this week
              </ThemedText>
              {filteredUpcoming.map((m) => (
                <MajlisCard key={m.id} majlis={m} />
              ))}
            </View>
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
  search: { paddingHorizontal: spacing.md, paddingVertical: spacing.md, fontSize: 15 },
  followButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    marginTop: spacing.md,
  },
});
