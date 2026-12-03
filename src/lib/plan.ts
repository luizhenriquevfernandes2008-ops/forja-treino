import { EXERCISE_MAP, EXERCISES, equipmentAllowed } from '../data/exercises';
import type { Exercise, Level, Plan, PlanDay, PlanExercise, Profile } from '../types';
import { bmi } from './nutrition';

/** Versão do gerador: planos salvos com versão antiga são refeitos ao abrir o app. */
export const PLAN_VERSION = 2;

/** Cada slot é uma lista de candidatos em ordem de preferência. */
const SLOTS = {
  chestMain: ['supino-reto', 'supino-maquina', 'supino-inclinado-halter', 'flexao', 'flexao-inclinada'],
  chestSecond: ['supino-inclinado-halter', 'supino-maquina', 'crossover', 'flexao'],
  chestIso: ['crossover', 'crucifixo-halter', 'flexao', 'peck-deck', 'crucifixo-elastico'],
  backVertical: ['puxada-frontal', 'barra-fixa', 'remada-unilateral', 'remada-australiana'],
  backRow: ['remada-curvada', 'remada-baixa', 'remada-unilateral', 'remada-australiana'],
  backRow2: ['remada-baixa', 'remada-unilateral', 'remada-australiana', 'remada-elastico'],
  shoulderPress: ['desenvolvimento-halter', 'pike-pushup', 'flexao'],
  lateral: ['elevacao-lateral', 'pike-pushup', 'elevacao-lateral-elastico'],
  rearDelt: ['face-pull', 'crucifixo-inverso', 'remada-australiana', 'pull-apart'],
  biceps: ['rosca-direta', 'rosca-alternada', 'remada-australiana'],
  biceps2: ['rosca-martelo', 'rosca-alternada', 'rosca-elastico'],
  triceps: ['triceps-corda', 'triceps-frances', 'flexao-diamante', 'mergulho-banco'],
  triceps2: ['triceps-frances', 'mergulho-banco', 'flexao-diamante', 'triceps-elastico'],
  quadMain: ['agachamento-livre', 'leg-press', 'agachamento-goblet', 'agachamento-corpo'],
  quadSecond: ['leg-press', 'agachamento-goblet', 'agachamento-bulgaro', 'agachamento-corpo'],
  quadUni: ['agachamento-bulgaro', 'agachamento-goblet', 'agachamento-corpo', 'avanco-corpo'],
  quadIso: ['cadeira-extensora', 'agachamento-bulgaro', 'agachamento-corpo'],
  hinge: ['terra-romeno', 'stiff-halter', 'elevacao-pelvica', 'ponte-gluteo'],
  hamIso: ['mesa-flexora', 'stiff-halter', 'ponte-gluteo'],
  glute: ['elevacao-pelvica', 'ponte-gluteo', 'ponte-unilateral'],
  calf: ['panturrilha-pe', 'panturrilha-unilateral'],
  core: ['prancha', 'abdominal-crunch', 'elevacao-pernas'],
  core2: ['abdominal-crunch', 'elevacao-pernas', 'prancha', 'dead-bug'],
  finisher: ['kettlebell-swing', 'mountain-climber', 'burpee'],
  finisher2: ['burpee', 'mountain-climber', 'kettlebell-swing'],
} satisfies Record<string, string[]>;

type Slot = keyof typeof SLOTS;
interface DayTemplate {
  title: string;
  focus: string;
  slots: Slot[];
}

