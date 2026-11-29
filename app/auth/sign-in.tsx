import { useState } from 'react';
import { View, TextInput, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { APP_NAME } from '../../constants/config';
import { Screen } from '../../components/ui/Screen';
import { ThemedText } from '../../components/ui/ThemedText';
import { useThemeColors } from '../../hooks/useThemeColors';
import { spacing, radius } from '../../constants/theme';
import { useAuth } from '../../lib/AuthContext';
import { isValidEmail } from '../../lib/validation';
import { GoogleButton } from '../../components/ui/GoogleButton';

export default function SignInScreen() {
  const colors = useThemeColors();
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    setError(null);

    if (!isValidEmail(email)) {
      setError('Enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Enter your password.');
      return;
    }

    setLoading(true);
    const { error: signInError } = await signIn(email.trim(), password);
    setLoading(false);

    if (signInError) {
      setError(signInError);
      return;
    }

    // The root layout moves you into the app as soon as the session is saved.
  }

  return (
    <Screen scroll>
      <ThemedText variant="h1">Welcome to {APP_NAME}</ThemedText>
      <ThemedText variant="body" color="secondary" style={{ marginTop: spacing.xs }}>
        Sign in or create an account to continue.
      </ThemedText>

      <View style={{ marginTop: spacing.xl, gap: spacing.md }}>
        <GoogleButton label="Sign in with Google" onError={setError} />

        <ThemedText variant="caption" color="tertiary" style={{ textAlign: 'center' }}>
          or use email
        </ThemedText>

        <TextInput
          placeholder="Email address"
          placeholderTextColor={colors.textTertiary}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          style={[
            styles.input,
            { backgroundColor: colors.surfaceMuted, color: colors.textPrimary, borderRadius: radius.md },
          ]}
        />
        <TextInput
          placeholder="Password"
          placeholderTextColor={colors.textTertiary}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          style={[
            styles.input,
            { backgroundColor: colors.surfaceMuted, color: colors.textPrimary, borderRadius: radius.md },
          ]}
        />

        {error && (
          <ThemedText variant="label" color="danger">
            {error}
          </ThemedText>
        )}

        <Pressable
          onPress={handleSubmit}
          disabled={loading}
          style={[styles.button, { backgroundColor: colors.accent, borderRadius: radius.md }]}
        >
          {loading ? (
            <ActivityIndicator color={colors.surface} />
          ) : (
            <ThemedText variant="bodyMedium" style={{ color: colors.surface }}>
              Sign in
            </ThemedText>
          )}
        </Pressable>

        <Pressable onPress={() => router.push('/auth/sign-up')} style={{ alignItems: 'center', marginTop: spacing.sm }}>
          <ThemedText variant="label" color="accent">
            New here? Create an account
          </ThemedText>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  input: { paddingHorizontal: spacing.md, paddingVertical: spacing.md, fontSize: 15 },
  button: { paddingVertical: spacing.md, alignItems: 'center', marginTop: spacing.sm },
});
