const L = 'ABCDE';

/** Texto para avisar de una pregunta errónea; se pega en el proyecto de Claude. */
export function reportText(item, comment = '') {
  const given = item.given == null ? 'en blanco' : L[item.given];
  return [
    'ERROR EN PREGUNTA',
    `Id: ${item.qid}`,
    `Tema: ${item.topicTitle} · Página ${item.page}`,
    `Pregunta: ${item.stem}`,
    ...item.options.map((o, i) => `${L[i]}) ${o}${i === item.answer ? ' ✓' : ''}`),
    `Mi respuesta: ${given}`,
    comment.trim() ? `Comentario: ${comment.trim()}` : '',
  ].filter(Boolean).join('\n');
}

/** Comparte el texto (menú del móvil) o lo copia al portapapeles. Devuelve 'shared' | 'copied' | 'failed'. */
export async function sendReport(text) {
  try {
    if (navigator.share) { await navigator.share({ title: 'Error en pregunta', text }); return 'shared'; }
  } catch (e) { if (e?.name === 'AbortError') return 'failed'; }
  try { await navigator.clipboard.writeText(text); return 'copied'; } catch { return 'failed'; }
}
