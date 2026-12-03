import * as Haptics from 'expo-haptics';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ExerciseThumb } from '../../components/ExerciseVisuals';
import { CheckInCard, verdictFor, type CheckInVerdict } from '../../components/CheckInCard';
import { ExercisePicker } from '../../components/ExercisePicker';
import { ExerciseNote } from '../../components/NoteEditor';
import { PlateCalculator } from '../../components/PlateCalculator';
import { Button, Card, Icon, IconButton, ProgressBar, Screen, Txt } from '../../components/ui';
import { getExercise } from '../../data/exercises';
import { cycleInfo, deloadExercise, deloadSuggestion } from '../../lib/cycle';
import { newlyUnlocked } from '../../lib/achievements';
import { dayKey, formatDuration, weekdayIndex } from '../../lib/dates';
import { adjustForEffort, roundLoad } from '../../lib/loads';
import { cancelScheduled, scheduleRestEnd } from '../../lib/notify';
import { schemeForSwap } from '../../lib/plan';
import { TREND_META, exerciseHistory, suggestNext, topSet, volume, type Suggestion } from '../../lib/progression';
import { useStore, useTheme } from '../../store/AppStore';
import { alpha, palette, radius } from '../../theme';
import type { Effort, ExerciseLog, Muscle, PlanExercise, Profile, SetLog, WorkoutLog } from '../../types';

const EFFORTS: { id: Effort; emoji: string; label: string }[] = [
  { id: 'facil', emoji: '😌', label: 'Fácil' },
  { id: 'ok', emoji: '🙂', label: 'No ponto' },
  { id: 'dificil', emoji: '🥵', label: 'Difícil' },
];

function useNow(active = true) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const i = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(i);
  }, [active]);
  return now;
}

function SmallInput({ value, onChange, done, suffix }: { value: number; onChange: (v: number) => void; done: boolean; suffix?: string }) {
  const [text, setText] = useState(String(value));
  return (
    <View style={[styles.smallInputWrap, done && { backgroundColor: 'transparent' }]}>
      <TextInput
        value={text}
        onChangeText={setText}
        onBlur={() => {
          const n = parseFloat(text.replace(',', '.'));
          onChange(Number.isNaN(n) ? 0 : n);
        }}
        keyboardType="decimal-pad"
        selectTextOnFocus
        style={styles.smallInput}
      />
      {suffix ? <Text style={styles.suffix}>{suffix}</Text> : null}
    </View>
  );
}

interface Item {
  pe: PlanExercise;
  sug: Suggestion;
}

/** Monta um exercício da sessão: meta, sugestão de carga e (se for dia leve) a versão reduzida. */
function buildItem(base: PlanExercise, history: WorkoutLog[], profile: Profile | undefined, light: string | null): Item {
  const ex = getExercise(base.exerciseId)!;
  const pe = light ? deloadExercise(base) : base;
  const sug = suggestNext(pe, ex, history, profile);
  return { pe, sug: light ? deloadSuggestion(sug, ex, light) : sug };
}

function logFor({ pe, sug }: Item): ExerciseLog {
  const lastW = sug.last ? topSet(sug.last)?.weight ?? 0 : 0;
  return {
    exerciseId: pe.exerciseId,
    sets: Array.from({ length: pe.sets }, () => ({ weight: sug.weight ?? lastW, reps: sug.reps ?? pe.repMax, done: false })),
  };
}

/** Espera os dados salvos carregarem: a sessão monta as séries uma única vez, no início. */
export default function WorkoutScreen() {
  const { hydrated } = useStore();
  if (!hydrated) return <View style={{ flex: 1, backgroundColor: palette.bg }} />;
  return <WorkoutSession />;
}

