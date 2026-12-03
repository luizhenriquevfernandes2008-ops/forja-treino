import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Card, IconButton, ProgressBar, Screen, SectionHeader, Txt } from '../components/ui';
import { achievementStates } from '../lib/achievements';
import { useStore, useTheme } from '../store/AppStore';
import { alpha, palette } from '../theme';

export default function AchievementsScreen() {
  const t = useTheme();
  const { history, cardio, measures, photos, plan } = useStore();
  const states = achievementStates({ history, cardio, measures, photos, planDays: plan?.days.length ?? 0 });
  const done = states.filter((s) => s.done);
  const pending = states.filter((s) => !s.done).sort((a, b) => b.value / b.goal - a.value / a.goal);

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <IconButton icon="chevron-back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))} />
        <Txt variant="h1" style={{ flex: 1 }}>
          Conquistas
        </Txt>
      </View>
      <Card style={{ gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
          <Txt variant="display" color={t.accent}>
            {done.length}
          </Txt>
          <Txt variant="muted">de {states.length} desbloqueadas</Txt>
        </View>
        <ProgressBar value={done.length / states.length} />
      </Card>

      {done.length > 0 && (
        <>
          <SectionHeader title="Desbloqueadas" />
          <View style={styles.grid}>
            {done.map(({ a }) => (
              <View key={a.id} style={[styles.badge, { borderColor: alpha(t.accent, 0.5), backgroundColor: alpha(t.accent, 0.08) }]}>
                <Text style={styles.emoji}>{a.emoji}</Text>
                <Text style={styles.title} numberOfLines={2}>
                  {a.title}
                </Text>
                <Text style={styles.desc} numberOfLines={2}>
                  {a.desc}
                </Text>
              </View>
            ))}
          </View>
        </>
      )}

      <SectionHeader title="Próximas" />
      {pending.map(({ a, value, goal }) => (
        <Card key={a.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Text style={[styles.emoji, { opacity: 0.45 }]}>{a.emoji}</Text>
          <View style={{ flex: 1, gap: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <Txt variant="h3" style={{ flex: 1 }} numberOfLines={1}>
                {a.title}
              </Txt>
              <Text style={{ color: palette.muted, fontWeight: '800', fontSize: 12 }}>
                {value.toLocaleString('pt-BR')}/{goal.toLocaleString('pt-BR')}
              </Text>
            </View>
            <Txt variant="small">{a.desc}</Txt>
            <ProgressBar value={value / goal} height={4} />
          </View>
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  badge: { width: '31%', flexGrow: 1, alignItems: 'center', gap: 4, padding: 12, borderRadius: 18, borderWidth: 1 },
  emoji: { fontSize: 30 },
  title: { color: palette.text, fontSize: 13, fontWeight: '800', textAlign: 'center' },
  desc: { color: palette.muted, fontSize: 11, textAlign: 'center' },
});
