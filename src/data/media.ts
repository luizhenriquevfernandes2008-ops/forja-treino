import type { ExerciseMedia } from '../types';
import { EXTRA_FREE_DB_IDS } from './exercises-extra';

/**
 * Fotos do free-exercise-db (github.com/yuhonas/free-exercise-db) — licença Unlicense / domínio público.
 * Cada exercício tem 2 fotos: 0 = posição inicial, 1 = posição final.
 * Exercícios sem correspondência fiel (burpee, flexão pike) ficam sem foto até termos mídia própria.
 */
const BASE = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises';

const FREE_DB_IDS: Record<string, string> = {
  'supino-reto': 'Barbell_Bench_Press_-_Medium_Grip',
  'supino-maquina': 'Machine_Bench_Press',
  'supino-inclinado-halter': 'Incline_Dumbbell_Press',
  'crucifixo-halter': 'Dumbbell_Flyes',
  crossover: 'Cable_Crossover',
  flexao: 'Pushups',
  'flexao-diamante': 'Push-Ups_-_Close_Triceps_Position',
  'puxada-frontal': 'Wide-Grip_Lat_Pulldown',
  'barra-fixa': 'Pullups',
  'remada-curvada': 'Bent_Over_Barbell_Row',
  'remada-baixa': 'Seated_Cable_Rows',
  'remada-unilateral': 'One-Arm_Dumbbell_Row',
  'remada-australiana': 'Inverted_Row',
  'desenvolvimento-halter': 'Seated_Dumbbell_Press',
  'elevacao-lateral': 'Side_Lateral_Raise',
  'face-pull': 'Face_Pull',
  'crucifixo-inverso': 'Bent_Over_Dumbbell_Rear_Delt_Raise_With_Head_On_Bench',
  'rosca-direta': 'Barbell_Curl',
  'rosca-alternada': 'Dumbbell_Alternate_Bicep_Curl',
  'rosca-martelo': 'Hammer_Curls',
  'triceps-corda': 'Triceps_Pushdown_-_Rope_Attachment',
  'triceps-frances': 'Seated_Triceps_Press',
  'mergulho-banco': 'Bench_Dips',
  'agachamento-livre': 'Barbell_Squat',
  'leg-press': 'Leg_Press',
  'agachamento-goblet': 'Goblet_Squat',
  'agachamento-bulgaro': 'Split_Squat_with_Dumbbells',
  'agachamento-corpo': 'Bodyweight_Squat',
  'cadeira-extensora': 'Leg_Extensions',
  'terra-romeno': 'Romanian_Deadlift',
  'stiff-halter': 'Stiff-Legged_Dumbbell_Deadlift',
  'mesa-flexora': 'Lying_Leg_Curls',
  'elevacao-pelvica': 'Barbell_Hip_Thrust',
  'ponte-gluteo': 'Butt_Lift_Bridge',
  'panturrilha-pe': 'Standing_Calf_Raises',
  'panturrilha-unilateral': 'Standing_Dumbbell_Calf_Raise',
  prancha: 'Plank',
  'abdominal-crunch': 'Crunches',
  'elevacao-pernas': 'Flat_Bench_Lying_Leg_Raise',
  'kettlebell-swing': 'One-Arm_Kettlebell_Swings',
  'mountain-climber': 'Mountain_Climbers',
  ...EXTRA_FREE_DB_IDS,
};

/**
 * Vídeos do YouTube (aulas em português), conferidos e com incorporação permitida.
 * Para trocar, basta colocar outro ID (o trecho depois de "v=" no link).
 */
const YOUTUBE: Record<string, string> = {
  'supino-reto': 'vIGvt-vgrvY',
  'supino-maquina': 'np22BPdFZj0',
  'supino-inclinado-halter': 'G-i3jMIbDmo',
  'crucifixo-halter': 'fG2fUgin3Zw',
  crossover: 'TApdIuf9zMA',
  flexao: 'Azw6BZ8-wSM',
  'flexao-diamante': 'sFsQJ5AH-zk',
  'puxada-frontal': 'ScK9NUack_k',
  'barra-fixa': 'BBmjDutLmAo',
  'remada-curvada': 'xVkW7fRq4vI',
  'remada-baixa': 'HZPqEGzrLRg',
  'remada-unilateral': 'VoGNKTI5wG8',
  'remada-australiana': 'cWsfmuBjHIY',
  'desenvolvimento-halter': '0uB7PH3oFVo',
  'elevacao-lateral': 'gURBTU9VSJg',
  'face-pull': 'YxQivR_kljk',
  'crucifixo-inverso': 'r1efeCcUW-8',
  'pike-pushup': 'TQH6U_hfS3Y',
  'rosca-direta': '0_V6aL_hx88',
  'rosca-alternada': 'pdzDa9CwJ2Y',
  'rosca-martelo': 'sBsoX4Sn4iw',
  'triceps-corda': '7le1JRUUagM',
  'triceps-frances': 'VmslGNmLvKw',
  'mergulho-banco': 'qAKB1H2kz2g',
  'agachamento-livre': 'rM6SDUdl9fs',
  'leg-press': 'waAxlYvtCcI',
  'agachamento-goblet': 'ge1vdJRP0UA',
  'agachamento-bulgaro': '3FGNTVg4rbg',
  'agachamento-corpo': 'CaTbpJH49i4',
  'cadeira-extensora': 'pJZXbaF-MCM',
  'terra-romeno': '3YmW6SEkat0',
  'stiff-halter': 'hTSsiQaS9pU',
  'mesa-flexora': '8Nat6GRiEoc',
  'elevacao-pelvica': 'Rg81iRGBb9Y',
  'ponte-gluteo': 'CgqdNQCHhak',
  'panturrilha-pe': 'nm4W5nJB7ZI',
  'panturrilha-unilateral': 'PPG0KXQql_4',
  prancha: 'Yu0wjtD5FkU',
  'abdominal-crunch': '1KR5m7IfdIc',
  'elevacao-pernas': 'IIMzCZXqIeA',
  'kettlebell-swing': 'ynpU22NqrsA',
  burpee: 'ApxlA_sn2yc',
  'mountain-climber': 'DTVVwQs-zoM',
};

export const youtubeUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`;
/** Busca no YouTube, para exercícios ainda sem vídeo escolhido. */
export const youtubeSearchUrl = (name: string) => `https://www.youtube.com/results?search_query=${encodeURIComponent(`${name} execução correta`)}`;
const youtubeThumb = (id: string) => `https://img.youtube.com/vi/${id}/hqdefault.jpg`;

/**
 * Vídeos próprios (mp4): adicione aqui (URL .mp4 ou require('../../assets/videos/x.mp4')).
 * Enquanto não houver vídeo, a aba Vídeo mostra a animação início → fim com as fotos.
 */
const VIDEOS: Record<string, string | number> = {};

export const PHOTO_CREDIT = 'Fotos: free-exercise-db (domínio público)';

export function mediaFor(exerciseId: string): ExerciseMedia | undefined {
  const id = FREE_DB_IDS[exerciseId];
  const video = VIDEOS[exerciseId];
  const youtube = YOUTUBE[exerciseId];
  if (!id && video === undefined && !youtube) return undefined;
  return {
    // sem foto no banco livre → usa a capa do vídeo do YouTube
    images: id ? [`${BASE}/${id}/0.jpg`, `${BASE}/${id}/1.jpg`] : youtube ? [youtubeThumb(youtube)] : undefined,
    video,
    youtube,
  };
}

export function hasFreeDbPhotos(exerciseId: string) {
  return !!FREE_DB_IDS[exerciseId];
}
