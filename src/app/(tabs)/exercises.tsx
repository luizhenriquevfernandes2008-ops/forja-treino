import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ExerciseThumb } from '../../components/ExerciseVisuals';
import { Chip, Icon, Tag, Txt } from '../../components/ui';
import { EXERCISES } from '../../data/exercises';
import { EQUIPMENT_LABEL, LEVEL_LABEL, MUSCLE_LABEL } from '../../data/options';
import { isAllowed } from '../../lib/plan';
import { useStore, useTheme } from '../../store/AppStore';
import { muscleColor, palette, radius } from '../../theme';
import type { Muscle } from '../../types';

const MUSCLES = Object.keys(MUSCLE_LABEL) as Muscle[];

export default function ExercisesScreen() {
  const { profile } = useStore();
  const t = useTheme();
  const [q, setQ] = useState('');
  const [muscle, setMuscle] = useState<Muscle | null>(null);
  const [onlyMine, setOnlyMine] = useState(false);

  const list = useMemo(() => {
    const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    const nq = norm(q);
    return EXERCISES.filter(
      (e) =>
        (!muscle || e.muscle === muscle || e.secondary.includes(muscle)) &&
        (!nq || norm(e.name).includes(nq) || norm(MUSCLE_LABEL[e.muscle]).includes(nq)) &&
        (!onlyMine || !profile || isAllowed(e, profile)),
    );
  }, [q, muscle, onlyMine, profile]);

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: t.bg }}>
      <View style={{ paddingHorizontal: 20, paddingTop: 20, gap: 12 }}>
        <Txt variant="label">Biblioteca</Txt>
        <Txt variant="h1">Exercícios</Txt>
        <View style={styles.search}>
          <Icon name="search" size={18} color={palette.muted} />
          <TextInput value={q} onChangeText={setQ} placeholder="Buscar exercício ou músculo" placeholderTextColor={palette.faint} style={styles.searchInput} />
          {q ? <Icon name="close-circle" size={18} color={palette.muted} /> : null}
        </View>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, flexShrink: 0, minHeight: 60 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingVertical: 12, alignItems: 'center' }}>
        <Chip label="Para mim" icon="person" selected={onlyMine} onPress={() => setOnlyMine(!onlyMine)} />
        <Chip label="Todos" selected={!muscle} onPress={() => setMuscle(null)} />
        {MUSCLES.map((m) => (
          <Chip key={m} label={MUSCLE_LABEL[m]} color={muscleColor[m]} selected={muscle === m} onPress={() => setMuscle(muscle === m ? null : m)} />
        ))}
      </ScrollView>
      <FlatList
        data={list}
        keyExtractor={(e) => e.id}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40, gap: 10 }}
        ListHeaderComponent={<Txt variant="small">{list.length} exercícios</Txt>}
        renderItem={({ item: ex }) => (
          <Pressable onPress={() => router.push(`/exercise/${ex.id}`)} style={({ pressed }) => [styles.row, pressed && { opacity: 0.8 }]}>
            <ExerciseThumb exercise={ex} size={64} />
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={styles.name} numberOfLines={1}>
                {ex.name}
              </Text>
              <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                <Tag label={MUSCLE_LABEL[ex.muscle]} color={muscleColor[ex.muscle]} />
                <Tag label={EQUIPMENT_LABEL[ex.equipment]} />
                <Tag label={LEVEL_LABEL[ex.level]} color={palette.faint} />
              </View>
            </View>
            <Icon name="chevron-forward" size={18} color={palette.faint} />
          </Pressable>
        )}
        ListEmptyComponent={
          <View style={{ alignItems: 'center', padding: 40, gap: 8 }}>
            <Icon name="search" size={28} color={palette.faint} />
            <Txt variant="muted">Nenhum exercício encontrado.</Txt>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 48, borderRadius: radius.md, backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.border, paddingHorizontal: 14 },
  searchInput: { flex: 1, color: palette.text, fontSize: 15, height: '100%' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12, borderRadius: radius.lg, backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.border },
  name: { color: palette.text, fontSize: 16, fontWeight: '800' },
});
