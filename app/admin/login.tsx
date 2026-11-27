import { useState } from 'react';
import { View, Alert } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '../../components/ui/Screen';
import { ThemedText } from '../../components/ui/ThemedText';
import { TextField } from '../../components/ui/TextField';
import { Button } from '../../components/ui/Button';
import { spacing } from '../../constants/theme';
import { useAuth } from '../../lib/AuthContext';
import { useAdmin } from '../../lib/AdminContext';
import { verifyAdminCredentials } from '../../lib/api/admin';

export default function AdminLoginScreen() {
  const { session, profile } = useAuth();
  const { unlock } = useAdmin();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  if (!session) {
    return (
      <Screen scroll>
        <ThemedText variant="h2">Admin</ThemedText>
        <ThemedText variant="body" color="secondary" style={{ marginTop: spacing.md }}>
          Sign in with your regular account first.
        </ThemedText>
        <Button label="Sign in" onPress={() => router.push('/auth/sign-in')} style={{ marginTop: spacing.lg }} />
      </Screen>
    );
  }

  if (!profile?.is_admin) {
    return (
      <Screen scroll>
        <ThemedText variant="h2">Admin</ThemedText>
        <ThemedText variant="body" color="secondary" style={{ marginTop: spacing.md }}>
          This account doesn't have admin access.
        </ThemedText>
      </Screen>
    );
  }

  async function handleLogin() {
    setLoading(true);
    try {
      const ok = await verifyAdminCredentials(username.trim(), password);
      if (ok) {
        unlock();
        router.replace('/admin/dashboard');
      } else {
        Alert.alert('Incorrect username or password.');
      }
    } catch (err: any) {
      Alert.alert('Unable to verify credentials', err.message ?? 'Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen scroll>
      <ThemedText variant="h2">Admin login</ThemedText>
      <View style={{ marginTop: spacing.xl, gap: spacing.md }}>
        <TextField label="Admin ID" value={username} onChangeText={setUsername} autoCapitalize="none" />
        <TextField label="Password" value={password} onChangeText={setPassword} secureTextEntry />
        <Button label="Log in" onPress={handleLogin} loading={loading} />
      </View>
    </Screen>
  );
}
