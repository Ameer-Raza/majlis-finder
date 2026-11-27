import { useState } from 'react';
import { Modal, View, Pressable, StyleSheet } from 'react-native';
import { ThemedText } from '../ui/ThemedText';
import { TextField } from '../ui/TextField';
import { Button } from '../ui/Button';
import { useThemeColors } from '../../hooks/useThemeColors';
import { spacing, radius } from '../../constants/theme';
import { REPORT_REASONS } from '../../constants/config';
import { ReportReason } from '../../types/database';

type Props = {
  visible: boolean;
  onClose: () => void;
  onSubmit: (reason: ReportReason, details: string) => Promise<void>;
};

export function ReportModal({ visible, onClose, onSubmit }: Props) {
  const colors = useThemeColors();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    if (!reason) return;
    setSubmitting(true);
    try {
      await onSubmit(reason, details);
      setReason(null);
      setDetails('');
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, { backgroundColor: colors.surface }]}>
          <ThemedText variant="h3">Report this Majlis</ThemedText>

          <View style={styles.reasonList}>
            {REPORT_REASONS.map((r) => (
              <Pressable
                key={r.value}
                onPress={() => setReason(r.value)}
                style={[
                  styles.reasonPill,
                  {
                    backgroundColor: reason === r.value ? colors.accent : colors.surfaceMuted,
                    borderRadius: radius.pill,
                  },
                ]}
              >
                <ThemedText variant="label" style={{ color: reason === r.value ? colors.surface : colors.textPrimary }}>
                  {r.label}
                </ThemedText>
              </Pressable>
            ))}
          </View>

          <TextField
            placeholder="Additional details (optional)"
            value={details}
            onChangeText={setDetails}
            multiline
            style={{ marginTop: spacing.md, minHeight: 80 }}
          />

          <View style={styles.buttonRow}>
            <Button label="Cancel" variant="secondary" onPress={onClose} style={{ flex: 1 }} />
            <Button label="Submit" onPress={handleSubmit} loading={submitting} disabled={!reason} style={{ flex: 1 }} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  sheet: { padding: spacing.lg, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg },
  reasonList: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md },
  reasonPill: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  buttonRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg },
});
