import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '../store/AppStore';
import { alpha, palette } from '../theme';

export interface BarDatum {
  label: string;
  value: number;
  highlight?: boolean;
}

/** Gráfico de barras simples feito com Views (funciona em mobile e web). */
export function BarChart({ data, height = 120, unit = '', color }: { data: BarDatum[]; height?: number; unit?: string; color?: string }) {
  const t = useTheme();
  const c = color ?? t.accent;
  const max = Math.max(1, ...data.map((d) => d.value));
  if (!data.length) {
    return (
      <View style={[styles.empty, { height }]}>
        <Text style={styles.emptyText}>Sem dados ainda</Text>
      </View>
    );
  }
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, height: height + 36 }}>
      {data.map((d, i) => {
        const h = Math.max(4, (d.value / max) * height);
        const strong = d.highlight ?? i === data.length - 1;
        return (
          <View key={i} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
            <Text style={[styles.value, { color: strong ? c : palette.muted }]} numberOfLines={1}>
              {d.value ? `${Math.round(d.value * 10) / 10}${unit}` : ''}
            </Text>
            <View style={{ width: '100%', maxWidth: 34, height: h, borderRadius: 8, backgroundColor: strong ? c : alpha(c, 0.25) }} />
            <Text style={styles.label} numberOfLines={1}>
              {d.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  value: { fontSize: 10, fontWeight: '800' },
  label: { color: palette.faint, fontSize: 10, fontWeight: '700' },
  empty: { alignItems: 'center', justifyContent: 'center', borderRadius: 14, borderWidth: 1, borderStyle: 'dashed', borderColor: palette.border },
  emptyText: { color: palette.faint, fontSize: 13 },
});
