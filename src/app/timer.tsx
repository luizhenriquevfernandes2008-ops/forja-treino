import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { NumberField } from '../components/NumberField';
import { Button, Card, Icon, IconButton, Screen, SectionHeader, Txt } from '../components/ui';
import { beep } from '../lib/beep';
import { cardioKcal } from '../lib/cardio';
import { formatDuration } from '../lib/dates';
import { useStore, useTheme } from '../store/AppStore';
import { alpha, palette } from '../theme';

interface Cfg {
  work: number;
  rest: number;
  rounds: number;
}

const PRESETS: { name: string; desc: string; cfg: Cfg }[] = [
  { name: 'Tabata', desc: '20s forte · 10s descanso · 8x', cfg: { work: 20, rest: 10, rounds: 8 } },
  { name: 'HIIT 30/30', desc: '30s forte · 30s descanso · 10x', cfg: { work: 30, rest: 30, rounds: 10 } },
  { name: 'HIIT 40/20', desc: '40s forte · 20s descanso · 8x', cfg: { work: 40, rest: 20, rounds: 8 } },
  { name: 'Iniciante', desc: '20s forte · 40s descanso · 8x', cfg: { work: 20, rest: 40, rounds: 8 } },
];

const PREP = 5;

type Phase = 'prep' | 'work' | 'rest' | 'done';

function phaseAt(sec: number, c: Cfg): { phase: Phase; round: number; left: number } {
  if (sec < PREP) return { phase: 'prep', round: 1, left: Math.ceil(PREP - sec) };
  const s = sec - PREP;
  const cycle = c.work + c.rest;
  const total = c.rounds * c.work + (c.rounds - 1) * c.rest;
  if (s >= total) return { phase: 'done', round: c.rounds, left: 0 };
  const round = Math.floor(s / cycle) + 1;
  const inCycle = s % cycle;
  return inCycle < c.work ? { phase: 'work', round, left: Math.ceil(c.work - inCycle) } : { phase: 'rest', round, left: Math.ceil(cycle - inCycle) };
}

const totalSec = (c: Cfg) => c.rounds * c.work + (c.rounds - 1) * c.rest;

