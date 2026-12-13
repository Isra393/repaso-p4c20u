import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickTopicTest, pickGeneralTest, failedIds } from '../js/select.js';
import { rng, shuffle, shuffleOptions } from '../js/shuffle.js';

const mk = (t, n) => Array.from({ length: n }, (_, i) => ({ id: `${t}-${i}`, stem: `q${i}`, options: ['a','b','c','d','e'], answer: 0 }));

test('prioriza no vistas', () => {
  const qs = mk('u', 100);
  const st = {};
  for (let i = 0; i < 30; i++) st[`u-${i}`] = { seen: 1, correct: 1, wrong: 0, last: 'correct', lastSeen: 1000 + i };
  const out = pickTopicTest(qs, st, 40, rng(1));
  assert.equal(out.length, 40);
  assert.ok(out.every(q => !st[q.id]));
});
test('si todas vistas, las más antiguas', () => {
  const qs = mk('u', 50);
  const st = {};
  qs.forEach((q, i) => (st[q.id] = { seen: 1, correct: 1, wrong: 0, last: 'correct', lastSeen: i }));
  const out = pickTopicTest(qs, st, 40, rng(2));
  assert.deepEqual(new Set(out.map(q => q.id)), new Set(qs.slice(0, 40).map(q => q.id)));
});
test('tema pequeño: todas sin duplicados', () => {
  const out = pickTopicTest(mk('u', 12), {}, 40, rng(3));
  assert.equal(out.length, 12);
  assert.equal(new Set(out.map(q => q.id)).size, 12);
});
test('general proporcional 25/12/3', () => {
  const topics = [{ topicId: 'a', questions: mk('a', 100) }, { topicId: 'b', questions: mk('b', 50) }, { topicId: 'c', questions: mk('c', 10) }];
  const out = pickGeneralTest(topics, {}, 40, rng(4));
  assert.equal(out.length, 40);
  assert.equal(new Set(out.map(q => q.id)).size, 40);
  const count = p => out.filter(q => q.id.startsWith(p + '-')).length;
  assert.deepEqual([count('a'), count('b'), count('c')], [25, 12, 3]);
});
test('general con menos de 40 en total', () => {
  const topics = [{ topicId: 'a', questions: mk('a', 5) }, { topicId: 'b', questions: mk('b', 7) }];
  assert.equal(pickGeneralTest(topics, {}, 40, rng(5)).length, 12);
});
test('general: tema muy pequeño no recorta el total', () => {
  const topics = [{ topicId: 'a', questions: mk('a', 100) }, { topicId: 'b', questions: mk('b', 1) }, { topicId: 'c', questions: mk('c', 1) }];
  assert.equal(pickGeneralTest(topics, {}, 40, rng(6)).length, 40);
});
test('failedIds ignora ids que ya no existen', () => {
  const st = { x: { last: 'wrong' }, y: { last: 'wrong' }, z: { last: 'correct' } };
  assert.deepEqual(failedIds(st, new Set(['x', 'z'])), ['x']);
});
test('shuffle determinista y shuffleOptions conserva la correcta', () => {
  assert.deepEqual(shuffle([1,2,3,4,5,6], rng(9)), shuffle([1,2,3,4,5,6], rng(9)));
  const q = { options: ['A','B','C','D','E'], answer: 3 };
  const r = shuffleOptions(q, rng(7));
  assert.equal(r.options[r.answer], 'D');
  assert.equal(r.options.length, 5);
});

test('shuffleOptions deja «todas»/«ninguna» siempre al final', () => {
  for (const g of ['Todas las respuestas son correctas', 'Ninguna respuesta es correcta']) {
    const q = { options: ['A','B','C','D', g], answer: 4 };
    for (let seed = 1; seed < 30; seed++) {
      const r = shuffleOptions(q, rng(seed));
      assert.equal(r.options[4], g);
      assert.equal(r.answer, 4);
    }
    const q2 = { options: ['A','B','C','D', g], answer: 1 };
    const r2 = shuffleOptions(q2, rng(3));
    assert.equal(r2.options[r2.answer], 'B');
    assert.equal(r2.options[4], g);
  }
});

test('con «todas» y «ninguna» juntas quedan en D y E', () => {
  const q = { options: ['A','B','C','Todas las respuestas son correctas','Ninguna respuesta es correcta'], answer: 3 };
  for (let seed = 1; seed < 30; seed++) {
    const r = shuffleOptions(q, rng(seed));
    assert.deepEqual(r.options.slice(3), ['Todas las respuestas son correctas', 'Ninguna respuesta es correcta']);
    assert.equal(r.answer, 3);
  }
});
