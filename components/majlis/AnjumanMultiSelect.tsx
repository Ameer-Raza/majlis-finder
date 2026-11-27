import { useEffect, useState } from 'react';
import { View, FlatList, Pressable, StyleSheet } from 'react-native';
import { ThemedText } from '../ui/ThemedText';
import { TextField } from '../ui/TextField';
import { useThemeColors } from '../../hooks/useThemeColors';
import { spacing, radius } from '../../constants/theme';
import { Anjuman } from '../../types/database';
import { searchAnjumans, createAnjuman } from '../../lib/api/anjumans';
import { useAuth } from '../../lib/AuthContext';

type Props = {
  selected: Anjuman[];
  onChange: (anjumans: Anjuman[]) => void;
};

export function AnjumanMultiSelect({ selected, onChange }: Props) {
  const colors = useThemeColors();
  const { session } = useAuth();
  const [searchOpen, setSearchOpen] = useState(selected.length === 0);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Anjuman[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!searchOpen) return;
    let active = true;
    setLoading(true);
    searchAnjumans(query)
      .then((data) => {
        if (active) setResults(data);
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [query, searchOpen]);

  const selectedIds = new Set(selected.map((a) => a.id));
  const exactMatchExists = results.some((r) => r.name.toLowerCase() === query.trim().toLowerCase());

  function handleSelect(anjuman: Anjuman) {
    onChange([...selected, anjuman]);
    setQuery('');
    setSearchOpen(false); // close after picking one, per the "add more" flow below
  }

  function handleRemove(anjuman: Anjuman) {
    onChange(selected.filter((a) => a.id !== anjuman.id));
  }

  async function handleAddNew() {
    if (!query.trim() || !session) return;
    const created = await createAnjuman(query.trim(), session.user.id);
    handleSelect(created);
  }

  return (
    <View>
      {selected.length > 0 && (
        <View style={styles.chipRow}>
          {selected.map((a) => (
            <Pressable
              key={a.id}
              onPress={() => handleRemove(a)}
              style={[styles.chip, { backgroundColor: colors.accentMuted, borderRadius: radius.pill }]}
            >
              <ThemedText variant="label" color="accent">
                {a.name} ✕
              </ThemedText>
            </Pressable>
          ))}
        </View>
      )}

      {searchOpen ? (
        <>
          <TextField
            placeholder="Search or add Anjuman (optional)..."
            value={query}
            onChangeText={setQuery}
            style={{ marginTop: spacing.sm }}
            autoFocus={selected.length > 0}
          />

          {query.trim().length > 0 && (
            <View style={[styles.dropdown, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <FlatList
                data={results.filter((r) => !selectedIds.has(r.id))}
                keyExtractor={(item) => item.id}
                style={{ maxHeight: 200 }}
                renderItem={({ item }) => (
                  <Pressable style={styles.option} onPress={() => handleSelect(item)}>
                    <ThemedText variant="body">{item.name}</ThemedText>
                  </Pressable>
                )}
                ListEmptyComponent={
                  !loading ? (
                    <ThemedText variant="body" color="tertiary" style={{ padding: spacing.md }}>
                      No matches.
                    </ThemedText>
                  ) : null
                }
              />
              {!exactMatchExists && query.trim().length > 1 && (
                <Pressable style={styles.option} onPress={handleAddNew}>
                  <ThemedText variant="bodyMedium" color="accent">
                    + Add "{query.trim()}"
                  </ThemedText>
                </Pressable>
              )}
            </View>
          )}

          {selected.length > 0 && (
            <Pressable onPress={() => { setSearchOpen(false); setQuery(''); }} style={{ marginTop: spacing.sm }}>
              <ThemedText variant="label" color="secondary">
                Cancel
              </ThemedText>
            </Pressable>
          )}
        </>
      ) : (
        <Pressable onPress={() => setSearchOpen(true)} style={{ marginTop: spacing.sm }}>
          <ThemedText variant="label" color="accent">
            + Add {selected.length > 0 ? 'another' : 'an'} Anjuman
          </ThemedText>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chip: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs },
  dropdown: { borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.md, marginTop: spacing.xs },
  option: { padding: spacing.md },
});
