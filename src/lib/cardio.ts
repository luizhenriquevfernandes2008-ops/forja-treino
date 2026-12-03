import type { CardioKind, CardioLog } from '../types';

export const CARDIO_KINDS: { id: CardioKind; label: string; icon: string; distance: boolean }[] = [
  { id: 'caminhada', label: 'Caminhada', icon: 'walk', distance: true },
  { id: 'corrida', label: 'Corrida', icon: 'speedometer', distance: true },
  { id: 'bike', label: 'Bike', icon: 'bicycle', distance: true },
  { id: 'eliptico', label: 'Elíptico', icon: 'infinite', distance: false },
  { id: 'escada', label: 'Escada', icon: 'trending-up', distance: false },
  { id: 'natacao', label: 'Natação', icon: 'water', distance: true },
  { id: 'hiit', label: 'HIIT', icon: 'flash', distance: false },
  { id: 'outro', label: 'Outro', icon: 'pulse', distance: false },
];

export const INTENSITIES: { id: CardioLog['intensity']; label: string; desc: string }[] = [
  { id: 'leve', label: 'Leve', desc: 'Dá para conversar normalmente' },
  { id: 'moderada', label: 'Moderada', desc: 'Fala frases curtas' },
  { id: 'intensa', label: 'Intensa', desc: 'Difícil falar' },
];

/** Gasto energético aproximado (MET) por atividade e intensidade — Compêndio de Atividades Físicas. */
const MET: Record<CardioKind, [number, number, number]> = {
  caminhada: [3, 4.3, 5.3],
  corrida: [7, 9.8, 11.5],
  bike: [4, 6.8, 9.5],
  eliptico: [4.6, 5.8, 7.5],
  escada: [4, 8.8, 9.5],
  natacao: [5.8, 7, 9.8],
  hiit: [6, 8, 10],
  outro: [3.5, 5, 7],
};

export function cardioKcal(kind: CardioKind, intensity: CardioLog['intensity'], minutes: number, weightKg: number) {
  const i = intensity === 'leve' ? 0 : intensity === 'moderada' ? 1 : 2;
  return Math.round(MET[kind][i] * weightKg * (minutes / 60));
}

export const cardioLabel = (k: CardioKind) => CARDIO_KINDS.find((c) => c.id === k)?.label ?? k;
