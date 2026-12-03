import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Animated, Easing, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { NumberField } from '../components/NumberField';
import { Button, Card, Chip, Icon, IconButton, ProgressBar, Screen, Txt } from '../components/ui';
import {
  BODY_TYPES,
  DIET_CHOICES,
  DIET_FOCUS,
  GOALS,
  INJURIES,
  LEVELS,
  LOCATIONS,
  SESSION_MINUTES,
  WEEKDAYS,
  labelOf,
} from '../data/options';
import { bmi, bmiLabel, dailyTargets, defaultDietFocus } from '../lib/nutrition';
import { generatePlan } from '../lib/plan';
import { AccentOverride, useStore, useTheme } from '../store/AppStore';
import { ACCENTS, AVATARS, alpha, onColor, palette, radius } from '../theme';
import type { Profile } from '../types';

const DEFAULT: Profile = {
  name: '',
  avatar: AVATARS[0],
  accent: ACCENTS[0].color,
  sex: 'm',
  age: 25,
  weight: 75,
  height: 175,
  goal: 'hipertrofia',
  bodyType: 'atletico',
  level: 'iniciante',
  location: 'academia',
  days: [0, 2, 4],
  sessionMinutes: 60,
  diet: 'comecar',
  dietFocus: 'superavit',
  injuries: [],
  restSeconds: 90,
  createdAt: '',
};

const STEPS = ['Você', 'Objetivo', 'Corpo', 'Medidas', 'Experiência', 'Agenda', 'Dieta', 'Limitações', 'Resumo'] as const;

function OptionCard({ title, desc, selected, onPress, left }: { title: string; desc?: string; selected: boolean; onPress: () => void; left?: React.ReactNode }) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.option,
        selected && { borderColor: t.accent, backgroundColor: alpha(t.accent, 0.08) },
        pressed && { transform: [{ scale: 0.99 }] },
      ]}
    >
      {left}
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={styles.optionTitle}>{title}</Text>
        {desc ? <Text style={styles.optionDesc}>{desc}</Text> : null}
      </View>
      <View style={[styles.radio, selected && { borderColor: t.accent, backgroundColor: t.accent }]}>
        {selected ? <Icon name="checkmark" size={14} color={t.onAccent} /> : null}
      </View>
    </Pressable>
  );
}

function StepTitle({ kicker, title, sub }: { kicker: string; title: string; sub?: string }) {
  const t = useTheme();
  return (
    <View style={{ gap: 6, marginBottom: 8 }}>
      <Text style={{ color: t.accent, fontWeight: '800', fontSize: 12, letterSpacing: 1.4, textTransform: 'uppercase' }}>{kicker}</Text>
      <Txt variant="h1">{title}</Txt>
      {sub ? <Txt variant="muted">{sub}</Txt> : null}
    </View>
  );
}

function Generating({ onDone }: { onDone: () => void }) {
  const t = useTheme();
  const [spin] = useState(() => new Animated.Value(0));
  const [msg, setMsg] = useState(0);
  const msgs = ['Analisando seu objetivo…', 'Escolhendo os exercícios…', 'Distribuindo na semana…', 'Ajustando séries e cargas…'];
  useEffect(() => {
    Animated.loop(Animated.timing(spin, { toValue: 1, duration: 1100, easing: Easing.linear, useNativeDriver: Platform.OS !== 'web' })).start();
    const i = setInterval(() => setMsg((m) => Math.min(m + 1, msgs.length - 1)), 550);
    const done = setTimeout(onDone, 2300);
    return () => {
      clearInterval(i);
      clearTimeout(done);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 24, backgroundColor: palette.bg }}>
      <Animated.View style={{ width: 96, height: 96, borderRadius: 48, borderWidth: 6, borderColor: alpha(t.accent, 0.15), borderTopColor: t.accent, transform: [{ rotate }] }} />
      <Txt variant="h2">Montando seu plano</Txt>
      <Txt variant="muted">{msgs[msg]}</Txt>
    </View>
  );
}

