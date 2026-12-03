import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '../store/AppStore';
import { alpha, palette } from '../theme';
import type { CheckIn } from '../types';
import { Button, Card, Icon, Txt } from './ui';

const QUESTIONS: { key: 'sleep' | 'soreness' | 'energy'; label: string; options: [string, string, string] }[] = [
  { key: 'sleep', label: 'Como dormiu?', options: ['😴 Mal', '🙂 Ok', '😃 Bem'] },
  { key: 'soreness', label: 'Dor muscular?', options: ['🤕 Muita', '😐 Pouca', '💪 Nenhuma'] },
  { key: 'energy', label: 'Energia hoje?', options: ['🪫 Baixa', '🔋 Normal', '⚡ Alta'] },
];

export type CheckInVerdict = 'light' | 'normal' | 'great';

/** Dia ruim (pouco sono, muita dor ou pouca energia somados) pede um treino mais leve. */
export function verdictFor(c: Pick<CheckIn, 'sleep' | 'soreness' | 'energy'>): CheckInVerdict {
  const score = c.sleep + c.soreness + c.energy;
  if (score <= 2 || c.soreness === 0) return 'light';
  if (score >= 5) return 'great';
  return 'normal';
}

/** Perguntas rápidas antes do treino. */
export function CheckInCard({ onDone, onSkip }: { onDone: (c: Pick<CheckIn, 'sleep' | 'soreness' | 'energy'>) => void; onSkip: () => void }) {
  const t = useTheme();
  const [ans, setAns] = useState<Partial<Record<'sleep' | 'soreness' | 'energy', number>>>({});
  const complete = ans.sleep !== undefined && ans.soreness !== undefined && ans.energy !== undefined;

  return (
    <Card highlight={t.accent} style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Icon name="pulse" size={18} color={t.accent} />
        <Txt variant="h3" style={{ flex: 1 }}>
          Como você está hoje?
        </Txt>
        <Pressable onPress={onSkip} hitSlop={8}>
          <Text style={{ color: palette.muted, fontWeight: '700', fontSize: 13 }}>Pular</Text>
        </Pressable>
      </View>
      {QUESTIONS.map((q) => (
        <View key={q.key} style={{ gap: 6 }}>
          <Txt variant="small">{q.label}</Txt>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {q.options.map((o, i) => {
              const sel = ans[q.key] === i;
              return (
                <Pressable key={o} onPress={() => setAns((a) => ({ ...a, [q.key]: i }))} style={[styles.opt, sel && { backgroundColor: alpha(t.accent, 0.18), borderColor: t.accent }]}>
                  <Text style={[styles.optText, sel && { color: t.text }]}>{o}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}
      <Button label="Confirmar" size="md" disabled={!complete} onPress={() => complete && onDone({ sleep: ans.sleep!, soreness: ans.soreness!, energy: ans.energy! })} />
    </Card>
  );
}

const styles = StyleSheet.create({
  opt: { flex: 1, height: 38, borderRadius: 12, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface2, alignItems: 'center', justifyContent: 'center' },
  optText: { color: palette.muted, fontSize: 13, fontWeight: '700' },
});
