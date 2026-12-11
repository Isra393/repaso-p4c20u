const cache = new Map();

async function getJSON(url, notFound) {
  const r = await fetch(url, { cache: 'no-cache' });
  if (!r.ok) throw new Error(notFound);
  return r.json();
}

export const loadSubjects = () => getJSON('./data/subjects.json', 'No se pudo cargar la lista de asignaturas.');

export function loadIndex(subjectId) {
  return getJSON(`./data/${subjectId}/index.json`, `No se encontró la asignatura «${subjectId}».`);
}

export async function loadTopic(subjectId, topicId) {
  const key = `${subjectId}/${topicId}`;
  if (!cache.has(key)) {
    const idx = await loadIndex(subjectId);
    const t = idx.topics.find(x => x.id === topicId);
    if (!t) throw new Error(`No se encontró el tema «${topicId}».`);
    const data = await getJSON(`./data/${subjectId}/${t.file}`, `No se encontró el tema «${topicId}».`);
    cache.set(key, data.questions);
  }
  return cache.get(key);
}
