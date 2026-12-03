import type { Exercise, Level, Plan, PlanExercise, Profile, WorkoutLog } from '../types';
import { roundLoad } from './loads';
import type { Suggestion } from './progression';

const DAY = 24 * 60 * 60 * 1000;

/** A cada quantas semanas vem uma semana leve (deload). */
const CYCLE_WEEKS: Record<Level, number> = { iniciante: 8, intermediario: 6, avancado: 5 };

export interface CycleInfo {
  /** semana atual do ciclo (1 = primeira) */
  week: number;
  length: number;
  deload: boolean;
}

export function cycleInfo(plan: Plan, profile: Profile, now: number): CycleInfo {
  const start = new Date(plan.cycleStart ?? plan.createdAt).getTime();
  const length = CYCLE_WEEKS[profile.level];
  const weeks = Math.max(0, Math.floor((now - start) / (7 * DAY)));
  const week = (weeks % length) + 1;
  return { week, length, deload: week === length };
}

/** Semana leve: uma série a menos. */
export function deloadExercise(pe: PlanExercise): PlanExercise {
  return { ...pe, sets: Math.max(1, pe.sets - 1) };
}

/** Semana leve: ~10% menos carga, com foco em técnica. */
export function deloadSuggestion(s: Suggestion, ex: Exercise, label = 'Semana leve'): Suggestion {
  if (s.weight == null || ex.bodyweight || !s.weight) {
    return { ...s, note: `${label}: uma série a menos, sem forçar a falha. Foque na técnica.` };
  }
  const w = roundLoad(ex, s.weight * 0.9);
  return { ...s, weight: w, trend: 'down', note: `${label}: ${w} kg (−10%) e uma série a menos. Foque na técnica e na recuperação.` };
}

const NEXT_LEVEL: Partial<Record<Level, { to: Level; workouts: number; days: number }>> = {
  iniciante: { to: 'intermediario', workouts: 24, days: 56 },
  intermediario: { to: 'avancado', workouts: 150, days: 365 },
};

/** Sugere subir de nível quando a pessoa já treinou tempo e volume suficientes. */
export function levelUpSuggestion(profile: Profile, history: WorkoutLog[], now: number): { to: Level; workouts: number; weeks: number } | null {
  const rule = NEXT_LEVEL[profile.level];
  if (!rule || history.length < rule.workouts) return null;
  if (profile.levelUpDismissedAt && now - new Date(profile.levelUpDismissedAt).getTime() < 28 * DAY) return null;
  const first = history.reduce((min, w) => Math.min(min, new Date(w.date).getTime()), now);
  const since = now - first;
  if (since < rule.days * DAY) return null;
  return { to: rule.to, workouts: history.length, weeks: Math.floor(since / (7 * DAY)) };
}
