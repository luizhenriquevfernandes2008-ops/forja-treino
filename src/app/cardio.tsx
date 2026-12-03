import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { NumberField } from '../components/NumberField';
import { Button, Card, Chip, Icon, IconButton, ProgressBar, Screen, SectionHeader, Txt } from '../components/ui';
import { CARDIO_KINDS, INTENSITIES, cardioKcal, cardioLabel } from '../lib/cardio';
import { formatDate, startOfWeek } from '../lib/dates';
import { useStore, useTheme } from '../store/AppStore';
import { alpha, palette } from '../theme';
import type { CardioKind, CardioLog } from '../types';

/** Meta da OMS: 150 minutos de atividade moderada por semana. */
const WEEK_GOAL = 150;

export default function CardioScreen() {
  const t = useTheme();
  const { profile, cardio, addCardio, deleteCardio } = useStore();
  const [kind, setKind] = useState<CardioKind>('caminhada');
  const [minutes, setMinutes] = useState(30);
  const [distance, setDistance] = useState(0);
  const [intensity, setIntensity] = useState<CardioLog['intensity']>('moderada');
  const [saved, setSaved] = useState(false);

  const weight = profile?.weight ?? 70;
  const kcal = cardioKcal(kind, intensity, minutes, weight);
  const hasDistance = CARDIO_KINDS.find((k) => k.id === kind)?.distance;
  const weekStart = startOfWeek();
  const weekMin = cardio.filter((c) => new Date(c.date) >= weekStart).reduce((a, c) => a + c.minutes * (c.intensity === 'intensa' ? 2 : 1), 0);

  const save = () => {
    addCardio({
      id: `${Date.now()}`,
      date: new Date().toISOString(),
      kind,
      minutes,
      intensity,
      kcal,
      ...(hasDistance && distance > 0 ? { distanceKm: distance } : null),
    });
    setSaved(true);
    setDistance(0);
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={styles.header}>
        <IconButton icon="chevron-back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))} />
        <Txt variant="h1" style={{ flex: 1 }}>
          Cardio
        </Txt>
      </View>

      <Card style={{ gap: 8 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <Txt variant="label">Esta semana</Txt>
          <Text style={{ color: t.accent, fontWeight: '900' }}>
            {weekMin}/{WEEK_GOAL} min
          </Text>
        </View>
        <ProgressBar value={weekMin / WEEK_GOAL} />
        <Txt variant="small">A recomendação da OMS é de 150 min de atividade moderada por semana (cada minuto intenso conta como 2).</Txt>
      </Card>

      <SectionHeader title="Registrar atividade" />
      <View style={styles.kinds}>
        {CARDIO_KINDS.map((k) => {
          const sel = k.id === kind;
          return (
            <Pressable key={k.id} onPress={() => setKind(k.id)} style={[styles.kind, sel && { borderColor: t.accent, backgroundColor: alpha(t.accent, 0.12) }]}>
              <Icon name={k.icon} size={22} color={sel ? t.accent : palette.muted} />
              <Text style={[styles.kindText, sel && { color: t.text }]}>{k.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <NumberField label="Duração" value={minutes} onChange={setMinutes} step={5} min={1} max={600} unit="min" />
      {hasDistance ? <NumberField label="Distância (opcional)" value={distance} onChange={setDistance} step={0.5} min={0} max={300} unit="km" decimals={1} /> : null}
      <Txt variant="small">Intensidade</Txt>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {INTENSITIES.map((i) => (
          <Chip key={i.id} label={i.label} selected={intensity === i.id} onPress={() => setIntensity(i.id)} />
        ))}
      </View>
      <Txt variant="small">{INTENSITIES.find((i) => i.id === intensity)?.desc}</Txt>
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Icon name="flame" size={22} color={t.accent} />
        <Txt variant="body" style={{ flex: 1 }}>
          Gasto estimado
        </Txt>
        <Txt variant="h2" color={t.accent}>
          ~{kcal} kcal
        </Txt>
      </Card>
      <Button label={saved ? 'Salvo! Registrar outra' : 'Salvar atividade'} icon="checkmark" onPress={save} />

      <SectionHeader title="Histórico" />
      {cardio.length ? (
        cardio.slice(0, 20).map((c) => (
          <Card key={c.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={[styles.icon, { backgroundColor: alpha(t.accent, 0.12) }]}>
              <Icon name={CARDIO_KINDS.find((k) => k.id === c.kind)?.icon ?? 'pulse'} size={20} color={t.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Txt variant="h3">{cardioLabel(c.kind)}</Txt>
              <Txt variant="small">
                {formatDate(c.date)} · {c.minutes} min{c.distanceKm ? ` · ${c.distanceKm} km` : ''} · {c.intensity} · ~{c.kcal} kcal
              </Txt>
            </View>
            <Pressable onPress={() => deleteCardio(c.id)} hitSlop={8}>
              <Icon name="trash-outline" size={18} color={palette.faint} />
            </Pressable>
          </Card>
        ))
      ) : (
        <Txt variant="small">Nenhuma atividade registrada ainda.</Txt>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  kinds: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  kind: { width: '23%', flexGrow: 1, alignItems: 'center', gap: 4, paddingVertical: 12, borderRadius: 14, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface },
  kindText: { color: palette.muted, fontSize: 12, fontWeight: '700' },
  icon: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
