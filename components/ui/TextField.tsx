import { TextInput, TextInputProps, View, StyleSheet } from 'react-native';
import { ThemedText } from './ThemedText';
import { useThemeColors } from '../../hooks/useThemeColors';
import { spacing, radius } from '../../constants/theme';

type Props = TextInputProps & {
  label?: string;
  error?: string;
};

export function TextField({ label, error, style, ...rest }: Props) {
  const colors = useThemeColors();

  return (
    <View>
      {label && (
        <ThemedText variant="label" color="secondary" style={{ marginBottom: spacing.xs }}>
          {label}
        </ThemedText>
      )}
      <TextInput
        placeholderTextColor={colors.textTertiary}
        style={[
          styles.input,
          {
            backgroundColor: colors.surfaceMuted,
            color: colors.textPrimary,
            borderRadius: radius.md,
            borderColor: error ? colors.danger : 'transparent',
            borderWidth: error ? 1 : 0,
          },
          style,
        ]}
        {...rest}
      />
      {error && (
        <ThemedText variant="caption" color="danger" style={{ marginTop: spacing.xs }}>
          {error}
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  input: { paddingHorizontal: spacing.md, paddingVertical: spacing.md, fontSize: 15 },
});
