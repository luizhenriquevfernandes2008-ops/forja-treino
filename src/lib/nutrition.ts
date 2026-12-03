import type { DietFocus, Goal, Profile } from '../types';

export function bmi(weight: number, heightCm: number) {
  const h = heightCm / 100;
  if (!h) return 0;
  return Math.round((weight / (h * h)) * 10) / 10;
}

export function bmiLabel(v: number) {
  if (v < 18.5) return 'Abaixo do peso';
  if (v < 25) return 'Peso normal';
  if (v < 30) return 'Sobrepeso';
  return 'Obesidade';
}

export function defaultDietFocus(goal: Goal): DietFocus {
  if (goal === 'emagrecimento') return 'deficit';
  if (goal === 'hipertrofia' || goal === 'forca') return 'superavit';
  return 'manutencao';
}

/** Mifflin-St Jeor + fator de atividade pelos dias de treino. */
export function dailyTargets(p: Profile) {
  const s = p.sex === 'm' ? 5 : p.sex === 'f' ? -161 : -78;
  const bmr = 10 * p.weight + 6.25 * p.height - 5 * p.age + s;
  const n = p.days.length;
  const factor = n <= 1 ? 1.3 : n <= 3 ? 1.45 : n <= 5 ? 1.6 : 1.72;
  const tdee = bmr * factor;
  const adj = p.dietFocus === 'deficit' ? -450 : p.dietFocus === 'superavit' ? 300 : 0;
  const kcal = Math.round((tdee + adj) / 10) * 10;
  const proteinPerKg = p.goal === 'saude' ? 1.6 : 2.0;
  const protein = Math.round(p.weight * proteinPerKg);
  const fat = Math.round(p.weight * 0.9);
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  const water = Math.round(p.weight * 0.35) / 10;
  return { kcal, tdee: Math.round(tdee), protein, fat, carbs, water };
}
