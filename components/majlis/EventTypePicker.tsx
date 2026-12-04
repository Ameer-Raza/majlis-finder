import { View, Pressable, StyleSheet } from 'react-native';
import { ThemedText } from '../ui/ThemedText';
import { useThemeColors } from '../../hooks/useThemeColors';
import { spacing, radius } from '../../constants/theme';
import { EVENT_TYPES } from '../../constants/config';
import { EventType } from '../../types/database';

type Props = {
  value: EventType | null;
  onChange: (value: EventType) => void;
  error?: string;
};

/** The first choice on the Add/Edit form: Majlis, Jashan, Nazar or Others. */
export function EventTypePicker({ value, onChange, error }: Props) {
  const colors = useThemeColors();

  return (
    <View>
      <ThemedText variant="label" color="secondary" style={{ marginBottom: spacing.xs }}>
        What are you adding? (required)
      </ThemedText>
      <View style={styles.row}>
        {EVENT_TYPES.map((opt) => (
          <Pressable
            key={opt.value}
            onPress={() => onChange(opt.value)}
            style={[
              styles.pill,
              { backgroundColor: value === opt.value ? colors.accent : colors.surfaceMuted, borderRadius: radius.pill },
            ]}
          >
            <ThemedText variant="label" style={{ color: value === opt.value ? colors.surface : colors.textPrimary }}>
              {opt.label}
            </ThemedText>
          </Pressable>
        ))}
      </View>
      {error && (
        <ThemedText variant="caption" color="danger" style={{ marginTop: spacing.xs }}>
          {error}
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  pill: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
});
