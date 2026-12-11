import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadIndex, loadTopic } from '../js/bank.js';

const files = {
  'data/anat/index.json': { id: 'anat', title: 'Anatomía', topics: [{ id: 'b', title: 'B', file: 'b.json', count: 1 }, { id: 'a', title: 'A', file: 'a.json', count: 1 }] },
  'data/anat/b.json': { topicId: 'b', questions: [{ id: 'b-1' }] },
};
globalThis.fetch = async url => {
  const key = String(url).replace(/^\.\//, '');
  return key in files ? { ok: true, json: async () => files[key] } : { ok: false, status: 404, json: async () => ({}) };
};

test('loadIndex conserva el orden', async () => {
  assert.deepEqual((await loadIndex('anat')).topics.map(t => t.id), ['b', 'a']);
});
test('loadTopic devuelve preguntas', async () => {
  assert.equal((await loadTopic('anat', 'b'))[0].id, 'b-1');
});
test('tema inexistente: error en español', async () => {
  await assert.rejects(loadTopic('anat', 'zz'), /No se encontró el tema/);
});
