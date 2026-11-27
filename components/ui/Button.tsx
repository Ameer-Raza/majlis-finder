import { Pressable, ActivityIndicator, StyleSheet, ViewStyle } from 'react-native';
import { ThemedText } from './ThemedText';
import { useThemeColors } from '../../hooks/useThemeColors';
import { spacing, radius } from '../../constants/theme';

type Props = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
};

export function Button({ label, onPress, variant = 'primary', loading, disabled, style }: Props) {
  const colors = useThemeColors();

  const bg =
    variant === 'primary' ? colors.accent : variant === 'danger' ? colors.danger : colors.surfaceMuted;
  const textColor = variant === 'secondary' ? colors.textPrimary : colors.surface;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={[
        styles.button,
        { backgroundColor: bg, borderRadius: radius.md, opacity: disabled ? 0.5 : 1 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <ThemedText variant="bodyMedium" style={{ color: textColor }}>
          {label}
        </ThemedText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { paddingVertical: spacing.md, alignItems: 'center', justifyContent: 'center' },
});
