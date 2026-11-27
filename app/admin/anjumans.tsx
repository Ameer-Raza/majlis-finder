import { useCallback, useState } from 'react';
import { View, FlatList, TextInput, Alert, StyleSheet } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Screen } from '../../components/ui/Screen';
import { ThemedText } from '../../components/ui/ThemedText';
import { Button } from '../../components/ui/Button';
import { useThemeColors } from '../../hooks/useThemeColors';
import { spacing, radius } from '../../constants/theme';
import { useAdmin } from '../../lib/AdminContext';
import { useAuth } from '../../lib/AuthContext';
import { Anjuman } from '../../types/database';
import { getAllAnjumans, createAnjuman } from '../../lib/api/anjumans';
import { adminDeleteAnjuman } from '../../lib/api/admin';

export default function AdminAnjumansScreen() {
  const colors = useThemeColors();
  const { unlocked } = useAdmin();
  const { session } = useAuth();
  const [items, setItems] = useState<Anjuman[]>([]);
  const [newName, setNewName] = useState('');
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      if (!unlocked) return;
      setLoading(true);
      getAllAnjumans().then(setItems).finally(() => setLoading(false));
    }, [unlocked])
  );

  if (!unlocked) {
    return (
      <Screen scroll>
        <ThemedText variant="h2">Anjumans</ThemedText>
        <ThemedText variant="body" color="secondary" style={{ marginTop: spacing.md }}>Admin login required.</ThemedText>
      </Screen>
    );
  }

  async function handleAdd() {
    if (!newName.trim() || !session) return;
    const created = await createAnjuman(newName.trim(), session.user.id);
    setItems((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
    setNewName('');
  }

  function handleDelete(id: string) {
    Alert.alert('Delete this Anjuman?', 'Majalis linked to it will keep their other Anjumans.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await adminDeleteAnjuman(id);
          setItems((prev) => prev.filter((a) => a.id !== id));
        },
      },
    ]);
  }

  return (
    <Screen>
      <View style={{ padding: spacing.lg }}>
        <ThemedText variant="h2">Anjumans</ThemedText>
        <View style={styles.addRow}>
          <TextInput
            placeholder="New Anjuman name"
            placeholderTextColor={colors.textTertiary}
            value={newName}
            onChangeText={setNewName}
            style={[styles.input, { backgroundColor: colors.surfaceMuted, color: colors.textPrimary, borderRadius: radius.md }]}
          />
          <Button label="Add" onPress={handleAdd} />
        </View>
      </View>

      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingHorizontal: spacing.lg }}
        renderItem={({ item }) => (
          <View style={[styles.row, { borderColor: colors.border }]}>
            <ThemedText variant="body" style={{ flex: 1 }}>{item.name}</ThemedText>
            <Button label="Delete" variant="danger" onPress={() => handleDelete(item.id)} />
          </View>
        )}
        ListEmptyComponent={!loading ? <ThemedText variant="body" color="tertiary">No Anjumans found.</ThemedText> : null}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  addRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md, alignItems: 'center' },
  input: { flex: 1, paddingHorizontal: spacing.md, paddingVertical: spacing.md, fontSize: 15 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm, borderBottomWidth: StyleSheet.hairlineWidth, gap: spacing.sm },
});