function WorkoutSession() {
  const t = useTheme();
  const { day } = useLocalSearchParams<{ day: string }>();
  const { plan, history, profile, cardio, measures, photos, checkins, completeWorkout, addCheckIn } = useStore();
  const isFree = day === 'free';
  const planDay = isFree
    ? { weekday: weekdayIndex(), letter: '+', title: 'Treino avulso', focus: '', exercises: [] as PlanExercise[] }
    : plan?.days.find((d) => d.weekday === Number(day));
  const [startedAt] = useState(() => Date.now());
  const deload = !isFree && plan && profile ? cycleInfo(plan, profile, startedAt).deload : false;

  // exercícios da sessão (podem ser adicionados durante o treino); semana leve já vem reduzida
  const [initial] = useState(() => {
    const items = (planDay?.exercises ?? []).map((pe) => buildItem(pe, history, profile, deload ? 'Semana leve' : null));
    return { items, logs: items.map(logFor) };
  });
  const [items, setItems] = useState<Item[]>(initial.items);
  const [logs, setLogs] = useState<ExerciseLog[]>(initial.logs);
  const planExs = items.map((i) => i.pe);
  const suggestions = items.map((i) => i.sug);

  // check-in do dia
  const today = dayKey();
  const [checkDone, setCheckDone] = useState(() => checkins.some((c) => c.day === today));
  const [verdict, setVerdict] = useState<CheckInVerdict | null>(null);
  const [light, setLight] = useState(false);
  const [picker, setPicker] = useState(false);

  const [restUntil, setRestUntil] = useState<number | null>(null);
  const restNotif = useRef<string | null>(null);
  const [effortNotes, setEffortNotes] = useState<Record<string, string>>({});
  const [plateCalc, setPlateCalc] = useState<{ weight: number; key: number } | null>(null);
  const [confirmExit, setConfirmExit] = useState(false);
  const [summary, setSummary] = useState(false);
  const now = useNow(!summary);

  const restLeft = restUntil ? Math.max(0, Math.ceil((restUntil - now) / 1000)) : 0;
  const resting = restUntil !== null && restLeft > 0;

  // tela ligada durante o treino
  useEffect(() => {
    activateKeepAwakeAsync('treino').catch(() => {});
    return () => {
      deactivateKeepAwake('treino').catch(() => {});
      cancelScheduled(restNotif.current);
    };
  }, []);

  // vibra quando o descanso acaba (com o app aberto)
  useEffect(() => {
    if (restUntil === null) return;
    const ms = restUntil - Date.now();
    if (ms <= 0) return;
    const id = setTimeout(() => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }, ms);
    return () => clearTimeout(id);
  }, [restUntil]);

  if (!planDay || !profile) {
    return (
      <Screen>
        <IconButton icon="close" onPress={() => router.back()} />
        <Txt variant="h2">Treino não encontrado</Txt>
      </Screen>
    );
  }

  const totalSets = logs.reduce((a, l) => a + l.sets.length, 0);
  const doneSets = logs.reduce((a, l) => a + l.sets.filter((s) => s.done).length, 0);
  const elapsed = Math.floor((now - startedAt) / 1000);
  const sessionVolume = logs.reduce((a, l) => a + volume(l), 0);

  /** Atualiza uma série e replica o valor nas séries seguintes ainda não feitas que tinham o mesmo valor. */
  const updateSet = (ei: number, si: number, patch: Partial<SetLog>) =>
    setLogs((ls) =>
      ls.map((l, i) => {
        if (i !== ei) return l;
        const before = l.sets[si];
        return {
          ...l,
          sets: l.sets.map((s, j) => {
            if (j === si) return { ...s, ...patch };
            if (j < si || s.done) return s;
            const next = { ...s };
            if (patch.weight !== undefined && s.weight === before.weight) next.weight = patch.weight;
            if (patch.reps !== undefined && s.reps === before.reps) next.reps = patch.reps;
            return next;
          }),
        };
      }),
    );

  /** Inicia (ou reinicia) o descanso e agenda o aviso para quando o app estiver em segundo plano. */
  const startRest = (until: number | null) => {
    cancelScheduled(restNotif.current);
    restNotif.current = null;
    setRestUntil(until);
    if (until) scheduleRestEnd((until - Date.now()) / 1000).then((id) => (restNotif.current = id));
  };

  const toggleDone = (ei: number, si: number) => {
    const wasDone = logs[ei].sets[si].done;
    updateSet(ei, si, { done: !wasDone, ...(wasDone ? { effort: undefined } : null) });
    if (!wasDone) {
      const rest = planExs[ei]?.restSec ?? profile.restSeconds;
      startRest(Date.now() + rest * 1000);
    }
  };

  /** Registra o esforço da série e ajusta as séries seguintes ainda não feitas. */
  const setEffort = (ei: number, si: number, effort: Effort) => {
    const ex = getExercise(planExs[ei].exerciseId);
    if (!ex) return;
    const cur = logs[ei].sets[si];
    const remaining = logs[ei].sets.some((s, j) => j > si && !s.done);
    const bw = ex.bodyweight || ex.increment === 0;
    const repDelta = ex.timed ? 10 : 2;
    const newWeight = !bw && effort !== 'ok' ? adjustForEffort(ex, cur.weight, effort, suggestions[ei]?.trend === 'new') : cur.weight;
    setLogs((ls) =>
      ls.map((l, i) =>
        i !== ei
          ? l
          : {
              ...l,
              sets: l.sets.map((s, j) => {
                if (j === si) return { ...s, effort };
                if (j < si || s.done || effort === 'ok') return s;
                if (bw) return { ...s, reps: Math.max(1, s.reps + (effort === 'facil' ? repDelta : -repDelta)) };
                return { ...s, weight: newWeight };
              }),
            },
      ),
    );
    const unit = ex.timed ? 's' : ' reps';
    const note =
      effort === 'ok'
        ? ''
        : !remaining
          ? 'Anotado: a próxima sessão já leva isso em conta.'
          : bw
            ? `Próximas séries: ${effort === 'facil' ? '+' : '−'}${repDelta}${unit}.`
            : `Próximas séries ajustadas para ${newWeight} kg.`;
    setEffortNotes((n) => ({ ...n, [ex.id]: note }));
  };

  const addSet = (ei: number) =>
    setLogs((ls) => ls.map((l, i) => (i !== ei ? l : { ...l, sets: [...l.sets, { ...(l.sets[l.sets.length - 1] ?? { weight: 0, reps: 10 }), done: false }] })));
  const removeSet = (ei: number) => setLogs((ls) => ls.map((l, i) => (i !== ei || l.sets.length <= 1 ? l : { ...l, sets: l.sets.slice(0, -1) })));

  const prs = logs
    .map((l) => {
      const top = topSet(l)?.weight ?? 0;
      const prevBest = exerciseHistory(history, l.exerciseId).reduce((b, s) => Math.max(b, topSet(s.log)?.weight ?? 0), 0);
      return top > prevBest && prevBest > 0 ? { id: l.exerciseId, weight: top, prev: prevBest } : null;
    })
    .filter(Boolean) as { id: string; weight: number; prev: number }[];

  const workoutLog = (): WorkoutLog => ({
    id: `${startedAt}`,
    date: new Date(startedAt).toISOString(),
    weekday: weekdayIndex(),
    title: `${planDay.letter} · ${planDay.title}`,
    durationSec: elapsed,
    exercises: logs.filter((l) => l.sets.some((s) => s.done)),
    ...(deload || light ? { deload: true } : null),
  });

  const ctx = { history, cardio, measures, photos, planDays: plan?.days.length ?? 0 };
  const unlocked = summary && doneSets ? newlyUnlocked(ctx, { ...ctx, history: [workoutLog(), ...history] }) : [];

  /** Músculos trabalhados, para montar o alongamento. */
  const trainedMuscles = (): Muscle[] => {
    const set = new Set<Muscle>();
    logs.forEach((l) => {
      if (!l.sets.some((s) => s.done)) return;
      const ex = getExercise(l.exerciseId);
      if (ex && ex.muscle !== 'cardio') [ex.muscle, ...ex.secondary].forEach((m) => set.add(m));
    });
    return [...set];
  };

  const finish = (stretch = false) => {
    const muscles = trainedMuscles();
    completeWorkout(workoutLog());
    if (stretch) router.replace(`/stretch?m=${muscles.join(',')}`);
    else router.replace('/(tabs)');
  };

  const addExercise = (id: string) => {
    const ex = getExercise(id);
    if (!ex) return;
    const item = buildItem({ exerciseId: id, ...schemeForSwap(ex, profile) }, history, profile, deload ? 'Semana leve' : light ? 'Dia leve' : null);
    setItems((it) => [...it, item]);
    setLogs((ls) => [...ls, logFor(item)]);
    setPicker(false);
  };

  const removeExercise = (ei: number) => {
    setItems((it) => it.filter((_, i) => i !== ei));
    setLogs((ls) => ls.filter((_, i) => i !== ei));
  };

  /** Dia ruim: uma série a menos e ~10% menos carga no que ainda não foi feito. */
  const applyLight = () => {
    setLight(true);
    setVerdict(null);
    setItems((it) =>
      it.map(({ pe, sug }) => {
        const ex = getExercise(pe.exerciseId)!;
        return { pe: deloadExercise(pe), sug: deloadSuggestion(sug, ex, 'Dia leve') };
      }),
    );
    setLogs((ls) =>
      ls.map((l) => {
        const ex = getExercise(l.exerciseId)!;
        const pending = l.sets.filter((s) => !s.done);
        const keep = pending.length > 1 ? l.sets.slice(0, -1) : l.sets;
        return {
          ...l,
          sets: keep.map((s) => (s.done || ex.bodyweight || !s.weight ? s : { ...s, weight: roundLoad(ex, s.weight * 0.9) })),
        };
      }),
    );
  };

  const answerCheckIn = (c: { sleep: number; soreness: number; energy: number }) => {
    addCheckIn({ day: today, ...c });
    setCheckDone(true);
    setVerdict(verdictFor(c));
  };

  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: t.bg }}>
      {/* topo */}
      <View style={styles.top}>
        <IconButton icon="close" onPress={() => setConfirmExit(true)} />
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text style={styles.topTitle} numberOfLines={1}>
            {planDay.letter} · {planDay.title}
          </Text>
          <Text style={[styles.timer, { color: t.accent }]}>{formatDuration(elapsed)}</Text>
        </View>
        <Pressable onPress={() => setSummary(true)} style={[styles.finishBtn, { backgroundColor: t.accent }]}>
          <Text style={{ color: t.onAccent, fontWeight: '900' }}>Finalizar</Text>
        </Pressable>
      </View>
      <View style={{ paddingHorizontal: 20, gap: 6, paddingBottom: 8 }}>
        <ProgressBar value={totalSets ? doneSets / totalSets : 0} />
        <Text style={styles.progressText}>
          {doneSets}/{totalSets} séries · {Math.round(sessionVolume)} kg de volume
        </Text>
      </View>

      <Screen edges={[]} contentStyle={{ paddingTop: 8, paddingBottom: resting ? 120 : 48 }}>
        {deload && (
          <Card highlight={palette.warn} style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
            <Icon name="leaf" size={20} color={palette.warn} />
            <Txt variant="small" style={{ flex: 1, color: palette.text }}>
              <Text style={{ fontWeight: '900', color: palette.warn }}>Semana leve. </Text>
              Cargas ~10% menores e uma série a menos para o corpo recuperar. Na semana que vem o ciclo recomeça.
            </Txt>
          </Card>
        )}
        {!checkDone && <CheckInCard onDone={answerCheckIn} onSkip={() => setCheckDone(true)} />}
        {verdict === 'light' && !deload && !light && (
          <Card highlight={palette.warn} style={{ gap: 10 }}>
            <Txt variant="h3">Seu corpo pede um dia mais leve</Txt>
            <Txt variant="small">Sugestão: uma série a menos e ~10% menos carga hoje. Treinar leve é melhor que não treinar.</Txt>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <Button label="Treino leve" size="md" icon="leaf" onPress={applyLight} />
              </View>
              <View style={{ flex: 1 }}>
                <Button label="Treinar normal" size="md" variant="secondary" onPress={() => setVerdict(null)} />
              </View>
            </View>
          </Card>
        )}
        {verdict === 'great' && (
          <Card highlight={palette.success} style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
            <Text style={{ fontSize: 22 }}>🚀</Text>
            <Txt variant="small" style={{ flex: 1, color: palette.text }}>
              Dia bom! Se as séries saírem fáceis, marque “Fácil” para o app subir a carga.
            </Txt>
            <Pressable onPress={() => setVerdict(null)} hitSlop={8}>
              <Icon name="close" size={18} color={palette.muted} />
            </Pressable>
          </Card>
        )}
        {verdict === 'normal' && (
          <Card style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
            <Text style={{ fontSize: 22 }}>👍</Text>
            <Txt variant="small" style={{ flex: 1, color: palette.text }}>
              Tudo certo para o treino de hoje. Bom treino!
            </Txt>
            <Pressable onPress={() => setVerdict(null)} hitSlop={8}>
              <Icon name="close" size={18} color={palette.muted} />
            </Pressable>
          </Card>
        )}
        {light && (
          <Card highlight={palette.warn} style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
            <Icon name="leaf" size={20} color={palette.warn} />
            <Txt variant="small" style={{ flex: 1, color: palette.text }}>
              <Text style={{ fontWeight: '900', color: palette.warn }}>Dia leve. </Text>
              Uma série a menos e cargas ~10% menores. Este treino não conta para a progressão de carga.
            </Txt>
          </Card>
        )}
        {isFree && !items.length && (
          <Card style={{ alignItems: 'center', gap: 8, paddingVertical: 24 }}>
            <Text style={{ fontSize: 30 }}>🏋️</Text>
            <Txt variant="h3">Treino avulso</Txt>
            <Txt variant="small" style={{ textAlign: 'center' }}>
              Monte o treino do seu jeito: adicione os exercícios que quiser fazer agora.
            </Txt>
          </Card>
        )}
        {planExs.map((pe, ei) => {
          const ex = getExercise(pe.exerciseId);
          const log = logs[ei];
          if (!ex || !log) return null;
          const sug = suggestions[ei];
          const prev = sug?.last?.sets.filter((s) => s.done) ?? [];
          const allDone = log.sets.every((s) => s.done);
          const unit = ex.timed ? 's' : '';
          const lastDone = log.sets.reduce((acc, s, j) => (s.done ? j : acc), -1);
          return (
            <Card key={pe.exerciseId} highlight={allDone ? palette.success : undefined} style={{ gap: 12 }}>
              <Pressable onPress={() => router.push(`/exercise/${ex.id}`)} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                <ExerciseThumb exercise={ex} size={48} />
                <View style={{ flex: 1 }}>
                  <Txt variant="h3" numberOfLines={1}>
                    {ex.name}
                  </Txt>
                  <Txt variant="small">
                    Meta {pe.sets} × {pe.repMin}–{pe.repMax}
                    {unit} · ver execução
                  </Txt>
                </View>
                {allDone ? (
                  <Icon name="checkmark-circle" size={24} color={palette.success} />
                ) : log.sets.some((s) => s.done) ? (
                  <Icon name="information-circle-outline" size={22} color={palette.muted} />
                ) : (
                  <Pressable onPress={() => removeExercise(ei)} hitSlop={8}>
                    <Icon name="trash-outline" size={20} color={palette.faint} />
                  </Pressable>
                )}
              </Pressable>
              <ExerciseNote exerciseId={ex.id} name={ex.name} compact />

              {sug && (
                <View style={[styles.sugg, { backgroundColor: alpha(sug.trend === 'down' ? palette.warn : t.accent, 0.1) }]}>
                  <Icon name={TREND_META[sug.trend].icon} size={16} color={sug.trend === 'down' ? palette.warn : t.accent} />
                  <Text style={[styles.suggText, { color: sug.trend === 'down' ? palette.warn : t.accent }]}>{sug.note}</Text>
                </View>
              )}

              <View style={styles.tableHead}>
                <Text style={[styles.th, { width: 30 }]}>#</Text>
                <Text style={[styles.th, { flex: 1 }]}>Anterior</Text>
                {!ex.bodyweight && <Text style={[styles.th, { width: 76, textAlign: 'center' }]}>kg</Text>}
                <Text style={[styles.th, { width: 64, textAlign: 'center' }]}>{unit ? 'seg' : 'reps'}</Text>
                <View style={{ width: 40 }} />
              </View>
              {log.sets.map((s, si) => (
                <View key={si} style={{ gap: 6 }}>
                <View style={[styles.setRow, s.done && { backgroundColor: alpha(palette.success, 0.1) }]}>
                  <Text style={[styles.setNum, { width: 30 }]}>{s.effort ? EFFORTS.find((e) => e.id === s.effort)?.emoji : si + 1}</Text>
                  <Text style={[styles.prev, { flex: 1 }]}>{prev[si] ? (ex.bodyweight ? `${prev[si].reps}${unit}` : `${prev[si].weight}×${prev[si].reps}`) : '—'}</Text>
                  {!ex.bodyweight && (
                    <View style={{ width: 76 }}>
                      <SmallInput key={`w${s.weight}`} value={s.weight} onChange={(v) => updateSet(ei, si, { weight: v })} done={s.done} />
                    </View>
                  )}
                  <View style={{ width: 64 }}>
                    <SmallInput key={`r${s.reps}`} value={s.reps} onChange={(v) => updateSet(ei, si, { reps: Math.round(v) })} done={s.done} />
                  </View>
                  <Pressable onPress={() => toggleDone(ei, si)} style={[styles.check, s.done ? { backgroundColor: palette.success } : { borderWidth: 1.5, borderColor: palette.faint }]}>
                    <Icon name="checkmark" size={18} color={s.done ? palette.onAccent : palette.faint} />
                  </Pressable>
                </View>
                {s.done && !s.effort && si === lastDone ? (
                  <View style={styles.effortRow}>
                    <Text style={styles.effortQ}>Como foi?</Text>
                    {EFFORTS.map((e) => (
                      <Pressable key={e.id} onPress={() => setEffort(ei, si, e.id)} style={styles.effortBtn}>
                        <Text style={styles.effortText}>
                          {e.emoji} {e.label}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                ) : null}
                </View>
              ))}
              {effortNotes[ex.id] ? <Text style={[styles.suggText, { color: t.accent, paddingHorizontal: 6 }]}>{effortNotes[ex.id]}</Text> : null}
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Pressable onPress={() => addSet(ei)} style={styles.setBtn}>
                  <Icon name="add" size={16} color={palette.text} />
                  <Text style={styles.setBtnText}>Série</Text>
                </Pressable>
                <Pressable onPress={() => removeSet(ei)} style={styles.setBtn}>
                  <Icon name="remove" size={16} color={palette.text} />
                  <Text style={styles.setBtnText}>Série</Text>
                </Pressable>
                {ex.equipment === 'barra' && (
                  <Pressable
                    onPress={() => setPlateCalc({ weight: (log.sets.find((x) => !x.done) ?? log.sets[log.sets.length - 1]).weight, key: Date.now() })}
                    style={[styles.setBtn, { marginLeft: 'auto' }]}
                  >
                    <Icon name="calculator" size={16} color={t.accent} />
                    <Text style={styles.setBtnText}>Anilhas</Text>
                  </Pressable>
                )}
              </View>
            </Card>
          );
        })}
        <Button label="Adicionar exercício" icon="add" variant="secondary" onPress={() => setPicker(true)} />
        <Button label="Finalizar treino" icon="flag" onPress={() => setSummary(true)} />
      </Screen>

      <ExercisePicker visible={picker} profile={profile} exclude={planExs.map((p) => p.exerciseId)} onPick={addExercise} onClose={() => setPicker(false)} />

      {/* barra de descanso */}
      {resting ? (
        <View style={[styles.restBar, { borderColor: t.accent }]}>
          <View style={{ flex: 1 }}>
            <Text style={styles.restLabel}>Descanso</Text>
            <Text style={[styles.restTime, { color: t.accent }]}>{formatDuration(restLeft)}</Text>
          </View>
          <Pressable onPress={() => startRest(Math.max(restUntil ?? 0, Date.now()) + 15000)} style={styles.restBtn}>
            <Text style={styles.restBtnText}>+15s</Text>
          </Pressable>
          <Pressable onPress={() => startRest(null)} style={[styles.restBtn, { backgroundColor: t.accent }]}>
            <Text style={[styles.restBtnText, { color: t.onAccent }]}>Pular</Text>
          </Pressable>
        </View>
      ) : null}

      {plateCalc && <PlateCalculator key={plateCalc.key} visible initial={plateCalc.weight} onClose={() => setPlateCalc(null)} />}

      {/* sair */}
      <Modal visible={confirmExit} transparent animationType="fade" onRequestClose={() => setConfirmExit(false)}>
        <View style={styles.modalBg}>
          <View style={styles.dialog}>
            <Txt variant="h2">Sair do treino?</Txt>
            <Txt variant="muted">O progresso desta sessão será descartado.</Txt>
            <Button label="Continuar treinando" onPress={() => setConfirmExit(false)} />
            <Button
              label="Descartar e sair"
              variant="danger"
              onPress={() => {
                setConfirmExit(false);
                if (router.canGoBack()) router.back();
                else router.replace('/(tabs)');
              }}
            />
          </View>
        </View>
      </Modal>

      {/* resumo */}
      <Modal visible={summary} transparent animationType="slide" onRequestClose={() => setSummary(false)}>
        <View style={styles.modalBg}>
          <View style={styles.dialog}>
            <View style={[styles.trophy, { backgroundColor: alpha(t.accent, 0.15) }]}>
              <Icon name="trophy" size={34} color={t.accent} />
            </View>
            <Txt variant="h1" style={{ textAlign: 'center' }}>
              {doneSets ? 'Mandou bem!' : 'Nenhuma série marcada'}
            </Txt>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {[
                ['Tempo', formatDuration(elapsed)],
                ['Séries', `${doneSets}/${totalSets}`],
                ['Volume', `${Math.round(sessionVolume)}kg`],
              ].map(([l, v]) => (
                <View key={l} style={styles.sumStat}>
                  <Text style={styles.sumValue}>{v}</Text>
                  <Text style={styles.sumLabel}>{l}</Text>
                </View>
              ))}
            </View>
            {prs.length > 0 && (
              <View style={{ gap: 6 }}>
                <Txt variant="label">Novos recordes 🔥</Txt>
                {prs.map((p) => (
                  <View key={p.id} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Txt variant="body">{getExercise(p.id)?.name}</Txt>
                    <Text style={{ color: t.accent, fontWeight: '900' }}>
                      {p.weight} kg <Text style={{ color: palette.success, fontSize: 12 }}>(+{Math.round((p.weight - p.prev) * 10) / 10})</Text>
                    </Text>
                  </View>
                ))}
              </View>
            )}
            {unlocked.length > 0 && (
              <View style={{ gap: 6 }}>
                <Txt variant="label">Conquista desbloqueada 🏆</Txt>
                {unlocked.map((a) => (
                  <View key={a.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <Text style={{ fontSize: 22 }}>{a.emoji}</Text>
                    <View style={{ flex: 1 }}>
                      <Txt variant="body" style={{ fontWeight: '800' }}>
                        {a.title}
                      </Txt>
                      <Txt variant="small">{a.desc}</Txt>
                    </View>
                  </View>
                ))}
              </View>
            )}
            {doneSets ? (
              <>
                <Button label="Salvar e alongar (5 min)" icon="body" onPress={() => finish(true)} />
                <Button label="Só salvar" icon="checkmark" variant="secondary" onPress={() => finish(false)} />
              </>
            ) : (
              <Txt variant="small" style={{ textAlign: 'center' }}>
                Marque as séries concluídas (✓) para salvar o treino.
              </Txt>
            )}
            <Button label="Voltar ao treino" variant="secondary" onPress={() => setSummary(false)} />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 8 },
  topTitle: { color: palette.muted, fontSize: 13, fontWeight: '700' },
  timer: { fontSize: 22, fontWeight: '900', fontVariant: ['tabular-nums'] },
  finishBtn: { height: 40, paddingHorizontal: 14, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  progressText: { color: palette.muted, fontSize: 12, fontWeight: '600', textAlign: 'center' },
  sugg: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: 12 },
  suggText: { flex: 1, fontSize: 13, fontWeight: '700' },
  tableHead: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 6 },
  th: { color: palette.faint, fontSize: 11, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.8 },
  setRow: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 6, borderRadius: 12 },
  setNum: { color: palette.muted, fontWeight: '900', textAlign: 'center' },
  prev: { color: palette.faint, fontSize: 13, fontWeight: '600' },
  smallInputWrap: { height: 40, borderRadius: 10, backgroundColor: palette.surface2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  smallInput: { color: palette.text, fontSize: 17, fontWeight: '800', textAlign: 'center', width: '100%', height: '100%', padding: 0, ...(Platform.OS === 'web' ? { outlineStyle: 'none' as never } : null) },
  suffix: { color: palette.muted, fontSize: 12 },
  check: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  setBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, height: 34, borderRadius: 10, backgroundColor: palette.surface2 },
  setBtnText: { color: palette.text, fontWeight: '700', fontSize: 13 },
  effortRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 6, flexWrap: 'wrap' },
  effortQ: { color: palette.muted, fontSize: 12, fontWeight: '800', marginRight: 2 },
  effortBtn: { paddingHorizontal: 10, height: 30, borderRadius: 15, backgroundColor: palette.surface3, justifyContent: 'center' },
  effortText: { color: palette.text, fontSize: 12, fontWeight: '700' },
  restBar: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: radius.lg,
    backgroundColor: palette.surface2,
    borderWidth: 1.5,
  },
  restLabel: { color: palette.muted, fontSize: 12, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1 },
  restTime: { fontSize: 30, fontWeight: '900', fontVariant: ['tabular-nums'] },
  restBtn: { height: 44, paddingHorizontal: 16, borderRadius: 14, backgroundColor: palette.surface3, alignItems: 'center', justifyContent: 'center' },
  restBtnText: { color: palette.text, fontWeight: '900' },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', padding: 20 },
  dialog: { backgroundColor: palette.surface, borderRadius: 28, padding: 22, gap: 14, borderWidth: 1, borderColor: palette.border, width: '100%', maxWidth: 400, alignSelf: 'center' },
  trophy: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', alignSelf: 'center' },
  sumStat: { flex: 1, backgroundColor: palette.surface2, borderRadius: 14, padding: 12, alignItems: 'center', gap: 2 },
  sumValue: { color: palette.text, fontSize: 18, fontWeight: '900' },
  sumLabel: { color: palette.muted, fontSize: 12 },
});
