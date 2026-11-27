import { useCallback, useState } from 'react';
import { View, FlatList, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Screen } from '../../components/ui/Screen';
import { ThemedText } from '../../components/ui/ThemedText';
import { Button } from '../../components/ui/Button';
import { useThemeColors } from '../../hooks/useThemeColors';
import { spacing, radius } from '../../constants/theme';
import { useAuth } from '../../lib/AuthContext';
import { Anjuman } from '../../types/database';
import { getAllAnjumans } from '../../lib/api/anjumans';
import { getFollowedAnjumans, followAnjuman, unfollowAnjuman } from '../../lib/api/follows';

export default function FollowedAnjumansScreen() {
  const colors = useThemeColors();
  const { session } = useAuth();
  const [all, setAll] = useState<Anjuman[]>([]);
  const [followedIds, setFollowedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      if (!session) return;
      setLoading(true);
      Promise.all([getAllAnjumans(), getFollowedAnjumans(session.user.id)])
        .then(([anjumans, followed]) => {
          setAll(anjumans);
          setFollowedIds(new Set(followed.map((f) => f.anjuman_id)));
        })
        .finally(() => setLoading(false));
    }, [session])
  );

  async function toggle(anjuman: Anjuman) {
    if (!session) return;
    if (followedIds.has(anjuman.id)) {
      await unfollowAnjuman(session.user.id, anjuman.id);
      setFollowedIds((prev) => {
        const next = new Set(prev);
        next.delete(anjuman.id);
        return next;
      });
    } else {
      await followAnjuman(session.user.id, anjuman.id);
      setFollowedIds((prev) => new Set(prev).add(anjuman.id));
    }
  }

  if (loading) {
    return (
      <Screen>
        <ActivityIndicator style={{ marginTop: spacing.xxl }} color={colors.accent} />
      </Screen>
    );
  }

  return (
    <Screen>
      <FlatList
        data={all}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: spacing.lg }}
        ListHeaderComponent={
          <View>
            <ThemedText variant="h2" style={{ marginBottom: spacing.xs }}>Followed Anjumans</ThemedText>
            <ThemedText variant="body" color="secondary" style={{ marginBottom: spacing.lg }}>
              You'll get a notification whenever a followed Anjuman posts a new Majlis.
            </ThemedText>
          </View>
        }
        renderItem={({ item }) => {
          const isFollowing = followedIds.has(item.id);
          return (
            <View style={[styles.row, { borderColor: colors.border }]}>
              <ThemedText variant="body" style={{ flex: 1 }}>{item.name}</ThemedText>
              <Pressable
                onPress={() => toggle(item)}
                style={[styles.pill, { backgroundColor: isFollowing ? colors.accentMuted : colors.surfaceMuted, borderRadius: radius.pill }]}
              >
                <ThemedText variant="label" color={isFollowing ? 'accent' : 'secondary'}>
                  {isFollowing ? 'Following' : 'Follow'}
                </ThemedText>
              </Pressable>
            </View>
          );
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm, borderBottomWidth: StyleSheet.hairlineWidth },
  pill: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
});
