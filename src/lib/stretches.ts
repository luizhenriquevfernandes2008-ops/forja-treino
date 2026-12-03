import type { Muscle } from '../types';

export interface Stretch {
  id: string;
  name: string;
  emoji: string;
  muscles: Muscle[];
  /** segundos por lado */
  seconds: number;
  /** feito dos dois lados */
  perSide?: boolean;
  how: string;
}

export const STRETCHES: Stretch[] = [
  { id: 'peito-parede', name: 'Peito na parede', emoji: '🧱', muscles: ['peito', 'ombros'], seconds: 30, perSide: true, how: 'Apoie o antebraço numa parede ou batente com o cotovelo na altura do ombro e gire o corpo para o lado oposto até sentir o peito alongar.' },
  { id: 'crianca', name: 'Postura da criança', emoji: '🧘', muscles: ['costas', 'core'], seconds: 40, how: 'Ajoelhe, sente sobre os calcanhares e leve os braços à frente no chão, deixando o peito descer. Respire fundo.' },
  { id: 'gato-vaca', name: 'Gato e vaca', emoji: '🐈', muscles: ['costas', 'core'], seconds: 30, how: 'Em quatro apoios, alterne arredondar as costas (olhando para o umbigo) e arquear (olhando à frente), devagar, junto com a respiração.' },
  { id: 'ombro-cruzado', name: 'Ombro com braço cruzado', emoji: '🤝', muscles: ['ombros', 'costas'], seconds: 25, perSide: true, how: 'Leve um braço estendido à frente do peito e puxe-o com a outra mão pelo cotovelo, sem girar o tronco.' },
  { id: 'triceps-cabeca', name: 'Tríceps atrás da cabeça', emoji: '💪', muscles: ['triceps', 'ombros'], seconds: 25, perSide: true, how: 'Leve uma mão às costas por cima da cabeça e, com a outra, empurre o cotovelo suavemente para baixo.' },
  { id: 'biceps-parede', name: 'Bíceps na parede', emoji: '✋', muscles: ['biceps', 'peito'], seconds: 25, perSide: true, how: 'Apoie a palma na parede atrás de você, na altura do ombro, com o braço estendido, e gire o corpo para longe da parede.' },
  { id: 'quadriceps-pe', name: 'Quadríceps em pé', emoji: '🦩', muscles: ['quadriceps'], seconds: 30, perSide: true, how: 'Em pé, segure o pé atrás do corpo levando o calcanhar ao glúteo. Joelhos juntos e quadril encaixado. Use uma parede para equilíbrio.' },
  { id: 'flexor-quadril', name: 'Flexor do quadril ajoelhado', emoji: '🧎', muscles: ['quadriceps', 'gluteos'], seconds: 30, perSide: true, how: 'Ajoelhe com um pé à frente (afundo), contraia o glúteo da perna de trás e leve o quadril levemente à frente.' },
  { id: 'posterior-sentado', name: 'Posterior sentado', emoji: '🙇', muscles: ['posterior', 'costas'], seconds: 40, how: 'Sente com as pernas estendidas e leve o tronco à frente com a coluna longa, tentando alcançar os pés. Não force o balanço.' },
  { id: 'figura-4', name: 'Glúteo em figura 4', emoji: '4️⃣', muscles: ['gluteos', 'posterior'], seconds: 30, perSide: true, how: 'Deitado de costas, cruze o tornozelo sobre o joelho oposto e puxe a coxa de baixo em direção ao peito.' },
  { id: 'panturrilha-parede', name: 'Panturrilha na parede', emoji: '🦶', muscles: ['panturrilha'], seconds: 30, perSide: true, how: 'Apoie as mãos na parede, leve uma perna para trás com o calcanhar no chão e o joelho estendido, e incline o corpo à frente.' },
  { id: 'cobra', name: 'Cobra', emoji: '🐍', muscles: ['core'], seconds: 25, how: 'Deitado de barriga para baixo, apoie as mãos sob os ombros e estenda os braços levantando o peito, quadril no chão.' },
  { id: 'rotacao-deitado', name: 'Rotação de tronco deitado', emoji: '🔄', muscles: ['costas', 'gluteos', 'core'], seconds: 30, perSide: true, how: 'Deitado de costas com os braços abertos, leve os joelhos dobrados para um lado mantendo os ombros no chão.' },
];

/**
 * Escolhe ~5 minutos de alongamento cobrindo os músculos trabalhados (os primeiros da lista têm prioridade).
 * Sem músculos (alongamento avulso), monta uma sequência para o corpo todo.
 */
export function stretchesFor(muscles: Muscle[], targetSec = 300): Stretch[] {
  const wanted = muscles.length ? muscles : (['peito', 'costas', 'ombros', 'quadriceps', 'posterior', 'gluteos', 'panturrilha'] as Muscle[]);
  const out: Stretch[] = [];
  let total = 0;
  const dur = (s: Stretch) => s.seconds * (s.perSide ? 2 : 1);
  for (const m of wanted) {
    const s = STRETCHES.find((x) => x.muscles.includes(m) && !out.includes(x));
    if (s && total + dur(s) <= targetSec + 30) {
      out.push(s);
      total += dur(s);
    }
  }
  // completa com a rotação de tronco (boa para todo mundo) se sobrar tempo
  const extra = STRETCHES.find((x) => x.id === 'rotacao-deitado')!;
  if (!out.includes(extra) && total + dur(extra) <= targetSec + 30) {
    out.push(extra);
    total += dur(extra);
  }
  // ainda sobrou tempo: completa com alongamentos de costas/quadril, bons para todo mundo
  for (const id of ['crianca', 'gato-vaca', 'flexor-quadril', 'posterior-sentado']) {
    const s = STRETCHES.find((x) => x.id === id)!;
    if (!out.includes(s) && total + dur(s) <= targetSec) {
      out.push(s);
      total += dur(s);
    }
  }
  return out;
}
