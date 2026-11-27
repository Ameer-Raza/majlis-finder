import { View, Pressable, StyleSheet, Alert } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '../../components/ui/Screen';
import { ThemedText } from '../../components/ui/ThemedText';
import { Button } from '../../components/ui/Button';
import { useThemeColors } from '../../hooks/useThemeColors';
import { spacing, radius } from '../../constants/theme';
import { useAuth } from '../../lib/AuthContext';

const MENU_ITEMS: { label: string; route: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { label: 'My Submitted Majalis', route: '/profile/submitted', icon: 'document-text-outline' },
  { label: 'Followed Anjumans', route: '/profile/followed', icon: 'heart-outline' },
  { label: 'Majlis Live', route: '/live', icon: 'videocam-outline' },
  { label: 'Notification Settings', route: '/notifications', icon: 'notifications-outline' },
];

export default function ProfileScreen() {
  const colors = useThemeColors();
  const { session, profile, signOut } = useAuth();

  if (!session) {
    return (
      <Screen scroll>
        <ThemedText variant="h2">Profile</ThemedText>
        <ThemedText variant="body" color="secondary" style={{ marginTop: spacing.md }}>
          Sign in to manage your schedule, submissions, and followed Anjumans.
        </ThemedText>
        <Button label="Sign in" onPress={() => router.push('/auth/sign-in')} style={{ marginTop: spacing.lg }} />
      </Screen>
    );
  }

  function handleSignOut() {
    Alert.alert('Sign out?', undefined, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => signOut() },
    ]);
  }

  return (
    <Screen scroll>
      <ThemedText variant="h2">Profile</ThemedText>
      <ThemedText variant="body" color="secondary" style={{ marginTop: spacing.xs }}>
        {profile?.email ?? session.user.email}
      </ThemedText>

      <View style={{ marginTop: spacing.xl }}>
        {MENU_ITEMS.map((item) => (
          <Pressable
            key={item.route}
            onPress={() => router.push(item.route as any)}
            style={[styles.menuRow, { borderBottomColor: colors.border }]}
          >
            <Ionicons name={item.icon} size={20} color={colors.textPrimary} />
            <ThemedText variant="body" style={{ flex: 1, marginLeft: spacing.md }}>
              {item.label}
            </ThemedText>
            <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
          </Pressable>
        ))}

        {/* Hidden admin entry point — not visually emphasized, deliberately
           understated since only the app owner should notice it. */}
        <Pressable
          onPress={() => router.push('/admin/login')}
          style={[styles.menuRow, { borderBottomColor: colors.border }]}
        >
          <Ionicons name="shield-outline" size={20} color={colors.textTertiary} />
          <ThemedText variant="body" color="tertiary" style={{ flex: 1, marginLeft: spacing.md }}>
            Admin
          </ThemedText>
        </Pressable>
      </View>

      <Button label="Log out" variant="secondary" onPress={handleSignOut} style={{ marginTop: spacing.xxl }} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
