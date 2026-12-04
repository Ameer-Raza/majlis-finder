import { useEffect, useState } from 'react';
import { View, Pressable, Image, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Screen } from '../../../components/ui/Screen';
import { ThemedText } from '../../../components/ui/ThemedText';
import { TextField } from '../../../components/ui/TextField';
import { DateTimeField } from '../../../components/ui/DateTimeField';
import { Button } from '../../../components/ui/Button';
import { AnjumanMultiSelect } from '../../../components/majlis/AnjumanMultiSelect';
import { useThemeColors } from '../../../hooks/useThemeColors';
import { spacing, radius } from '../../../constants/theme';
import { Anjuman, GenderType, Majlis, EventType } from '../../../types/database';
import { EventTypePicker } from '../../../components/majlis/EventTypePicker';
import { getMajlisById, updateMajlis } from '../../../lib/api/majalis';
import { uploadPoster } from '../../../lib/api/storage';
import { isValidYouTubeUrl, isNonEmpty, extractLatLngFromMapsLink } from '../../../lib/validation';
import { useAuth } from '../../../lib/AuthContext';

const GENDER_OPTIONS: { value: GenderType; label: string }[] = [
  { value: 'mardani', label: 'Mardani' },
  { value: 'zanani', label: 'Zanani' },
  { value: 'both', label: 'Both' },
];

