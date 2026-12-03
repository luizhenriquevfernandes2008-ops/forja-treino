import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { getExercise } from '../data/exercises';
import { syncReminders } from '../lib/notify';
import { removePhoto } from '../lib/photos';
import { PLAN_VERSION, carryOver, generatePlan, schemeForSwap } from '../lib/plan';
import { BACKGROUNDS, CARD_STYLES, DEFAULT_ACCENT, DEFAULT_BG, FONTS, onColor, palette } from '../theme';
import type { BodyWeightEntry, CardioLog, CheckIn, DayIntake, MeasureEntry, Plan, Profile, ProgressPhoto, WorkoutLog } from '../types';

const STORAGE_KEY = 'forja/state/v1';

interface PersistedState {
  profile?: Profile;
  plan?: Plan;
  history: WorkoutLog[];
  bodyWeights: BodyWeightEntry[];
  measures: MeasureEntry[];
  photos: ProgressPhoto[];
  /** anotações por exercício (id → texto) */
  notes: Record<string, string>;
  checkins: CheckIn[];
  cardio: CardioLog[];
  /** água e proteína por dia (AAAA-MM-DD) */
  intake: Record<string, DayIntake>;
}

interface Store extends PersistedState {
  hydrated: boolean;
  saveProfile: (p: Profile, regenerate?: boolean) => void;
  updateProfile: (patch: Partial<Profile>) => void;
  regeneratePlan: () => void;
  swapExercise: (weekday: number, index: number, newId: string) => void;
  completeWorkout: (log: WorkoutLog) => void;
  deleteWorkout: (id: string) => void;
  addBodyWeight: (weight: number) => void;
  addMeasure: (m: Omit<MeasureEntry, 'date'>) => void;
  deleteMeasure: (date: string) => void;
  addPhoto: (p: ProgressPhoto) => void;
  deletePhoto: (id: string) => void;
  setNote: (exerciseId: string, text: string) => void;
  addCheckIn: (c: CheckIn) => void;
  addCardio: (c: CardioLog) => void;
  deleteCardio: (id: string) => void;
  addIntake: (day: string, delta: Partial<DayIntake>) => void;
  addExerciseToDay: (weekday: number, exerciseId: string) => void;
  removeExerciseFromDay: (weekday: number, index: number) => void;
  moveExercise: (weekday: number, index: number, dir: -1 | 1) => void;
  resetAll: () => void;
}

const empty: PersistedState = { history: [], bodyWeights: [], measures: [], photos: [], notes: {}, checkins: [], cardio: [], intake: {} };
const Ctx = createContext<Store | null>(null);

