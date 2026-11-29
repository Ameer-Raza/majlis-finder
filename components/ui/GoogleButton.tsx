import { useState } from 'react';
import { Pressable, ActivityIndicator, View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemedText } from './ThemedText';
import { useThemeColors } from '../../hooks/useThemeColors';
import { spacing, radius } from '../../constants/theme';
import { useAuth } from '../../lib/AuthContext';

type Props = {
  label?: string;
  onError?: (message: string) => void;
};

export function GoogleButton({ label = 'Continue with Google', onError }: Props) {
  const colors = useThemeColors();
  const { signInWithGoogle } = useAuth();
  const [loading, setLoading] = useState(false);

  async function handlePress() {
    setLoading(true);
    const { error } = await signInWithGoogle();
    setLoading(false);

    if (error) {
      onError?.(error);
      return;
    }
    // On success the root layout moves you into the app. If the browser was
    // closed without finishing, there is no session and you stay here.
  }

  return (
    <Pressable
      onPress={handlePress}
      disabled={loading}
      style={[styles.button, { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.md }]}
    >
      {loading ? (
        <ActivityIndicator color={colors.textPrimary} />
      ) : (
        <View style={styles.row}>
          <Ionicons name="logo-google" size={18} color={colors.textPrimary} />
          <ThemedText variant="bodyMedium" style={{ marginLeft: spacing.sm }}>
            {label}
          </ThemedText>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    paddingVertical: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  row: { flexDirection: 'row', alignItems: 'center' },
});
