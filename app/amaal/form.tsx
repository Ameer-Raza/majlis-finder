import { useEffect, useState } from 'react';
import { View, Alert, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Screen } from '../../components/ui/Screen';
import { ThemedText } from '../../components/ui/ThemedText';
import { TextField } from '../../components/ui/TextField';
import { DateTimeField } from '../../components/ui/DateTimeField';
import { Button } from '../../components/ui/Button';
import { useThemeColors } from '../../hooks/useThemeColors';
import { spacing } from '../../constants/theme';
import { useAuth } from '../../lib/AuthContext';
import { Masjid } from '../../types/database';
import { getMasjidById } from '../../lib/api/masjids';
import { createAmaal, updateAmaal, getAmaalById } from '../../lib/api/amaal';
import { isNonEmpty, isValidPhoneNumber } from '../../lib/validation';
import { localTodayIso, toDbTime } from '../../lib/time';

/** One form for both adding (masjidId) and editing (id) an Amaal. */
export default function AmaalFormScreen() {
  const colors = useThemeColors();
  const { session } = useAuth();
  const { masjidId, id } = useLocalSearchParams<{ masjidId?: string; id?: string }>();
  const isEdit = !!id;

  const [masjid, setMasjid] = useState<Masjid | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [title, setTitle] = useState('');
  const [date, setDate] = useState(localTodayIso());
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [qiblaName, setQiblaName] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [additionalInfo, setAdditionalInfo] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    (async () => {
      try {
        let targetMasjidId = masjidId;
        if (id) {
          const existing = await getAmaalById(id);
          if (existing) {
            targetMasjidId = existing.masjid_id;
            setTitle(existing.title);
            setDate(existing.amaal_date);
            setStartTime(existing.start_time.slice(0, 5));
            setEndTime(existing.end_time?.slice(0, 5) ?? '');
            setQiblaName(existing.qibla_name ?? '');
            setContactNumber(existing.contact_number ?? '');
            setAdditionalInfo(existing.additional_info ?? '');
          }
        }
        if (targetMasjidId) setMasjid(await getMasjidById(targetMasjidId));
      } finally {
        setLoading(false);
      }
    })();
  }, [id, masjidId]);

  if (loading) {
    return (
      <Screen>
        <ActivityIndicator style={{ marginTop: spacing.xxl }} color={colors.accent} />
      </Screen>
    );
  }

  if (!masjid || masjid.manager_id !== session?.user.id) {
    return (
      <Screen scroll>
        <ThemedText variant="h2">Not available</ThemedText>
        <ThemedText variant="body" color="secondary" style={{ marginTop: spacing.sm }}>
          Only the approved manager of a masjid can add or change its Amaal.
        </ThemedText>
      </Screen>
    );
  }

  function validate(): boolean {
    const next: Record<string, string> = {};
    if (!isNonEmpty(title)) next.title = 'Amaal name is required.';
    if (!isNonEmpty(date)) next.date = 'Date is required.';
    if (!isNonEmpty(startTime)) next.startTime = 'Start time is required.';
    if (endTime && startTime && endTime <= startTime) next.endTime = 'End time must be after the start time.';
    if (contactNumber && !isValidPhoneNumber(contactNumber)) next.contactNumber = 'Enter a valid contact number.';
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit() {
    if (!validate() || !session || !masjid) return;
    setSubmitting(true);
    try {
      const fields = {
        title: title.trim(),
        qibla_name: qiblaName.trim() || null,
        amaal_date: date,
        start_time: `${startTime}:00`,
        end_time: toDbTime(endTime),
        contact_number: contactNumber.trim() || null,
        additional_info: additionalInfo.trim() || null,
      };
      if (isEdit && id) {
        await updateAmaal(id, fields);
      } else {
        await createAmaal({ ...fields, masjid_id: masjid.id, submitted_by: session.user.id });
      }
      router.back();
    } catch (err: any) {
      Alert.alert('Unable to save Amaal', err.message ?? 'Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Screen scroll>
      <ThemedText variant="h2">{isEdit ? 'Edit Amaal' : 'Add Amaal'}</ThemedText>
      <ThemedText variant="body" color="secondary" style={{ marginTop: spacing.xs }}>
        {masjid.name}
      </ThemedText>

      <View style={{ marginTop: spacing.xl, gap: spacing.lg }}>
        <TextField label="Amaal name" value={title} onChangeText={setTitle} error={errors.title} />
        <DateTimeField label="Date" value={date} mode="date" onChange={setDate} error={errors.date} />
        <View style={{ flexDirection: 'row', gap: spacing.md }}>
          <View style={{ flex: 1 }}>
            <DateTimeField label="Start time" value={startTime} mode="time" onChange={setStartTime} error={errors.startTime} />
          </View>
          <View style={{ flex: 1 }}>
            <DateTimeField label="End time (optional)" value={endTime} mode="time" onChange={setEndTime} error={errors.endTime} />
          </View>
        </View>
        <TextField label="Qibla name (optional)" value={qiblaName} onChangeText={setQiblaName} />
        <TextField
          label="Contact number (optional)"
          value={contactNumber}
          onChangeText={setContactNumber}
          keyboardType="phone-pad"
          error={errors.contactNumber}
        />
        <TextField
          label="Additional information"
          value={additionalInfo}
          onChangeText={setAdditionalInfo}
          multiline
          placeholder="Optional"
        />
        <Button label={isEdit ? 'Save changes' : 'Add Amaal'} onPress={handleSubmit} loading={submitting} />
      </View>
    </Screen>
  );
}
