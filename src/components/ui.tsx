import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '../store/AppStore';
import { alpha, palette, radius } from '../theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export function Icon({ name, size = 20, color = palette.text, style }: { name: string; size?: number; color?: string; style?: StyleProp<TextStyle> }) {
  return <Ionicons name={name as IconName} size={size} color={color} style={style} />;
}

export function Screen({
  children,
  scroll = true,
  edges = ['top'],
  contentStyle,
  footer,
}: {
  children: ReactNode;
  scroll?: boolean;
  edges?: ('top' | 'bottom')[];
  contentStyle?: StyleProp<ViewStyle>;
  footer?: ReactNode;
}) {
  const t = useTheme();
  return (
    <SafeAreaView edges={edges} style={{ flex: 1, backgroundColor: t.bg }}>
      {scroll ? (
        <ScrollView contentContainerStyle={[styles.content, contentStyle]} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1 }, contentStyle]}>{children}</View>
      )}
      {footer}
    </SafeAreaView>
  );
}

type TxtVariant = 'display' | 'h1' | 'h2' | 'h3' | 'body' | 'small' | 'label' | 'muted';
export function Txt({
  children,
  variant = 'body',
  color,
  style,
  numberOfLines,
}: {
  children: ReactNode;
  variant?: TxtVariant;
  color?: string;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
}) {
  const t = useTheme();
  // fonte da identidade visual: só nos títulos
  const heading = variant === 'display' || variant === 'h1' || variant === 'h2' || variant === 'h3';
  const family = heading ? (variant === 'display' || variant === 'h1' ? t.font.heavy : t.font.family) : undefined;
  const fontStyle: TextStyle | null = family
    ? {
        fontFamily: family,
        fontWeight: 'normal',
        letterSpacing: t.font.upper ? 0.5 : 0,
        ...(t.font.id === 'condensada' ? { fontSize: (txt[variant].fontSize ?? 16) * 1.18 } : null),
      }
    : null;
  return (
    <Text numberOfLines={numberOfLines} style={[txt[variant], fontStyle, color ? { color } : null, style]}>
      {children}
    </Text>
  );
}

export function Card({ children, style, onPress, highlight }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; highlight?: string }) {
  const t = useTheme();
  const hl = highlight
    ? t.cardStyle === 'solido'
      ? { borderColor: alpha(highlight, 0.7), backgroundColor: alpha(highlight, 0.16) }
      : t.cardStyle === 'gradiente'
        ? { borderColor: alpha(highlight, 0.45), backgroundColor: t.surface, overflow: 'hidden' as const }
        : { borderColor: alpha(highlight, 0.5), backgroundColor: alpha(highlight, 0.06) }
    : null;
  const base = [styles.card, { backgroundColor: t.surface, borderColor: t.border }, hl, style];
  const glow =
    highlight && t.cardStyle === 'gradiente' ? (
      <LinearGradient colors={[alpha(highlight, 0.28), alpha(highlight, 0.04)]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} pointerEvents="none" />
    ) : null;
  if (!onPress)
    return (
      <View style={base}>
        {glow}
        {children}
      </View>
    );
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [base, pressed && { opacity: 0.85, transform: [{ scale: 0.99 }] }]}>
      {glow}
      {children}
    </Pressable>
  );
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  disabled,
  style,
  size = 'lg',
}: {
  label: string;
  onPress?: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  icon?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  size?: 'md' | 'lg';
}) {
  const t = useTheme();
  const bg = variant === 'primary' ? t.accent : variant === 'secondary' ? t.surface2 : variant === 'danger' ? alpha(t.danger, 0.15) : 'transparent';
  const fg = variant === 'primary' ? t.onAccent : variant === 'danger' ? t.danger : t.text;
  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      style={({ pressed }) => [
        styles.button,
        size === 'md' && { height: 44, paddingHorizontal: 16 },
        { backgroundColor: bg, opacity: disabled ? 0.4 : pressed ? 0.85 : 1 },
        variant === 'secondary' && { borderWidth: 1, borderColor: t.border },
        pressed && !disabled && { transform: [{ scale: 0.98 }] },
        style,
      ]}
    >
      {icon ? <Icon name={icon} size={size === 'md' ? 18 : 20} color={fg} /> : null}
      <Text style={[styles.buttonLabel, { color: fg }, size === 'md' && { fontSize: 15 }]}>{label}</Text>
    </Pressable>
  );
}

