import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyTest, percentages } from '../js/stats.js';
import { failedIds } from '../js/select.js';

const item = (qid, topicId, given, answer = 0) => ({ qid, topicId, given, answer });

test('applyTest actualiza qstats y tstats', () => {
  const items = [item('a', 't1', 0), item('b', 't1', 0), item('c', 't2', 1), item('d', 't2', null)];
  const { qstats, tstats } = applyTest({}, {}, items, 500);
  assert.deepEqual(qstats.a, { seen: 1, correct: 1, wrong: 0, last: 'correct', lastSeen: 500 });
  assert.equal(qstats.c.last, 'wrong');
  assert.equal(qstats.d.last, 'blank');
  assert.deepEqual(tstats, { t1: { correct: 2, wrong: 0, blank: 0 }, t2: { correct: 0, wrong: 1, blank: 1 } });
});
test('applyTest no muta la entrada', () => {
  const q0 = { a: { seen: 1, correct: 0, wrong: 1, last: 'wrong', lastSeen: 1 } };
  applyTest(q0, {}, [item('a', 't', 0)], 2);
  assert.equal(q0.a.seen, 1);
});
test('fallo y luego acierto sale de fallos', () => {
  let s = applyTest({}, {}, [item('a', 't', 1)], 1);
  assert.deepEqual(failedIds(s.qstats, new Set(['a'])), ['a']);
  s = applyTest(s.qstats, s.tstats, [item('a', 't', 0)], 2);
  assert.deepEqual(failedIds(s.qstats, new Set(['a'])), []);
});
test('porcentajes', () => {
  assert.deepEqual(percentages({ correct: 0, wrong: 0 }), { aciertos: 0, fallos: 0 });
  assert.deepEqual(percentages({ correct: 2, wrong: 1 }), { aciertos: 66.7, fallos: 33.3 });
});

test('fallo y luego en blanco sigue en fallos', () => {
  let s = applyTest({}, {}, [{ qid: 'a', topicId: 't', answer: 0, given: 1 }], 1);
  s = applyTest(s.qstats, s.tstats, [{ qid: 'a', topicId: 't', answer: 0, given: null }], 2);
  assert.deepEqual(failedIds(s.qstats, new Set(['a'])), ['a']);
  assert.equal(s.qstats.a.seen, 2);
  assert.equal(s.qstats.a.lastSeen, 2);
});