const T: Record<string, DayTemplate> = {
  FULL_A: { title: 'Full Body A', focus: 'Corpo inteiro', slots: ['quadMain', 'chestMain', 'backRow', 'hinge', 'lateral', 'core', 'biceps'] },
  FULL_B: { title: 'Full Body B', focus: 'Corpo inteiro', slots: ['hinge', 'backVertical', 'chestSecond', 'quadUni', 'shoulderPress', 'triceps', 'core2'] },
  FULL_C: { title: 'Full Body C', focus: 'Corpo inteiro', slots: ['quadSecond', 'chestMain', 'backVertical', 'glute', 'rearDelt', 'biceps2', 'core'] },
  PUSH: { title: 'Push', focus: 'Peito · Ombros · Tríceps', slots: ['chestMain', 'shoulderPress', 'chestSecond', 'lateral', 'triceps', 'chestIso', 'triceps2'] },
  PULL: { title: 'Pull', focus: 'Costas · Bíceps', slots: ['backVertical', 'backRow', 'backRow2', 'rearDelt', 'biceps', 'biceps2', 'core'] },
  LEGS: { title: 'Legs', focus: 'Pernas · Glúteos', slots: ['quadMain', 'hinge', 'quadSecond', 'hamIso', 'glute', 'calf', 'core2'] },
  UPPER_A: { title: 'Superior A', focus: 'Peito · Costas · Braços', slots: ['chestMain', 'backRow', 'shoulderPress', 'backVertical', 'biceps', 'triceps', 'lateral'] },
  LOWER_A: { title: 'Inferior A', focus: 'Quadríceps · Posterior', slots: ['quadMain', 'hinge', 'quadUni', 'hamIso', 'calf', 'core'] },
  UPPER_B: { title: 'Superior B', focus: 'Costas · Ombros · Braços', slots: ['backVertical', 'chestSecond', 'backRow2', 'lateral', 'triceps2', 'biceps2', 'rearDelt'] },
  LOWER_B: { title: 'Inferior B', focus: 'Glúteos · Posterior', slots: ['hinge', 'quadSecond', 'glute', 'quadIso', 'calf', 'core2'] },
  COND: { title: 'Condicionamento', focus: 'Cardio · Core', slots: ['finisher', 'core', 'finisher2', 'core2', 'glute'] },
};

function splitFor(profile: Profile): { name: string; templates: DayTemplate[] } {
  const n = profile.days.length;
  const beginner = profile.level === 'iniciante';
  switch (n) {
    case 1:
      return { name: 'Full Body', templates: [T.FULL_A] };
    case 2:
      return { name: 'Full Body A/B', templates: [T.FULL_A, T.FULL_B] };
    case 3:
      return beginner
        ? { name: 'Full Body A/B/C', templates: [T.FULL_A, T.FULL_B, T.FULL_C] }
        : { name: 'Push · Pull · Legs', templates: [T.PUSH, T.PULL, T.LEGS] };
    case 4:
      return { name: 'Superior / Inferior', templates: [T.UPPER_A, T.LOWER_A, T.UPPER_B, T.LOWER_B] };
    case 5:
      return { name: 'PPL + Superior/Inferior', templates: [T.PUSH, T.PULL, T.LEGS, T.UPPER_A, T.LOWER_B] };
    case 6:
      return { name: 'Push · Pull · Legs 2x', templates: [T.PUSH, T.PULL, T.LEGS, T.PUSH, T.PULL, T.LEGS] };
    default:
      return { name: 'PPL 2x + Condicionamento', templates: [T.PUSH, T.PULL, T.LEGS, T.PUSH, T.PULL, T.LEGS, T.COND] };
  }
}

export function isAllowed(ex: Exercise, profile: Pick<Profile, 'location' | 'injuries'>) {
  if (!equipmentAllowed(profile.location, ex.equipment)) return false;
  if (ex.avoidWith?.some((i) => profile.injuries.includes(i))) return false;
  return true;
}

const LEVEL_RANK: Record<Level, number> = { iniciante: 0, intermediario: 1, avancado: 2 };

/**
 * Nível técnico máximo dos exercícios escolhidos para essa pessoa.
 * Iniciantes e pessoas com 55+ anos recebem primeiro as versões guiadas/simples
 * (ex.: leg press e goblet em vez de agachamento livre com barra).
 */
export function technicalCap(profile: Pick<Profile, 'level' | 'age'>): number {
  if (profile.level === 'iniciante' || profile.age >= 55) return 0;
  return LEVEL_RANK[profile.level];
}

/** Exercícios de alto impacto evitados para iniciantes com IMC alto. */
const HIGH_IMPACT = new Set(['burpee']);

