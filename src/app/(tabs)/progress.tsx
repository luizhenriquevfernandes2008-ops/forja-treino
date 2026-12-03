import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { MeasuresSection, PhotosSection } from '../../components/BodyProgress';
import { BarChart } from '../../components/Charts';
import { MonthCalendar } from '../../components/MonthCalendar';
import { ExerciseThumb } from '../../components/ExerciseVisuals';
import { Button, Card, Chip, Icon, Screen, SectionHeader, Stat, Txt } from '../../components/ui';
import { getExercise } from '../../data/exercises';
import { formatDate, formatDuration, startOfWeek } from '../../lib/dates';
import { exerciseHistory, oneRepMax, topSet, volume } from '../../lib/progression';
import { useStore, useTheme } from '../../store/AppStore';
import { palette, radius } from '../../theme';

export default function ProgressScreen() {
  const t = useTheme();
  const { history, bodyWeights, addBodyWeight, profile, deleteWorkout } = useStore();
  const [newWeight, setNewWeight] = useState('');

  const trained = useMemo(() => {
    const ids = new Set<string>();
    history.forEach((w) => w.exercises.forEach((e) => ids.add(e.exerciseId)));
    return [...ids].filter((id) => !getExercise(id)?.bodyweight);
  }, [history]);
  const [selected, setSelected] = useState<string | null>(null);
  const exId = selected && trained.includes(selected) ? selected : trained[0];

  const weekly = useMemo(() => {
    const ws = startOfWeek();
    return Array.from({ length: 8 }, (_, k) => {
      const from = new Date(ws);
      from.setDate(from.getDate() - 7 * (7 - k));
      const to = new Date(from);
      to.setDate(to.getDate() + 7);
      const count = history.filter((w) => {
        const d = new Date(w.date);
        return d >= from && d < to;
      }).length;
      return { label: k === 7 ? 'Atual' : `${from.getDate()}/${from.getMonth() + 1}`, value: count };
    });
  }, [history]);

  const totalVolume = history.reduce((a, w) => a + w.exercises.reduce((b, e) => b + volume(e), 0), 0);
  const totalTime = history.reduce((a, w) => a + w.durationSec, 0);

  const sessions = exId ? exerciseHistory(history, exId) : [];
  const exChart = sessions
    .slice(0, 8)
    .reverse()
    .map((s) => ({ label: formatDate(s.date), value: topSet(s.log)?.weight ?? 0 }));
  const first = sessions[sessions.length - 1] ? topSet(sessions[sessions.length - 1].log)?.weight ?? 0 : 0;
  const last = sessions[0] ? topSet(sessions[0].log)?.weight ?? 0 : 0;
  const best1rm = sessions.reduce((b, s) => {
    const top = topSet(s.log);
    return Math.max(b, top ? oneRepMax(top.weight, top.reps) : 0);
  }, 0);

  const bw = bodyWeights.slice(-8).map((b) => ({ label: formatDate(b.date), value: b.weight }));
  const bwDiff = bodyWeights.length > 1 ? Math.round((bodyWeights[bodyWeights.length - 1].weight - bodyWeights[0].weight) * 10) / 10 : 0;

  return (
    <Screen>
      <Txt variant="label">Sua evolução</Txt>
      <Txt variant="h1">Progresso</Txt>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Stat icon="checkmark-done" value={history.length} label="Treinos" />
        <Stat icon="barbell" value={totalVolume >= 1000 ? `${(totalVolume / 1000).toFixed(1)}t` : `${totalVolume}kg`} label="Volume total" />
        <Stat icon="time" value={formatDuration(totalTime)} label="Tempo" />
      </View>

      <SectionHeader title="Frequência semanal" />
      <Card>
        <BarChart data={weekly} height={90} />
      </Card>

      <View style={{ flexDirection: 'row', gap: 8 }}>
        {(
          [
            ['Recordes', 'trophy', '/records'],
            ['Conquistas', 'ribbon', '/achievements'],
            ['Cardio', 'heart', '/cardio'],
          ] as const
        ).map(([label, icon, to]) => (
          <Pressable key={to} onPress={() => router.push(to)} style={styles.link}>
            <Icon name={icon} size={18} color={t.accent} />
            <Text style={styles.linkText}>{label}</Text>
          </Pressable>
        ))}
      </View>

      <SectionHeader title="Calendário" />
      <MonthCalendar />

      <SectionHeader title="Progressão de carga" />
      {trained.length ? (
        <Card style={{ gap: 14 }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {trained.map((id) => (
              <Chip key={id} label={getExercise(id)?.name ?? id} selected={id === exId} onPress={() => setSelected(id)} />
            ))}
          </ScrollView>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Txt variant="small">Atual</Txt>
              <Txt variant="h2" color={t.accent}>
                {last} kg
              </Txt>
            </View>
            <View style={{ flex: 1 }}>
              <Txt variant="small">Evolução</Txt>
              <Txt variant="h2" color={last - first >= 0 ? palette.success : palette.danger}>
                {last - first >= 0 ? '+' : ''}
                {Math.round((last - first) * 10) / 10} kg
              </Txt>
            </View>
            <View style={{ flex: 1 }}>
              <Txt variant="small">1RM est.</Txt>
              <Txt variant="h2">{best1rm} kg</Txt>
            </View>
          </View>
          <BarChart data={exChart} />
          {exId && (
            <Pressable onPress={() => router.push(`/exercise/${exId}`)}>
              <Text style={{ color: t.accent, fontWeight: '800', textAlign: 'center' }}>Ver detalhes do exercício</Text>
            </Pressable>
          )}
        </Card>
      ) : (
        <Card style={{ alignItems: 'center', gap: 8, paddingVertical: 28 }}>
          <Icon name="trending-up" size={30} color={palette.faint} />
          <Txt variant="small" style={{ textAlign: 'center' }}>
            Registre seus treinos para ver a evolução de carga de cada exercício.
          </Txt>
        </Card>
      )}

      <SectionHeader title="Peso corporal" />
      <Card style={{ gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10 }}>
          <Txt variant="display">{profile?.weight ?? '—'}</Txt>
          <Txt variant="muted">kg</Txt>
          {bwDiff !== 0 && (
            <Text style={{ color: palette.muted, fontWeight: '800' }}>
              {bwDiff > 0 ? '▲' : '▼'} {Math.abs(bwDiff)} kg desde o início
            </Text>
          )}
        </View>
        <BarChart data={bw} height={70} color="#4DA3FF" />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextInput
            value={newWeight}
            onChangeText={setNewWeight}
            placeholder="Novo peso (kg)"
            placeholderTextColor={palette.faint}
            keyboardType="decimal-pad"
            style={styles.input}
          />
          <Button
            label="Registrar"
            size="md"
            disabled={!parseFloat(newWeight.replace(',', '.'))}
            onPress={() => {
              const v = parseFloat(newWeight.replace(',', '.'));
              if (v) addBodyWeight(v);
              setNewWeight('');
            }}
          />
        </View>
      </Card>

      <MeasuresSection />
      <PhotosSection />

      <SectionHeader title="Histórico" />
      {history.length ? (
        history.slice(0, 15).map((w) => (
          <Card key={w.id} style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Txt variant="h3">{w.title}</Txt>
                <Txt variant="small">
                  {formatDate(w.date)} · {formatDuration(w.durationSec)} · {Math.round(w.exercises.reduce((a, e) => a + volume(e), 0))} kg
                </Txt>
              </View>
              <Pressable onPress={() => deleteWorkout(w.id)} hitSlop={8}>
                <Icon name="trash-outline" size={18} color={palette.faint} />
              </Pressable>
            </View>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {w.exercises.slice(0, 6).map((e) => {
                const ex = getExercise(e.exerciseId);
                return ex ? <ExerciseThumb key={e.exerciseId} exercise={ex} size={34} /> : null;
              })}
            </View>
          </Card>
        ))
      ) : (
        <Txt variant="small">Nenhum treino registrado ainda.</Txt>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  link: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 44, borderRadius: 14, backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.border },
  linkText: { color: palette.text, fontWeight: '800', fontSize: 13 },
  input: { flex: 1, height: 44, borderRadius: radius.md, backgroundColor: palette.surface2, color: palette.text, paddingHorizontal: 14, fontSize: 15, fontWeight: '700' },
});
