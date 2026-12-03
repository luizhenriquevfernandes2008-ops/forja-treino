import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useStore, useTheme } from '../store/AppStore';
import { ACCENTS, BACKGROUNDS, CARD_STYLES, FONTS, alpha, onColor, palette } from '../theme';
import type { Profile } from '../types';
import { Avatar } from './Avatar';
import { Card, Icon, Txt } from './ui';

type Look = Required<Pick<Profile, 'accent' | 'bgTheme' | 'font' | 'cardStyle'>>;

/** Combinações prontas de cor + fundo + fonte + estilo. */
const PRESETS: { name: string; emoji: string; look: Look }[] = [
  { name: 'Neon', emoji: '⚡', look: { accent: '#C6FF3D', bgTheme: 'carbono', font: 'padrao', cardStyle: 'contorno' } },
  { name: 'Fogo', emoji: '🔥', look: { accent: '#FF7A1A', bgTheme: 'grafite', font: 'esportiva', cardStyle: 'gradiente' } },
  { name: 'Oceano', emoji: '🌊', look: { accent: '#2EE6FF', bgTheme: 'meianoite', font: 'tecnica', cardStyle: 'solido' } },
  { name: 'Realeza', emoji: '👑', look: { accent: '#A77BFF', bgTheme: 'ameixa', font: 'arredondada', cardStyle: 'gradiente' } },
  { name: 'Selva', emoji: '🌿', look: { accent: '#2BD97C', bgTheme: 'floresta', font: 'condensada', cardStyle: 'contorno' } },
  { name: 'Minimal', emoji: '🖤', look: { accent: '#E8EEF5', bgTheme: 'oled', font: 'padrao', cardStyle: 'contorno' } },
  { name: 'Sangue', emoji: '🩸', look: { accent: '#FF4545', bgTheme: 'oled', font: 'condensada', cardStyle: 'gradiente' } },
  { name: 'Ouro', emoji: '🏆', look: { accent: '#FFD23D', bgTheme: 'carbono', font: 'esportiva', cardStyle: 'solido' } },
];