export default function Onboarding() {
  const baseTheme = useTheme();
  const { profile, saveProfile } = useStore();
  const { edit } = useLocalSearchParams<{ edit?: string }>();
  const isEdit = !!edit && !!profile;
  const [p, setP] = useState<Profile>(isEdit ? profile! : DEFAULT);
  const t = { ...baseTheme, accent: p.accent };
  const [step, setStep] = useState(isEdit ? 1 : 0);
  const [generating, setGenerating] = useState(false);
  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => setP((s) => ({ ...s, [k]: v }));

  const preview = useMemo(() => (p.days.length ? generatePlan(p) : null), [p]);
  const targets = dailyTargets(p);
  const imc = bmi(p.weight, p.height);

  const canNext = (() => {
    switch (STEPS[step]) {
      case 'Você':
        return p.name.trim().length > 0;
      case 'Agenda':
        return p.days.length > 0;
      default:
        return true;
    }
  })();

  const next = () => {
    if (step < STEPS.length - 1) setStep(step + 1);
    else {
      saveProfile({ ...p, name: p.name.trim(), createdAt: p.createdAt || new Date().toISOString() }, true);
      setGenerating(true);
    }
  };
  const back = () => (step > (isEdit ? 1 : 0) ? setStep(step - 1) : isEdit ? router.back() : undefined);

  if (generating)
    return (
      <AccentOverride.Provider value={p.accent}>
        <Generating onDone={() => router.replace('/(tabs)')} />
      </AccentOverride.Provider>
    );

  const body = (() => {
    switch (STEPS[step]) {
      case 'Você':
        return (
          <>
            <View style={{ alignItems: 'flex-start', gap: 18, marginTop: 12 }}>
              <View style={[styles.logo, { backgroundColor: t.accent }]}>
                <Icon name="barbell" size={34} color={t.onAccent} />
              </View>
              <StepTitle kicker="Bem-vindo ao Forja" title="Vamos montar o treino ideal pra você" sub="Algumas perguntas rápidas e seu plano semanal fica pronto, com progressão de carga automática." />
            </View>
            <Text style={styles.inputLabel}>Como podemos te chamar?</Text>
            <TextInput
              value={p.name}
              onChangeText={(v) => set('name', v)}
              placeholder="Seu nome"
              placeholderTextColor={palette.faint}
              style={[styles.textInput, p.name ? { borderColor: t.accent } : null]}
              autoFocus={Platform.OS === 'web'}
              returnKeyType="next"
              onSubmitEditing={() => canNext && next()}
            />
            <Text style={styles.inputLabel}>Escolha um avatar</Text>
            <View style={styles.wrapRow}>
              {AVATARS.map((a) => (
                <Pressable key={a} onPress={() => set('avatar', a)} style={[styles.avatarPick, p.avatar === a && { borderColor: t.accent, backgroundColor: alpha(t.accent, 0.12) }]}>
                  <Text style={{ fontSize: 24 }}>{a}</Text>
                </Pressable>
              ))}
            </View>
          </>
        );
      case 'Objetivo':
        return (
          <>
            <StepTitle kicker="Objetivo" title="Qual é o seu principal objetivo?" sub="Isso define séries, repetições e descanso." />
            {GOALS.map((g) => (
              <OptionCard
                key={g.id}
                title={g.label}
                desc={g.desc}
                selected={p.goal === g.id}
                onPress={() => setP((s) => ({ ...s, goal: g.id, dietFocus: defaultDietFocus(g.id) }))}
                left={
                  <View style={[styles.optIcon, { backgroundColor: p.goal === g.id ? t.accent : palette.surface3 }]}>
                    <Icon name={g.icon} size={20} color={p.goal === g.id ? t.onAccent : palette.text} />
                  </View>
                }
              />
            ))}
          </>
        );
      case 'Corpo':
        return (
          <>
            <StepTitle kicker="Meta visual" title="Que tipo de corpo você quer?" sub="Usamos isso para ajustar o estilo do treino." />
            <View style={styles.grid}>
              {BODY_TYPES.map((b) => {
                const sel = p.bodyType === b.id;
                return (
                  <Pressable key={b.id} onPress={() => set('bodyType', b.id)} style={[styles.bodyCard, sel && { borderColor: t.accent, backgroundColor: alpha(t.accent, 0.08) }]}>
                    <Text style={{ fontSize: 34 }}>{b.emoji}</Text>
                    <Text style={styles.optionTitle}>{b.label}</Text>
                    <Text style={[styles.optionDesc, { textAlign: 'center' }]}>{b.desc}</Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        );
      case 'Medidas':
        return (
          <>
            <StepTitle kicker="Medidas" title="Conte um pouco sobre você" sub="Usado para calcular metas de calorias e acompanhar sua evolução." />
            <View style={styles.wrapRow}>
              {(
                [
                  ['m', 'Masculino'],
                  ['f', 'Feminino'],
                  ['outro', 'Prefiro não dizer'],
                ] as const
              ).map(([id, label]) => (
                <Chip key={id} label={label} selected={p.sex === id} onPress={() => set('sex', id)} />
              ))}
            </View>
            <NumberField label="Idade" value={p.age} onChange={(v) => set('age', v)} min={12} max={99} unit="anos" />
            <NumberField label="Peso" value={p.weight} onChange={(v) => set('weight', v)} step={0.5} min={30} max={250} unit="kg" decimals={1} />
            <NumberField label="Altura" value={p.height} onChange={(v) => set('height', v)} min={120} max={230} unit="cm" />
            <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Icon name="analytics" size={22} color={t.accent} />
              <View style={{ flex: 1 }}>
                <Txt variant="h3">IMC {imc}</Txt>
                <Txt variant="small">{bmiLabel(imc)} · apenas uma referência geral</Txt>
              </View>
            </Card>
          </>
        );
      case 'Experiência':
        return (
          <>
            <StepTitle kicker="Experiência" title="Qual seu nível de treino?" />
            {LEVELS.map((l) => (
              <OptionCard key={l.id} title={l.label} desc={l.desc} selected={p.level === l.id} onPress={() => set('level', l.id)} />
            ))}
            <Text style={[styles.inputLabel, { marginTop: 12 }]}>Onde você vai treinar?</Text>
            {LOCATIONS.map((l) => (
              <OptionCard
                key={l.id}
                title={l.label}
                desc={l.desc}
                selected={p.location === l.id}
                onPress={() => set('location', l.id)}
                left={
                  <View style={[styles.optIcon, { backgroundColor: p.location === l.id ? t.accent : palette.surface3 }]}>
                    <Icon name={l.icon} size={20} color={p.location === l.id ? t.onAccent : palette.text} />
                  </View>
                }
              />
            ))}
          </>
        );
      case 'Agenda':
        return (
          <>
            <StepTitle kicker="Agenda" title="Em quais dias você vai treinar?" sub="Toque para selecionar. O plano se adapta à quantidade de dias." />
            <View style={styles.daysRow}>
              {WEEKDAYS.map((d, i) => {
                const sel = p.days.includes(i);
                return (
                  <Pressable
                    key={d}
                    onPress={() => set('days', sel ? p.days.filter((x) => x !== i) : [...p.days, i].sort())}
                    style={[styles.dayPick, sel && { backgroundColor: t.accent, borderColor: t.accent }]}
                  >
                    <Text style={[styles.dayPickText, sel && { color: t.onAccent }]}>{d}</Text>
                  </Pressable>
                );
              })}
            </View>
            {preview ? (
              <Card highlight={t.accent} style={{ gap: 6 }}>
                <Txt variant="label">Divisão sugerida</Txt>
                <Txt variant="h2">{preview.split}</Txt>
                <Txt variant="small">
                  {p.days.length} {p.days.length === 1 ? 'dia' : 'dias'} por semana · {preview.days.map((d) => `${WEEKDAYS[d.weekday]}: ${d.title}`).join(' · ')}
                </Txt>
              </Card>
            ) : (
              <Txt variant="small">Selecione pelo menos 1 dia.</Txt>
            )}
            <Text style={[styles.inputLabel, { marginTop: 8 }]}>Quanto tempo por treino?</Text>
            <View style={styles.wrapRow}>
              {SESSION_MINUTES.map((m) => (
                <Chip key={m} label={`${m} min`} selected={p.sessionMinutes === m} onPress={() => set('sessionMinutes', m)} />
              ))}
            </View>
          </>
        );
      case 'Dieta':
        return (
          <>
            <StepTitle kicker="Alimentação" title="Pretende seguir uma dieta?" sub="Treino + alimentação = resultado mais rápido." />
            {DIET_CHOICES.map((d) => (
              <OptionCard key={d.id} title={d.label} desc={d.desc} selected={p.diet === d.id} onPress={() => set('diet', d.id)} />
            ))}
            {p.diet !== 'nao' && (
              <>
                <Text style={[styles.inputLabel, { marginTop: 12 }]}>Foco da dieta</Text>
                <View style={styles.wrapRow}>
                  {DIET_FOCUS.map((d) => (
                    <Chip key={d.id} label={d.label} selected={p.dietFocus === d.id} onPress={() => set('dietFocus', d.id)} />
                  ))}
                </View>
                <Card style={{ gap: 12 }}>
                  <Txt variant="label">Meta diária estimada</Txt>
                  <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
                    <Txt variant="display" color={t.accent}>
                      {targets.kcal}
                    </Txt>
                    <Txt variant="muted">kcal</Txt>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    {[
                      ['Proteína', targets.protein],
                      ['Carbo', targets.carbs],
                      ['Gordura', targets.fat],
                    ].map(([l, v]) => (
                      <View key={l} style={styles.macro}>
                        <Text style={styles.macroValue}>{v}g</Text>
                        <Text style={styles.optionDesc}>{l}</Text>
                      </View>
                    ))}
                  </View>
                  <Txt variant="small">Estimativa pela fórmula Mifflin-St Jeor. Para um plano alimentar completo, procure um nutricionista.</Txt>
                </Card>
              </>
            )}
          </>
        );
      case 'Limitações':
        return (
          <>
            <StepTitle kicker="Segurança" title="Tem alguma dor ou lesão?" sub="Evitamos exercícios que possam piorar. Marque todas que se aplicam." />
            <View style={styles.wrapRow}>
              <Chip label="Nenhuma" selected={p.injuries.length === 0} onPress={() => set('injuries', [])} icon="checkmark-circle" />
              {INJURIES.map((i) => {
                const sel = p.injuries.includes(i.id);
                return (
                  <Chip
                    key={i.id}
                    label={i.label}
                    color={palette.warn}
                    selected={sel}
                    onPress={() => set('injuries', sel ? p.injuries.filter((x) => x !== i.id) : [...p.injuries, i.id])}
                  />
                );
              })}
            </View>
            <Text style={[styles.inputLabel, { marginTop: 12 }]}>Descanso padrão entre séries</Text>
            <View style={styles.wrapRow}>
              {[45, 60, 90, 120, 180].map((s) => (
                <Chip key={s} label={s < 60 ? `${s}s` : `${s / 60} min`.replace('.5', ',5')} selected={p.restSeconds === s} onPress={() => set('restSeconds', s)} />
              ))}
            </View>
            <Text style={[styles.inputLabel, { marginTop: 12 }]}>Cor do app</Text>
            <View style={styles.wrapRow}>
              {ACCENTS.map((a) => (
                <Pressable key={a.id} onPress={() => set('accent', a.color)} style={[styles.swatch, { backgroundColor: a.color }, p.accent === a.color && styles.swatchSel]}>
                  {p.accent === a.color ? <Icon name="checkmark" size={18} color={onColor(a.color)} /> : null}
                </Pressable>
              ))}
            </View>
          </>
        );
      case 'Resumo':
        return (
          <>
            <StepTitle kicker="Tudo pronto" title={`${p.avatar} ${p.name || 'Seu'}, confira seu perfil`} />
            <Card style={{ gap: 12 }}>
              {[
                ['Objetivo', labelOf(GOALS, p.goal)],
                ['Corpo desejado', labelOf(BODY_TYPES, p.bodyType)],
                ['Medidas', `${p.weight} kg · ${p.height} cm · ${p.age} anos`],
                ['Nível', labelOf(LEVELS, p.level)],
                ['Local', labelOf(LOCATIONS, p.location)],
                ['Dias', p.days.map((d) => WEEKDAYS[d]).join(', ') + ` · ${p.sessionMinutes} min`],
                ['Dieta', p.diet === 'nao' ? 'Não' : `${labelOf(DIET_FOCUS, p.dietFocus)} · ${targets.kcal} kcal`],
                ['Limitações', p.injuries.length ? p.injuries.map((i) => labelOf(INJURIES, i)).join(', ') : 'Nenhuma'],
              ].map(([k, v], i) => (
                <Pressable key={k} onPress={() => setStep(i + 1)} style={styles.summaryRow}>
                  <Text style={styles.optionDesc}>{k}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 }}>
                    <Text style={[styles.summaryValue]} numberOfLines={1}>
                      {v}
                    </Text>
                    <Icon name="chevron-forward" size={14} color={palette.faint} />
                  </View>
                </Pressable>
              ))}
            </Card>
            {preview && (
              <Card highlight={t.accent} style={{ gap: 6 }}>
                <Txt variant="label">Seu plano</Txt>
                <Txt variant="h2">{preview.split}</Txt>
                <Txt variant="small">
                  {preview.days.reduce((a, d) => a + d.exercises.length, 0)} exercícios na semana · progressão de carga automática
                </Txt>
              </Card>
            )}
            {isEdit && <Txt variant="small">Ao salvar, o plano semanal será gerado de novo. Seu histórico de treinos é mantido.</Txt>}
          </>
        );
    }
  })();

  return (
    <AccentOverride.Provider value={p.accent}>
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: palette.bg }}>
      <View style={styles.header}>
        {step > (isEdit ? 1 : 0) || isEdit ? <IconButton icon="chevron-back" onPress={back} /> : <View style={{ width: 40 }} />}
        <View style={{ flex: 1, gap: 6 }}>
          <ProgressBar value={(step + 1) / STEPS.length} />
          <Text style={styles.stepText}>
            {step + 1} de {STEPS.length} · {STEPS[step]}
          </Text>
        </View>
        <View style={{ width: 40 }} />
      </View>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Screen edges={[]} contentStyle={{ gap: 12, paddingTop: 8 }}>
          {body}
        </Screen>
        <View style={styles.footer}>
          <Button
            label={STEPS[step] === 'Resumo' ? (isEdit ? 'Salvar e gerar novo plano' : 'Gerar meu plano') : 'Continuar'}
            icon={STEPS[step] === 'Resumo' ? 'flash' : 'arrow-forward'}
            onPress={next}
            disabled={!canNext}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
    </AccentOverride.Provider>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 4 },
  stepText: { color: palette.muted, fontSize: 12, fontWeight: '700', textAlign: 'center' },
  footer: { padding: 16, paddingTop: 8, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.border, backgroundColor: palette.bg },
  logo: { width: 64, height: 64, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  inputLabel: { color: palette.text, fontSize: 15, fontWeight: '700', marginTop: 4 },
  textInput: {
    height: 58,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: palette.border,
    backgroundColor: palette.surface,
    color: palette.text,
    fontSize: 18,
    fontWeight: '700',
    paddingHorizontal: 18,
  },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  avatarPick: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: palette.border, backgroundColor: palette.surface },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: palette.border,
    backgroundColor: palette.surface,
  },
  optionTitle: { color: palette.text, fontSize: 16, fontWeight: '800' },
  optionDesc: { color: palette.muted, fontSize: 13 },
  optIcon: { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: palette.faint, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  bodyCard: {
    width: '48%',
    flexGrow: 1,
    alignItems: 'center',
    gap: 6,
    padding: 16,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: palette.border,
    backgroundColor: palette.surface,
  },
  daysRow: { flexDirection: 'row', gap: 6 },
  dayPick: { flex: 1, height: 64, borderRadius: 16, borderWidth: 1.5, borderColor: palette.border, backgroundColor: palette.surface, alignItems: 'center', justifyContent: 'center' },
  dayPickText: { color: palette.text, fontWeight: '800', fontSize: 13 },
  macro: { flex: 1, backgroundColor: palette.surface2, borderRadius: 12, padding: 10, gap: 2 },
  macroValue: { color: palette.text, fontSize: 18, fontWeight: '900' },
  swatch: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  swatchSel: { borderWidth: 3, borderColor: palette.text },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  summaryValue: { color: palette.text, fontSize: 14, fontWeight: '700', flexShrink: 1, textAlign: 'right' },
});
