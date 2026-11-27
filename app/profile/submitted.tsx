import { useCallback, useState } from 'react';
import { View, FlatList, ActivityIndicator } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Screen } from '../../components/ui/Screen';
import { ThemedText } from '../../components/ui/ThemedText';
import { MajlisCard } from '../../components/majlis/MajlisCard';
import { useThemeColors } from '../../hooks/useThemeColors';
import { spacing } from '../../constants/theme';
import { useAuth } from '../../lib/AuthContext';
import { Majlis } from '../../types/database';
import { getMySubmittedMajalis } from '../../lib/api/majalis';

export default function MySubmittedScreen() {
  const colors = useThemeColors();
  const { session } = useAuth();
  const [items, setItems] = useState<Majlis[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      if (!session) return;
      setLoading(true);
      getMySubmittedMajalis(session.user.id).then(setItems).finally(() => setLoading(false));
    }, [session])
  );

  return (
    <Screen>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: spacing.lg }}
        ListHeaderComponent={<ThemedText variant="h2" style={{ marginBottom: spacing.lg }}>My Submitted Majalis</ThemedText>}
        renderItem={({ item }) => <MajlisCard majlis={item} />}
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator color={colors.accent} />
          ) : (
            <ThemedText variant="body" color="tertiary">You haven't submitted any Majalis yet.</ThemedText>
          )
        }
      />
    </Screen>
  );
}