/** Edita um dia do plano mantendo o que for preciso para refazer o plano sem perder as mudanças. */
const editDay = (s: PersistedState, weekday: number, fn: (d: Plan['days'][number]) => Plan['days'][number]): PersistedState =>
  s.plan ? { ...s, plan: { ...s.plan, days: s.plan.days.map((d) => (d.weekday === weekday ? fn(d) : d)) } } : s;

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PersistedState>(empty);
  const [hydrated, setHydrated] = useState(false);
  const skipFirstSave = useRef(true);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        const saved: PersistedState = { ...empty, ...JSON.parse(raw) };
        // plano feito por uma versão antiga do gerador → refaz com as regras atuais
        if (saved.profile && (!saved.plan || (saved.plan.version ?? 1) < PLAN_VERSION)) saved.plan = carryOver(saved.plan, generatePlan(saved.profile), saved.profile);
        setState(saved);
      })
      .catch(() => {})
      .finally(() => setHydrated(true));
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (skipFirstSave.current) {
      skipFirstSave.current = false;
      return;
    }
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
  }, [state, hydrated]);

  const saveProfile = useCallback((p: Profile, regenerate = true) => {
    setState((s) => {
      const bodyWeights =
        s.bodyWeights.length === 0 || s.bodyWeights[s.bodyWeights.length - 1].weight !== p.weight
          ? [...s.bodyWeights, { date: new Date().toISOString(), weight: p.weight }]
          : s.bodyWeights;
      return { ...s, profile: p, plan: regenerate || !s.plan ? carryOver(s.plan, generatePlan(p), p) : s.plan, bodyWeights };
    });
  }, []);

  const updateProfile = useCallback((patch: Partial<Profile>) => {
    setState((s) => (s.profile ? { ...s, profile: { ...s.profile, ...patch } } : s));
  }, []);

  const regeneratePlan = useCallback(() => {
    setState((s) => (s.profile ? { ...s, plan: carryOver(s.plan, generatePlan(s.profile), s.profile) } : s));
  }, []);

  const swapExercise = useCallback((weekday: number, index: number, newId: string) => {
    setState((s) => {
      if (!s.plan || !s.profile) return s;
      const ex = getExercise(newId);
      if (!ex) return s;
      const days = s.plan.days.map((d) => {
        if (d.weekday !== weekday) return d;
        const exercises = d.exercises.map((pe, i) => {
          if (i !== index) return pe;
          // guarda o exercício original do gerador para manter a troca quando o plano for refeito
          const originalId = pe.originalId ?? pe.exerciseId;
          return { exerciseId: newId, ...(originalId !== newId ? { originalId } : null), ...schemeForSwap(ex, s.profile!) };
        });
        return { ...d, exercises };
      });
      return { ...s, plan: { ...s.plan, days } };
    });
  }, []);

  const completeWorkout = useCallback((log: WorkoutLog) => {
    setState((s) => ({ ...s, history: [log, ...s.history] }));
  }, []);

  const deleteWorkout = useCallback((id: string) => {
    setState((s) => ({ ...s, history: s.history.filter((w) => w.id !== id) }));
  }, []);

  const addBodyWeight = useCallback((weight: number) => {
    setState((s) => ({
      ...s,
      bodyWeights: [...s.bodyWeights, { date: new Date().toISOString(), weight }],
      profile: s.profile ? { ...s.profile, weight } : s.profile,
    }));
  }, []);

  const addMeasure = useCallback((m: Omit<MeasureEntry, 'date'>) => {
    setState((s) => ({ ...s, measures: [...s.measures, { ...m, date: new Date().toISOString() }] }));
  }, []);

  const deleteMeasure = useCallback((date: string) => {
    setState((s) => ({ ...s, measures: s.measures.filter((m) => m.date !== date) }));
  }, []);

  const addPhoto = useCallback((p: ProgressPhoto) => {
    setState((s) => ({ ...s, photos: [...s.photos, p] }));
  }, []);

  const deletePhoto = useCallback((id: string) => {
    setState((s) => {
      const ph = s.photos.find((p) => p.id === id);
      if (ph) removePhoto(ph.uri);
      return { ...s, photos: s.photos.filter((p) => p.id !== id) };
    });
  }, []);

  const setNote = useCallback((exerciseId: string, text: string) => {
    setState((s) => {
      const notes = { ...s.notes };
      if (text.trim()) notes[exerciseId] = text.trim();
      else delete notes[exerciseId];
      return { ...s, notes };
    });
  }, []);

  const addCheckIn = useCallback((c: CheckIn) => {
    setState((s) => ({ ...s, checkins: [...s.checkins.filter((x) => x.day !== c.day), c].slice(-120) }));
  }, []);

  const addCardio = useCallback((c: CardioLog) => {
    setState((s) => ({ ...s, cardio: [c, ...s.cardio] }));
  }, []);

  const deleteCardio = useCallback((id: string) => {
    setState((s) => ({ ...s, cardio: s.cardio.filter((c) => c.id !== id) }));
  }, []);

  const addIntake = useCallback((day: string, delta: Partial<DayIntake>) => {
    setState((s) => {
      const cur = s.intake[day] ?? { water: 0, protein: 0 };
      const next = { water: Math.max(0, cur.water + (delta.water ?? 0)), protein: Math.max(0, cur.protein + (delta.protein ?? 0)) };
      return { ...s, intake: { ...s.intake, [day]: next } };
    });
  }, []);

  const addExerciseToDay = useCallback((weekday: number, exerciseId: string) => {
    setState((s) => {
      const ex = getExercise(exerciseId);
      if (!ex || !s.profile) return s;
      return editDay(s, weekday, (d) => ({
        ...d,
        removed: d.removed?.filter((id) => id !== exerciseId),
        exercises: [...d.exercises, { exerciseId, added: true, ...schemeForSwap(ex, s.profile!) }],
      }));
    });
  }, []);

  const removeExerciseFromDay = useCallback((weekday: number, index: number) => {
    setState((s) =>
      editDay(s, weekday, (d) => {
        const pe = d.exercises[index];
        if (!pe) return d;
        const origin = pe.originalId ?? pe.exerciseId;
        return {
          ...d,
          exercises: d.exercises.filter((_, i) => i !== index),
          removed: pe.added ? d.removed : [...(d.removed ?? []), origin],
        };
      }),
    );
  }, []);

  const moveExercise = useCallback((weekday: number, index: number, dir: -1 | 1) => {
    setState((s) =>
      editDay(s, weekday, (d) => {
        const j = index + dir;
        if (j < 0 || j >= d.exercises.length) return d;
        const list = [...d.exercises];
        [list[index], list[j]] = [list[j], list[index]];
        return { ...d, exercises: list };
      }),
    );
  }, []);

  const resetAll = useCallback(() => {
    setState((s) => {
      s.photos.forEach((p) => removePhoto(p.uri));
      return empty;
    });
    AsyncStorage.removeItem(STORAGE_KEY).catch(() => {});
  }, []);

  // lembretes semanais acompanham os dias do plano e o horário escolhido
  const reminderKey = JSON.stringify([state.profile?.reminder ?? null, state.plan?.days.map((d) => [d.weekday, d.title]) ?? []]);
  useEffect(() => {
    if (!hydrated) return;
    const [reminder, days] = JSON.parse(reminderKey) as [Profile['reminder'] | null, [number, string][]];
    syncReminders(
      days.map(([weekday, title]) => ({ weekday, title })),
      reminder ?? undefined,
    );
  }, [reminderKey, hydrated]);

  const value = useMemo<Store>(
    () => ({
      ...state,
      hydrated,
      saveProfile,
      updateProfile,
      regeneratePlan,
      swapExercise,
      completeWorkout,
      deleteWorkout,
      addBodyWeight,
      addMeasure,
      deleteMeasure,
      addPhoto,
      deletePhoto,
      setNote,
      addCheckIn,
      addCardio,
      deleteCardio,
      addIntake,
      addExerciseToDay,
      removeExerciseFromDay,
      moveExercise,
      resetAll,
    }),
    [
      state,
      hydrated,
      saveProfile,
      updateProfile,
      regeneratePlan,
      swapExercise,
      completeWorkout,
      deleteWorkout,
      addBodyWeight,
      addMeasure,
      deleteMeasure,
      addPhoto,
      deletePhoto,
      setNote,
      addCheckIn,
      addCardio,
      deleteCardio,
      addIntake,
      addExerciseToDay,
      removeExerciseFromDay,
      moveExercise,
      resetAll,
    ],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStore precisa estar dentro de AppStoreProvider');
  return v;
}

