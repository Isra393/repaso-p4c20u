import 'fake-indexeddb/auto';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openStore } from '../js/store.js';

let n = 0;
const fresh = () => `db-${++n}`;
const items = [
  { qid: 'u-1', topicId: 'u', page: 3, stem: 's', options: ['a','b','c','d','e'], answer: 0, explanation: 'x', topicTitle: 'U', given: 0 },
  { qid: 'u-2', topicId: 'u', page: 4, stem: 's2', options: ['a','b','c','d','e'], answer: 1, explanation: 'y', topicTitle: 'U', given: 2 },
];
const mkTest = (id = 't1') => ({ id, subjectId: 'anat', mode: 'tema', topicId: 'u', topicTitle: 'U', date: 1000, items });

test('test en curso sobrevive a cerrar y reabrir', async () => {
  const name = fresh();
  let s = await openStore(name);
  await s.saveCurrent('anat', mkTest());
  s.close();
  s = await openStore(name);
  const cur = await s.getCurrent('anat');
  assert.deepEqual(cur.items.map(i => i.given), [0, 2]);
  s.close();
});

test('finishTest guarda, actualiza estadísticas y borra el actual', async () => {
  const s = await openStore(fresh());
  await s.saveCurrent('anat', mkTest());
  const saved = await s.finishTest('anat', mkTest());
  assert.deepEqual(saved.result, { correct: 1, wrong: 1, blank: 0, raw: 0.67, total: 2, outOf10: 3.35 });
  assert.equal(await s.getCurrent('anat'), null);
  const list = await s.listTests('anat');
  assert.equal(list.length, 1);
  assert.equal(list[0].id, 't1');
  assert.equal((await s.getQStats('anat'))['u-2'].last, 'wrong');
  assert.deepEqual((await s.getTStats('anat')).u, { correct: 1, wrong: 1, blank: 0 });
  assert.equal((await s.getTest('t1')).items[1].stem, 's2');
  s.close();
});

test('listTests más recientes primero y por asignatura', async () => {
  const s = await openStore(fresh());
  await s.finishTest('anat', { ...mkTest('a'), date: 1 });
  await s.finishTest('anat', { ...mkTest('b'), date: 2 });
  await s.finishTest('otra', { ...mkTest('c'), subjectId: 'otra', date: 3 });
  assert.deepEqual((await s.listTests('anat')).map(t => t.id), ['b', 'a']);
  s.close();
});

test('exportar e importar', async () => {
  const a = await openStore(fresh());
  await a.finishTest('anat', mkTest());
  const json = await a.exportAll();
  const b = await openStore(fresh());
  assert.deepEqual(await b.importAll(json), { ok: true });
  assert.deepEqual((await b.listTests('anat')).map(t => t.id), ['t1']);
  assert.equal((await b.getQStats('anat'))['u-1'].last, 'correct');
  a.close(); b.close();
});

test('importar basura no toca los datos', async () => {
  const s = await openStore(fresh());
  await s.finishTest('anat', mkTest());
  for (const bad of ['{basura', '{"format":"otro"}', '{"format":"tests-repaso","version":1,"kv":"x","tests":[]}']) {
    const r = await s.importAll(bad);
    assert.equal(r.ok, false);
    assert.ok(r.error);
  }
  assert.equal((await s.listTests('anat')).length, 1);
  s.close();
});

test('corregir dos veces el mismo test solo cuenta una vez', async () => {
  const s = await openStore(fresh());
  await s.saveCurrent('anat', mkTest());
  await Promise.all([s.finishTest('anat', mkTest()), s.finishTest('anat', mkTest())]);
  assert.deepEqual((await s.getTStats('anat')).u, { correct: 1, wrong: 1, blank: 0 });
  assert.equal((await s.getQStats('anat'))['u-2'].seen, 1);
  assert.equal((await s.listTests('anat')).length, 1);
  s.close();
});
