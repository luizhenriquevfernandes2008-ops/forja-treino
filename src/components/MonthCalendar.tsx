import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { WEEKDAYS_SHORT } from '../data/options';
import { cardioLabel } from '../lib/cardio';
import { dayKey, formatDuration, weekdayIndex } from '../lib/dates';
import { volume } from '../lib/progression';
import { useStore, useTheme } from '../store/AppStore';
import { alpha, palette } from '../theme';
import { Card, Icon, Txt } from './ui';

const MONTHS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

/** Calendário do mês: dias com treino coloridos pelo volume, ponto azul para cardio. */
export function MonthCalendar() {
  const t = useTheme();
  const { history, cardio } = useStore();
  const [base, setBase] = useState(() => {
    const d = new Date();
    return { y: d.getFullYear(), m: d.getMonth() };
  });
  const [selected, setSelected] = useState(() => dayKey());

  const first = new Date(base.y, base.m, 1);
  const daysInMonth = new Date(base.y, base.m + 1, 0).getDate();
  const offset = weekdayIndex(first);
  const todayKey = dayKey();

  const byDay = new Map<string, { vol: number; count: number }>();
  history.forEach((w) => {
    const k = dayKey(new Date(w.date));
    const cur = byDay.get(k) ?? { vol: 0, count: 0 };
    byDay.set(k, { vol: cur.vol + w.exercises.reduce((a, e) => a + volume(e), 0), count: cur.count + 1 });
  });
  const cardioDays = new Set(cardio.map((c) => dayKey(new Date(c.date))));
  const maxVol = Math.max(1, ...[...byDay.values()].map((v) => v.vol));

  const monthPrefix = `${base.y}-${String(base.m + 1).padStart(2, '0')}`;
  const monthWorkouts = history.filter((w) => dayKey(new Date(w.date)).startsWith(monthPrefix)).length;
  const monthCardio = cardio.filter((c) => dayKey(new Date(c.date)).startsWith(monthPrefix)).length;

  const shift = (d: number) =>
    setBase((b) => {
      const n = new Date(b.y, b.m + d, 1);
      return { y: n.getFullYear(), m: n.getMonth() };
    });

  const cells: (number | null)[] = [...Array.from({ length: offset }, () => null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);

  const selWorkouts = history.filter((w) => dayKey(new Date(w.date)) === selected);
  const selCardio = cardio.filter((c) => dayKey(new Date(c.date)) === selected);
  const [sy, sm, sd] = selected.split('-').map(Number);

  return (
    <Card style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Pressable onPress={() => shift(-1)} hitSlop={10} style={styles.nav}>
          <Icon name="chevron-back" size={18} color={palette.text} />
        </Pressable>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Txt variant="h3">
            {MONTHS[base.m]} {base.y}
          </Txt>
          <Txt variant="small">
            {monthWorkouts} treino{monthWorkouts === 1 ? '' : 's'} · {monthCardio} cardio
          </Txt>
        </View>
        <Pressable onPress={() => shift(1)} hitSlop={10} style={styles.nav}>
          <Icon name="chevron-forward" size={18} color={palette.text} />
        </Pressable>
      </View>

      <View style={styles.row}>
        {WEEKDAYS_SHORT.map((d, i) => (
          <Text key={i} style={styles.wd}>
            {d}
          </Text>
        ))}
      </View>
      {Array.from({ length: cells.length / 7 }, (_, r) => (
        <View key={r} style={styles.row}>
          {cells.slice(r * 7, r * 7 + 7).map((day, i) => {
            if (!day) return <View key={i} style={styles.cell} />;
            const k = `${monthPrefix}-${String(day).padStart(2, '0')}`;
            const w = byDay.get(k);
            const level = w ? 0.25 + 0.65 * Math.min(1, w.vol / maxVol) : 0;
            const isSel = k === selected;
            return (
              <Pressable
                key={i}
                onPress={() => setSelected(k)}
                style={[
                  styles.cell,
                  styles.day,
                  w && { backgroundColor: alpha(t.accent, level) },
                  k === todayKey && { borderColor: palette.text, borderWidth: 1.5 },
                  isSel && { borderColor: t.accent, borderWidth: 2 },
                ]}
              >
                <Text style={[styles.dayText, w && { color: level > 0.55 ? t.onAccent : palette.text, fontWeight: '900' }]}>{day}</Text>
                {cardioDays.has(k) && <View style={styles.cardioDot} />}
              </Pressable>
            );
          })}
        </View>
      ))}

      <View style={{ flexDirection: 'row', gap: 14, justifyContent: 'center' }}>
        <View style={styles.legend}>
          <View style={[styles.legendBox, { backgroundColor: alpha(t.accent, 0.7) }]} />
          <Text style={styles.legendText}>Treino (mais forte = mais volume)</Text>
        </View>
        <View style={styles.legend}>
          <View style={[styles.cardioDot, { position: 'relative', bottom: 0 }]} />
          <Text style={styles.legendText}>Cardio</Text>
        </View>
      </View>

      <View style={{ gap: 6, paddingTop: 6, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.border }}>
        <Txt variant="label">{`${String(sd).padStart(2, '0')}/${String(sm).padStart(2, '0')}/${sy}`}</Txt>
        {selWorkouts.map((w) => (
          <Text key={w.id} style={styles.item}>
            🏋️ {w.title} · {formatDuration(w.durationSec)} · {Math.round(w.exercises.reduce((a, e) => a + volume(e), 0))} kg
          </Text>
        ))}
        {selCardio.map((c) => (
          <Text key={c.id} style={styles.item}>
            ❤️ {cardioLabel(c.kind)} · {c.minutes} min · ~{c.kcal} kcal
          </Text>
        ))}
        {!selWorkouts.length && !selCardio.length && <Txt variant="small">Nada registrado neste dia.</Txt>}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  nav: { width: 34, height: 34, borderRadius: 17, backgroundColor: palette.surface2, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', gap: 4 },
  wd: { flex: 1, textAlign: 'center', color: palette.faint, fontSize: 11, fontWeight: '800' },
  cell: { flex: 1, aspectRatio: 1 },
  day: { borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.surface2, borderWidth: 1, borderColor: 'transparent' },
  dayText: { color: palette.muted, fontSize: 13, fontWeight: '700' },
  cardioDot: { position: 'absolute', bottom: 4, width: 6, height: 6, borderRadius: 3, backgroundColor: '#4DA3FF' },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendBox: { width: 12, height: 12, borderRadius: 3 },
  legendText: { color: palette.muted, fontSize: 11, fontWeight: '600' },
  item: { color: palette.text, fontSize: 13, fontWeight: '600' },
});
