import { useCallback, useState } from 'react';
import { View, FlatList, TextInput, StyleSheet } from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import { Screen } from '../../components/ui/Screen';
import { ThemedText } from '../../components/ui/ThemedText';
import { Button } from '../../components/ui/Button';
import { useThemeColors } from '../../hooks/useThemeColors';
import { spacing, radius } from '../../constants/theme';
import { useAdmin } from '../../lib/AdminContext';
import { Majlis } from '../../types/database';
import { adminGetAllMajalis, adminSetMajlisStatus } from '../../lib/api/admin';

export default function AdminMajalisScreen() {
  const colors = useThemeColors();
  const { unlocked } = useAdmin();
  const [items, setItems] = useState<Majlis[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      if (!unlocked) return;
      setLoading(true);
      adminGetAllMajalis().then(setItems).finally(() => setLoading(false));
    }, [unlocked])
  );

  if (!unlocked) {
    return (
      <Screen scroll>
        <ThemedText variant="h2">Majalis</ThemedText>
        <ThemedText variant="body" color="secondary" style={{ marginTop: spacing.md }}>Admin login required.</ThemedText>
      </Screen>
    );
  }

  const filtered = query.trim()
    ? items.filter((m) => m.title.toLowerCase().includes(query.trim().toLowerCase()))
    : items;

  async function setStatus(id: string, status: 'published' | 'hidden' | 'deleted') {
    await adminSetMajlisStatus(id, status);
    setItems((prev) => prev.map((m) => (m.id === id ? { ...m, status } : m)));
  }

  return (
    <Screen>
      <View style={{ padding: spacing.lg }}>
        <ThemedText variant="h2">Majalis</ThemedText>
        <TextInput
          placeholder="Search by title..."
          placeholderTextColor={colors.textTertiary}
          value={query}
          onChangeText={setQuery}
          style={[styles.search, { backgroundColor: colors.surfaceMuted, color: colors.textPrimary, borderRadius: radius.md }]}
        />
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingHorizontal: spacing.lg }}
        renderItem={({ item }) => (
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <ThemedText variant="bodyMedium">{item.title}</ThemedText>
            <ThemedText variant="caption" color="tertiary" style={{ marginTop: spacing.xs }}>
              {item.gregorian_date} · {item.status}
            </ThemedText>
            <View style={styles.row}>
              <Button label="View" variant="secondary" onPress={() => router.push({ pathname: '/majlis/[id]', params: { id: item.id } })} style={{ flex: 1 }} />
              {item.status !== 'hidden' && (
                <Button label="Hide" variant="secondary" onPress={() => setStatus(item.id, 'hidden')} style={{ flex: 1 }} />
              )}
              {item.status === 'hidden' && (
                <Button label="Restore" variant="secondary" onPress={() => setStatus(item.id, 'published')} style={{ flex: 1 }} />
              )}
              <Button label="Delete" variant="danger" onPress={() => setStatus(item.id, 'deleted')} style={{ flex: 1 }} />
            </View>
          </View>
        )}
        ListEmptyComponent={!loading ? <ThemedText variant="body" color="tertiary">No Majalis found.</ThemedText> : null}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  search: { marginTop: spacing.md, paddingHorizontal: spacing.md, paddingVertical: spacing.md, fontSize: 15 },
  card: { borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.md },
  row: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md, flexWrap: 'wrap' },
});
