import { useState } from 'react';
import { View, TextInput, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '../../components/ui/Screen';
import { ThemedText } from '../../components/ui/ThemedText';
import { useThemeColors } from '../../hooks/useThemeColors';
import { spacing, radius } from '../../constants/theme';
import { useAuth } from '../../lib/AuthContext';
import { isValidEmail, isValidPassword } from '../../lib/validation';
import { GoogleButton } from '../../components/ui/GoogleButton';

export default function SignUpScreen() {
  const colors = useThemeColors();
  const { signUp } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    setError(null);

    if (!isValidEmail(email)) {
      setError('Enter a valid email address.');
      return;
    }
    if (!isValidPassword(password)) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    const { error: signUpError } = await signUp(email.trim(), password);
    setLoading(false);

    if (signUpError) {
      setError(signUpError);
      return;
    }

    // The root layout moves you into the app as soon as the session is saved.
  }

  return (
    <Screen scroll>
      <ThemedText variant="h2">Create account</ThemedText>

      <View style={{ marginTop: spacing.xl, gap: spacing.md }}>
        <GoogleButton label="Sign up with Google" onError={setError} />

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
        <TextInput
          placeholder="Confirm password"
          placeholderTextColor={colors.textTertiary}
          value={confirmPassword}
          onChangeText={setConfirmPassword}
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
              Create account
            </ThemedText>
          )}
        </Pressable>

        <Pressable onPress={() => router.push('/auth/sign-in')} style={{ alignItems: 'center', marginTop: spacing.sm }}>
          <ThemedText variant="label" color="accent">
            Already have an account? Sign in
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
