import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { useTheme } from '../store/AppStore';
import { palette, radius } from '../theme';
import { Icon } from './ui';

export function NumberField({
  label,
  value,
  onChange,
  step = 1,
  min = 0,
  max = 999,
  unit,
  decimals = 0,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  step?: number;
  min?: number;
  max?: number;
  unit?: string;
  decimals?: number;
}) {
  const t = useTheme();
  const clamp = (v: number) => Math.max(min, Math.min(max, Math.round(v * 10 ** decimals) / 10 ** decimals));
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.row}>
        <Pressable onPress={() => onChange(clamp(value - step))} style={styles.btn} hitSlop={6}>
          <Icon name="remove" size={20} color={t.text} />
        </Pressable>
        <View style={styles.valueWrap}>
          <TextInput
            value={String(value)}
            onChangeText={(s) => {
              const n = parseFloat(s.replace(',', '.'));
              if (!Number.isNaN(n)) onChange(Math.min(max, n));
              else if (s === '') onChange(min);
            }}
            onBlur={() => onChange(clamp(value))}
            keyboardType="decimal-pad"
            selectTextOnFocus
            style={[styles.input, { color: t.text }]}
          />
          {unit ? <Text style={styles.unit}>{unit}</Text> : null}
        </View>
        <Pressable onPress={() => onChange(clamp(value + step))} style={[styles.btn, { backgroundColor: t.accent }]} hitSlop={6}>
          <Icon name="add" size={20} color={t.onAccent} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { backgroundColor: palette.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: palette.border, padding: 14, gap: 10 },
  label: { color: palette.muted, fontSize: 12, fontWeight: '800', letterSpacing: 1.2, textTransform: 'uppercase' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  btn: { width: 44, height: 44, borderRadius: 14, backgroundColor: palette.surface3, alignItems: 'center', justifyContent: 'center' },
  valueWrap: { flex: 1, flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', gap: 4 },
  input: { fontSize: 30, fontWeight: '900', textAlign: 'center', minWidth: 60, padding: 0, letterSpacing: -1 },
  unit: { color: palette.muted, fontSize: 15, fontWeight: '700' },
});
