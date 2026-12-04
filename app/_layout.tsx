import { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme, View, StyleSheet, AppState } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts, Newsreader_500Medium, Newsreader_600SemiBold } from '@expo-google-fonts/newsreader';
import { WorkSans_400Regular, WorkSans_500Medium, WorkSans_600SemiBold } from '@expo-google-fonts/work-sans';
import { AuthProvider, useAuth } from '../lib/AuthContext';
import { useThemeColors } from '../hooks/useThemeColors';
import { AdminProvider } from '../lib/AdminContext';
import { syncNamazReminders } from '../lib/namazReminders';

SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const scheme = useColorScheme();
  const colors = useThemeColors();
  const { session, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  const inAuthGroup = segments[0] === 'auth' || segments[0] === 'auth-callback';
  const needsRedirect = !loading && ((!session && !inAuthGroup) || (!!session && inAuthGroup));

  // Sign-in gate: nobody gets past the auth screens without a session, and a
  // saved session (kept on the phone by Supabase) skips them entirely until
  // the person logs out.
  useEffect(() => {
    if (loading) return;
    if (!session && !inAuthGroup) router.replace('/auth/sign-in');
    else if (session && inAuthGroup) router.replace('/(tabs)');
  }, [session, loading, inAuthGroup, router]);

  // Keep the daily namaz reminders for followed masjids up to date: when the
  // person signs in, and every time they come back to the app (so a masjid's
  // changed timings reach their phone).
  const userId = session?.user.id;
  useEffect(() => {
    if (!userId) return;
    syncNamazReminders(userId);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') syncNamazReminders(userId);
    });
    return () => sub.remove();
  }, [userId]);

  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: true, headerTitle: '', headerBackTitle: '' }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="auth/sign-in"
          options={{ headerTitle: 'Sign in', headerBackVisible: false, gestureEnabled: false }}
        />
        <Stack.Screen name="auth/sign-up" options={{ headerTitle: 'Create account' }} />
        <Stack.Screen name="auth-callback" options={{ headerShown: false }} />
        <Stack.Screen name="admin/login" options={{ headerTitle: 'Admin' }} />
        <Stack.Screen name="admin/dashboard" options={{ headerTitle: 'Admin' }} />
        <Stack.Screen name="masjid/[id]" options={{ headerTitle: 'Masjid' }} />
        <Stack.Screen name="masjid/request" options={{ headerTitle: 'Request access' }} />
        <Stack.Screen name="masjid/requests" options={{ headerTitle: 'Masjid requests' }} />
        <Stack.Screen name="masjid/timings/[id]" options={{ headerTitle: 'Namaz timings' }} />
        <Stack.Screen name="amaal/[id]" options={{ headerTitle: 'Amaal' }} />
        <Stack.Screen name="amaal/form" options={{ headerTitle: 'Amaal' }} />
      </Stack>
      {(loading || needsRedirect) && (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.background }]} />
      )}
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Newsreader_500Medium,
    Newsreader_600SemiBold,
    WorkSans_400Regular,
    WorkSans_500Medium,
    WorkSans_600SemiBold,
  });

  useEffect(() => {
    if (fontsLoaded) SplashScreen.hideAsync();
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;

  return (
    <AuthProvider>
      <AdminProvider>
        <SafeAreaProvider>
          <RootNavigator />
        </SafeAreaProvider>
      </AdminProvider>
    </AuthProvider>
  );
}
