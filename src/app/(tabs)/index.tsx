import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '../../components/Avatar';
import { ExerciseThumb } from '../../components/ExerciseVisuals';
import { IntakeCard } from '../../components/IntakeCard';
import { Button, Card, Icon, ProgressBar, Screen, SectionHeader, Stat, Tag, Txt } from '../../components/ui';
import { getExercise } from '../../data/exercises';
import { LEVEL_LABEL, WEEKDAYS_LONG, WEEKDAYS_SHORT } from '../../data/options';
import { achievementStates } from '../../lib/achievements';
import { cycleInfo, levelUpSuggestion } from '../../lib/cycle';
import { formatDate, greeting, startOfWeek, weekdayIndex } from '../../lib/dates';
import { dailyTargets } from '../../lib/nutrition';
import { estimateMinutes } from '../../lib/plan';
import { exerciseHistory, topSet, volume } from '../../lib/progression';
import { useStore, useTheme } from '../../store/AppStore';
import { alpha, palette } from '../../theme';

export default function Today() {
  const t = useTheme();
  const { profile, plan, history, cardio, measures, photos, saveProfile, updateProfile } = useStore();
  const today = weekdayIndex();

  const weekStart = startOfWeek();
  const thisWeek = history.filter((w) => new Date(w.date) >= weekStart);
  const doneDays = new Set(thisWeek.map((w) => weekdayIndex(new Date(w.date))));
  const doneToday = doneDays.has(today);

  const todayPlan = plan?.days.find((d) => d.weekday === today);
  const nextPlan = (() => {
    if (!plan) return undefined;
    for (let i = 1; i <= 7; i++) {
      const wd = (today + i) % 7;
      const d = plan.days.find((x) => x.weekday === wd);
      if (d) return { day: d, inDays: i };
    }
  })();

  const featured = todayPlan && !doneToday ? todayPlan : nextPlan?.day;
  const weekVolume = thisWeek.reduce((acc, w) => acc + w.exercises.reduce((a, e) => a + volume(e), 0), 0);

  const streak = useMemo(() => {
    // semanas seguidas com pelo menos 1 treino
    let s = 0;
    const ws = startOfWeek();
    for (let k = 0; k < 52; k++) {
      const from = new Date(ws);
      from.setDate(from.getDate() - 7 * k);
      const to = new Date(from);
      to.setDate(to.getDate() + 7);
      const has = history.some((w) => {
        const d = new Date(w.date);
        return d >= from && d < to;
      });
      if (has) s++;
      else if (k > 0) break;
    }
    return s;
  }, [history]);

  const recentPRs = useMemo(() => {
    const out: { name: string; weight: number; prev: number; date: string; id: string }[] = [];
    const seen = new Set<string>();
    for (const w of history) {
      for (const e of w.exercises) {
        if (seen.has(e.exerciseId)) continue;
        seen.add(e.exerciseId);
        const sessions = exerciseHistory(history, e.exerciseId);
        if (sessions.length < 2) continue;
        const now = topSet(sessions[0].log)?.weight ?? 0;
        const before = topSet(sessions[1].log)?.weight ?? 0;
        if (now > before && now > 0) out.push({ id: e.exerciseId, name: getExercise(e.exerciseId)?.name ?? e.exerciseId, weight: now, prev: before, date: sessions[0].date });
      }
    }
    return out.slice(0, 3);
  }, [history]);

  const [now] = useState(() => Date.now());

  if (!profile || !plan) return null;
  const targets = dailyTargets(profile);
  const cycle = cycleInfo(plan, profile, now);
  const levelUp = levelUpSuggestion(profile, history, now);
  const ach = achievementStates({ history, cardio, measures, photos, planDays: plan.days.length });
  const achDone = ach.filter((a) => a.done).length;
  const nextAch = ach.filter((a) => !a.done).sort((a, b) => b.value / b.goal - a.value / a.goal)[0];
  const QUICK = [
    { label: 'Treino avulso', icon: 'add-circle', to: '/workout/free' },
    { label: 'Cardio', icon: 'heart', to: '/cardio' },
    { label: 'Timer HIIT', icon: 'timer', to: '/timer' },
    { label: 'Alongar', icon: 'body', to: '/stretch' },
  ] as const;

  return (
    <Screen>
      {/* cabeçalho */}
      <View style={styles.header}>
        <Pressable onPress={() => router.push('/(tabs)/profile')}>
          <Avatar size={50} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Txt variant="small">{greeting()},</Txt>
          <Txt variant="h2">{profile.name}</Txt>
        </View>
        <View style={[styles.streak, { backgroundColor: alpha(t.accent, 0.12) }]}>
          <Icon name="flame" size={16} color={t.accent} />
          <Text style={{ color: t.accent, fontWeight: '900' }}>{streak}</Text>
        </View>
      </View>

      {/* semana */}
      <View style={styles.week}>
        {WEEKDAYS_SHORT.map((d, i) => {
          const isTrain = plan.days.some((x) => x.weekday === i);
          const done = doneDays.has(i);
          const isToday = i === today;
          return (
            <View key={i} style={{ alignItems: 'center', gap: 6, flex: 1 }}>
              <Text style={[styles.weekLabel, isToday && { color: t.text }]}>{d}</Text>
              <View
                style={[
                  styles.weekDot,
                  isTrain && { borderColor: alpha(t.accent, 0.6) },
                  done && { backgroundColor: t.accent, borderColor: t.accent },
                  isToday && !done && { borderColor: t.text, borderWidth: 2 },
                ]}
              >
                {done ? <Icon name="checkmark" size={16} color={t.onAccent} /> : isTrain ? <View style={[styles.innerDot, { backgroundColor: t.accent }]} /> : null}
              </View>
            </View>
          );
        })}
      </View>

      {/* subir de nível */}
      {levelUp && (
        <Card highlight={palette.success} style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
            <Text style={{ fontSize: 26 }}>🎉</Text>
            <View style={{ flex: 1 }}>
              <Txt variant="h3">Você evoluiu!</Txt>
              <Txt variant="small">
                {levelUp.workouts} treinos em {levelUp.weeks} semanas. Que tal passar para {LEVEL_LABEL[levelUp.to].toLowerCase()}? O plano ganha mais volume e
                exercícios mais técnicos (como agachamento livre e supino com barra).
              </Txt>
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Button label="Subir de nível" size="md" icon="arrow-up" onPress={() => saveProfile({ ...profile, level: levelUp.to })} />
            </View>
            <View style={{ flex: 1 }}>
              <Button label="Agora não" size="md" variant="secondary" onPress={() => updateProfile({ levelUpDismissedAt: new Date().toISOString() })} />
            </View>
          </View>
        </Card>
      )}

      {/* semana leve */}
      {cycle.deload && (
        <Card highlight={palette.warn} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <Icon name="leaf" size={24} color={palette.warn} />
          <View style={{ flex: 1 }}>
            <Txt variant="h3">Semana leve</Txt>
            <Txt variant="small">Cargas ~10% menores e uma série a menos. Recuperar também é treinar.</Txt>
          </View>
        </Card>
      )}

      {/* treino em destaque */}
      {featured ? (
        <Card highlight={t.accent} style={{ gap: 14, padding: 18 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Tag
              label={featured === todayPlan && !doneToday ? 'Treino de hoje' : `${nextPlan?.inDays === 1 ? 'Amanhã' : WEEKDAYS_LONG[featured.weekday]}`}
              color={t.accent}
            />
            <Txt variant="small">
              {featured.exercises.length} exercícios · ~{estimateMinutes(featured)} min
            </Txt>
          </View>
          <View>
            <Txt variant="display">
              {featured.letter} · {featured.title}
            </Txt>
            <Txt variant="muted">{featured.focus}</Txt>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {featured.exercises.slice(0, 5).map((pe) => {
              const ex = getExercise(pe.exerciseId);
              return ex ? <ExerciseThumb key={pe.exerciseId} exercise={ex} size={46} /> : null;
            })}
            {featured.exercises.length > 5 && (
              <View style={styles.more}>
                <Text style={{ color: palette.muted, fontWeight: '800' }}>+{featured.exercises.length - 5}</Text>
              </View>
            )}
          </View>
          {doneToday && featured === todayPlan ? null : (
            <Button
              label={featured === todayPlan ? 'Iniciar treino' : 'Treinar agora mesmo'}
              icon="play"
              variant={featured === todayPlan ? 'primary' : 'secondary'}
              onPress={() => router.push(`/workout/${featured.weekday}`)}
            />
          )}
        </Card>
      ) : null}

      {doneToday && (
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Icon name="checkmark-done-circle" size={28} color={palette.success} />
          <View style={{ flex: 1 }}>
            <Txt variant="h3">Treino de hoje concluído!</Txt>
            <Txt variant="small">Descanse bem e se alimente. Próximo treino acima.</Txt>
          </View>
        </Card>
      )}
      {!todayPlan && !doneToday && (
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Icon name="bed" size={26} color={palette.muted} />
          <View style={{ flex: 1 }}>
            <Txt variant="h3">Hoje é dia de descanso</Txt>
            <Txt variant="small">A recuperação também faz parte do resultado.</Txt>
          </View>
        </Card>
      )}

      {/* atalhos */}
      <View style={styles.quick}>
        {QUICK.map((q) => (
          <Pressable key={q.to} onPress={() => router.push(q.to)} style={styles.quickBtn}>
            <View style={[styles.quickIcon, { backgroundColor: alpha(t.accent, 0.14) }]}>
              <Icon name={q.icon} size={20} color={t.accent} />
            </View>
            <Text style={styles.quickText}>{q.label}</Text>
          </Pressable>
        ))}
      </View>

      {/* stats */}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Stat icon="calendar" value={`${thisWeek.length}/${plan.days.length}`} label="Treinos na semana" />
        <Stat icon="barbell" value={weekVolume >= 1000 ? `${(weekVolume / 1000).toFixed(1)}t` : `${weekVolume}kg`} label="Volume semanal" />
        <Stat icon="trophy" value={history.length} label="Treinos totais" />
      </View>
      <ProgressBar value={thisWeek.length / plan.days.length} />

      {/* conquistas */}
      <Card onPress={() => router.push('/achievements')} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Text style={{ fontSize: 26 }}>🏆</Text>
        <View style={{ flex: 1, gap: 4 }}>
          <Txt variant="h3">
            {achDone}/{ach.length} conquistas
          </Txt>
          {nextAch ? (
            <>
              <Txt variant="small" numberOfLines={1}>
                Próxima: {nextAch.a.emoji} {nextAch.a.title} ({nextAch.value.toLocaleString('pt-BR')}/{nextAch.goal.toLocaleString('pt-BR')})
              </Txt>
              <ProgressBar value={nextAch.value / nextAch.goal} height={4} />
            </>
          ) : (
            <Txt variant="small">Você desbloqueou todas!</Txt>
          )}
        </View>
        <Icon name="chevron-forward" size={18} color={palette.faint} />
      </Card>

      {/* água e proteína */}
      <SectionHeader title="Hidratação e proteína" />
      <IntakeCard waterL={targets.water} proteinG={profile.diet !== 'nao' ? targets.protein : undefined} />

      {/* dieta */}
      {profile.diet !== 'nao' && (
        <>
          <SectionHeader title="Meta de hoje" />
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            <View style={{ flex: 1 }}>
              <Txt variant="small">Calorias</Txt>
              <Txt variant="h1">{targets.kcal}</Txt>
            </View>
            {[
              ['P', targets.protein, '#4DA3FF'],
              ['C', targets.carbs, '#FFB547'],
              ['G', targets.fat, '#FF6B6B'],
            ].map(([l, v, c]) => (
              <View key={l as string} style={{ alignItems: 'center', gap: 2 }}>
                <Text style={{ color: c as string, fontWeight: '900', fontSize: 12 }}>{l}</Text>
                <Text style={{ color: palette.text, fontWeight: '800', fontSize: 16 }}>{v}g</Text>
              </View>
            ))}
            <View style={{ alignItems: 'center', gap: 2 }}>
              <Icon name="water" size={14} color="#2EE6FF" />
              <Text style={{ color: palette.text, fontWeight: '800', fontSize: 16 }}>{targets.water}L</Text>
            </View>
          </Card>
        </>
      )}

      {/* progressões */}
      <SectionHeader title="Evoluções recentes" action={history.length ? 'Recordes' : undefined} onAction={() => router.push('/records')} />
      {recentPRs.length ? (
        recentPRs.map((pr) => {
          const ex = getExercise(pr.id)!;
          return (
            <Card key={pr.id} onPress={() => router.push(`/exercise/${pr.id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <ExerciseThumb exercise={ex} size={44} />
              <View style={{ flex: 1 }}>
                <Txt variant="h3" numberOfLines={1}>
                  {pr.name}
                </Txt>
                <Txt variant="small">{formatDate(pr.date)}</Txt>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ color: t.accent, fontWeight: '900', fontSize: 18 }}>{pr.weight} kg</Text>
                <Text style={{ color: palette.success, fontWeight: '800', fontSize: 12 }}>▲ +{Math.round((pr.weight - pr.prev) * 10) / 10} kg</Text>
              </View>
            </Card>
          );
        })
      ) : (
        <Card style={{ alignItems: 'center', gap: 6, paddingVertical: 24 }}>
          <Icon name="trending-up" size={28} color={palette.faint} />
          <Txt variant="small" style={{ textAlign: 'center' }}>
            Complete alguns treinos e suas subidas de carga aparecem aqui.
          </Txt>
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 50, height: 50, borderRadius: 25, borderWidth: 2, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.surface },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, height: 34, borderRadius: 17 },
  week: { flexDirection: 'row', backgroundColor: palette.surface, borderRadius: 20, padding: 12, borderWidth: 1, borderColor: palette.border },
  weekLabel: { color: palette.faint, fontWeight: '800', fontSize: 12 },
  weekDot: { width: 34, height: 34, borderRadius: 17, borderWidth: 1.5, borderColor: palette.border, alignItems: 'center', justifyContent: 'center' },
  innerDot: { width: 6, height: 6, borderRadius: 3 },
  quick: { flexDirection: 'row', gap: 8 },
  quickBtn: { flex: 1, alignItems: 'center', gap: 6, paddingVertical: 12, borderRadius: 16, backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.border },
  quickIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  quickText: { color: palette.text, fontSize: 11, fontWeight: '800', textAlign: 'center' },
  more: { width: 46, height: 46, borderRadius: 13, backgroundColor: palette.surface2, alignItems: 'center', justifyContent: 'center' },
});
