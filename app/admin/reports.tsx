import { useCallback, useState } from 'react';
import { View, FlatList, Alert, StyleSheet } from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import { Screen } from '../../components/ui/Screen';
import { ThemedText } from '../../components/ui/ThemedText';
import { Button } from '../../components/ui/Button';
import { useThemeColors } from '../../hooks/useThemeColors';
import { spacing, radius } from '../../constants/theme';
import { useAdmin } from '../../lib/AdminContext';
import { Report } from '../../types/database';
import { adminGetOpenReports, adminResolveReport } from '../../lib/api/admin';
import { adminSetMajlisStatus } from '../../lib/api/admin';

const REASON_LABELS: Record<string, string> = {
  incorrect_info: 'Incorrect information',
  wrong_date: 'Wrong date',
  wrong_time: 'Wrong time',
  wrong_location: 'Wrong location',
  cancelled: 'Cancelled',
  duplicate: 'Duplicate',
  fake: 'Fake',
  other: 'Other',
};

export default function AdminReportsScreen() {
  const colors = useThemeColors();
  const { unlocked } = useAdmin();
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      if (!unlocked) return;
      setLoading(true);
      adminGetOpenReports().then(setReports).finally(() => setLoading(false));
    }, [unlocked])
  );

  if (!unlocked) {
    return (
      <Screen scroll>
        <ThemedText variant="h2">Reports</ThemedText>
        <ThemedText variant="body" color="secondary" style={{ marginTop: spacing.md }}>
          Admin login required.
        </ThemedText>
      </Screen>
    );
  }

  async function handleResolve(reportId: string) {
    await adminResolveReport(reportId);
    setReports((prev) => prev.filter((r) => r.id !== reportId));
  }

  function handleDeleteMajlis(reportId: string, majlisId: string) {
    Alert.alert('Delete this Majlis?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await adminSetMajlisStatus(majlisId, 'deleted');
          await adminResolveReport(reportId);
          setReports((prev) => prev.filter((r) => r.id !== reportId));
        },
      },
    ]);
  }

  return (
    <Screen>
      <FlatList
        data={reports}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: spacing.lg }}
        ListHeaderComponent={<ThemedText variant="h2" style={{ marginBottom: spacing.lg }}>Reports</ThemedText>}
        renderItem={({ item }) => (
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <ThemedText variant="bodyMedium">{item.majlis?.title ?? 'Majlis removed'}</ThemedText>
            <ThemedText variant="body" color="secondary" style={{ marginTop: spacing.xs }}>
              Reason: {REASON_LABELS[item.reason]}
            </ThemedText>
            {item.details && (
              <ThemedText variant="caption" color="tertiary" style={{ marginTop: spacing.xs }}>
                {item.details}
              </ThemedText>
            )}
            <View style={styles.row}>
              {item.majlis && (
                <Button
                  label="View Majlis"
                  variant="secondary"
                  onPress={() => router.push({ pathname: '/majlis/[id]', params: { id: item.majlis!.id } })}
                  style={{ flex: 1 }}
                />
              )}
              <Button label="Resolve" variant="secondary" onPress={() => handleResolve(item.id)} style={{ flex: 1 }} />
              {item.majlis && (
                <Button label="Delete Majlis" variant="danger" onPress={() => handleDeleteMajlis(item.id, item.majlis!.id)} style={{ flex: 1 }} />
              )}
            </View>
          </View>
        )}
        ListEmptyComponent={
          !loading ? <ThemedText variant="body" color="tertiary">No open reports.</ThemedText> : null
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.md },
  row: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md, flexWrap: 'wrap' },
});
