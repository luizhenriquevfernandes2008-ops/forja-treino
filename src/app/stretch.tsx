import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button, Card, IconButton, ProgressBar, Screen, SectionHeader, Txt } from '../components/ui';
import { MUSCLE_LABEL } from '../data/options';
import { beep } from '../lib/beep';
import { stretchesFor, type Stretch } from '../lib/stretches';
import { useTheme } from '../store/AppStore';
import { alpha, palette } from '../theme';
import type { Muscle } from '../types';

interface Step {
  s: Stretch;
  side?: 'direito' | 'esquerdo';
  start: number;
  dur: number;
}

/** Transição entre alongamentos, para trocar de posição. */
const GAP = 5;

export default function StretchScreen() {
  const t = useTheme();
  const { m } = useLocalSearchParams<{ m?: string }>();
  const muscles = (m ? m.split(',') : []).filter((x): x is Muscle => x in MUSCLE_LABEL);
  const [list] = useState(() => stretchesFor(muscles));
  const [steps] = useState<Step[]>(() => {
    const out: Step[] = [];
    let at = 0;
    for (const s of list) {
      for (const side of s.perSide ? (['direito', 'esquerdo'] as const) : [undefined]) {
        out.push({ s, side, start: at, dur: s.seconds });
        at += s.seconds + GAP;
      }
    }
    return out;
  });
  const total = steps.length ? steps[steps.length - 1].start + steps[steps.length - 1].dur : 0;

  const [accMs, setAccMs] = useState(0);
  const [since, setSince] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const started = since !== null || accMs > 0;
  const sec = (accMs + (since !== null ? now - since : 0)) / 1000;
  const done = started && sec >= total;
  const idx = steps.findIndex((st) => sec < st.start + st.dur);
  const cur = idx >= 0 ? steps[idx] : undefined;
  const inGap = cur ? sec < cur.start : false;
  const left = cur ? Math.ceil(inGap ? cur.start - sec : cur.start + cur.dur - sec) : 0;

  useEffect(() => {
    if (since === null) return;
    const i = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(i);
  }, [since]);

  useEffect(() => {
    if (since === null || done) return;
    activateKeepAwakeAsync('stretch').catch(() => {});
    return () => {
      deactivateKeepAwake('stretch').catch(() => {});
    };
  }, [since, done]);

  // bipe ao começar cada alongamento e ao terminar
  const last = useRef('');
  const key = done ? 'done' : `${idx}-${inGap ? 'gap' : 'hold'}`;
  useEffect(() => {
    if (!started || key === last.current) return;
    last.current = key;
    if (key === 'done') beep('done');
    else if (!inGap) beep('go');
    else beep('rest');
  }, [key, started, inGap]);

  const goHome = () => router.replace('/(tabs)');
  const skip = () => {
    if (!cur) return;
    const target = inGap ? cur.start : cur.start + cur.dur + GAP;
    setAccMs((a) => a + (target - sec) * 1000);
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <IconButton icon="close" onPress={() => (router.canGoBack() ? router.back() : goHome())} />
        <Txt variant="h1" style={{ flex: 1 }}>
          Alongamento
        </Txt>
      </View>
      <Txt variant="small">
        {muscles.length ? `Focado no que você treinou: ${muscles.slice(0, 5).map((x) => MUSCLE_LABEL[x].toLowerCase()).join(', ')}.` : 'Sequência para o corpo todo.'} ~
        {Math.round(total / 60)} min. Respire fundo e não force até doer.
      </Txt>

      {started && !done && cur && (
        <View style={[styles.now, { borderColor: inGap ? palette.warn : t.accent, backgroundColor: alpha(inGap ? palette.warn : t.accent, 0.08) }]}>
          <Text style={styles.emoji}>{cur.s.emoji}</Text>
          <Text style={[styles.label, { color: inGap ? palette.warn : t.accent }]}>{inGap ? 'Próximo' : cur.side ? `Lado ${cur.side}` : 'Segure'}</Text>
          <Text style={styles.name}>{cur.s.name}</Text>
          <Text style={styles.big}>{left}</Text>
          <Txt variant="small" style={{ textAlign: 'center', color: palette.text }}>
            {cur.s.how}
          </Txt>
        </View>
      )}
      {started && !done && <ProgressBar value={sec / total} />}

      {done ? (
        <Card highlight={palette.success} style={{ gap: 10, alignItems: 'center' }}>
          <Text style={{ fontSize: 36 }}>🧘</Text>
          <Txt variant="h2">Alongamento concluído</Txt>
          <Txt variant="small" style={{ textAlign: 'center' }}>
            Corpo agradece. Beba água e descanse bem.
          </Txt>
          <Button label="Voltar ao início" icon="home" onPress={goHome} />
        </Card>
      ) : since === null ? (
        <Button label={started ? 'Continuar' : 'Começar'} icon="play" onPress={() => (setNow(Date.now()), setSince(Date.now()))} />
      ) : (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <Button
              label="Pausar"
              icon="pause"
              variant="secondary"
              onPress={() => {
                setAccMs((a) => a + Date.now() - since);
                setSince(null);
              }}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Button label="Pular" icon="play-skip-forward" variant="secondary" onPress={skip} />
          </View>
        </View>
      )}

      <SectionHeader title="Sequência" />
      {list.map((s) => {
        const active = cur?.s.id === s.id && started && !done;
        return (
          <Card key={s.id} highlight={active ? t.accent : undefined} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <Text style={{ fontSize: 26 }}>{s.emoji}</Text>
            <View style={{ flex: 1 }}>
              <Txt variant="h3">{s.name}</Txt>
              <Txt variant="small">
                {s.seconds}s{s.perSide ? ' de cada lado' : ''}
              </Txt>
            </View>
          </Card>
        );
      })}
      {!done && (
        <Button label="Pular alongamento" variant="ghost" size="md" onPress={goHome} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  now: { alignItems: 'center', gap: 4, padding: 20, borderRadius: 28, borderWidth: 2 },
  emoji: { fontSize: 40 },
  label: { fontSize: 14, fontWeight: '900', letterSpacing: 1.5, textTransform: 'uppercase' },
  name: { color: palette.text, fontSize: 20, fontWeight: '800', textAlign: 'center' },
  big: { color: palette.text, fontSize: 72, fontWeight: '900', fontVariant: ['tabular-nums'], lineHeight: 80 },
});
