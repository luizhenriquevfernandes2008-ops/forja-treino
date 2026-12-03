import { router } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ExercisePicker } from '../../components/ExercisePicker';
import { ExerciseThumb } from '../../components/ExerciseVisuals';
import { Button, Card, Icon, IconButton, ProgressBar, Screen, Tag, Txt } from '../../components/ui';
import { getExercise } from '../../data/exercises';
import { EQUIPMENT_LABEL, MUSCLE_LABEL, WEEKDAYS_LONG } from '../../data/options';
import { cycleInfo, deloadExercise, deloadSuggestion } from '../../lib/cycle';
import { weekdayIndex } from '../../lib/dates';
import { alternativesFor, estimateMinutes } from '../../lib/plan';
import { suggestNext } from '../../lib/progression';
import { useStore, useTheme } from '../../store/AppStore';
import { alpha, muscleColor, palette, radius } from '../../theme';

function restLabel(s: number) {
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export default function PlanScreen() {
  const t = useTheme();
  const { plan, profile, history, swapExercise, addExerciseToDay, removeExerciseFromDay, moveExercise } = useStore();
  const today = weekdayIndex();
  const [open, setOpen] = useState<number | null>(today);
  const [swap, setSwap] = useState<{ weekday: number; index: number; id: string } | null>(null);
  const [now] = useState(() => Date.now());
  const [editing, setEditing] = useState<number | null>(null);
  const [adding, setAdding] = useState<number | null>(null);

  if (!plan || !profile) return null;
  const cycle = cycleInfo(plan, profile, now);

  const swapDay = swap ? plan.days.find((d) => d.weekday === swap.weekday) : undefined;
  const alternatives = swap && swapDay ? alternativesFor(swap.id, profile, swapDay.exercises.map((e) => e.exerciseId)) : [];

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>
          <Txt variant="label">Plano semanal</Txt>
          <Txt variant="h1">{plan.split}</Txt>
        </View>
        <IconButton icon="options" onPress={() => router.push('/onboarding?edit=1')} />
      </View>

      <Card highlight={cycle.deload ? palette.warn : undefined} style={{ gap: 8 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Txt variant="label">Ciclo de treino</Txt>
          <Text style={{ color: cycle.deload ? palette.warn : t.accent, fontWeight: '900' }}>
            Semana {cycle.week} de {cycle.length}
          </Text>
        </View>
        <ProgressBar value={cycle.week / cycle.length} color={cycle.deload ? palette.warn : undefined} />
        <Txt variant="small">
          {cycle.deload
            ? 'Semana leve: cargas ~10% menores e uma série a menos. O corpo recupera e volta mais forte.'
            : `A cada ${cycle.length} semanas vem uma semana leve para recuperar.`}
        </Txt>
      </Card>

      {WEEKDAYS_LONG.map((name, wd) => {
        const day = plan.days.find((d) => d.weekday === wd);
        const isToday = wd === today;
        if (!day) {
          return (
            <View key={wd} style={styles.restRow}>
              <Text style={[styles.restDay, isToday && { color: t.text }]}>{name}</Text>
              <Text style={styles.restLabel}>Descanso</Text>
            </View>
          );
        }
        const expanded = open === wd;
        return (
          <Card key={wd} highlight={isToday ? t.accent : undefined} style={{ padding: 0, overflow: 'hidden' }}>
            <Pressable onPress={() => setOpen(expanded ? null : wd)} style={styles.dayHeader}>
              <View style={[styles.letter, { backgroundColor: isToday ? t.accent : palette.surface3 }]}>
                <Text style={{ color: isToday ? t.onAccent : palette.text, fontWeight: '900', fontSize: 18 }}>{day.letter}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Txt variant="small">
                  {name}
                  {isToday ? ' · hoje' : ''}
                </Txt>
                <Txt variant="h3">{day.title}</Txt>
                <Txt variant="small">
                  {day.focus} · {day.exercises.length} ex · ~{estimateMinutes(day)} min
                </Txt>
              </View>
              <Icon name={expanded ? 'chevron-up' : 'chevron-down'} size={20} color={palette.muted} />
            </Pressable>
            {expanded && (
              <View style={{ paddingHorizontal: 16, paddingBottom: 16, gap: 10 }}>
                {day.exercises.map((basePe, i) => {
                  const ex = getExercise(basePe.exerciseId);
                  if (!ex) return null;
                  const pe = cycle.deload ? deloadExercise(basePe) : basePe;
                  const sug = suggestNext(pe, ex, history, profile);
                  const kg = (cycle.deload ? deloadSuggestion(sug, ex) : sug).weight;
                  return (
                    <Pressable key={pe.exerciseId + i} onPress={() => router.push(`/exercise/${ex.id}`)} style={styles.exRow}>
                      <ExerciseThumb exercise={ex} size={48} />
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={styles.exName} numberOfLines={1}>
                          {ex.name}
                        </Text>
                        <Text style={styles.exMeta}>
                          {pe.sets} × {pe.repMin}–{pe.repMax}
                          {ex.timed ? 's' : ''} · descanso {restLabel(pe.restSec)}
                        </Text>
                        {kg != null && !ex.bodyweight ? <Text style={[styles.exMeta, { color: t.accent }]}>Carga: {kg} kg</Text> : null}
                        {basePe.originalId ? <Text style={styles.exMeta}>Trocado por você · mantido ao refazer o plano</Text> : null}
                        {basePe.added ? <Text style={styles.exMeta}>Adicionado por você</Text> : null}
                      </View>
                      {editing === wd ? (
                        <View style={{ flexDirection: 'row', gap: 4 }}>
                          <Pressable hitSlop={4} disabled={i === 0} onPress={() => moveExercise(wd, i, -1)} style={[styles.swapBtn, i === 0 && { opacity: 0.3 }]}>
                            <Icon name="arrow-up" size={16} color={palette.text} />
                          </Pressable>
                          <Pressable
                            hitSlop={4}
                            disabled={i === day.exercises.length - 1}
                            onPress={() => moveExercise(wd, i, 1)}
                            style={[styles.swapBtn, i === day.exercises.length - 1 && { opacity: 0.3 }]}
                          >
                            <Icon name="arrow-down" size={16} color={palette.text} />
                          </Pressable>
                          <Pressable hitSlop={4} onPress={() => removeExerciseFromDay(wd, i)} style={[styles.swapBtn, { backgroundColor: alpha(palette.danger, 0.15) }]}>
                            <Icon name="trash-outline" size={16} color={palette.danger} />
                          </Pressable>
                        </View>
                      ) : (
                        <Pressable hitSlop={8} onPress={() => setSwap({ weekday: wd, index: i, id: ex.id })} style={styles.swapBtn}>
                          <Icon name="swap-horizontal" size={18} color={palette.muted} />
                        </Pressable>
                      )}
                    </Pressable>
                  );
                })}
                {editing === wd ? (
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <View style={{ flex: 1 }}>
                      <Button label="Adicionar" icon="add" size="md" variant="secondary" onPress={() => setAdding(wd)} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Button label="Pronto" icon="checkmark" size="md" onPress={() => setEditing(null)} />
                    </View>
                  </View>
                ) : (
                  <>
                    <Button label="Iniciar este treino" icon="play" size="md" variant={isToday ? 'primary' : 'secondary'} onPress={() => router.push(`/workout/${wd}`)} />
                    <Pressable onPress={() => setEditing(wd)} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 4 }}>
                      <Icon name="create-outline" size={16} color={t.accent} />
                      <Text style={{ color: t.accent, fontWeight: '800' }}>Editar este dia</Text>
                    </Pressable>
                  </>
                )}
              </View>
            )}
          </Card>
        );
      })}

      <Txt variant="small" style={{ textAlign: 'center', marginTop: 4 }}>
        Toque em ⇄ para trocar um exercício, ou em “Editar este dia” para adicionar, remover e reordenar. Suas mudanças ficam guardadas mesmo se o plano for refeito.
      </Txt>
      <Button label="Treino avulso (fora do plano)" icon="add-circle" variant="secondary" onPress={() => router.push('/workout/free')} />

      {adding !== null && (
        <ExercisePicker
          visible
          profile={profile}
          exclude={plan.days.find((d) => d.weekday === adding)?.exercises.map((e) => e.exerciseId) ?? []}
          title={`Adicionar em ${WEEKDAYS_LONG[adding]}`}
          onPick={(id) => {
            addExerciseToDay(adding, id);
            setAdding(null);
          }}
          onClose={() => setAdding(null)}
        />
      )}

      <Modal visible={!!swap} transparent animationType="slide" onRequestClose={() => setSwap(null)}>
        <Pressable style={styles.backdrop} onPress={() => setSwap(null)} />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <Txt variant="h2">Trocar exercício</Txt>
          <Txt variant="small">Substituir “{swap ? getExercise(swap.id)?.name : ''}” por:</Txt>
          <ScrollView style={{ maxHeight: 420 }} contentContainerStyle={{ gap: 8, paddingVertical: 12 }}>
            {alternatives.length ? (
              alternatives.map((ex) => (
                <Pressable
                  key={ex.id}
                  onPress={() => {
                    if (swap) swapExercise(swap.weekday, swap.index, ex.id);
                    setSwap(null);
                  }}
                  style={styles.altRow}
                >
                  <ExerciseThumb exercise={ex} size={44} />
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={styles.exName}>{ex.name}</Text>
                    <View style={{ flexDirection: 'row', gap: 6 }}>
                      <Tag label={MUSCLE_LABEL[ex.muscle]} color={muscleColor[ex.muscle]} />
                      <Tag label={EQUIPMENT_LABEL[ex.equipment]} />
                    </View>
                  </View>
                  <Icon name="arrow-forward" size={18} color={t.accent} />
                </Pressable>
              ))
            ) : (
              <Txt variant="muted">Nenhuma alternativa disponível para seu local de treino.</Txt>
            )}
          </ScrollView>
          <Button label="Cancelar" variant="secondary" onPress={() => setSwap(null)} />
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  restRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10, borderRadius: radius.md, borderWidth: 1, borderStyle: 'dashed', borderColor: palette.border },
  restDay: { color: palette.muted, fontWeight: '700' },
  restLabel: { color: palette.faint, fontWeight: '600' },
  dayHeader: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 },
  letter: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  exRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 8, borderRadius: 14, backgroundColor: palette.surface2 },
  exName: { color: palette.text, fontSize: 15, fontWeight: '700' },
  exMeta: { color: palette.muted, fontSize: 12, fontWeight: '600' },
  swapBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.surface3 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' },
  sheet: { backgroundColor: palette.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, gap: 4, borderTopWidth: 1, borderColor: palette.border, width: '100%', maxWidth: 440, alignSelf: 'center' },
  handle: { width: 40, height: 5, borderRadius: 3, backgroundColor: palette.surface3, alignSelf: 'center', marginBottom: 12 },
  altRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 14, backgroundColor: alpha(palette.surface3, 0.6) },
});
