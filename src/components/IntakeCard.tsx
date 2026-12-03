import { Pressable, StyleSheet, Text, View } from 'react-native';

import { dayKey } from '../lib/dates';
import { useStore, useTheme } from '../store/AppStore';
import { palette } from '../theme';
import { Card, Icon, ProgressBar } from './ui';

const CUP_ML = 250;

/** Contador rápido de água e proteína do dia. */
export function IntakeCard({ waterL, proteinG }: { waterL: number; proteinG?: number }) {
  const t = useTheme();
  const { intake, addIntake } = useStore();
  const today = dayKey();
  const cur = intake[today] ?? { water: 0, protein: 0 };
  const cupsGoal = Math.ceil((waterL * 1000) / CUP_ML);
  const liters = (cur.water * CUP_ML) / 1000;

  return (
    <Card style={{ gap: 14 }}>
      {/* água */}
      <View style={{ gap: 8 }}>
        <View style={styles.head}>
          <Icon name="water" size={18} color="#2EE6FF" />
          <Text style={styles.title}>Água</Text>
          <Text style={styles.value}>
            {liters.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} / {waterL.toLocaleString('pt-BR')} L
          </Text>
        </View>
        <View style={styles.cups}>
          {Array.from({ length: cupsGoal }, (_, i) => (
            <Pressable key={i} onPress={() => addIntake(today, { water: i < cur.water ? -(cur.water - i) : i + 1 - cur.water })} hitSlop={2}>
              <Icon name={i < cur.water ? 'water' : 'water-outline'} size={22} color={i < cur.water ? '#2EE6FF' : palette.faint} />
            </Pressable>
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable onPress={() => addIntake(today, { water: 1 })} style={styles.btn}>
            <Text style={styles.btnText}>+1 copo (250 ml)</Text>
          </Pressable>
          <Pressable onPress={() => addIntake(today, { water: -1 })} style={[styles.btn, { flex: 0, paddingHorizontal: 14 }]}>
            <Icon name="remove" size={16} color={palette.text} />
          </Pressable>
        </View>
      </View>

      {/* proteína */}
      {proteinG ? (
        <View style={{ gap: 8 }}>
          <View style={styles.head}>
            <Icon name="nutrition" size={18} color="#4DA3FF" />
            <Text style={styles.title}>Proteína</Text>
            <Text style={styles.value}>
              {cur.protein} / {proteinG} g
            </Text>
          </View>
          <ProgressBar value={cur.protein / proteinG} color="#4DA3FF" />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {[10, 20, 30].map((g) => (
              <Pressable key={g} onPress={() => addIntake(today, { protein: g })} style={styles.btn}>
                <Text style={styles.btnText}>+{g} g</Text>
              </Pressable>
            ))}
            <Pressable onPress={() => addIntake(today, { protein: -10 })} style={[styles.btn, { flex: 0, paddingHorizontal: 14 }]}>
              <Icon name="remove" size={16} color={palette.text} />
            </Pressable>
          </View>
          <Text style={styles.hint}>Referência: 100 g de frango ≈ 30 g · 1 ovo ≈ 6 g · 1 scoop de whey ≈ 24 g · 1 copo de leite ≈ 8 g</Text>
        </View>
      ) : null}
      {cur.water >= cupsGoal && (!proteinG || cur.protein >= proteinG) ? (
        <Text style={[styles.hint, { color: t.accent, fontWeight: '800' }]}>Metas de hoje batidas! 🎉</Text>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flex: 1, color: palette.text, fontSize: 15, fontWeight: '800' },
  value: { color: palette.muted, fontSize: 13, fontWeight: '800' },
  cups: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  btn: { flex: 1, height: 36, borderRadius: 12, backgroundColor: palette.surface2, alignItems: 'center', justifyContent: 'center' },
  btnText: { color: palette.text, fontSize: 13, fontWeight: '800' },
  hint: { color: palette.muted, fontSize: 11 },
});
