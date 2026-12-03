import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { platesPerSide } from '../lib/plates';
import { useTheme } from '../store/AppStore';
import { palette } from '../theme';
import { NumberField } from './NumberField';
import { Button, Chip, Txt } from './ui';

/** Anilhas comuns em academia (kg) e a cor usada no desenho. */
const PLATES: { kg: number; color: string; h: number }[] = [
  { kg: 25, color: '#E5484D', h: 110 },
  { kg: 20, color: '#3E7BFA', h: 104 },
  { kg: 15, color: '#F5B33A', h: 96 },
  { kg: 10, color: '#3DBE6E', h: 86 },
  { kg: 5, color: '#E8E8E8', h: 70 },
  { kg: 2.5, color: '#8A8F98', h: 58 },
  { kg: 1.25, color: '#5B6069', h: 48 },
];
const BARS = [20, 15, 10];

export function PlateCalculator({ visible, initial, onClose }: { visible: boolean; initial: number; onClose: () => void }) {
  const t = useTheme();
  const [total, setTotal] = useState(initial || 20);
  const [bar, setBar] = useState(20);
  const { plates, leftover } = platesPerSide(total, bar);
  const meta = (kg: number) => PLATES.find((p) => p.kg === kg)!;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={styles.sheet}>
        <View style={styles.handle} />
        <Txt variant="h2">Calculadora de anilhas</Txt>
        <NumberField label="Peso total (com a barra)" value={total} onChange={setTotal} step={2.5} min={0} max={500} unit="kg" decimals={2} />
        <Txt variant="small">Barra</Txt>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {BARS.map((b) => (
            <Chip key={b} label={`${b} kg`} selected={bar === b} onPress={() => setBar(b)} />
          ))}
        </View>

        {/* desenho da barra (um lado) */}
        <View style={styles.barRow}>
          <View style={styles.sleeveStart} />
          {plates.map((kg, i) => {
            const m = meta(kg);
            return (
              <View key={i} style={[styles.plate, { backgroundColor: m.color, height: m.h }]}>
                <Text style={[styles.plateText, { color: kg === 5 ? '#111' : '#fff' }]}>{kg}</Text>
              </View>
            );
          })}
          <View style={styles.sleeve} />
        </View>

        {total < bar ? (
          <Txt variant="small" style={{ color: palette.warn }}>
            O peso é menor que a barra sozinha.
          </Txt>
        ) : plates.length ? (
          <Text style={{ color: palette.text, fontSize: 16, fontWeight: '800', textAlign: 'center' }}>
            Em cada lado: <Text style={{ color: t.accent }}>{plates.join(' + ')} kg</Text>
          </Text>
        ) : (
          <Txt variant="small" style={{ textAlign: 'center' }}>
            Só a barra.
          </Txt>
        )}
        {leftover > 0 && total >= bar ? (
          <Txt variant="small" style={{ textAlign: 'center', color: palette.warn }}>
            Faltam {leftover} kg que não fecham com anilhas comuns — use {total - leftover} kg.
          </Txt>
        ) : null}
        <Button label="Fechar" variant="secondary" onPress={onClose} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' },
  sheet: { backgroundColor: palette.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, gap: 12, borderTopWidth: 1, borderColor: palette.border, width: '100%', maxWidth: 440, alignSelf: 'center' },
  handle: { width: 40, height: 5, borderRadius: 3, backgroundColor: palette.surface3, alignSelf: 'center', marginBottom: 4 },
  barRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', height: 124, gap: 3 },
  sleeveStart: { width: 14, height: 34, borderRadius: 3, backgroundColor: '#9AA0A8' },
  sleeve: { width: 46, height: 14, borderRadius: 3, backgroundColor: '#9AA0A8' },
  plate: { width: 22, borderRadius: 5, alignItems: 'center', justifyContent: 'center' },
  plateText: { fontSize: 9, fontWeight: '900', transform: [{ rotate: '-90deg' }], width: 40, textAlign: 'center' },
});
