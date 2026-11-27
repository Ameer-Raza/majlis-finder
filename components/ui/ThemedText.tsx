import { Text, TextProps } from 'react-native';
import { useThemeColors } from '../../hooks/useThemeColors';
import { type as typeScale } from '../../constants/theme';

type Variant = keyof typeof typeScale;

type Props = TextProps & {
  variant?: Variant;
  color?: 'primary' | 'secondary' | 'tertiary' | 'accent' | 'gold' | 'danger';
};

export function ThemedText({ variant = 'body', color = 'primary', style, ...rest }: Props) {
  const colors = useThemeColors();

  const colorMap = {
    primary: colors.textPrimary,
    secondary: colors.textSecondary,
    tertiary: colors.textTertiary,
    accent: colors.accent,
    gold: colors.gold,
    danger: colors.danger,
  };

  return <Text style={[typeScale[variant], { color: colorMap[color] }, style]} {...rest} />;
}
