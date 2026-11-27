import { View, Pressable, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '../../components/ui/Screen';
import { ThemedText } from '../../components/ui/ThemedText';
import { useThemeColors } from '../../hooks/useThemeColors';
import { spacing } from '../../constants/theme';
import { useAdmin } from '../../lib/AdminContext';

const ITEMS = [
  { label: 'Reports', route: '/admin/reports' },
  { label: 'Majalis', route: '/admin/majalis' },
  { label: 'Anjumans', route: '/admin/anjumans' },
  { label: 'Islamic Date Overrides', route: '/admin/hijri' },
];

export default function AdminDashboardScreen() {
  const colors = useThemeColors();
  const { unlocked } = useAdmin();

  if (!unlocked) {
    return (
      <Screen scroll>
        <ThemedText variant="h2">Admin</ThemedText>
        <ThemedText variant="body" color="secondary" style={{ marginTop: spacing.md }}>
          Please log in first.
        </ThemedText>
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <ThemedText variant="h2">Admin Dashboard</ThemedText>
      <View style={{ marginTop: spacing.xl }}>
        {ITEMS.map((item) => (
          <Pressable
            key={item.route}
            onPress={() => router.push(item.route as any)}
            style={[styles.row, { borderColor: colors.border }]}
          >
            <ThemedText variant="body">{item.label}</ThemedText>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { paddingVertical: spacing.md, borderBottomWidth: StyleSheet.hairlineWidth },
});