/** Permite pré-visualizar uma cor de destaque (ex.: no onboarding) antes de salvar. */
export const AccentOverride = createContext<string | null>(null);

/** Identidade visual em pré-visualização (antes de salvar). */
export const ThemeOverride = createContext<Partial<Pick<Profile, 'bgTheme' | 'font' | 'cardStyle'>> | null>(null);

/** Cores do tema com o destaque, o fundo, a fonte e o estilo escolhidos pelo usuário. */
export function useTheme() {
  const { profile } = useStore();
  const override = useContext(AccentOverride);
  const tOverride = useContext(ThemeOverride);
  const accent = override ?? profile?.accent ?? DEFAULT_ACCENT;
  const bgId = tOverride?.bgTheme ?? profile?.bgTheme;
  const fontId = tOverride?.font ?? profile?.font ?? 'padrao';
  const cardStyle = tOverride?.cardStyle ?? profile?.cardStyle ?? CARD_STYLES[0].id;
  return useMemo(() => {
    const bg = BACKGROUNDS.find((b) => b.id === bgId) ?? DEFAULT_BG;
    const font = FONTS.find((f) => f.id === fontId) ?? FONTS[0];
    return { ...palette, bg: bg.bg, surface: bg.surface, surface2: bg.surface2, surface3: bg.surface3, border: bg.border, accent, onAccent: onColor(accent), font, cardStyle };
  }, [accent, bgId, fontId, cardStyle]);
}
