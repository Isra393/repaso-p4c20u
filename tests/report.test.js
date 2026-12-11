import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reportText } from '../js/report.js';

test('reportText incluye id, página y las 5 opciones', () => {
  const it = { qid: 'urinario-3fa9c01b2e', topicTitle: 'Aparato urinario', page: 14, stem: '¿Dónde…?',
    options: ['Uno', 'Dos', 'Tres', 'Cuatro', 'Cinco'], answer: 1, given: 3, explanation: 'Porque sí.' };
  const t = reportText(it, 'La correcta es otra');
  assert.match(t, /urinario-3fa9c01b2e/);
  assert.match(t, /Página 14/);
  for (const o of it.options) assert.ok(t.includes(o));
  assert.match(t, /B\) Dos ✓/);
  assert.match(t, /Mi respuesta: D/);
  assert.match(t, /La correcta es otra/);
});