export default function EditMajlisScreen() {
  const colors = useThemeColors();
  const { session } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [loading, setLoading] = useState(true);
  const [original, setOriginal] = useState<Majlis | null>(null);

  const [eventType, setEventType] = useState<EventType | null>(null);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [gender, setGender] = useState<GenderType | null>(null);
  const [zakir, setZakir] = useState('');
  const [anjumans, setAnjumans] = useState<Anjuman[]>([]);
  const [locationName, setLocationName] = useState('');
  const [address, setAddress] = useState('');
  const [area, setArea] = useState('');
  const [mapsLink, setMapsLink] = useState('');
  const [organiserName, setOrganiserName] = useState('');
  const [organiserPhone, setOrganiserPhone] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [additionalInfo, setAdditionalInfo] = useState('');
  const [posterUri, setPosterUri] = useState<string | null>(null);
  const [posterChanged, setPosterChanged] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    (async () => {
      const data = await getMajlisById(id);
      if (data) {
        setOriginal(data);
        setEventType(data.event_type);
        setTitle(data.title);
        setDate(data.gregorian_date);
        setStartTime(data.start_time.slice(0, 5));
        setEndTime(data.end_time?.slice(0, 5) ?? '');
        setGender(data.gender_type);
        setZakir(data.zakir_name ?? '');
        setAnjumans(data.anjumans ?? []);
        setLocationName(data.location_name ?? '');
        setAddress(data.address);
        setArea(data.area ?? '');
        setMapsLink(data.maps_link ?? '');
        setOrganiserName(data.organiser_name ?? '');
        setOrganiserPhone(data.organiser_phone ?? '');
        setYoutubeUrl(data.youtube_url ?? '');
        setAdditionalInfo(data.additional_info ?? '');
        setPosterUri(data.poster_url);
      }
      setLoading(false);
    })();
  }, [id]);

  if (loading) {
    return (
      <Screen>
        <ActivityIndicator style={{ marginTop: spacing.xxl }} color={colors.accent} />
      </Screen>
    );
  }

  if (!original || original.submitted_by !== session?.user.id) {
    return (
      <Screen scroll>
        <ThemedText variant="h2">Not available</ThemedText>
        <ThemedText variant="body" color="secondary" style={{ marginTop: spacing.sm }}>
          You can only edit Majalis you submitted.
        </ThemedText>
      </Screen>
    );
  }

  async function pickPoster() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.7,
      allowsEditing: false, // no crop step: the poster is used exactly as picked
    });
    if (!result.canceled && result.assets[0]) {
      setPosterUri(result.assets[0].uri);
      setPosterChanged(true);
    }
  }

  function validate(): boolean {
    const next: Record<string, string> = {};
    if (!eventType) next.eventType = 'Choose Majlis, Jashan, Nazar or Others.';
    if (!isNonEmpty(title)) next.title = 'Title is required.';
    if (!isNonEmpty(date)) next.date = 'Date is required.';
    if (!isNonEmpty(startTime)) next.startTime = 'Start time is required.';
    if (!gender) next.gender = 'Select Mardani, Zanani or Both.';
    if (!isNonEmpty(address)) next.address = 'Address is required.';
    if (!isNonEmpty(organiserName)) next.organiserName = 'Organiser name is required.';
    if (!isValidYouTubeUrl(youtubeUrl)) next.youtubeUrl = 'Enter a valid YouTube link.';
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit() {
    if (!validate() || !session) return;
    setSubmitting(true);
    try {
      // Removed poster -> null; new poster -> upload; otherwise keep the old one.
      let posterUrl: string | null = original!.poster_url;
      if (!posterUri) {
        posterUrl = null;
      } else if (posterChanged) {
        posterUrl = await uploadPoster(posterUri, session.user.id);
      }
      const coords = mapsLink ? extractLatLngFromMapsLink(mapsLink) : null;

      await updateMajlis(original!.id, {
        event_type: eventType as EventType,
        title: title.trim(),
        gregorian_date: date,
        start_time: `${startTime}:00`,
        end_time: endTime ? `${endTime}:00` : null,
        gender_type: gender as GenderType,
        zakir_name: zakir.trim() || undefined,
        location_name: locationName.trim() || undefined,
        address: address.trim(),
        area: area.trim() || undefined,
        maps_link: mapsLink.trim() || undefined,
        latitude: coords?.lat ?? null,
        longitude: coords?.lng ?? null,
        organiser_name: organiserName.trim() || undefined,
        organiser_phone: organiserPhone.trim() || undefined,
        youtube_url: youtubeUrl.trim() || undefined,
        poster_url: posterUrl,
        additional_info: additionalInfo.trim() || undefined,
        anjuman_ids: anjumans.map((a) => a.id),
      });

      router.replace({ pathname: '/majlis/[id]', params: { id: original!.id } });
    } catch (err: any) {
      Alert.alert('Unable to save changes', err.message ?? 'Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Screen scroll>
      <ThemedText variant="h2">Edit event</ThemedText>

      <View style={{ marginTop: spacing.lg, gap: spacing.lg }}>
        <EventTypePicker value={eventType} onChange={setEventType} error={errors.eventType} />
        <TextField label="Title" value={title} onChangeText={setTitle} error={errors.title} />
        <DateTimeField label="Date" value={date} mode="date" onChange={setDate} error={errors.date} />

        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <DateTimeField label="Start time" value={startTime} mode="time" onChange={setStartTime} error={errors.startTime} />
          </View>
          <View style={{ flex: 1 }}>
            <DateTimeField label="End time (optional)" value={endTime} mode="time" onChange={setEndTime} error={errors.endTime} />
          </View>
        </View>

        <View>
          <ThemedText variant="label" color="secondary" style={{ marginBottom: spacing.xs }}>
            Gender (required)
          </ThemedText>
          <View style={styles.row}>
            {GENDER_OPTIONS.map((opt) => (
              <Pressable
                key={opt.value}
                onPress={() => setGender(opt.value)}
                style={[
                  styles.pill,
                  { backgroundColor: gender === opt.value ? colors.accent : colors.surfaceMuted, borderRadius: radius.pill },
                ]}
              >
                <ThemedText variant="label" style={{ color: gender === opt.value ? colors.surface : colors.textPrimary }}>
                  {opt.label}
                </ThemedText>
              </Pressable>
            ))}
          </View>
          {errors.gender && (
            <ThemedText variant="caption" color="danger" style={{ marginTop: spacing.xs }}>
              {errors.gender}
            </ThemedText>
          )}
        </View>

        <TextField label="Zakir or speaker name" value={zakir} onChangeText={setZakir} />

        <View>
          <ThemedText variant="label" color="secondary" style={{ marginBottom: spacing.xs }}>
            Anjumans (optional)
          </ThemedText>
          <AnjumanMultiSelect selected={anjumans} onChange={setAnjumans} />
        </View>

        <TextField label="Location name" value={locationName} onChangeText={setLocationName} />
        <TextField label="Full address" value={address} onChangeText={setAddress} error={errors.address} multiline />
        <TextField label="Area" value={area} onChangeText={setArea} />
        <TextField label="Google Maps link" value={mapsLink} onChangeText={setMapsLink} autoCapitalize="none" />
        <TextField label="Organiser name" value={organiserName} onChangeText={setOrganiserName} error={errors.organiserName} />
        <TextField label="Organiser phone" value={organiserPhone} onChangeText={setOrganiserPhone} keyboardType="phone-pad" />
        <TextField label="YouTube live link" value={youtubeUrl} onChangeText={setYoutubeUrl} error={errors.youtubeUrl} autoCapitalize="none" />

        <View>
          <ThemedText variant="label" color="secondary" style={{ marginBottom: spacing.xs }}>
            Poster
          </ThemedText>
          <Pressable onPress={pickPoster} style={[styles.posterPicker, { backgroundColor: colors.surfaceMuted, borderRadius: radius.md }]}>
            {posterUri ? (
              <Image source={{ uri: posterUri }} style={styles.posterPreview} />
            ) : (
              <ThemedText variant="body" color="tertiary">Tap to choose an image</ThemedText>
            )}
          </Pressable>
          {posterUri && (
            <Pressable
              onPress={() => {
                setPosterUri(null);
                setPosterChanged(true);
              }}
              style={{ marginTop: spacing.sm }}
            >
              <ThemedText variant="label" color="danger">
                Remove poster
              </ThemedText>
            </Pressable>
          )}
        </View>

        <TextField label="Additional information" value={additionalInfo} onChangeText={setAdditionalInfo} multiline />

        <Button label="Save changes" onPress={handleSubmit} loading={submitting} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.md },
  pill: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  posterPicker: { height: 160, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  posterPreview: { width: '100%', height: '100%' },
});
