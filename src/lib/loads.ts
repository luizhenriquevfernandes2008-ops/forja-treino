import type { Equipment, Exercise, Muscle, Profile } from '../types';

/**
 * Carga inicial sugerida (primeira sessão) a partir do perfil.
 *
 * START_RATIO = fração do peso corporal de um homem iniciante para ~10 repetições
 * deixando 2–3 de reserva. Para halteres é o peso de CADA halter; para barra é o
 * total (barra + anilhas). Valores conservadores: a ideia é começar leve e deixar
 * a progressão dupla subir a carga nas sessões seguintes.
 */
const START_RATIO: Record<string, number> = {
  'supino-reto': 0.4,
  'supino-maquina': 0.4,
  'supino-inclinado-halter': 0.12,
  'crucifixo-halter': 0.07,
  crossover: 0.08,
  'puxada-frontal': 0.45,
  'remada-curvada': 0.35,
  'remada-baixa': 0.4,
  'remada-unilateral': 0.16,
  'desenvolvimento-halter': 0.1,
  'elevacao-lateral': 0.05,
  'face-pull': 0.15,
  'crucifixo-inverso': 0.04,
  'rosca-direta': 0.2,
  'rosca-alternada': 0.09,
  'rosca-martelo': 0.1,
  'triceps-corda': 0.2,
  'triceps-frances': 0.12,
  'agachamento-livre': 0.5,
  'leg-press': 1.0,
  'agachamento-goblet': 0.15,
  'agachamento-bulgaro': 0.07,
  'cadeira-extensora': 0.35,
  'terra-romeno': 0.45,
  'stiff-halter': 0.15,
  'mesa-flexora': 0.3,
  'elevacao-pelvica': 0.6,
  'panturrilha-pe': 0.6,
  'kettlebell-swing': 0.16,
  'supino-inclinado-barra': 0.32,
  'peck-deck': 0.3,
  'pullover-halter': 0.12,
  'puxada-fechada': 0.45,
  'remada-maquina': 0.4,
  'desenvolvimento-maquina': 0.25,
  'desenvolvimento-barra': 0.3,
  arnold: 0.08,
  encolhimento: 0.25,
  'rosca-scott': 0.15,
  'rosca-concentrada': 0.08,
  'triceps-testa': 0.15,
  'triceps-coice': 0.05,
  afundo: 0.08,
  'step-up': 0.08,
  hack: 0.5,
  'mesa-flexora-sentada': 0.3,
  'levantamento-terra': 0.6,
  abducao: 0.4,
  'panturrilha-sentada': 0.4,
  pallof: 0.12,
};

const LOWER: Muscle[] = ['quadriceps', 'posterior', 'gluteos', 'panturrilha'];

const LEVEL_FACTOR = { iniciante: 1, intermediario: 1.35, avancado: 1.7 } as const;

/** Menor carga que faz sentido em cada equipamento. */
const MIN_LOAD: Partial<Record<Equipment, number>> = { barra: 10, halter: 1, maquina: 5, polia: 2.5, kettlebell: 4 };
/** Passo de arredondamento por equipamento. */
const STEP: Partial<Record<Equipment, number>> = { barra: 2.5, halter: 1, maquina: 5, polia: 2.5, kettlebell: 4 };

function ageFactor(age: number) {
  if (age < 16) return 0.7;
  if (age < 18) return 0.85;
  if (age >= 65) return 0.7;
  if (age >= 55) return 0.8;
  if (age >= 45) return 0.9;
  return 1;
}

function sexFactor(p: Profile, ex: Exercise) {
  const lower = LOWER.includes(ex.muscle);
  if (p.sex === 'f') return lower ? 0.75 : 0.55;
  if (p.sex === 'outro') return lower ? 0.88 : 0.78;
  return 1;
}

/** Peso de referência: acima de 100 kg o ganho de força não acompanha o peso total. */
function referenceWeight(p: Profile) {
  return p.weight <= 100 ? p.weight : 100 + (p.weight - 100) * 0.3;
}

export interface StartLoad {
  weight: number;
  /** "por halter", "total com a barra" etc. */
  unitHint: string;
}

/**
 * Carga sugerida para a primeira sessão nesse número de repetições.
 * Retorna null para exercícios com peso do corpo.
 */
export function startingLoad(ex: Exercise, p: Profile, reps: number): StartLoad | null {
  const ratio = START_RATIO[ex.id];
  if (ex.bodyweight || ratio === undefined) return null;

  let w = referenceWeight(p) * ratio * LEVEL_FACTOR[p.level] * ageFactor(p.age) * sexFactor(p, ex);
  // ajusta da referência (10 reps) para a faixa pedida (Epley)
  w = w * ((1 + 10 / 30) / (1 + reps / 30));

  const step = STEP[ex.equipment] ?? 1;
  const min = MIN_LOAD[ex.equipment] ?? 0;
  w = Math.max(min, Math.round(w / step) * step);

  const unitHint =
    ex.equipment === 'halter'
      ? ex.id === 'triceps-frances' || ex.id === 'agachamento-goblet' || ex.id === 'pullover-halter'
        ? 'um halter'
        : 'cada halter'
      : ex.equipment === 'barra'
        ? 'total, com a barra'
        : ex.equipment === 'maquina' || ex.equipment === 'polia'
          ? 'na máquina'
          : '';
  return { weight: w, unitHint };
}

/** Arredonda uma carga para o passo do equipamento (2,5 kg na barra, 5 kg na máquina...). */
export function roundLoad(ex: Exercise, w: number): number {
  const step = STEP[ex.equipment] ?? 1;
  const min = MIN_LOAD[ex.equipment] ?? 0;
  return Math.max(min, Math.round(w / step) * step);
}

/** Menor variação possível de carga no equipamento. */
export function loadStep(ex: Exercise): number {
  return STEP[ex.equipment] ?? 1;
}

/**
 * Ajuste das próximas séries pelo esforço da série que acabou de ser feita.
 * Na primeira sessão (carga estimada) o ajuste é maior, porque a estimativa pode errar mais.
 */
export function adjustForEffort(ex: Exercise, weight: number, effort: 'facil' | 'dificil', firstTime: boolean): number {
  const pct = firstTime ? 0.15 : 0.08;
  const step = loadStep(ex);
  if (effort === 'facil') return roundLoad(ex, Math.max(weight + step, weight * (1 + pct)));
  return roundLoad(ex, Math.min(weight - step, weight * (1 - pct)));
}
