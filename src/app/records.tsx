import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ExerciseThumb } from '../components/ExerciseVisuals';
import { Chip, Icon, IconButton, Screen, Txt } from '../components/ui';
import { getExercise } from '../data/exercises';
import { MUSCLE_LABEL } from '../data/options';
import { formatDate } from '../lib/dates';
import { exerciseHistory, oneRepMax, topSet } from '../lib/progression';
import { useStore, useTheme } from '../store/AppStore';
import { palette } from '../theme';
import type { Muscle } from '../types';

interface Rec {
  id: string;
  best: number;
  reps: number;
  date: string;
  e1rm: number;
  first: number;
  sessions: number;
  bodyweight: boolean;
}

export default function RecordsScreen() {
  const t = useTheme();
  const { history } = useStore();
  const [muscle, setMuscle] = useState<Muscle | null>(null);

  const ids = [...new Set(history.flatMap((w) => w.exercises.map((e) => e.exerciseId)))];
  const records: Rec[] = ids
    .map((id) => {
      const ex = getExercise(id);
      const sessions = exerciseHistory(history, id);
      if (!ex || !sessions.length) return null;
      let best = { weight: -1, reps: 0, date: '' };
      let e1rm = 0;
      for (const s of sessions) {
        const top = topSet(s.log);
        if (!top) continue;
        // peso do corpo: recorde = mais repetições
        const better = ex.bodyweight ? top.reps > best.reps : top.weight > best.weight || (top.weight === best.weight && top.reps > best.reps);
        if (better) best = { weight: top.weight, reps: top.reps, date: s.date };
        e1rm = Math.max(e1rm, oneRepMax(top.weight, top.reps));
      }
      const firstTop = topSet(sessions[sessions.length - 1].log);
      return {
        id,
        best: best.weight,
        reps: best.reps,
        date: best.date,
        e1rm,
        first: ex.bodyweight ? firstTop?.reps ?? 0 : firstTop?.weight ?? 0,
        sessions: sessions.length,
        bodyweight: !!ex.bodyweight,
      };
    })
    .filter((r): r is Rec => !!r)
    .filter((r) => !muscle || getExercise(r.id)?.muscle === muscle)
    .sort((a, b) => b.e1rm - a.e1rm || b.reps - a.reps);

  const muscles = [...new Set(ids.map((id) => getExercise(id)?.muscle).filter(Boolean))] as Muscle[];

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <IconButton icon="chevron-back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))} />
        <Txt variant="h1" style={{ flex: 1 }}>
          Recordes
        </Txt>
      </View>
      {muscles.length > 1 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Chip label="Todos" selected={!muscle} onPress={() => setMuscle(null)} />
          {muscles.map((m) => (
            <Chip key={m} label={MUSCLE_LABEL[m]} selected={muscle === m} onPress={() => setMuscle(m)} />
          ))}
        </View>
      )}
      {records.length ? (
        records.map((r) => {
          const ex = getExercise(r.id)!;
          const gain = r.bodyweight ? r.reps - r.first : r.best - r.first;
          return (
            <Pressable key={r.id} onPress={() => router.push(`/exercise/${r.id}`)} style={styles.row}>
              <ExerciseThumb exercise={ex} size={46} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.name} numberOfLines={1}>
                  {ex.name}
                </Text>
                <Text style={styles.meta}>
                  {formatDate(r.date)} · {r.sessions} sessõ{r.sessions > 1 ? 'es' : 'ão'}
                  {!r.bodyweight && r.e1rm ? ` · 1RM est. ${r.e1rm} kg` : ''}
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={[styles.best, { color: t.accent }]}>{r.bodyweight ? `${r.reps}${ex.timed ? 's' : ' reps'}` : `${r.best} kg`}</Text>
                {!r.bodyweight && <Text style={styles.meta}>× {r.reps}</Text>}
                {gain > 0 && (
                  <Text style={{ color: palette.success, fontWeight: '800', fontSize: 11 }}>
                    ▲ +{Math.round(gain * 10) / 10}
                    {r.bodyweight ? '' : ' kg'} desde o início
                  </Text>
                )}
              </View>
            </Pressable>
          );
        })
      ) : (
        <View style={{ alignItems: 'center', gap: 8, paddingVertical: 40 }}>
          <Icon name="trophy-outline" size={36} color={palette.faint} />
          <Txt variant="small">Registre treinos para ver seus recordes aqui.</Txt>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 16, backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.border },
  name: { color: palette.text, fontSize: 15, fontWeight: '700' },
  meta: { color: palette.muted, fontSize: 12, fontWeight: '600' },
  best: { fontSize: 18, fontWeight: '900' },
});
