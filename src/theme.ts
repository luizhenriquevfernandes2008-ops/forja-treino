import type { Muscle } from './types';

export const palette = {
  bg: '#0A0C0F',
  surface: '#13161B',
  surface2: '#1B1F26',
  surface3: '#242932',
  border: '#262C35',
  text: '#F3F5F8',
  muted: '#8B95A3',
  faint: '#5A6472',
  danger: '#FF5C5C',
  warn: '#FFB547',
  success: '#3DDC97',
  onAccent: '#0A0C0F',
};

export const ACCENTS = [
  { id: 'lime', color: '#C6FF3D', name: 'Neon' },
  { id: 'orange', color: '#FF7A1A', name: 'Laranja' },
  { id: 'cyan', color: '#2EE6FF', name: 'Ciano' },
  { id: 'pink', color: '#FF3D8B', name: 'Rosa' },
  { id: 'violet', color: '#A77BFF', name: 'Violeta' },
  { id: 'gold', color: '#FFD23D', name: 'Ouro' },
  { id: 'red', color: '#FF4545', name: 'Vermelho' },
  { id: 'blue', color: '#3D8BFF', name: 'Azul' },
  { id: 'green', color: '#2BD97C', name: 'Verde' },
  { id: 'mint', color: '#6CFFD2', name: 'Menta' },
  { id: 'coral', color: '#FF8A6B', name: 'Coral' },
  { id: 'ice', color: '#E8EEF5', name: 'Gelo' },
];

export const DEFAULT_ACCENT = ACCENTS[0].color;

export const AVATARS = ['💪', '🔥', '🏋️', '⚡', '🦍', '🐺', '🦁', '🚀', '🥇', '🎯', '🏃', '🧘', '🤸', '🥊', '🚴', '🏊', '🐉', '🦅', '🐯', '🏆'];

/** Fundos do app: mudam o tom do fundo, dos cartões e das bordas. */
export interface Background {
  id: string;
  name: string;
  bg: string;
  surface: string;
  surface2: string;
  surface3: string;
  border: string;
}

export const BACKGROUNDS: Background[] = [
  { id: 'carbono', name: 'Carbono', bg: '#0A0C0F', surface: '#13161B', surface2: '#1B1F26', surface3: '#242932', border: '#262C35' },
  { id: 'oled', name: 'Preto total', bg: '#000000', surface: '#0C0D0F', surface2: '#16181B', surface3: '#202328', border: '#1E2126' },
  { id: 'meianoite', name: 'Meia-noite', bg: '#070B16', surface: '#0F1524', surface2: '#172036', surface3: '#202A44', border: '#1F2A42' },
  { id: 'grafite', name: 'Grafite', bg: '#121212', surface: '#1B1B1D', surface2: '#242427', surface3: '#2E2E32', border: '#323236' },
  { id: 'ameixa', name: 'Ameixa', bg: '#0E0912', surface: '#18111D', surface2: '#221928', surface3: '#2C2234', border: '#2E2336' },
  { id: 'floresta', name: 'Floresta', bg: '#07100C', surface: '#0F1A15', surface2: '#16241D', surface3: '#1F3027', border: '#1F3027' },
];

export const DEFAULT_BG = BACKGROUNDS[0];

/** Fontes dos títulos. `family` precisa estar carregada no layout raiz. */
export const FONTS: { id: NonNullable<import('./types').Profile['font']>; name: string; family?: string; heavy?: string; upper?: boolean }[] = [
  { id: 'padrao', name: 'Padrão' },
  { id: 'esportiva', name: 'Esportiva', family: 'Oswald_600SemiBold', heavy: 'Oswald_700Bold', upper: true },
  { id: 'condensada', name: 'Impacto', family: 'BebasNeue_400Regular', heavy: 'BebasNeue_400Regular', upper: true },
  { id: 'arredondada', name: 'Arredondada', family: 'Nunito_800ExtraBold', heavy: 'Nunito_900Black' },
  { id: 'tecnica', name: 'Técnica', family: 'Rajdhani_700Bold', heavy: 'Rajdhani_700Bold' },
];

export const CARD_STYLES: { id: NonNullable<import('./types').Profile['cardStyle']>; name: string; desc: string }[] = [
  { id: 'contorno', name: 'Contorno', desc: 'Borda colorida discreta' },
  { id: 'solido', name: 'Sólido', desc: 'Fundo preenchido com a cor' },
  { id: 'gradiente', name: 'Gradiente', desc: 'Brilho em degradê' },
];

/** Cor de texto legível sobre uma cor de destaque (escuro em cores claras, branco nas escuras). */
export function onColor(hex: string) {
  const n = parseInt(hex.slice(1, 7), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.35 ? '#0A0C0F' : '#FFFFFF';
}

export const muscleColor: Record<Muscle, string> = {
  peito: '#FF6B6B',
  costas: '#4DA3FF',
  ombros: '#FFB547',
  biceps: '#B57BFF',
  triceps: '#FF7AD9',
  quadriceps: '#3DDC97',
  posterior: '#2EC4B6',
  gluteos: '#FF8C5A',
  panturrilha: '#9BE15D',
  core: '#FFD23D',
  cardio: '#FF4D6D',
};

export const radius = { sm: 10, md: 16, lg: 22, xl: 28 };

/** Adiciona alpha (0-1) a uma cor hex #RRGGBB */
export function alpha(hex: string, a: number) {
  const v = Math.round(Math.max(0, Math.min(1, a)) * 255)
    .toString(16)
    .padStart(2, '0');
  return `${hex}${v}`;
}
