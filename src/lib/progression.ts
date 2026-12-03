import type { Exercise, ExerciseLog, PlanExercise, Profile, SetLog, WorkoutLog } from '../types';
import { startingLoad } from './loads';

export type Trend = 'new' | 'up' | 'same' | 'reps' | 'down';

export interface Suggestion {
  weight: number | null;
  reps: number;
  trend: Trend;
  note: string;
  unitHint?: string;
  last?: ExerciseLog;
}

/** Sessões anteriores desse exercício, mais recentes primeiro. */
export function exerciseHistory(history: WorkoutLog[], exerciseId: string) {
  const out: { date: string; log: ExerciseLog }[] = [];
  for (const w of history) {
    const log = w.exercises.find((e) => e.exerciseId === exerciseId);
    if (log && log.sets.some((s) => s.done)) out.push({ date: w.date, log });
  }
  return out.sort((a, b) => b.date.localeCompare(a.date));
}

export function doneSets(log: ExerciseLog) {
  return log.sets.filter((s) => s.done);
}

export function topSet(log: ExerciseLog): SetLog | undefined {
  return doneSets(log).reduce<SetLog | undefined>(
    (best, s) => (!best || s.weight > best.weight || (s.weight === best.weight && s.reps > best.reps) ? s : best),
    undefined,
  );
}

export function volume(log: ExerciseLog) {
  return doneSets(log).reduce((acc, s) => acc + s.weight * s.reps, 0);
}

/** Estimativa de 1RM (Epley). */
export function oneRepMax(weight: number, reps: number) {
  if (!weight) return 0;
  return Math.round(weight * (1 + reps / 30) * 10) / 10;
}

const round = (n: number, step = 0.5) => Math.round(n / step) * step;

/**
 * Progressão dupla:
 *  - bateu o topo da faixa em todas as séries → sobe a carga e volta para o mínimo de reps
 *  - ficou abaixo do mínimo em 2 sessões seguidas → reduz 10% (deload)
 *  - caso contrário → mantém a carga e busca +1 repetição
 */
export function suggestNext(plan: PlanExercise, ex: Exercise, history: WorkoutLog[], profile?: Profile): Suggestion {
  // semanas leves (deload) não contam para a progressão
  const sessions = exerciseHistory(
    history.filter((w) => !w.deload),
    ex.id,
  );
  const last = sessions[0]?.log;
  if (!last) {
    const reps = Math.round((plan.repMin + plan.repMax) / 2);
    const start = profile ? startingLoad(ex, profile, reps) : null;
    if (start) {
      return {
        weight: start.weight,
        reps,
        trend: 'new',
        unitHint: start.unitHint,
        note: `Carga inicial estimada pelo seu perfil: ${start.weight} kg${start.unitHint ? ` (${start.unitHint})` : ''}. Na 1ª série, se fizer ${reps} reps com folga sobrando, suba um pouco; se não completar, reduza.`,
      };
    }
    return {
      weight: null,
      reps: ex.bodyweight ? plan.repMin : plan.repMax,
      trend: 'new',
      note: ex.bodyweight
        ? `Primeira vez: faça ${plan.repMin}–${plan.repMax}${ex.timed ? ' segundos' : ' reps'} com boa técnica. Se não conseguir, use a versão mais fácil (veja as dicas).`
        : `Primeira vez: escolha uma carga que permita ${plan.repMax} reps deixando 2 de reserva.`,
    };
  }

  const sets = doneSets(last);
  const top = topSet(last)!;
  const minReps = Math.min(...sets.map((s) => s.reps));
  const hitTop = sets.length >= plan.sets && sets.every((s) => s.reps >= plan.repMax);
  const lastEffort = sets[sets.length - 1]?.effort;
  const allEasy = sets.length > 0 && sets.every((s) => s.effort === 'facil');

  if (ex.bodyweight || ex.increment === 0) {
    if (hitTop) {
      return { weight: top.weight || 0, reps: plan.repMax + 2, trend: 'up', note: `Bateu ${plan.repMax} reps em todas! Busque ${plan.repMax + 2} ou uma variação mais difícil.`, last };
    }
    return { weight: top.weight || 0, reps: Math.min(minReps + 1, plan.repMax), trend: 'reps', note: `Tente ${Math.min(minReps + 1, plan.repMax)} reps em cada série.`, last };
  }

  if (hitTop && lastEffort === 'dificil') {
    return { weight: top.weight, reps: plan.repMax, trend: 'same', note: `Bateu a meta, mas foi difícil: repita ${top.weight} kg para consolidar antes de subir.`, last };
  }
  if (hitTop) {
    // tudo fácil: sobe um pouco mais (no máximo +5 kg extras)
    const inc = allEasy ? ex.increment + Math.min(ex.increment, 5) : ex.increment;
    const w = round(top.weight + inc);
    return {
      weight: w,
      reps: plan.repMin,
      trend: 'up',
      note: allEasy ? `Foi fácil em todas as séries: +${inc} kg. Comece com ${plan.repMin} reps.` : `Subir carga: +${inc} kg. Comece com ${plan.repMin} reps.`,
      last,
    };
  }
  if (allEasy && minReps >= plan.repMin) {
    const w = round(top.weight + ex.increment);
    return { weight: w, reps: plan.repMin, trend: 'up', note: `Você marcou todas as séries como fáceis: +${ex.increment} kg.`, last };
  }

  const failed = minReps < plan.repMin;
  const prev = sessions[1]?.log;
  const prevFailed = prev ? Math.min(...doneSets(prev).map((s) => s.reps)) < plan.repMin : false;
  if (failed && prevFailed) {
    const w = round(top.weight * 0.9, ex.increment >= 2.5 ? 2.5 : 1);
    return { weight: w, reps: plan.repMax, trend: 'down', note: 'Duas sessões abaixo da meta: reduza ~10% e reconstrua.', last };
  }
  if (failed) {
    return { weight: top.weight, reps: plan.repMin, trend: 'same', note: `Mantenha ${top.weight} kg e busque pelo menos ${plan.repMin} reps.`, last };
  }
  const target = Math.min(minReps + 1, plan.repMax);
  return { weight: top.weight, reps: target, trend: 'reps', note: `Mantenha ${top.weight} kg e tente ${target} reps.`, last };
}

export const TREND_META: Record<Trend, { label: string; icon: string }> = {
  new: { label: 'Novo', icon: 'sparkles' },
  up: { label: 'Subir carga', icon: 'trending-up' },
  reps: { label: '+1 rep', icon: 'add-circle' },
  same: { label: 'Manter', icon: 'remove-circle' },
  down: { label: 'Deload', icon: 'trending-down' },
};