function suitable(ex: Exercise, profile: Profile) {
  if (!isAllowed(ex, profile)) return false;
  if (HIGH_IMPACT.has(ex.id) && profile.level === 'iniciante' && bmi(profile.weight, profile.height) >= 30) return false;
  return true;
}

function pick(slot: Slot, profile: Profile, used: Set<string>): Exercise | undefined {
  const candidates = SLOTS[slot]
    .map((id) => EXERCISE_MAP[id])
    .filter((ex) => ex && !used.has(ex.id) && suitable(ex, profile));
  const cap = technicalCap(profile);
  // 1º: dentro do nível técnico da pessoa; se não houver, o mais simples disponível
  return candidates.find((ex) => LEVEL_RANK[ex.level] <= cap) ?? [...candidates].sort((a, b) => LEVEL_RANK[a.level] - LEVEL_RANK[b.level])[0];
}

interface Scheme {
  sets: number;
  repMin: number;
  repMax: number;
  restSec: number;
}

function schemeFor(ex: Exercise, profile: Profile): Scheme {
  const compound = ex.kind === 'composto';
  let s: Scheme;
  switch (profile.goal) {
    case 'forca':
      s = compound ? { sets: 5, repMin: 3, repMax: 6, restSec: 180 } : { sets: 3, repMin: 8, repMax: 12, restSec: 90 };
      break;
    case 'emagrecimento':
      s = compound ? { sets: 3, repMin: 10, repMax: 12, restSec: 60 } : { sets: 3, repMin: 12, repMax: 15, restSec: 45 };
      break;
    case 'condicionamento':
      s = { sets: 3, repMin: 12, repMax: 15, restSec: 45 };
      break;
    case 'saude':
      s = compound ? { sets: 3, repMin: 8, repMax: 12, restSec: 75 } : { sets: 2, repMin: 10, repMax: 15, restSec: 60 };
      break;
    default:
      s = compound ? { sets: 4, repMin: 6, repMax: 10, restSec: 120 } : { sets: 3, repMin: 10, repMax: 15, restSec: 60 };
  }

  // tipo de corpo desejado ajusta o estilo
  if (profile.bodyType === 'forte' && compound && profile.goal !== 'forca') {
    s = { ...s, repMin: 5, repMax: 8, restSec: Math.max(s.restSec, 150) };
  }
  if (profile.bodyType === 'definido') s = { ...s, restSec: Math.max(45, s.restSec - 15) };

  // nível: iniciante faz menos séries e repetições um pouco mais altas (aprender o movimento com carga moderada)
  if (profile.level === 'iniciante') {
    s = { ...s, sets: Math.max(2, s.sets - 1) };
    if (compound) s = profile.goal === 'forca' ? { ...s, repMin: 6, repMax: 8 } : { ...s, repMin: Math.max(s.repMin, 8), repMax: Math.max(s.repMax, 12) };
  }
  if (profile.age >= 55) s = { ...s, repMin: Math.max(s.repMin, 8), repMax: Math.max(s.repMax, 12), restSec: Math.max(s.restSec, 90) };
  if (profile.level === 'avancado' && compound) s = { ...s, sets: s.sets + 1 };

  // exercícios específicos
  if (ex.muscle === 'cardio') s = { sets: 3, repMin: 12, repMax: 20, restSec: 45 };
  if (ex.timed) s = { ...s, repMin: 30, repMax: 60, sets: 3 };
  if (ex.muscle === 'panturrilha') s = { ...s, repMin: 10, repMax: 15 };
  if (ex.bodyweight && !ex.timed && ex.muscle !== 'cardio') {
    s = { ...s, repMin: Math.max(s.repMin, 8), repMax: Math.max(s.repMax, 15) };
  }
  return s;
}

function maxExercises(profile: Profile) {
  const byTime = profile.sessionMinutes <= 30 ? 4 : profile.sessionMinutes <= 45 ? 5 : profile.sessionMinutes <= 60 ? 6 : 7;
  return profile.level === 'iniciante' ? Math.min(byTime, 5) : byTime;
}

