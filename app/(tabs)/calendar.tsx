import { useEffect, useState, useCallback } from 'react';
import { View, StyleSheet, Pressable, FlatList, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '../../components/ui/Screen';
import { ThemedText } from '../../components/ui/ThemedText';
import { MajlisCard } from '../../components/majlis/MajlisCard';
import { FilterBar } from '../../components/filters/FilterBar';
import { useThemeColors } from '../../hooks/useThemeColors';
import { spacing, radius } from '../../constants/theme';
import { Majlis, MajlisFilters, Anjuman } from '../../types/database';
import { getMajalisForDate, getDatesWithMajalis, applyFilters } from '../../lib/api/majalis';
import { getDisplayHijriDate, formatHijri, gregorianToHijri } from '../../lib/hijri';

function toIso(d: Date) {
  return d.toISOString().slice(0, 10);
}

function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

function daysInMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
}

export default function CalendarScreen() {
  const colors = useThemeColors();
  const [viewMonth, setViewMonth] = useState(startOfMonth(new Date()));
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [datesWithMajalis, setDatesWithMajalis] = useState<Set<string>>(new Set());
  const [majalis, setMajalis] = useState<Majlis[]>([]);
  const [hijriForSelected, setHijriForSelected] = useState('');
  const [filters, setFilters] = useState<MajlisFilters>({});
  const [selectedAnjumans, setSelectedAnjumans] = useState<Anjuman[]>([]);
  const [loading, setLoading] = useState(true);

  const loadMonth = useCallback(async () => {
    const first = startOfMonth(viewMonth);
    const last = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 0);
    const dates = await getDatesWithMajalis(toIso(first), toIso(last));
    setDatesWithMajalis(new Set(dates));
  }, [viewMonth]);

  const loadSelectedDate = useCallback(async () => {
    setLoading(true);
    const [data, hijri] = await Promise.all([
      getMajalisForDate(toIso(selectedDate)),
      getDisplayHijriDate(selectedDate),
    ]);
    setMajalis(data);
    setHijriForSelected(hijri);
    setLoading(false);
  }, [selectedDate]);

  useEffect(() => { loadMonth(); }, [loadMonth]);
  useEffect(() => { loadSelectedDate(); }, [loadSelectedDate]);

  function changeMonth(delta: number) {
    setViewMonth(new Date(viewMonth.getFullYear(), viewMonth.getMonth() + delta, 1));
  }

  const numDays = daysInMonth(viewMonth);
  const firstWeekday = startOfMonth(viewMonth).getDay();
  const dayCells: (Date | null)[] = [
    ...Array(firstWeekday).fill(null),
    ...Array.from({ length: numDays }, (_, i) => new Date(viewMonth.getFullYear(), viewMonth.getMonth(), i + 1)),
  ];

  const filteredMajalis = applyFilters(majalis, filters);

  return (
    <Screen scroll>
      <ThemedText variant="h2">Calendar</ThemedText>

      <View style={styles.monthNav}>
        <Pressable onPress={() => changeMonth(-1)}>
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </Pressable>
        <ThemedText variant="h3">
          {viewMonth.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
        </ThemedText>
        <Pressable onPress={() => changeMonth(1)}>
          <Ionicons name="chevron-forward" size={22} color={colors.textPrimary} />
        </Pressable>
      </View>

      <Pressable onPress={() => { setViewMonth(startOfMonth(new Date())); setSelectedDate(new Date()); }}>
        <ThemedText variant="label" color="accent" style={{ marginTop: spacing.xs }}>
          Jump to today
        </ThemedText>
      </Pressable>

      <View style={styles.weekdayRow}>
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
          <ThemedText key={i} variant="caption" color="tertiary" style={styles.weekdayCell}>
            {d}
          </ThemedText>
        ))}
      </View>

      <View style={styles.grid}>
        {dayCells.map((date, i) => {
          if (!date) return <View key={i} style={styles.dayCell} />;
          const iso = toIso(date);
          const isSelected = iso === toIso(selectedDate);
          const hasMajalis = datesWithMajalis.has(iso);
          return (
            <Pressable key={i} onPress={() => setSelectedDate(date)} style={styles.dayCell}>
              <View
                style={[
                  styles.dayCircle,
                  isSelected && { backgroundColor: colors.accent },
                ]}
              >
                <ThemedText
                  variant="body"
                  style={{ color: isSelected ? colors.surface : colors.textPrimary }}
                >
                  {date.getDate()}
                </ThemedText>
              </View>
              {hasMajalis && !isSelected && (
                <View style={[styles.dot, { backgroundColor: colors.gold }]} />
              )}
            </Pressable>
          );
        })}
      </View>

      <View style={{ marginTop: spacing.xl }}>
        <ThemedText variant="h3">
          {selectedDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
        </ThemedText>
        <ThemedText variant="bodyMedium" color="secondary">
          {hijriForSelected}
        </ThemedText>

        <View style={{ marginTop: spacing.md }}>
          <FilterBar filters={filters} selectedAnjumans={selectedAnjumans} onApply={(f, a) => { setFilters(f); setSelectedAnjumans(a); }} />
        </View>

        {loading ? (
          <ActivityIndicator color={colors.accent} style={{ marginTop: spacing.lg }} />
        ) : filteredMajalis.length === 0 ? (
          <ThemedText variant="body" color="tertiary" style={{ marginTop: spacing.lg }}>
            No Majalis scheduled for this date.
          </ThemedText>
        ) : (
          <View style={{ marginTop: spacing.md }}>
            {filteredMajalis.map((m) => (
              <MajlisCard key={m.id} majlis={m} />
            ))}
          </View>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  monthNav: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.lg },
  weekdayRow: { flexDirection: 'row', marginTop: spacing.md },
  weekdayCell: { flex: 1, textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: spacing.xs },
  dayCell: { width: `${100 / 7}%`, alignItems: 'center', paddingVertical: spacing.xs },
  dayCircle: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 4, height: 4, borderRadius: 2, marginTop: 2 },
});
