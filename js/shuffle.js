/** Generador pseudoaleatorio con semilla (mulberry32). */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(arr, rand = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// «Todas las respuestas son correctas» / «Ninguna respuesta es correcta» van siempre al final.
const GLOBAL = new Set(['todas las respuestas son correctas', 'ninguna respuesta es correcta']);
const isGlobal = o => GLOBAL.has(o.trim().toLowerCase());

/** Baraja las opciones (dejando la opción global al final) y devuelve el nuevo índice de la correcta. */
export function shuffleOptions(q, rand = Math.random) {
  const idx = q.options.map((_, i) => i);
  const order = [...shuffle(idx.filter(i => !isGlobal(q.options[i])), rand), ...idx.filter(i => isGlobal(q.options[i]))];
  return { options: order.map(i => q.options[i]), answer: order.indexOf(q.answer) };
}
