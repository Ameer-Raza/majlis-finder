import { useEffect, useState } from 'react';
import { ActivityIndicator } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Screen } from '../../components/ui/Screen';
import { ThemedText } from '../../components/ui/ThemedText';
import { useThemeColors } from '../../hooks/useThemeColors';
import { spacing } from '../../constants/theme';
import { getMajlisByShareId } from '../../lib/api/majalis';

export default function ShareLinkResolverScreen() {
  const colors = useThemeColors();
  const { shareId } = useLocalSearchParams<{ shareId: string }>();
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    (async () => {
      const majlis = await getMajlisByShareId(shareId);
      if (majlis) {
        router.replace({ pathname: '/majlis/[id]', params: { id: majlis.id } });
      } else {
        setNotFound(true);
      }
    })();
  }, [shareId]);

  if (notFound) {
    return (
      <Screen scroll>
        <ThemedText variant="h2">Majlis not found</ThemedText>
        <ThemedText variant="body" color="secondary" style={{ marginTop: spacing.sm }}>
          This link may be broken or the Majlis may have been removed.
        </ThemedText>
      </Screen>
    );
  }

  return (
    <Screen>
      <ActivityIndicator style={{ marginTop: spacing.xxl }} color={colors.accent} />
      <ThemedText variant="body" color="secondary" style={{ textAlign: 'center', marginTop: spacing.md }}>
        Opening Majlis…
      </ThemedText>
    </Screen>
  );
}
