import { useState } from 'react';
import { View, Alert } from 'react-native';
import { Screen } from '../../components/ui/Screen';
import { ThemedText } from '../../components/ui/ThemedText';
import { TextField } from '../../components/ui/TextField';
import { Button } from '../../components/ui/Button';
import { spacing } from '../../constants/theme';
import { useAdmin } from '../../lib/AdminContext';
import { useAuth } from '../../lib/AuthContext';
import { adminSetHijriOverride } from '../../lib/api/admin';
import { gregorianToHijri, formatHijri } from '../../lib/hijri';

export default function AdminHijriOverrideScreen() {
  const { unlocked } = useAdmin();
  const { session } = useAuth();
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [hijriText, setHijriText] = useState('');
  const [saving, setSaving] = useState(false);

  if (!unlocked) {
    return (
      <Screen scroll>
        <ThemedText variant="h2">Islamic Date Overrides</ThemedText>
        <ThemedText variant="body" color="secondary" style={{ marginTop: spacing.md }}>Admin login required.</ThemedText>
      </Screen>
    );
  }

  const calculated = /^\d{4}-\d{2}-\d{2}$/.test(date) ? formatHijri(gregorianToHijri(new Date(date))) : '';

  async function handleSave() {
    if (!session || !hijriText.trim()) return;
    setSaving(true);
    try {
      await adminSetHijriOverride(date, hijriText.trim(), session.user.id);
      Alert.alert('Saved', `Hijri date for ${date} set to "${hijriText.trim()}".`);
    } catch (err: any) {
      Alert.alert('Unable to save', err.message ?? 'Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen scroll>
      <ThemedText variant="h2">Islamic Date Overrides</ThemedText>
      <ThemedText variant="body" color="secondary" style={{ marginTop: spacing.sm }}>
        The app calculates the Hijri date automatically. Set an override here if a moon-sighting
        announcement differs from the calculation.
      </ThemedText>

      <View style={{ marginTop: spacing.xl, gap: spacing.md }}>
        <TextField label="Gregorian date (YYYY-MM-DD)" value={date} onChangeText={setDate} />
        {calculated && (
          <ThemedText variant="caption" color="tertiary">
            Calculated: {calculated}
          </ThemedText>
        )}
        <TextField label="Hijri date to display" value={hijriText} onChangeText={setHijriText} placeholder={calculated || 'e.g. 18 Rabi\' al-Awwal 1448 AH'} />
        <Button label="Save override" onPress={handleSave} loading={saving} />
      </View>
    </Screen>
  );
}
