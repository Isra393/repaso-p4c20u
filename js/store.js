import { applyTest } from './stats.js';
import { score } from './scoring.js';

const FORMAT = 'tests-repaso';
const req = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const done = tx => new Promise((res, rej) => { tx.oncomplete = () => res(); tx.onerror = tx.onabort = () => rej(tx.error); });

export function countResult(items) {
  const c = { correct: 0, wrong: 0, blank: 0 };
  for (const it of items) c[it.given == null ? 'blank' : it.given === it.answer ? 'correct' : 'wrong']++;
  return c;
}

/** Abre la base de datos local. Devuelve un objeto con todas las operaciones. */
export async function openStore(name = 'tests-repaso') {
  const open = indexedDB.open(name, 1);
  open.onupgradeneeded = () => {
    const db = open.result;
    db.createObjectStore('kv', { keyPath: 'key' });
    db.createObjectStore('tests', { keyPath: 'id' }).createIndex('subjectId', 'subjectId');
  };
  const db = await req(open);

  const getKV = async (key, dflt) => (await req(db.transaction('kv').objectStore('kv').get(key)))?.value ?? dflt;
  const putKV = async (key, value) => {
    const tx = db.transaction('kv', 'readwrite');
    tx.objectStore('kv').put({ key, value });
    await done(tx);
  };

  return {
    close: () => db.close(),
    getQStats: sid => getKV(`qstats:${sid}`, {}),
    getTStats: sid => getKV(`tstats:${sid}`, {}),
    getCurrent: sid => getKV(`current:${sid}`, null),
    saveCurrent: (sid, test) => putKV(`current:${sid}`, test),

    /** Corrige y guarda el test, actualiza estadísticas y borra el test en curso, en una transacción. */
    async finishTest(sid, test) {
      const counts = countResult(test.items);
      const saved = { ...test, result: { ...counts, ...score(counts) } };
      const tx = db.transaction(['kv', 'tests'], 'readwrite');
      const kv = tx.objectStore('kv');
      const [q, t, prev] = await Promise.all([req(kv.get(`qstats:${sid}`)), req(kv.get(`tstats:${sid}`)),
        req(tx.objectStore('tests').get(test.id))]);
      // Ya corregido (doble toque en «Corregir»): no volver a sumar estadísticas.
      if (prev) { await done(tx); return prev; }
      const next = applyTest(q?.value ?? {}, t?.value ?? {}, test.items, test.date);
      kv.put({ key: `qstats:${sid}`, value: next.qstats });
      kv.put({ key: `tstats:${sid}`, value: next.tstats });
      kv.delete(`current:${sid}`);
      tx.objectStore('tests').put(saved);
      await done(tx);
      return saved;
    },

    async listTests(sid) {
      const all = await req(db.transaction('tests').objectStore('tests').index('subjectId').getAll(sid));
      return all.sort((a, b) => b.date - a.date)
        .map(({ id, date, mode, topicTitle, result }) => ({ id, date, mode, topicTitle, result }));
    },
    getTest: async id => (await req(db.transaction('tests').objectStore('tests').get(id))) ?? null,

    async exportAll() {
      const tx = db.transaction(['kv', 'tests']);
      const [kv, tests] = await Promise.all([req(tx.objectStore('kv').getAll()), req(tx.objectStore('tests').getAll())]);
      return JSON.stringify({ format: FORMAT, version: 1, exportedAt: Date.now(), kv, tests });
    },

    /** Reemplaza todos los datos por los de la copia. Valida todo antes de escribir. */
    async importAll(json) {
      let d;
      try { d = JSON.parse(json); } catch { return { ok: false, error: 'El archivo no es una copia de seguridad válida.' }; }
      if (!d || d.format !== FORMAT || d.version !== 1) return { ok: false, error: 'El archivo no es una copia de seguridad de esta app.' };
      const okKV = Array.isArray(d.kv) && d.kv.every(e => e && typeof e.key === 'string' && 'value' in e);
      const okTests = Array.isArray(d.tests) && d.tests.every(t => t && typeof t.id === 'string' && typeof t.subjectId === 'string' && Array.isArray(t.items));
      if (!okKV || !okTests) return { ok: false, error: 'La copia de seguridad está dañada.' };
      const tx = db.transaction(['kv', 'tests'], 'readwrite');
      tx.objectStore('kv').clear();
      tx.objectStore('tests').clear();
      d.kv.forEach(e => tx.objectStore('kv').put({ key: e.key, value: e.value }));
      d.tests.forEach(t => tx.objectStore('tests').put(t));
      try { await done(tx); } catch { return { ok: false, error: 'No se pudo importar la copia.' }; }
      return { ok: true };
    },
  };
}
