import { useCallback, useState } from 'react';
import { View, Pressable, ScrollView, ActivityIndicator, RefreshControl, StyleSheet } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '../../components/ui/Screen';
import { ThemedText } from '../../components/ui/ThemedText';
import { Button } from '../../components/ui/Button';
import { AmaalCard } from '../../components/namaz/AmaalCard';
import { useThemeColors } from '../../hooks/useThemeColors';
import { spacing, radius } from '../../constants/theme';
import { PRAYERS } from '../../constants/config';
import { useAuth } from '../../lib/AuthContext';
import { Masjid, Amaal } from '../../types/database';
import { getMasjids, adminGetPendingRequests, isNamazAdmin } from '../../lib/api/masjids';
import { getUpcomingAmaal } from '../../lib/api/amaal';
import { getFollowedMasjidIds } from '../../lib/api/masjidFollows';

type Tab = 'masjids' | 'amaal';

export default function NamazScreen() {
  const colors = useThemeColors();
  const { session } = useAuth();
  const isAdmin = isNamazAdmin(session);

  const [tab, setTab] = useState<Tab>('masjids');
  const [masjids, setMasjids] = useState<Masjid[]>([]);
  const [amaal, setAmaal] = useState<Amaal[]>([]);
  const [followedIds, setFollowedIds] = useState<string[]>([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [m, a] = await Promise.all([getMasjids(), getUpcomingAmaal()]);
      setMasjids(m);
      setAmaal(a);
      if (session) setFollowedIds(await getFollowedMasjidIds(session.user.id));
      if (isAdmin) {
        const pending = await adminGetPendingRequests();
        setPendingCount(pending.length);
      }
      setLoadError(null);
    } catch (err: any) {
      setLoadError(err.message ?? 'Could not load. Pull down to try again.');
    }
  }, [isAdmin, session]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load().finally(() => setLoading(false));
    }, [load])
  );

  async function handleRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={{ padding: spacing.lg }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.accent} />}
      >
        <ThemedText variant="h2">Namaz</ThemedText>

        <View style={[styles.segment, { backgroundColor: colors.surfaceMuted, borderRadius: radius.pill }]}>
          {(['masjids', 'amaal'] as Tab[]).map((t) => (
            <Pressable
              key={t}
              onPress={() => setTab(t)}
              style={[
                styles.segmentItem,
                { borderRadius: radius.pill, backgroundColor: tab === t ? colors.accent : 'transparent' },
              ]}
            >
              <ThemedText variant="bodyMedium" style={{ color: tab === t ? colors.surface : colors.textPrimary }}>
                {t === 'masjids' ? 'Masjids' : 'Amaal'}
              </ThemedText>
            </Pressable>
          ))}
        </View>

        {loading && <ActivityIndicator color={colors.accent} style={{ marginTop: spacing.xl }} />}

        {loadError && !loading && (
          <ThemedText variant="body" color="danger" style={{ marginTop: spacing.lg }}>
            {loadError}
          </ThemedText>
        )}

        {tab === 'masjids' && !loading && (
          <View style={{ marginTop: spacing.lg }}>
            {masjids.map((m) => {
              const hasTimings = PRAYERS.some((p) => m[p.key]);
              return (
                <Pressable
                  key={m.id}
                  onPress={() => router.push({ pathname: '/masjid/[id]', params: { id: m.id } })}
                  style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
                >
                  <View style={styles.cardHeader}>
                    <ThemedText variant="h3" style={{ flex: 1 }}>
                      {m.name}
                    </ThemedText>
                    {followedIds.includes(m.id) && <Ionicons name="heart" size={18} color={colors.accent} />}
                  </View>
                  {(m.area || m.address) && (
                    <ThemedText variant="body" color="secondary" style={{ marginTop: spacing.xs }} numberOfLines={1}>
                      {m.area || m.address}
                    </ThemedText>
                  )}
                  {!hasTimings && (
                    <ThemedText variant="caption" color="tertiary" style={{ marginTop: spacing.xs }}>
                      Timings not added yet
                    </ThemedText>
                  )}
                </Pressable>
              );
            })}

            {masjids.length === 0 && !loadError && (
              <ThemedText variant="body" color="tertiary">
                No masjids have been added yet. Masjid managers can request access below.
              </ThemedText>
            )}

            <View style={[styles.accessBox, { backgroundColor: colors.accentMuted, borderRadius: radius.md }]}>
              {isAdmin ? (
                <>
                  <ThemedText variant="bodyMedium">Masjid requests</ThemedText>
                  <ThemedText variant="body" color="secondary" style={{ marginTop: spacing.xs }}>
                    {pendingCount === 0
                      ? 'No requests are waiting.'
                      : `${pendingCount} ${pendingCount === 1 ? 'request is' : 'requests are'} waiting for your decision.`}
                  </ThemedText>
                  <Button
                    label="Review requests"
                    onPress={() => router.push('/masjid/requests')}
                    style={{ marginTop: spacing.md }}
                  />
                </>
              ) : (
                <>
                  <ThemedText variant="bodyMedium">Manage a masjid?</ThemedText>
                  <ThemedText variant="body" color="secondary" style={{ marginTop: spacing.xs }}>
                    Request access to add your masjid's namaz timings and Amaal.
                  </ThemedText>
                  <Button
                    label="Request access"
                    onPress={() => router.push('/masjid/request')}
                    style={{ marginTop: spacing.md }}
                  />
                </>
              )}
            </View>
          </View>
        )}

        {tab === 'amaal' && !loading && (
          <View style={{ marginTop: spacing.lg }}>
            {amaal.map((a) => (
              <AmaalCard key={a.id} amaal={a} />
            ))}
            {amaal.length === 0 && !loadError && (
              <ThemedText variant="body" color="tertiary">
                No upcoming Amaal. Masjid managers can add Amaal from their masjid's page.
              </ThemedText>
            )}
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  segment: { flexDirection: 'row', padding: 4, marginTop: spacing.lg },
  segmentItem: { flex: 1, alignItems: 'center', paddingVertical: spacing.sm },
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  accessBox: { padding: spacing.lg, marginTop: spacing.lg },
});
