export type Muscle =
  | 'peito'
  | 'costas'
  | 'ombros'
  | 'biceps'
  | 'triceps'
  | 'quadriceps'
  | 'posterior'
  | 'gluteos'
  | 'panturrilha'
  | 'core'
  | 'cardio';

export type Equipment = 'barra' | 'halter' | 'maquina' | 'polia' | 'corpo' | 'kettlebell' | 'elastico';
export type Level = 'iniciante' | 'intermediario' | 'avancado';
export type Location = 'academia' | 'casa' | 'corpo';
export type Injury = 'joelho' | 'ombro' | 'lombar' | 'punho';
export type Goal = 'hipertrofia' | 'emagrecimento' | 'forca' | 'condicionamento' | 'saude';
export type BodyType = 'atletico' | 'volumoso' | 'definido' | 'forte' | 'funcional';
export type Sex = 'm' | 'f' | 'outro';
export type DietChoice = 'sim' | 'comecar' | 'nao';
export type DietFocus = 'deficit' | 'manutencao' | 'superavit';

export interface ExerciseMedia {
  /** Fotos: require('../../assets/...') ou URL */
  images?: (string | number)[];
  /** Vídeo: URL remota ou require('../assets/...mp4') */
  video?: string | number;
  /** ID de um vídeo do YouTube (ex.: 'vIGvt-vgrvY') */
  youtube?: string;
}

export interface Exercise {
  id: string;
  name: string;
  muscle: Muscle;
  secondary: Muscle[];
  equipment: Equipment;
  kind: 'composto' | 'isolado';
  level: Level;
  description: string;
  steps: string[];
  tips: string[];
  mistakes: string[];
  avoidWith?: Injury[];
  /** incremento de carga sugerido (kg) quando bate o topo da faixa de reps */
  increment: number;
  bodyweight?: boolean;
  /** medido em segundos (prancha, pular corda...) em vez de repetições */
  timed?: boolean;
  media?: ExerciseMedia;
}

export interface Profile {
  name: string;
  avatar: string;
  accent: string;
  sex: Sex;
  age: number;
  weight: number;
  height: number;
  goal: Goal;
  bodyType: BodyType;
  level: Level;
  location: Location;
  /** 0 = segunda ... 6 = domingo */
  days: number[];
  sessionMinutes: number;
  diet: DietChoice;
  dietFocus: DietFocus;
  injuries: Injury[];
  restSeconds: number;
  createdAt: string;
  /** lembrete nos dias de treino (só no celular) */
  reminder?: { enabled: boolean; hour: number; minute: number };
  /** foto de perfil (no lugar do emoji) */
  photoUri?: string;
  /** identidade visual */
  bgTheme?: string;
  font?: 'padrao' | 'esportiva' | 'arredondada' | 'condensada' | 'tecnica';
  cardStyle?: 'contorno' | 'solido' | 'gradiente';
  /** quando a pessoa dispensou a sugestão de subir de nível */
  levelUpDismissedAt?: string;
}

export interface PlanExercise {
  exerciseId: string;
  /** exercício que o gerador escolheu, quando a pessoa trocou por outro */
  originalId?: string;
  /** adicionado pela pessoa (mantido quando o plano é refeito) */
  added?: boolean;
  sets: number;
  repMin: number;
  repMax: number;
  restSec: number;
}

export interface PlanDay {
  weekday: number;
  letter: string;
  title: string;
  focus: string;
  exercises: PlanExercise[];
  /** exercícios do gerador que a pessoa removeu deste dia */
  removed?: string[];
}

export interface Plan {
  version?: number;
  createdAt: string;
  /** início do ciclo atual (para a semana leve); mantido quando o plano é refeito */
  cycleStart?: string;
  split: string;
  days: PlanDay[];
}

export type Effort = 'facil' | 'ok' | 'dificil';

export interface SetLog {
  weight: number;
  reps: number;
  done: boolean;
  /** como a série foi sentida */
  effort?: Effort;
}

export interface ExerciseLog {
  exerciseId: string;
  sets: SetLog[];
}

export interface WorkoutLog {
  id: string;
  date: string;
  weekday: number;
  title: string;
  durationSec: number;
  exercises: ExerciseLog[];
  /** feito numa semana leve (deload): não conta para a progressão de carga */
  deload?: boolean;
}

export interface BodyWeightEntry {
  date: string;
  weight: number;
}

export interface MeasureEntry {
  date: string;
  /** cm */
  waist?: number;
  hip?: number;
  chest?: number;
  arm?: number;
  thigh?: number;
}

export interface ProgressPhoto {
  id: string;
  date: string;
  uri: string;
}

export interface CheckIn {
  /** AAAA-MM-DD */
  day: string;
  /** 0 = ruim, 1 = ok, 2 = bom */
  sleep: number;
  /** 0 = muita dor, 1 = pouca, 2 = nenhuma */
  soreness: number;
  /** 0 = baixa, 1 = normal, 2 = alta */
  energy: number;
}

export type CardioKind = 'caminhada' | 'corrida' | 'bike' | 'eliptico' | 'escada' | 'natacao' | 'hiit' | 'outro';

export interface CardioLog {
  id: string;
  date: string;
  kind: CardioKind;
  minutes: number;
  distanceKm?: number;
  intensity: 'leve' | 'moderada' | 'intensa';
  kcal: number;
}

export interface DayIntake {
  /** copos de 250 ml */
  water: number;
  /** gramas */
  protein: number;
}
