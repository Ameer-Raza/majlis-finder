import { useCallback, useState } from 'react';
import { View, Alert, ActivityIndicator, StyleSheet } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Screen } from '../../components/ui/Screen';
import { ThemedText } from '../../components/ui/ThemedText';
import { Button } from '../../components/ui/Button';
import { useThemeColors } from '../../hooks/useThemeColors';
import { spacing, radius } from '../../constants/theme';
import { useAuth } from '../../lib/AuthContext';
import { MasjidRequest } from '../../types/database';
import {
  adminGetPendingRequests,
  adminApproveRequest,
  adminRejectRequest,
  isNamazAdmin,
} from '../../lib/api/masjids';

export default function MasjidRequestsScreen() {
  const colors = useThemeColors();
  const { session } = useAuth();
  const [requests, setRequests] = useState<MasjidRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setRequests(await adminGetPendingRequests());
    } catch (err: any) {
      Alert.alert('Unable to load requests', err.message ?? 'Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  if (!isNamazAdmin(session)) {
    return (
      <Screen scroll>
        <ThemedText variant="h2">Not available</ThemedText>
        <ThemedText variant="body" color="secondary" style={{ marginTop: spacing.sm }}>
          Only the admin account can review masjid requests.
        </ThemedText>
      </Screen>
    );
  }

  async function decide(request: MasjidRequest, approve: boolean) {
    setBusyId(request.id);
    try {
      if (approve) await adminApproveRequest(request.id);
      else await adminRejectRequest(request.id);
      setRequests((prev) => prev.filter((r) => r.id !== request.id));
    } catch (err: any) {
      Alert.alert(approve ? 'Unable to approve' : 'Unable to reject', err.message ?? 'Please try again.');
    } finally {
      setBusyId(null);
    }
  }

  function confirmReject(request: MasjidRequest) {
    Alert.alert('Reject this request?', `${request.masjid_name} will not be added.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reject', style: 'destructive', onPress: () => decide(request, false) },
    ]);
  }

  return (
    <Screen scroll>
      <ThemedText variant="h2">Masjid requests</ThemedText>

      {loading && <ActivityIndicator color={colors.accent} style={{ marginTop: spacing.xl }} />}

      {!loading && requests.length === 0 && (
        <ThemedText variant="body" color="tertiary" style={{ marginTop: spacing.lg }}>
          No requests are waiting.
        </ThemedText>
      )}

      {requests.map((r) => (
        <View
          key={r.id}
          style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.md }]}
        >
          <ThemedText variant="h3">{r.masjid_name}</ThemedText>
          <Detail label="Requested by" value={r.person_name} />
          <Detail label="Account email" value={r.requester_email} />
          <Detail label="Contact number" value={r.contact_number} />
          <Detail label="Location" value={r.location} />
          {r.maps_link && <Detail label="Maps link" value={r.maps_link} />}
          <View style={styles.buttons}>
            <Button
              label="Reject"
              variant="secondary"
              disabled={busyId === r.id}
              onPress={() => confirmReject(r)}
              style={{ flex: 1 }}
            />
            <Button
              label="Approve"
              loading={busyId === r.id}
              onPress={() => decide(r, true)}
              style={{ flex: 1 }}
            />
          </View>
        </View>
      ))}
    </Screen>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ marginTop: spacing.sm }}>
      <ThemedText variant="label" color="tertiary">
        {label}
      </ThemedText>
      <ThemedText variant="body">{value}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: StyleSheet.hairlineWidth, padding: spacing.md, marginTop: spacing.lg },
  buttons: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg },
});
