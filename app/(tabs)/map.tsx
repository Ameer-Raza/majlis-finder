import { useEffect, useState } from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '../../components/ui/Screen';
import { ThemedText } from '../../components/ui/ThemedText';
import { Button } from '../../components/ui/Button';
import { FilterBar } from '../../components/filters/FilterBar';
import { OsmMapView, MapMarker } from '../../components/map/OsmMapView';
import { useThemeColors } from '../../hooks/useThemeColors';
import { spacing, radius } from '../../constants/theme';
import { Majlis, MajlisFilters, Anjuman } from '../../types/database';
import { getMajalisForDate, applyFilters } from '../../lib/api/majalis';
import { getDirectionsUrl } from '../../lib/deepLinks';
import { Linking } from 'react-native';

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export default function MapScreen() {
  const colors = useThemeColors();
  const [majalis, setMajalis] = useState<Majlis[]>([]);
  const [filters, setFilters] = useState<MajlisFilters>({});
  const [selectedAnjumans, setSelectedAnjumans] = useState<Anjuman[]>([]);
  const [selectedMajlis, setSelectedMajlis] = useState<Majlis | null>(null);

  useEffect(() => {
    getMajalisForDate(todayIso()).then(setMajalis);
  }, []);

  const filtered = applyFilters(majalis, filters);
  const located = filtered.filter((m) => m.latitude != null && m.longitude != null);

  const markers: MapMarker[] = located.map((m) => ({
    id: m.id,
    latitude: m.latitude!,
    longitude: m.longitude!,
    title: m.title,
  }));

  function handleMarkerPress(id: string) {
    const majlis = located.find((m) => m.id === id) ?? null;
    setSelectedMajlis(majlis);
  }

  return (
    <Screen>
      <View style={styles.filterOverlay}>
        <FilterBar filters={filters} selectedAnjumans={selectedAnjumans} onApply={(f, a) => { setFilters(f); setSelectedAnjumans(a); }} />
      </View>

      {located.length === 0 && filtered.length > 0 && (
        <View style={[styles.notice, { backgroundColor: colors.surface }]}>
          <ThemedText variant="caption" color="secondary">
            {filtered.length} Majlis today, but none have a map location yet — organisers can add a
            Google Maps link when submitting.
          </ThemedText>
        </View>
      )}

      <OsmMapView markers={markers} onMarkerPress={handleMarkerPress} />

      {selectedMajlis && (
        <Pressable
          onPress={() => router.push({ pathname: '/majlis/[id]', params: { id: selectedMajlis.id } })}
          style={[styles.preview, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <ThemedText variant="bodyMedium">{selectedMajlis.title}</ThemedText>
          <ThemedText variant="caption" color="secondary" style={{ marginTop: spacing.xs }}>
            {selectedMajlis.location_name || selectedMajlis.address}
          </ThemedText>
          <View style={styles.previewButtons}>
            <Button
              label="Get Directions"
              variant="secondary"
              onPress={() => Linking.openURL(getDirectionsUrl(selectedMajlis))}
              style={{ flex: 1 }}
            />
            <Button
              label="Details"
              onPress={() => router.push({ pathname: '/majlis/[id]', params: { id: selectedMajlis.id } })}
              style={{ flex: 1 }}
            />
          </View>
        </Pressable>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  filterOverlay: { position: 'absolute', top: spacing.md, left: spacing.md, zIndex: 10 },
  notice: { position: 'absolute', top: spacing.md, right: spacing.md, left: 120, padding: spacing.sm, borderRadius: radius.md, zIndex: 10 },
  preview: {
    position: 'absolute',
    bottom: spacing.lg,
    left: spacing.lg,
    right: spacing.lg,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  previewButtons: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
});