export function generatePlan(profile: Profile): Plan {
  const days = [...profile.days].sort((a, b) => a - b);
  const split = splitFor({ ...profile, days });
  const limit = maxExercises(profile);
  const wantsFinisher =
    profile.goal === 'emagrecimento' || profile.goal === 'condicionamento' || profile.bodyType === 'definido' || profile.bodyType === 'funcional';

  const planDays: PlanDay[] = days.map((weekday, i) => {
    const tpl = split.templates[i % split.templates.length];
    const used = new Set<string>();
    const list: PlanExercise[] = [];
    const slots: Slot[] = wantsFinisher && tpl !== T.COND ? [...tpl.slots.slice(0, limit - 1), 'finisher'] : tpl.slots;

    for (const slot of slots) {
      if (list.length >= limit) break;
      const ex = pick(slot, profile, used);
      if (!ex) continue;
      used.add(ex.id);
      list.push({ exerciseId: ex.id, ...schemeFor(ex, profile) });
    }
    return {
      weekday,
      letter: String.fromCharCode(65 + (i % split.templates.length)),
      title: tpl.title,
      focus: tpl.focus,
      exercises: list,
    };
  });

  return { version: PLAN_VERSION, createdAt: new Date().toISOString(), split: split.name, days: planDays };
}

/** Alternativas para trocar um exercício: mesmo músculo, permitidas pelo perfil. */
export function alternativesFor(exerciseId: string, profile: Profile, exclude: string[] = []) {
  const ex = EXERCISE_MAP[exerciseId];
  if (!ex) return [];
  const cap = technicalCap(profile);
  return EXERCISES.filter(
    (e) => e.id !== ex.id && !exclude.includes(e.id) && (e.muscle === ex.muscle || e.secondary[0] === ex.muscle) && isAllowed(e, profile),
  ).sort((a, b) => Number(LEVEL_RANK[a.level] > cap) - Number(LEVEL_RANK[b.level] > cap));
}

export function schemeForSwap(ex: Exercise, profile: Profile) {
  return schemeFor(ex, profile);
}

/**
 * Leva as trocas que a pessoa fez no plano antigo para o plano novo:
 * se o gerador escolher de novo o exercício original, ele é substituído pelo escolhido.
 */
export function carryOver(prev: Plan | undefined, next: Plan, profile: Profile): Plan {
  if (!prev) return next;
  const swaps = new Map<string, string>();
  prev.days.forEach((d) =>
    d.exercises.forEach((e) => {
      if (e.originalId && e.originalId !== e.exerciseId) swaps.set(e.originalId, e.exerciseId);
    }),
  );
  const days = next.days.map((d) => {
    const old = prev.days.find((x) => x.weekday === d.weekday);
    const removed = old?.removed ?? [];
    const kept = d.exercises.filter((e) => !removed.includes(e.exerciseId));
    const used = new Set(kept.map((e) => e.exerciseId));
    const exercises = kept.map((e) => {
      const to = swaps.get(e.exerciseId);
      const ex = to ? EXERCISE_MAP[to] : undefined;
      if (!to || !ex || used.has(to) || !isAllowed(ex, profile)) return e;
      used.add(to);
      return { exerciseId: to, originalId: e.exerciseId, ...schemeFor(ex, profile) };
    });
    // exercícios que a pessoa adicionou nesse dia da semana
    for (const e of old?.exercises ?? []) {
      const ex = EXERCISE_MAP[e.exerciseId];
      if (!e.added || !ex || used.has(e.exerciseId) || !isAllowed(ex, profile)) continue;
      used.add(e.exerciseId);
      exercises.push({ exerciseId: e.exerciseId, added: true, ...schemeFor(ex, profile) });
    }
    return { ...d, exercises, ...(removed.length ? { removed } : null) };
  });
  return { ...next, days, cycleStart: prev.cycleStart ?? prev.createdAt };
}

export function estimateMinutes(day: PlanDay) {
  const sec = day.exercises.reduce((acc, e) => acc + e.sets * (40 + e.restSec), 0);
  return Math.round(sec / 60) + 5;
}
