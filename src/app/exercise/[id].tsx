import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BarChart } from '../../components/Charts';
import { ExerciseMediaViewer } from '../../components/ExerciseVisuals';
import { Card, Icon, IconButton, Screen, SectionHeader, Tag, Txt } from '../../components/ui';
import { getExercise } from '../../data/exercises';
import { EQUIPMENT_LABEL, INJURIES, LEVEL_LABEL, MUSCLE_LABEL, labelOf } from '../../data/options';
import { ExerciseNote } from '../../components/NoteEditor';
import { PlateCalculator } from '../../components/PlateCalculator';
import { cycleInfo, deloadExercise, deloadSuggestion } from '../../lib/cycle';
import { formatDate } from '../../lib/dates';
import { schemeForSwap } from '../../lib/plan';
import { TREND_META, exerciseHistory, oneRepMax, suggestNext, topSet } from '../../lib/progression';
import { useStore, useTheme } from '../../store/AppStore';
import { alpha, muscleColor, palette } from '../../theme';

export default function ExerciseDetail() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { history, plan, profile } = useStore();
  const ex = getExercise(id ?? '');
  const [now] = useState(() => Date.now());
  const [plates, setPlates] = useState(false);

  if (!ex) {
    return (
      <Screen>
        <IconButton icon="chevron-back" onPress={() => router.back()} />
        <Txt variant="h2">Exercício não encontrado</Txt>
      </Screen>
    );
  }

  const c = muscleColor[ex.muscle];
  const sessions = exerciseHistory(history, ex.id);
  const inPlan = plan?.days.flatMap((d) => d.exercises).find((e) => e.exerciseId === ex.id);
  // fora do plano: usa a faixa que o gerador daria para esse perfil
  const deload = inPlan && plan && profile ? cycleInfo(plan, profile, now).deload : false;
  const basePlanEx = inPlan ?? (profile ? { exerciseId: ex.id, ...schemeForSwap(ex, profile) } : undefined);
  const planEx = basePlanEx && deload ? deloadExercise(basePlanEx) : basePlanEx;
  const rawSuggestion = planEx ? suggestNext(planEx, ex, history, profile) : null;
  const suggestion = rawSuggestion && deload ? deloadSuggestion(rawSuggestion, ex) : rawSuggestion;
  const best = sessions.reduce((b, s) => Math.max(b, topSet(s.log)?.weight ?? 0), 0);
  const best1rm = sessions.reduce((b, s) => {
    const top = topSet(s.log);
    return Math.max(b, top ? oneRepMax(top.weight, top.reps) : 0);
  }, 0);
  const risky = ex.avoidWith?.filter((i) => profile?.injuries.includes(i)) ?? [];

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <IconButton icon="chevron-back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/exercises'))} />
        <Tag label={ex.kind === 'composto' ? 'Multiarticular' : 'Isolado'} color={c} />
      </View>

      <ExerciseMediaViewer exercise={ex} />

      <View style={{ gap: 8 }}>
        <Txt variant="h1">{ex.name}</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          <Tag label={MUSCLE_LABEL[ex.muscle]} color={c} />
          {ex.secondary.map((m) => (
            <Tag key={m} label={MUSCLE_LABEL[m]} color={muscleColor[m]} />
          ))}
          <Tag label={EQUIPMENT_LABEL[ex.equipment]} />
          <Tag label={LEVEL_LABEL[ex.level]} color={palette.faint} />
        </View>
        <Txt variant="muted">{ex.description}</Txt>
      </View>

      {risky.length > 0 && (
        <Card highlight={palette.warn} style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
          <Icon name="warning" size={20} color={palette.warn} />
          <Txt variant="small" style={{ flex: 1, color: palette.warn }}>
            Atenção: você marcou dor em {risky.map((r) => labelOf(INJURIES, r).toLowerCase()).join(', ')}. Prefira uma alternativa ou consulte um profissional.
          </Txt>
        </Card>
      )}

      {suggestion && planEx && (
        <Card highlight={t.accent} style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Txt variant="label">Próxima sessão</Txt>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Icon name={TREND_META[suggestion.trend].icon} size={16} color={t.accent} />
              <Text style={{ color: t.accent, fontWeight: '800', fontSize: 13 }}>{TREND_META[suggestion.trend].label}</Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
            <Txt variant="display">{suggestion.weight != null && !ex.bodyweight ? `${suggestion.weight} kg` : `${planEx.sets} séries`}</Txt>
            <Txt variant="muted">
              × {suggestion.reps}
              {ex.timed ? 's' : ' reps'}
            </Txt>
          </View>
          {suggestion.unitHint ? <Txt variant="small">Peso {suggestion.unitHint}</Txt> : null}
          <Txt variant="small">{suggestion.note}</Txt>
          <Txt variant="small">
            {inPlan ? 'Meta do plano' : 'Faixa recomendada'}: {planEx.sets} × {planEx.repMin}–{planEx.repMax}
          </Txt>
          {ex.equipment === 'barra' && (
            <Pressable onPress={() => setPlates(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Icon name="calculator" size={16} color={t.accent} />
              <Text style={{ color: t.accent, fontWeight: '800' }}>Quais anilhas colocar?</Text>
            </Pressable>
          )}
        </Card>
      )}

      <Card style={{ gap: 6 }}>
        <Txt variant="label">Minhas anotações</Txt>
        <ExerciseNote exerciseId={ex.id} name={ex.name} />
      </Card>

      <SectionHeader title="Como executar" />
      <Card style={{ gap: 14 }}>
        {ex.steps.map((s, i) => (
          <View key={i} style={{ flexDirection: 'row', gap: 12 }}>
            <View style={[styles.stepNum, { backgroundColor: alpha(t.accent, 0.15) }]}>
              <Text style={{ color: t.accent, fontWeight: '900' }}>{i + 1}</Text>
            </View>
            <Txt variant="body" style={{ flex: 1 }}>
              {s}
            </Txt>
          </View>
        ))}
      </Card>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Card style={{ flex: 1, gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icon name="bulb" size={16} color={palette.success} />
            <Txt variant="label">Dicas</Txt>
          </View>
          {ex.tips.map((s, i) => (
            <Txt key={i} variant="small" style={{ color: palette.text }}>
              • {s}
            </Txt>
          ))}
        </Card>
        <Card style={{ flex: 1, gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icon name="close-circle" size={16} color={palette.danger} />
            <Txt variant="label">Evite</Txt>
          </View>
          {ex.mistakes.map((s, i) => (
            <Txt key={i} variant="small" style={{ color: palette.text }}>
              • {s}
            </Txt>
          ))}
        </Card>
      </View>

      <SectionHeader title="Seu histórico" />
      {sessions.length ? (
        <Card style={{ gap: 14 }}>
          {!ex.bodyweight && (
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Txt variant="small">Recorde</Txt>
                <Txt variant="h2" color={t.accent}>
                  {best} kg
                </Txt>
              </View>
              <View style={{ flex: 1 }}>
                <Txt variant="small">1RM estimado</Txt>
                <Txt variant="h2">{best1rm} kg</Txt>
              </View>
              <View style={{ flex: 1 }}>
                <Txt variant="small">Sessões</Txt>
                <Txt variant="h2">{sessions.length}</Txt>
              </View>
            </View>
          )}
          <BarChart
            data={sessions
              .slice(0, 8)
              .reverse()
              .map((s) => {
                const top = topSet(s.log);
                return { label: formatDate(s.date), value: ex.bodyweight ? top?.reps ?? 0 : top?.weight ?? 0 };
              })}
            unit={ex.bodyweight ? '' : ''}
          />
          {sessions.slice(0, 4).map((s) => (
            <View key={s.date} style={styles.histRow}>
              <Text style={styles.histDate}>{formatDate(s.date)}</Text>
              <Text style={styles.histSets} numberOfLines={1}>
                {s.log.sets
                  .filter((x) => x.done)
                  .map((x) => (ex.bodyweight ? `${x.reps}` : `${x.weight}×${x.reps}`))
                  .join('  ·  ')}
              </Text>
            </View>
          ))}
        </Card>
      ) : (
        <Card style={{ alignItems: 'center', gap: 6, paddingVertical: 24 }}>
          <Icon name="time" size={26} color={palette.faint} />
          <Txt variant="small">Você ainda não registrou este exercício.</Txt>
        </Card>
      )}
      {plates && <PlateCalculator visible initial={suggestion?.weight ?? 20} onClose={() => setPlates(false)} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  stepNum: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  histRow: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  histDate: { color: palette.muted, fontSize: 12, fontWeight: '700', width: 56 },
  histSets: { color: palette.text, fontSize: 13, fontWeight: '600', flex: 1 },
});
