import { useCallback, useState } from 'react';
import { View, Alert } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Screen } from '../../components/ui/Screen';
import { ThemedText } from '../../components/ui/ThemedText';
import { TextField } from '../../components/ui/TextField';
import { Button } from '../../components/ui/Button';
import { spacing } from '../../constants/theme';
import { useAuth } from '../../lib/AuthContext';
import { MasjidRequest } from '../../types/database';
import { submitMasjidRequest, getMyMasjidRequests } from '../../lib/api/masjids';
import { isNonEmpty, isValidPhoneNumber } from '../../lib/validation';

const STATUS_LABEL: Record<string, string> = {
  pending: 'Waiting for approval',
  approved: 'Approved',
  rejected: 'Not approved',
};

export default function RequestAccessScreen() {
  const { session } = useAuth();

  const [masjidName, setMasjidName] = useState('');
  const [personName, setPersonName] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [location, setLocation] = useState('');
  const [mapsLink, setMapsLink] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [myRequests, setMyRequests] = useState<MasjidRequest[]>([]);

  const loadMine = useCallback(() => {
    if (!session) return;
    getMyMasjidRequests(session.user.id).then(setMyRequests).catch(() => {});
  }, [session]);

  useFocusEffect(loadMine);

  function validate(): boolean {
    const next: Record<string, string> = {};
    if (!isNonEmpty(masjidName)) next.masjidName = 'Masjid name is required.';
    if (!isNonEmpty(personName)) next.personName = 'Your name is required.';
    if (!isNonEmpty(contactNumber) || !isValidPhoneNumber(contactNumber)) {
      next.contactNumber = 'Enter a valid contact number.';
    }
    if (!isNonEmpty(location)) next.location = 'Masjid location is required.';
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit() {
    if (!validate() || !session) return;
    setSubmitting(true);
    try {
      await submitMasjidRequest({
        requestedBy: session.user.id,
        masjidName: masjidName.trim(),
        personName: personName.trim(),
        contactNumber: contactNumber.trim(),
        location: location.trim(),
        mapsLink: mapsLink.trim(),
      });
      Alert.alert(
        'Request sent',
        'The admin will review your request. Once it is approved, you can add namaz timings and Amaal for this masjid.',
        [{ text: 'OK', onPress: () => router.back() }]
      );
    } catch (err: any) {
      Alert.alert('Unable to send request', err.message ?? 'Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Screen scroll>
      <ThemedText variant="h2">Request access</ThemedText>
      <ThemedText variant="body" color="secondary" style={{ marginTop: spacing.xs }}>
        Once approved, the account you are signed in with ({session?.user.email}) can manage this masjid's namaz timings and Amaal.
      </ThemedText>

      <View style={{ marginTop: spacing.xl, gap: spacing.lg }}>
        <TextField label="Masjid name" value={masjidName} onChangeText={setMasjidName} error={errors.masjidName} />
        <TextField label="Your name" value={personName} onChangeText={setPersonName} error={errors.personName} />
        <TextField
          label="Contact number"
          value={contactNumber}
          onChangeText={setContactNumber}
          keyboardType="phone-pad"
          error={errors.contactNumber}
        />
        <TextField
          label="Masjid location"
          value={location}
          onChangeText={setLocation}
          error={errors.location}
          placeholder="Street, locality, city"
          multiline
        />
        <TextField
          label="Google Maps link (optional)"
          value={mapsLink}
          onChangeText={setMapsLink}
          autoCapitalize="none"
          placeholder="Paste a Google Maps share link"
        />
        <Button label="Send request" onPress={handleSubmit} loading={submitting} />
      </View>

      {myRequests.length > 0 && (
        <View style={{ marginTop: spacing.xxl }}>
          <ThemedText variant="h3">Your requests</ThemedText>
          {myRequests.map((r) => (
            <View key={r.id} style={{ marginTop: spacing.md }}>
              <ThemedText variant="bodyMedium">{r.masjid_name}</ThemedText>
              <ThemedText
                variant="caption"
                color={r.status === 'rejected' ? 'danger' : r.status === 'approved' ? 'accent' : 'tertiary'}
              >
                {STATUS_LABEL[r.status]}
              </ThemedText>
            </View>
          ))}
        </View>
      )}
    </Screen>
  );
}