export function IconButton({ icon, onPress, color, size = 22, style }: { icon: string; onPress?: () => void; color?: string; size?: number; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} hitSlop={8} style={({ pressed }) => [styles.iconButton, { backgroundColor: t.surface2 }, pressed && { opacity: 0.6 }, style]}>
      <Icon name={icon} size={size} color={color ?? palette.text} />
    </Pressable>
  );
}

export function Chip({ label, selected, onPress, color, icon }: { label: string; selected?: boolean; onPress?: () => void; color?: string; icon?: string }) {
  const t = useTheme();
  const c = color ?? t.accent;
  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, selected ? { backgroundColor: alpha(c, 0.16), borderColor: c } : { borderColor: t.border, backgroundColor: t.surface }]}
    >
      {icon ? <Icon name={icon} size={14} color={selected ? c : t.muted} /> : null}
      <Text style={[styles.chipLabel, { color: selected ? c : t.muted }]}>{label}</Text>
    </Pressable>
  );
}

export function Tag({ label, color = palette.muted }: { label: string; color?: string }) {
  return (
    <View style={[styles.tag, { backgroundColor: alpha(color, 0.14) }]}>
      <Text style={[styles.tagLabel, { color }]}>{label}</Text>
    </View>
  );
}

export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  const t = useTheme();
  return (
    <View style={styles.sectionHeader}>
      <Txt variant="label">{title}</Txt>
      {action ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <Text style={{ color: t.accent, fontWeight: '700', fontSize: 13 }}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Stat({ value, label, icon, color }: { value: string | number; label: string; icon?: string; color?: string }) {
  const t = useTheme();
  return (
    <View style={[styles.stat, { backgroundColor: t.surface, borderColor: t.border }]}>
      {icon ? <Icon name={icon} size={16} color={color ?? t.accent} /> : null}
      <Text style={[styles.statValue, t.font.heavy ? { fontFamily: t.font.heavy, fontWeight: 'normal' } : null]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

export function ProgressBar({ value, color, height = 6 }: { value: number; color?: string; height?: number }) {
  const t = useTheme();
  return (
    <View style={{ height, borderRadius: height, backgroundColor: t.surface3, overflow: 'hidden' }}>
      <View style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%`, height: '100%', backgroundColor: color ?? t.accent, borderRadius: height }} />
    </View>
  );
}

export function Divider() {
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: palette.border, marginVertical: 12 }} />;
}

const txt = StyleSheet.create({
  display: { color: palette.text, fontSize: 34, fontWeight: '900', letterSpacing: -1 },
  h1: { color: palette.text, fontSize: 26, fontWeight: '800', letterSpacing: -0.5 },
  h2: { color: palette.text, fontSize: 20, fontWeight: '800', letterSpacing: -0.3 },
  h3: { color: palette.text, fontSize: 16, fontWeight: '700' },
  body: { color: palette.text, fontSize: 15, lineHeight: 22 },
  small: { color: palette.muted, fontSize: 13, lineHeight: 18 },
  label: { color: palette.muted, fontSize: 12, fontWeight: '800', letterSpacing: 1.2, textTransform: 'uppercase' },
  muted: { color: palette.muted, fontSize: 15, lineHeight: 22 },
});

const styles = StyleSheet.create({
  content: { padding: 20, paddingBottom: 48, gap: 16 },
  card: { backgroundColor: palette.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: palette.border, padding: 16 },
  button: { height: 56, borderRadius: radius.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 20 },
  buttonLabel: { fontSize: 16, fontWeight: '800', letterSpacing: 0.3 },
  iconButton: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.surface2 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, height: 36, borderRadius: 18, borderWidth: 1 },
  chipLabel: { fontSize: 14, fontWeight: '700' },
  tag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, alignSelf: 'flex-start' },
  tagLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 0.4, textTransform: 'uppercase' },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  stat: { flex: 1, backgroundColor: palette.surface, borderRadius: radius.md, borderWidth: 1, borderColor: palette.border, padding: 14, gap: 4 },
  statValue: { color: palette.text, fontSize: 22, fontWeight: '900', letterSpacing: -0.5 },
  statLabel: { color: palette.muted, fontSize: 12, fontWeight: '600' },
});
