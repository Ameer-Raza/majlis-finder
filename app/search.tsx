import { useEffect, useState } from 'react';
import { View, TextInput, FlatList, ActivityIndicator, StyleSheet } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Screen } from '../components/ui/Screen';
import { ThemedText } from '../components/ui/ThemedText';
import { MajlisCard } from '../components/majlis/MajlisCard';
import { useThemeColors } from '../hooks/useThemeColors';
import { spacing, radius } from '../constants/theme';
import { Majlis } from '../types/database';
import { searchMajalis } from '../lib/api/majalis';

export default function SearchScreen() {
  const colors = useThemeColors();
  const params = useLocalSearchParams<{ q?: string }>();
  const [query, setQuery] = useState(params.q ?? '');
  const [results, setResults] = useState<Majlis[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  async function runSearch(q: string) {
    if (!q.trim()) return;
    setLoading(true);
    setSearched(true);
    try {
      const data = await searchMajalis(q.trim());
      setResults(data);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (params.q) runSearch(params.q);
  }, [params.q]);

  return (
    <Screen>
      <View style={{ padding: spacing.lg }}>
        <TextInput
          placeholder="Search zakir, anjuman, location..."
          placeholderTextColor={colors.textTertiary}
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={() => runSearch(query)}
          returnKeyType="search"
          autoFocus
          style={[styles.search, { backgroundColor: colors.surfaceMuted, color: colors.textPrimary, borderRadius: radius.md }]}
        />
      </View>

      {loading ? (
        <ActivityIndicator color={colors.accent} />
      ) : (
        <FlatList
          data={results}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingHorizontal: spacing.lg }}
          renderItem={({ item }) => <MajlisCard majlis={item} />}
          ListEmptyComponent={
            searched ? (
              <ThemedText variant="body" color="tertiary">
                No Majalis found.
              </ThemedText>
            ) : null
          }
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  search: { paddingHorizontal: spacing.md, paddingVertical: spacing.md, fontSize: 15 },
});