export default function TimerScreen() {
  const t = useTheme();
  const { profile, addCardio } = useStore();
  const [cfg, setCfg] = useState<Cfg>(PRESETS[0].cfg);
  const [accMs, setAccMs] = useState(0);
  const [since, setSince] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [saved, setSaved] = useState(false);
  const started = since !== null || accMs > 0;

  const sec = (accMs + (since !== null ? now - since : 0)) / 1000;
  const p = phaseAt(sec, cfg);
  const running = since !== null && p.phase !== 'done';

  useEffect(() => {
    if (since === null) return;
    const i = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(i);
  }, [since]);

  useEffect(() => {
    if (!running) return;
    activateKeepAwakeAsync('timer').catch(() => {});
    return () => {
      deactivateKeepAwake('timer').catch(() => {});
    };
  }, [running]);

  // bipes: troca de fase e últimos 3 segundos
  const last = useRef('');
  const key = `${p.phase}-${p.round}-${p.left}`;
  useEffect(() => {
    if (!started || key === last.current) return;
    const [prevPhase] = last.current.split('-');
    last.current = key;
    if (p.phase !== prevPhase && prevPhase) beep(p.phase === 'work' ? 'go' : p.phase === 'rest' ? 'rest' : p.phase === 'done' ? 'done' : 'tick');
    else if (p.left <= 3 && p.left > 0 && p.phase !== 'done') beep('tick');
  }, [key, started, p.phase, p.left]);

  const start = () => {
    setNow(Date.now());
    setSince(Date.now());
    if (!started) last.current = '';
  };
  const pause = () => {
    setAccMs((a) => a + (since !== null ? Date.now() - since : 0));
    setSince(null);
  };
  const reset = () => {
    setSince(null);
    setAccMs(0);
    setSaved(false);
    last.current = '';
  };

  const color = p.phase === 'work' ? t.accent : p.phase === 'rest' ? '#4DA3FF' : p.phase === 'done' ? palette.success : palette.warn;
  const label = p.phase === 'work' ? 'FORTE!' : p.phase === 'rest' ? 'Descanse' : p.phase === 'done' ? 'Concluído' : 'Prepare-se';
  const minutes = Math.max(1, Math.round(totalSec(cfg) / 60));

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <IconButton
          icon="chevron-back"
          onPress={() => {
            pause();
            if (router.canGoBack()) router.back();
            else router.replace('/(tabs)');
          }}
        />
        <Txt variant="h1" style={{ flex: 1 }}>
          Timer HIIT
        </Txt>
      </View>

      <View style={[styles.dial, { borderColor: color, backgroundColor: alpha(color, 0.08) }]}>
        <Text style={[styles.phase, { color }]}>{started ? label : 'Pronto'}</Text>
        <Text style={styles.big}>{started ? (p.phase === 'done' ? '✓' : p.left) : formatDuration(totalSec(cfg))}</Text>
        <Text style={styles.round}>{started && p.phase !== 'prep' ? `Rodada ${p.round} de ${cfg.rounds}` : `${cfg.rounds} rodadas · ${cfg.work}s / ${cfg.rest}s`}</Text>
      </View>

      <View style={{ flexDirection: 'row', gap: 8 }}>
        {p.phase === 'done' ? null : running ? (
          <View style={{ flex: 1 }}>
            <Button label="Pausar" icon="pause" onPress={pause} />
          </View>
        ) : (
          <View style={{ flex: 1 }}>
            <Button label={started ? 'Continuar' : 'Começar'} icon="play" onPress={start} />
          </View>
        )}
        {started && (
          <View style={{ flex: 1 }}>
            <Button label="Zerar" icon="refresh" variant="secondary" onPress={reset} />
          </View>
        )}
      </View>

      {p.phase === 'done' && started && (
        <Card highlight={palette.success} style={{ gap: 10 }}>
          <Txt variant="h3">Mandou bem! 🔥</Txt>
          <Txt variant="small">
            {minutes} min de treino intervalado · ~{cardioKcal('hiit', 'intensa', minutes, profile?.weight ?? 70)} kcal
          </Txt>
          <Button
            label={saved ? 'Salvo no cardio ✓' : 'Salvar no histórico de cardio'}
            size="md"
            disabled={saved}
            onPress={() => {
              addCardio({
                id: `${Date.now()}`,
                date: new Date().toISOString(),
                kind: 'hiit',
                minutes,
                intensity: 'intensa',
                kcal: cardioKcal('hiit', 'intensa', minutes, profile?.weight ?? 70),
              });
              setSaved(true);
            }}
          />
        </Card>
      )}

      {!started && (
        <>
          <SectionHeader title="Modelos" />
          {PRESETS.map((pr) => {
            const sel = pr.cfg.work === cfg.work && pr.cfg.rest === cfg.rest && pr.cfg.rounds === cfg.rounds;
            return (
              <Pressable key={pr.name} onPress={() => setCfg(pr.cfg)} style={[styles.preset, sel && { borderColor: t.accent, backgroundColor: alpha(t.accent, 0.1) }]}>
                <View style={{ flex: 1 }}>
                  <Txt variant="h3">{pr.name}</Txt>
                  <Txt variant="small">{pr.desc}</Txt>
                </View>
                {sel && <Icon name="checkmark-circle" size={22} color={t.accent} />}
              </Pressable>
            );
          })}
          <SectionHeader title="Personalizar" />
          <NumberField label="Tempo forte" value={cfg.work} onChange={(v) => setCfg((c) => ({ ...c, work: Math.max(5, v) }))} step={5} min={5} max={300} unit="s" />
          <NumberField label="Descanso" value={cfg.rest} onChange={(v) => setCfg((c) => ({ ...c, rest: v }))} step={5} min={0} max={300} unit="s" />
          <NumberField label="Rodadas" value={cfg.rounds} onChange={(v) => setCfg((c) => ({ ...c, rounds: Math.max(1, v) }))} min={1} max={50} />
          <Txt variant="small">
            Use com polichinelo, burpee, mountain climber, agachamento com salto, corda ou bike. O timer bipa (no PC) ou vibra (no celular) nas trocas.
          </Txt>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  dial: { alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: 36, borderRadius: 32, borderWidth: 3 },
  phase: { fontSize: 18, fontWeight: '900', letterSpacing: 2, textTransform: 'uppercase' },
  big: { color: palette.text, fontSize: 96, fontWeight: '900', fontVariant: ['tabular-nums'], lineHeight: 104 },
  round: { color: palette.muted, fontSize: 14, fontWeight: '700' },
  preset: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 16, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface },
});
