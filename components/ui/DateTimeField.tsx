import { Pressable, View } from 'react-native';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { ThemedText } from './ThemedText';
import { useThemeColors } from '../../hooks/useThemeColors';
import { spacing, radius } from '../../constants/theme';

type Mode = 'date' | 'time';

type Props = {
  label: string;
  value: string; // 'YYYY-MM-DD' for date mode, 'HH:MM' for time mode
  mode: Mode;
  onChange: (value: string) => void;
  error?: string;
  placeholder?: string;
};

function parseValue(value: string, mode: Mode): Date {
  if (mode === 'date' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  if (mode === 'time' && /^\d{2}:\d{2}$/.test(value)) {
    const [h, m] = value.split(':').map(Number);
    const d = new Date();
    d.setHours(h, m, 0, 0);
    return d;
  }
  return new Date();
}

function formatValue(date: Date, mode: Mode): string {
  if (mode === 'date') {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

function displayValue(value: string, mode: Mode): string {
  if (mode === 'date' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return parseValue(value, 'date').toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }
  if (mode === 'time' && /^\d{2}:\d{2}$/.test(value)) {
    const [h, m] = value.split(':').map(Number);
    const period = h >= 12 ? 'PM' : 'AM';
    const hour12 = h % 12 === 0 ? 12 : h % 12;
    return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
  }
  return '';
}

export function DateTimeField({ label, value, mode, onChange, error, placeholder }: Props) {
  const colors = useThemeColors();
  const display = displayValue(value, mode);

  function openPicker() {
    DateTimePickerAndroid.open({
      value: parseValue(value, mode),
      mode,
      is24Hour: false,
      onChange: (event, selectedDate) => {
        if (event.type === 'set' && selectedDate) {
          onChange(formatValue(selectedDate, mode));
        }
      },
    });
  }

  return (
    <View>
      <ThemedText variant="label" color="secondary" style={{ marginBottom: spacing.xs }}>
        {label}
      </ThemedText>
      <Pressable
        onPress={openPicker}
        style={{
          backgroundColor: colors.surfaceMuted,
          borderRadius: radius.md,
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.md,
          borderWidth: error ? 1 : 0,
          borderColor: colors.danger,
        }}
      >
        <ThemedText variant="body" color={display ? 'primary' : 'tertiary'}>
          {display || placeholder || (mode === 'date' ? 'Select date' : 'Select time')}
        </ThemedText>
      </Pressable>
      {error && (
        <ThemedText variant="caption" color="danger" style={{ marginTop: spacing.xs }}>
          {error}
        </ThemedText>
      )}
    </View>
  );
}