/** Prévia + escolhas de cor, fundo, fonte e estilo dos destaques. */
export function ThemeEditor() {
  const t = useTheme();
  const { profile, updateProfile } = useStore();
  if (!profile) return null;
  const cur: Look = { accent: t.accent, bgTheme: profile.bgTheme ?? 'carbono', font: t.font.id, cardStyle: t.cardStyle };
  const same = (l: Look) => l.accent === cur.accent && l.bgTheme === cur.bgTheme && l.font === cur.font && l.cardStyle === cur.cardStyle;

  return (
    <View style={{ gap: 14 }}>
      {/* prévia */}
      <View style={[styles.preview, { backgroundColor: t.bg, borderColor: t.border }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Avatar size={40} />
          <View style={{ flex: 1 }}>
            <Txt variant="small">Boa noite,</Txt>
            <Txt variant="h2">{profile.name}</Txt>
          </View>
          <View style={[styles.pill, { backgroundColor: alpha(t.accent, 0.14) }]}>
            <Icon name="flame" size={14} color={t.accent} />
            <Text style={{ color: t.accent, fontWeight: '900' }}>7</Text>
          </View>
        </View>
        <Card highlight={t.accent} style={{ gap: 8 }}>
          <Text style={[styles.tag, { color: t.accent, backgroundColor: alpha(t.accent, 0.14) }]}>TREINO DE HOJE</Text>
          <Txt variant="display">A · Push</Txt>
          <View style={[styles.btn, { backgroundColor: t.accent }]}>
            <Icon name="play" size={16} color={t.onAccent} />
            <Text style={{ color: t.onAccent, fontWeight: '900' }}>Iniciar treino</Text>
          </View>
        </Card>
      </View>

      <Card style={{ gap: 16 }}>
        <Txt variant="label">Temas prontos</Txt>
        <View style={styles.grid}>
          {PRESETS.map((p) => {
            const bg = BACKGROUNDS.find((b) => b.id === p.look.bgTheme)!;
            const sel = same(p.look);
            return (
              <Pressable key={p.name} onPress={() => updateProfile(p.look)} style={[styles.preset, { borderColor: sel ? p.look.accent : t.border }]}>
                <LinearGradient colors={[bg.surface2, bg.bg]} style={StyleSheet.absoluteFill} />
                <View style={[styles.presetDot, { backgroundColor: p.look.accent }]}>
                  <Text style={{ fontSize: 14 }}>{p.emoji}</Text>
                </View>
                <Text style={[styles.presetName, { color: sel ? p.look.accent : palette.text }]}>{p.name}</Text>
              </Pressable>
            );
          })}
        </View>

        <Txt variant="label">Cor de destaque</Txt>
        <View style={styles.grid}>
          {ACCENTS.map((a) => {
            const sel = t.accent === a.color;
            return (
              <Pressable key={a.id} onPress={() => updateProfile({ accent: a.color })} style={styles.swatchWrap}>
                <View style={[styles.swatch, { backgroundColor: a.color }, sel && { borderWidth: 3, borderColor: palette.text }]}>
                  {sel ? <Icon name="checkmark" size={18} color={onColor(a.color)} /> : null}
                </View>
                <Text style={styles.small}>{a.name}</Text>
              </Pressable>
            );
          })}
        </View>

        <Txt variant="label">Fundo</Txt>
        <View style={styles.grid}>
          {BACKGROUNDS.map((b) => {
            const sel = (profile.bgTheme ?? 'carbono') === b.id;
            return (
              <Pressable key={b.id} onPress={() => updateProfile({ bgTheme: b.id })} style={[styles.bgTile, { backgroundColor: b.bg, borderColor: sel ? t.accent : b.border }]}>
                <View style={[styles.bgBar, { backgroundColor: b.surface2 }]} />
                <View style={[styles.bgBar, { backgroundColor: b.surface3, width: '60%' }]} />
                <Text style={[styles.small, { color: sel ? t.accent : palette.text, marginTop: 4 }]}>{b.name}</Text>
              </Pressable>
            );
          })}
        </View>

        <Txt variant="label">Fonte dos títulos</Txt>
        <View style={styles.grid}>
          {FONTS.map((f) => {
            const sel = t.font.id === f.id;
            return (
              <Pressable
                key={f.id}
                onPress={() => updateProfile({ font: f.id })}
                style={[styles.fontTile, { borderColor: sel ? t.accent : t.border, backgroundColor: sel ? alpha(t.accent, 0.1) : t.surface2 }]}
              >
                <Text style={[styles.fontSample, f.family ? { fontFamily: f.heavy, fontWeight: 'normal' } : null, f.id === 'condensada' && { fontSize: 26 }]}>Aa 123</Text>
                <Text style={[styles.small, sel && { color: t.accent }]}>{f.name}</Text>
              </Pressable>
            );
          })}
        </View>

        <Txt variant="label">Estilo dos destaques</Txt>
        <View style={{ gap: 8 }}>
          {CARD_STYLES.map((c) => {
            const sel = t.cardStyle === c.id;
            return (
              <Pressable key={c.id} onPress={() => updateProfile({ cardStyle: c.id })} style={[styles.styleRow, { borderColor: sel ? t.accent : t.border }]}>
                <View
                  style={[
                    styles.styleSample,
                    c.id === 'contorno' && { borderColor: alpha(t.accent, 0.6), backgroundColor: alpha(t.accent, 0.06) },
                    c.id === 'solido' && { borderColor: alpha(t.accent, 0.7), backgroundColor: alpha(t.accent, 0.22) },
                    c.id === 'gradiente' && { borderColor: alpha(t.accent, 0.45), overflow: 'hidden' },
                  ]}
                >
                  {c.id === 'gradiente' && <LinearGradient colors={[alpha(t.accent, 0.4), alpha(t.accent, 0.02)]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />}
                </View>
                <View style={{ flex: 1 }}>
                  <Txt variant="h3">{c.name}</Txt>
                  <Txt variant="small">{c.desc}</Txt>
                </View>
                {sel && <Icon name="checkmark-circle" size={22} color={t.accent} />}
              </Pressable>
            );
          })}
        </View>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  preview: { gap: 12, padding: 14, borderRadius: 24, borderWidth: 1 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, height: 28, borderRadius: 14 },
  tag: { alignSelf: 'flex-start', fontSize: 10, fontWeight: '900', letterSpacing: 0.8, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, overflow: 'hidden' },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 42, borderRadius: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  preset: { width: '22%', flexGrow: 1, alignItems: 'center', gap: 6, paddingVertical: 12, borderRadius: 16, borderWidth: 2, overflow: 'hidden' },
  presetDot: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  presetName: { fontSize: 12, fontWeight: '800' },
  swatchWrap: { width: '13.5%', alignItems: 'center', gap: 4 },
  swatch: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  small: { color: palette.muted, fontSize: 11, fontWeight: '700' },
  bgTile: { width: '30%', flexGrow: 1, padding: 10, borderRadius: 14, borderWidth: 2, gap: 5 },
  bgBar: { height: 8, borderRadius: 4, width: '100%' },
  fontTile: { width: '30%', flexGrow: 1, alignItems: 'center', gap: 2, paddingVertical: 12, borderRadius: 14, borderWidth: 1.5 },
  fontSample: { color: palette.text, fontSize: 22, fontWeight: '900' },
  styleRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 14, borderWidth: 1.5 },
  styleSample: { width: 46, height: 34, borderRadius: 10, borderWidth: 1.5 },
});
