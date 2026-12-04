import { useState } from 'react';
import { View, Modal, Pressable, ScrollView, StyleSheet } from 'react-native';
import { ThemedText } from '../ui/ThemedText';
import { TextField } from '../ui/TextField';
import { Button } from '../ui/Button';
import { AnjumanMultiSelect } from '../majlis/AnjumanMultiSelect';
import { useThemeColors } from '../../hooks/useThemeColors';
import { spacing, radius } from '../../constants/theme';
import { Anjuman, GenderType, MajlisFilters, EventType } from '../../types/database';
import { EVENT_TYPES } from '../../constants/config';

type Props = {
  filters: MajlisFilters;
  selectedAnjumans: Anjuman[];
  onApply: (filters: MajlisFilters, anjumans: Anjuman[]) => void;
};

const GENDER_OPTIONS: { value: GenderType | undefined; label: string }[] = [
  { value: undefined, label: 'Any' },
  { value: 'mardani', label: 'Mardani' },
  { value: 'zanani', label: 'Zanani' },
  { value: 'both', label: 'Both' },
];

const TYPE_OPTIONS: { value: EventType | undefined; label: string }[] = [
  { value: undefined, label: 'All' },
  ...EVENT_TYPES.map((e) => ({ value: e.value as EventType | undefined, label: e.label })),
];

export function FilterBar({ filters, selectedAnjumans, onApply }: Props) {
  const colors = useThemeColors();
  const [visible, setVisible] = useState(false);
  const [draftType, setDraftType] = useState<EventType | undefined>(filters.eventType);
  const [draftGender, setDraftGender] = useState<GenderType | undefined>(filters.gender);
  const [draftArea, setDraftArea] = useState(filters.area ?? '');
  const [draftLive, setDraftLive] = useState(!!filters.liveOnly);
  const [draftAnjumans, setDraftAnjumans] = useState<Anjuman[]>(selectedAnjumans);

  const activeCount =
    (filters.eventType ? 1 : 0) + (filters.gender ? 1 : 0) + (filters.area ? 1 : 0) + (filters.liveOnly ? 1 : 0) + (filters.anjumanIds?.length ?? 0);

  function handleClear() {
    setDraftType(undefined);
    setDraftGender(undefined);
    setDraftArea('');
    setDraftLive(false);
    setDraftAnjumans([]);
    onApply({}, []);
    setVisible(false);
  }

  function handleApply() {
    onApply(
      {
        eventType: draftType,
        gender: draftGender,
        area: draftArea.trim() || undefined,
        liveOnly: draftLive || undefined,
        anjumanIds: draftAnjumans.map((a) => a.id),
      },
      draftAnjumans
    );
    setVisible(false);
  }

  return (
    <>
      <Pressable
        onPress={() => setVisible(true)}
        style={[styles.trigger, { backgroundColor: colors.surfaceMuted, borderRadius: radius.pill }]}
      >
        <ThemedText variant="label">Filters{activeCount > 0 ? ` (${activeCount})` : ''}</ThemedText>
      </Pressable>

      <Modal visible={visible} animationType="slide" transparent onRequestClose={() => setVisible(false)}>
        <View style={styles.backdrop}>
          <ScrollView style={[styles.sheet, { backgroundColor: colors.surface }]}>
            <ThemedText variant="h3">Filters</ThemedText>

            <ThemedText variant="label" color="secondary" style={{ marginTop: spacing.lg }}>
              Type
            </ThemedText>
            <View style={styles.pillRow}>
              {TYPE_OPTIONS.map((opt) => (
                <Pressable
                  key={opt.label}
                  onPress={() => setDraftType(opt.value)}
                  style={[
                    styles.pill,
                    { backgroundColor: draftType === opt.value ? colors.accent : colors.surfaceMuted, borderRadius: radius.pill },
                  ]}
                >
                  <ThemedText variant="label" style={{ color: draftType === opt.value ? colors.surface : colors.textPrimary }}>
                    {opt.label}
                  </ThemedText>
                </Pressable>
              ))}
            </View>

            <ThemedText variant="label" color="secondary" style={{ marginTop: spacing.lg }}>
              Gender
            </ThemedText>
            <View style={styles.pillRow}>
              {GENDER_OPTIONS.map((opt) => (
                <Pressable
                  key={opt.label}
                  onPress={() => setDraftGender(opt.value)}
                  style={[
                    styles.pill,
                    { backgroundColor: draftGender === opt.value ? colors.accent : colors.surfaceMuted, borderRadius: radius.pill },
                  ]}
                >
                  <ThemedText variant="label" style={{ color: draftGender === opt.value ? colors.surface : colors.textPrimary }}>
                    {opt.label}
                  </ThemedText>
                </Pressable>
              ))}
            </View>

            <View style={{ marginTop: spacing.lg }}>
              <TextField label="Area" value={draftArea} onChangeText={setDraftArea} placeholder="e.g. Dabeerpura" />
            </View>

            <Pressable
              onPress={() => setDraftLive(!draftLive)}
              style={[styles.pill, { backgroundColor: draftLive ? colors.accent : colors.surfaceMuted, borderRadius: radius.pill, marginTop: spacing.lg, alignSelf: 'flex-start' }]}
            >
              <ThemedText variant="label" style={{ color: draftLive ? colors.surface : colors.textPrimary }}>
                YouTube Live only
              </ThemedText>
            </Pressable>

            <View style={{ marginTop: spacing.lg }}>
              <ThemedText variant="label" color="secondary" style={{ marginBottom: spacing.xs }}>
                Anjuman
              </ThemedText>
              <AnjumanMultiSelect selected={draftAnjumans} onChange={setDraftAnjumans} />
            </View>

            <View style={[styles.buttonRow, { marginTop: spacing.xl, marginBottom: spacing.xl }]}>
              <Button label="Clear" variant="secondary" onPress={handleClear} style={{ flex: 1 }} />
              <Button label="Apply Filters" onPress={handleApply} style={{ flex: 1 }} />
            </View>
          </ScrollView>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, alignSelf: 'flex-start' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  sheet: { padding: spacing.lg, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, maxHeight: '85%' },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.xs },
  pill: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  buttonRow: { flexDirection: 'row', gap: spacing.sm },
});
