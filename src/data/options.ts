import type { BodyType, DietChoice, DietFocus, Equipment, Goal, Injury, Level, Location, Muscle } from '../types';

export const WEEKDAYS_SHORT = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
export const WEEKDAYS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
export const WEEKDAYS_LONG = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];

export const GOALS: { id: Goal; label: string; desc: string; icon: string }[] = [
  { id: 'hipertrofia', label: 'Ganhar massa', desc: 'Hipertrofia, aumentar músculos', icon: 'barbell' },
  { id: 'emagrecimento', label: 'Emagrecer', desc: 'Perder gordura mantendo músculo', icon: 'flame' },
  { id: 'forca', label: 'Ficar mais forte', desc: 'Levantar mais peso nos básicos', icon: 'trophy' },
  { id: 'condicionamento', label: 'Condicionamento', desc: 'Fôlego, resistência e disposição', icon: 'pulse' },
  { id: 'saude', label: 'Saúde e bem-estar', desc: 'Treinar com constância e sem dor', icon: 'heart' },
];

export const BODY_TYPES: { id: BodyType; label: string; desc: string; emoji: string }[] = [
  { id: 'atletico', label: 'Atlético', desc: 'Equilibrado, ágil e proporcional', emoji: '🏃' },
  { id: 'volumoso', label: 'Volumoso', desc: 'Muito músculo, estilo bodybuilder', emoji: '🦍' },
  { id: 'definido', label: 'Definido', desc: 'Seco, abdômen e músculos marcados', emoji: '⚡' },
  { id: 'forte', label: 'Forte', desc: 'Denso e potente, estilo powerlifter', emoji: '🏋️' },
  { id: 'funcional', label: 'Funcional', desc: 'Resistente e útil no dia a dia', emoji: '🤸' },
];

export const LEVELS: { id: Level; label: string; desc: string }[] = [
  { id: 'iniciante', label: 'Iniciante', desc: 'Menos de 6 meses treinando' },
  { id: 'intermediario', label: 'Intermediário', desc: '6 meses a 2 anos' },
  { id: 'avancado', label: 'Avançado', desc: 'Mais de 2 anos, treino consistente' },
];

export const LOCATIONS: { id: Location; label: string; desc: string; icon: string }[] = [
  { id: 'academia', label: 'Academia', desc: 'Máquinas, barras e halteres', icon: 'business' },
  { id: 'casa', label: 'Em casa', desc: 'Halteres, kettlebell ou elástico', icon: 'home' },
  { id: 'corpo', label: 'Só peso do corpo', desc: 'Sem equipamento', icon: 'body' },
];

export const DIET_CHOICES: { id: DietChoice; label: string; desc: string }[] = [
  { id: 'sim', label: 'Já sigo uma dieta', desc: 'Quero acompanhar junto com o treino' },
  { id: 'comecar', label: 'Quero começar', desc: 'Me mostre uma meta de calorias e proteína' },
  { id: 'nao', label: 'Por enquanto não', desc: 'Foco só no treino' },
];

export const DIET_FOCUS: { id: DietFocus; label: string; desc: string }[] = [
  { id: 'deficit', label: 'Déficit', desc: 'Comer um pouco menos para perder gordura' },
  { id: 'manutencao', label: 'Manutenção', desc: 'Manter o peso e recompor o corpo' },
  { id: 'superavit', label: 'Superávit', desc: 'Comer um pouco mais para ganhar massa' },
];

export const INJURIES: { id: Injury; label: string }[] = [
  { id: 'joelho', label: 'Joelho' },
  { id: 'ombro', label: 'Ombro' },
  { id: 'lombar', label: 'Lombar' },
  { id: 'punho', label: 'Punho' },
];

export const SESSION_MINUTES = [30, 45, 60, 75, 90];

export const MUSCLE_LABEL: Record<Muscle, string> = {
  peito: 'Peito',
  costas: 'Costas',
  ombros: 'Ombros',
  biceps: 'Bíceps',
  triceps: 'Tríceps',
  quadriceps: 'Quadríceps',
  posterior: 'Posterior',
  gluteos: 'Glúteos',
  panturrilha: 'Panturrilha',
  core: 'Core',
  cardio: 'Cardio',
};

export const EQUIPMENT_LABEL: Record<Equipment, string> = {
  barra: 'Barra',
  halter: 'Halteres',
  maquina: 'Máquina',
  polia: 'Polia',
  corpo: 'Peso do corpo',
  kettlebell: 'Kettlebell',
  elastico: 'Elástico',
};

export const LEVEL_LABEL: Record<Level, string> = {
  iniciante: 'Iniciante',
  intermediario: 'Intermediário',
  avancado: 'Avançado',
};

export function labelOf<T extends { id: string; label: string }>(list: T[], id: string) {
  return list.find((x) => x.id === id)?.label ?? id;
}
