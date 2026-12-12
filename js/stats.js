/** Aplica un test corregido a las estadísticas. Puro: devuelve copias. */
export function applyTest(qstats, tstats, items, now) {
  const qs = { ...qstats };
  const ts = { ...tstats };
  for (const it of items) {
    const res = it.given == null ? 'blank' : it.given === it.answer ? 'correct' : 'wrong';
    const prev = qs[it.qid] ?? { seen: 0, correct: 0, wrong: 0, last: null, lastSeen: 0 };
    qs[it.qid] = {
      seen: prev.seen + 1,
      correct: prev.correct + (res === 'correct'),
      wrong: prev.wrong + (res === 'wrong'),
      last: res === 'blank' && prev.last === 'wrong' ? 'wrong' : res, // dejar en blanco no borra un fallo pendiente
      lastSeen: now,
    };
    const t = { ...(ts[it.topicId] ?? { correct: 0, wrong: 0, blank: 0 }) };
    t[res]++;
    ts[it.topicId] = t;
  }
  return { qstats: qs, tstats: ts };
}

const r1 = x => Math.round(x * 10) / 10;

export function percentages({ correct, wrong }) {
  const n = correct + wrong;
  if (!n) return { aciertos: 0, fallos: 0 };
  return { aciertos: r1((correct / n) * 100), fallos: r1((wrong / n) * 100) };
}

/** Suma los contadores de varios temas. */
export function sumTopics(tstats, topicIds = Object.keys(tstats)) {
  return topicIds.reduce((acc, id) => {
    const t = tstats[id];
    if (t) { acc.correct += t.correct; acc.wrong += t.wrong; acc.blank += t.blank; }
    return acc;
  }, { correct: 0, wrong: 0, blank: 0 });
}
