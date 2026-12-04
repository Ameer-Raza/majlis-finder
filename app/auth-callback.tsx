import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { router } from 'expo-router';
import { useThemeColors } from '../hooks/useThemeColors';
import { useAuth } from '../lib/AuthContext';

/**
 * Google sign-in finishes by opening majlisfinder://auth-callback, which Android
 * hands to the router. This screen just waits for the session to be saved; the
 * root layout then moves you into the app. If sign-in did not finish, go back
 * to the sign-in screen.
 */
export default function AuthCallbackScreen() {
  const colors = useThemeColors();
  const { session } = useAuth();

  useEffect(() => {
    if (session) return;
    const timer = setTimeout(() => router.replace('/auth/sign-in'), 6000);
    return () => clearTimeout(timer);
  }, [session]);

  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}>
      <ActivityIndicator color={colors.accent} />
    </View>
  );
}
