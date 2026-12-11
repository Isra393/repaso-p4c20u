const r2 = x => Math.round(x * 100) / 100;

/** Nota: aciertos − fallos/3 (mínimo 0). En blanco no suma ni resta. */
export function score({ correct, wrong, blank }) {
  const total = correct + wrong + blank;
  const raw = r2(Math.max(0, correct - wrong / 3));
  return { raw, total, outOf10: total ? r2((raw / total) * 10) : 0 };
}
