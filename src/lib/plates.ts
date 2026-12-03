/** Anilhas comuns em academia (kg), da maior para a menor. */
export const PLATE_SIZES = [25, 20, 15, 10, 5, 2.5, 1.25];

/** Quais anilhas colocar de cada lado da barra para chegar no peso total. */
export function platesPerSide(total: number, bar: number) {
  let side = Math.max(0, (total - bar) / 2);
  const out: number[] = [];
  for (const kg of PLATE_SIZES) {
    while (side >= kg - 1e-9) {
      out.push(kg);
      side -= kg;
    }
  }
  return { plates: out, leftover: Math.round(side * 2 * 100) / 100 };
}
