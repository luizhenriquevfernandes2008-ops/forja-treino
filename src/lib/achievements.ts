import type { CardioLog, MeasureEntry, ProgressPhoto, WorkoutLog } from '../types';
import { startOfWeek } from './dates';
import { exerciseHistory, topSet, volume } from './progression';

export interface AchievementCtx {
  history: WorkoutLog[];
  cardio: CardioLog[];
  measures: MeasureEntry[];
  photos: ProgressPhoto[];
  planDays: number;
}

export interface Achievement {
  id: string;
  title: string;
  desc: string;
  emoji: string;
  /** valor atual e meta */
  progress: (c: Stats) => [number, number];
}

/** Números calculados uma vez para todas as conquistas. */
interface Stats {
  workouts: number;
  bestStreak: number;
  fullWeeks: number;
  volumeKg: number;
  prs: number;
  maxWeight: number;
  doubled: number;
  cardioSessions: number;
  cardioMin: number;
  longest: number;
  early: number;
  measures: number;
  photos: number;
  exercises: number;
  squat: number;
}

const weekKey = (d: Date) => startOfWeek(d).getTime();

function computeStats(c: AchievementCtx): Stats {
  const { history } = c;
  // semanas seguidas com treino (melhor sequência)
  const weeks = [...new Set([...history.map((w) => weekKey(new Date(w.date))), ...c.cardio.map((x) => weekKey(new Date(x.date)))])].sort((a, b) => a - b);
  let best = 0;
  let run = 0;
  weeks.forEach((w, i) => {
    run = i > 0 && Math.round((w - weeks[i - 1]) / (7 * 864e5)) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
  });
  // semanas em que todos os treinos do plano foram feitos
  const perWeek = new Map<number, number>();
  history.forEach((w) => perWeek.set(weekKey(new Date(w.date)), (perWeek.get(weekKey(new Date(w.date))) ?? 0) + 1));
  const fullWeeks = c.planDays ? [...perWeek.values()].filter((n) => n >= c.planDays).length : 0;

  // recordes, maior carga e carga dobrada
  const ids = new Set(history.flatMap((w) => w.exercises.map((e) => e.exerciseId)));
  let prs = 0;
  let maxWeight = 0;
  let doubled = 0;
  ids.forEach((id) => {
    const sessions = exerciseHistory(history, id).reverse();
    let bestW = 0;
    let first = 0;
    sessions.forEach((s, i) => {
      const w = topSet(s.log)?.weight ?? 0;
      if (i === 0) first = w;
      if (w > bestW && bestW > 0) prs++;
      bestW = Math.max(bestW, w);
    });
    maxWeight = Math.max(maxWeight, bestW);
    if (first > 0 && bestW >= first * 2) doubled++;
  });

  return {
    workouts: history.length,
    bestStreak: best,
    fullWeeks,
    volumeKg: history.reduce((a, w) => a + w.exercises.reduce((b, e) => b + volume(e), 0), 0),
    prs,
    maxWeight,
    doubled,
    cardioSessions: c.cardio.length,
    cardioMin: c.cardio.reduce((a, x) => a + x.minutes, 0),
    longest: history.reduce((a, w) => Math.max(a, w.durationSec), 0),
    early: history.filter((w) => new Date(w.date).getHours() < 7).length,
    measures: c.measures.length,
    photos: c.photos.length,
    exercises: ids.size,
    squat: history.filter((w) => w.exercises.some((e) => e.exerciseId === 'agachamento-livre' && e.sets.some((s) => s.done))).length,
  };
}

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'primeiro', title: 'Primeiro passo', desc: 'Complete seu primeiro treino', emoji: '👟', progress: (s) => [s.workouts, 1] },
  { id: 't10', title: 'Pegando o ritmo', desc: 'Complete 10 treinos', emoji: '🔟', progress: (s) => [s.workouts, 10] },
  { id: 't50', title: 'Constância', desc: 'Complete 50 treinos', emoji: '🏅', progress: (s) => [s.workouts, 50] },
  { id: 't100', title: 'Centenário', desc: 'Complete 100 treinos', emoji: '💯', progress: (s) => [s.workouts, 100] },
  { id: 't250', title: 'Lenda da academia', desc: 'Complete 250 treinos', emoji: '👑', progress: (s) => [s.workouts, 250] },
  { id: 's4', title: 'Um mês firme', desc: 'Treine 4 semanas seguidas', emoji: '🔥', progress: (s) => [s.bestStreak, 4] },
  { id: 's12', title: 'Hábito formado', desc: 'Treine 12 semanas seguidas', emoji: '🧱', progress: (s) => [s.bestStreak, 12] },
  { id: 's26', title: 'Meio ano sem parar', desc: 'Treine 26 semanas seguidas', emoji: '🗓️', progress: (s) => [s.bestStreak, 26] },
  { id: 'semana', title: 'Semana completa', desc: 'Faça todos os treinos do plano numa semana', emoji: '✅', progress: (s) => [s.fullWeeks, 1] },
  { id: 'semana10', title: 'Disciplina', desc: 'Complete 10 semanas inteiras do plano', emoji: '🎯', progress: (s) => [s.fullWeeks, 10] },
  { id: 'pr1', title: 'Novo recorde', desc: 'Bata seu primeiro recorde de carga', emoji: '📈', progress: (s) => [s.prs, 1] },
  { id: 'pr25', title: 'Máquina de recordes', desc: 'Bata 25 recordes de carga', emoji: '🚀', progress: (s) => [s.prs, 25] },
  { id: 'dobro', title: 'Dobrou a carga', desc: 'Dobre a carga inicial de um exercício', emoji: '2️⃣', progress: (s) => [s.doubled, 1] },
  { id: 'kg100', title: 'Três dígitos', desc: 'Use 100 kg ou mais em algum exercício', emoji: '🏋️', progress: (s) => [s.maxWeight, 100] },
  { id: 'vol10', title: '10 toneladas', desc: 'Some 10.000 kg de volume total', emoji: '🪨', progress: (s) => [Math.round(s.volumeKg), 10000] },
  { id: 'vol100', title: '100 toneladas', desc: 'Some 100.000 kg de volume total', emoji: '⛰️', progress: (s) => [Math.round(s.volumeKg), 100000] },
  { id: 'agacha', title: 'Rei do agachamento', desc: 'Faça agachamento livre com barra', emoji: '🦵', progress: (s) => [s.squat, 1] },
  { id: 'variedade', title: 'Repertório', desc: 'Treine 25 exercícios diferentes', emoji: '📚', progress: (s) => [s.exercises, 25] },
  { id: 'longo', title: 'Maratonista do ferro', desc: 'Faça um treino de 60 minutos ou mais', emoji: '⏱️', progress: (s) => [Math.floor(s.longest / 60), 60] },
  { id: 'cedo', title: 'Madrugador', desc: 'Treine antes das 7h', emoji: '🌅', progress: (s) => [s.early, 1] },
  { id: 'cardio1', title: 'Coração em dia', desc: 'Registre uma sessão de cardio', emoji: '❤️', progress: (s) => [s.cardioSessions, 1] },
  { id: 'cardio600', title: '10 horas de cardio', desc: 'Some 600 minutos de cardio', emoji: '🫀', progress: (s) => [s.cardioMin, 600] },
  { id: 'medidas', title: 'Fita métrica', desc: 'Registre suas medidas', emoji: '📏', progress: (s) => [s.measures, 1] },
  { id: 'fotos', title: 'Antes e depois', desc: 'Salve 3 fotos de evolução', emoji: '📸', progress: (s) => [s.photos, 3] },
];

export interface AchievementState {
  a: Achievement;
  value: number;
  goal: number;
  done: boolean;
}

export function achievementStates(c: AchievementCtx): AchievementState[] {
  const stats = computeStats(c);
  return ACHIEVEMENTS.map((a) => {
    const [value, goal] = a.progress(stats);
    return { a, value: Math.min(value, goal), goal, done: value >= goal };
  });
}

/** Conquistas que passam a valer ao adicionar um treino. */
export function newlyUnlocked(before: AchievementCtx, after: AchievementCtx): Achievement[] {
  const was = new Set(achievementStates(before).filter((s) => s.done).map((s) => s.a.id));
  return achievementStates(after)
    .filter((s) => s.done && !was.has(s.a.id))
    .map((s) => s.a);
}
