import { shuffle } from './shuffle.js';

/** Ordena: primero no vistas (al azar), luego vistas de más antigua a más reciente. */
function prioritized(questions, qstats, rand) {
  return shuffle(questions, rand)
    .map((q, i) => ({ q, i, seen: qstats[q.id]?.seen ? 1 : 0, t: qstats[q.id]?.lastSeen ?? 0 }))
    .sort((x, y) => x.seen - y.seen || (x.seen ? x.t - y.t : 0) || x.i - y.i)
    .map(x => x.q);
}

export function pickTopicTest(questions, qstats, n = 40, rand = Math.random) {
  return shuffle(prioritized(questions, qstats, rand).slice(0, n), rand);
}

/** Reparte n entre temas en proporción a su tamaño (resto mayor), sin pasar del tamaño de cada tema. */
export function allocate(sizes, n) {
  const total = sizes.reduce((a, b) => a + b, 0);
  if (total <= n) return sizes.slice();
  const quota = sizes.map(s => (s / total) * n);
  const alloc = quota.map(Math.floor);
  let left = n - alloc.reduce((a, b) => a + b, 0);
  const order = sizes.map((_, i) => i).sort((a, b) => (quota[b] - alloc[b]) - (quota[a] - alloc[a]) || alloc[a] - alloc[b]);
  for (const i of order) { if (!left) break; if (alloc[i] < sizes[i]) { alloc[i]++; left--; } }
  while (left > 0) {
    const i = sizes.findIndex((s, k) => alloc[k] < s);
    alloc[i]++; left--;
  }
  return alloc;
}

export function pickGeneralTest(topics, qstats, n = 40, rand = Math.random) {
  const alloc = allocate(topics.map(t => t.questions.length), n);
  const out = topics.flatMap((t, i) => prioritized(t.questions, qstats, rand).slice(0, alloc[i]));
  return shuffle(out, rand);
}

/** Preguntas cuya última respuesta fue un fallo y que siguen existiendo en el banco. */
export function failedIds(qstats, validIds) {
  return Object.keys(qstats).filter(id => qstats[id]?.last === 'wrong' && validIds.has(id));
}
