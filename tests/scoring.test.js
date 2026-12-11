import { test } from 'node:test';
import assert from 'node:assert/strict';
import { score } from '../js/scoring.js';

test('nota con penalización 3 fallos = 1 acierto', () => {
  assert.deepEqual(score({ correct: 28, wrong: 9, blank: 3 }), { raw: 25, total: 40, outOf10: 6.25 });
});
test('mínimo 0', () => {
  assert.equal(score({ correct: 1, wrong: 9, blank: 0 }).raw, 0);
});
test('todo en blanco', () => {
  assert.deepEqual(score({ correct: 0, wrong: 0, blank: 40 }), { raw: 0, total: 40, outOf10: 0 });
});
test('sin preguntas no da NaN', () => {
  assert.equal(score({ correct: 0, wrong: 0, blank: 0 }).outOf10, 0);
});
test('redondeo a 2 decimales', () => {
  assert.equal(score({ correct: 10, wrong: 1, blank: 29 }).raw, 9.67);
});
