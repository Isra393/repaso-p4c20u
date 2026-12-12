import { loadSubjects, loadIndex, loadTopic } from './bank.js';
import { openStore, countResult } from './store.js';
import { score } from './scoring.js';
import { shuffleOptions } from './shuffle.js';
import { pickTopicTest, pickGeneralTest, failedIds } from './select.js';
import { percentages, sumTopics } from './stats.js';
import { reportText, sendReport } from './report.js';

const N = 40;
const L = 'ABCDE';
const $app = document.getElementById('app');
const $title = document.getElementById('title');
const $back = document.getElementById('back');
const fmt = n => n.toLocaleString('es-ES', { maximumFractionDigits: 2 });
const fdate = ms => new Date(ms).toLocaleString('es-ES', { dateStyle: 'medium', timeStyle: 'short' });

/** Crea elementos sin innerHTML: h('div.card', {onclick}, 'texto', hijo…) */
function h(sel, props, ...kids) {
  const [tag, ...cls] = sel.split('.');
  const el = document.createElement(tag || 'div');
  if (cls.length) el.className = cls.join(' ');
  if (props && (typeof props !== 'object' || props instanceof Node || Array.isArray(props))) { kids.unshift(props); props = null; }
  for (const [k, v] of Object.entries(props || {})) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v === true) el.setAttribute(k, '');
    else if (v !== false && v != null) el.setAttribute(k, v);
  }
  for (const k of kids.flat()) if (k != null && k !== false) el.append(k instanceof Node ? k : String(k));
  return el;
}

function screen(title, back, ...kids) {
  $title.textContent = title;
  $back.hidden = !back;
  $back.onclick = back ? () => go(back) : null;
  $app.replaceChildren(...kids.flat().filter(Boolean));
  window.scrollTo(0, 0);
}

function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), 2500);
}

function modal(...kids) {
  const m = h('div.modal', h('div.card', ...kids));
  document.body.append(m);
  return () => m.remove();
}

function confirmBox(text, okLabel) {
  return new Promise(res => {
    const close = modal(h('p', text), h('div.btns',
      h('button.btn', { onclick: () => { close(); res(false); } }, 'Cancelar'),
      h('button.btn.primary', { onclick: () => { close(); res(true); } }, okLabel)));
  });
}

// ---------- Estado ----------
let store, subjects = [], subjectId, index;
const go = hash => { location.hash = hash; };
// Redirección sin dejar entrada en el historial (si no, el botón Atrás rebota sin fin).
const redirect = hash => location.replace(hash);

async function setSubject(id) {
  subjectId = id;
  localStorage.setItem('subject', id);
  index = await loadIndex(id);
}

const topicTitle = id => index.topics.find(t => t.id === id)?.title ?? id;

async function loadAll() {
  return Promise.all(index.topics.map(async t => ({ topicId: t.id, questions: await loadTopic(subjectId, t.id) })));
}

// ---------- Inicio ----------
async function home() {
  const [tstats, qstats, current] = await Promise.all([store.getTStats(subjectId), store.getQStats(subjectId), store.getCurrent(subjectId)]);
  const tot = sumTopics(tstats, index.topics.map(t => t.id));
  const p = percentages(tot);
  const all = await loadAll();
  const valid = new Set(all.flatMap(t => t.questions.map(q => q.id)));
  const nFailed = failedIds(qstats, valid).length;

  const sel = subjects.length > 1 && h('select', { 'aria-label': 'Asignatura', onchange: async e => { await setSubject(e.target.value); route(); } },
    subjects.map(s => { const o = h('option', { value: s.id }, s.title); if (s.id === subjectId) o.selected = true; return o; }));

  screen('Tests de repaso', null,
    sel && h('div.card', sel),
    h('div.card',
      h('div.muted.small', `${index.title} · ${tot.correct + tot.wrong} respuestas`),
      h('div.stats', { style: 'margin-top:.5rem' },
        h('div.stat.ok', h('b', `${fmt(p.aciertos)}%`), 'Aciertos'),
        h('div.stat.bad', h('b', `${fmt(p.fallos)}%`), 'Fallos'))),
    current && h('button.btn.primary', { onclick: () => go('#/test') },
      `Continuar test (${current.items.filter(i => i.given != null).length}/${current.items.length} respondidas)`),
    h('button.btn', { onclick: () => go('#/temas') }, h('b', 'Test por tema'), h('div.muted.small', `${N} preguntas de un tema`)),
    h('button.btn', { onclick: () => start('general') }, h('b', 'Test general'), h('div.muted.small', `${N} preguntas de todos los temas`)),
    h('button.btn', { disabled: !nFailed, onclick: () => start('fallos') }, h('b', `Repasar fallos (${nFailed})`),
      h('div.muted.small', nFailed ? 'Solo preguntas que has fallado' : 'Aún no tienes fallos pendientes')),
    h('button.btn', { onclick: () => go('#/historial') }, h('b', 'Historial')),
    h('button.btn', { onclick: () => go('#/copia') }, h('b', 'Copia de seguridad')),
  );
}

async function topics() {
  const tstats = await store.getTStats(subjectId);
  screen('Test por tema', '#/',
    index.topics.map(t => {
      const s = tstats[t.id] ?? { correct: 0, wrong: 0 };
      const p = percentages(s);
      const n = s.correct + s.wrong;
      return h('button.btn', { onclick: () => start('tema', t.id) },
        h('div.row', h('b.grow', t.title), h('span.muted.small', `${t.count} preg.`)),
        h('div.small.muted', n ? `Aciertos ${fmt(p.aciertos)}% · Fallos ${fmt(p.fallos)}%` : 'Sin hacer todavía'));
    }));
}

// ---------- Test ----------
async function start(mode, topicId = null) {
  const current = await store.getCurrent(subjectId);
  if (current && !(await confirmBox('Tienes un test sin terminar. Si empiezas otro, se perderá.', 'Empezar nuevo'))) return;
  const qstats = await store.getQStats(subjectId);
  let picked;
  if (mode === 'tema') picked = pickTopicTest(await loadTopic(subjectId, topicId), qstats, N);
  else {
    const all = await loadAll();
    if (mode === 'general') picked = pickGeneralTest(all, qstats, N);
    else {
      const failed = new Set(failedIds(qstats, new Set(all.flatMap(t => t.questions.map(q => q.id)))));
      picked = pickTopicTest(all.flatMap(t => t.questions).filter(q => failed.has(q.id)), qstats, N);
    }
  }
  if (!picked.length) { toast('No hay preguntas disponibles.'); return; }
  const tid = q => q.id.slice(0, q.id.lastIndexOf('-'));
  const items = picked.map(q => {
    const { options, answer } = shuffleOptions(q);
    const topicId = tid(q);
    return { qid: q.id, topicId, topicTitle: topicTitle(topicId), page: q.page, stem: q.stem, options, answer, explanation: q.explanation, given: null };
  });
  const test = {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    subjectId, mode, topicId, date: Date.now(), pos: 0, items,
    topicTitle: mode === 'tema' ? topicTitle(topicId) : mode === 'general' ? 'Todos los temas' : 'Repaso de fallos',
  };
  await store.saveCurrent(subjectId, test);
  go('#/test');
}

async function runTest() {
  const test = await store.getCurrent(subjectId);
  if (!test) return redirect('#/');
  const draw = () => {
    const it = test.items[test.pos];
    const nAns = test.items.filter(i => i.given != null).length;
    const save = () => store.saveCurrent(subjectId, test);
    const answer = g => { it.given = it.given === g ? null : g; save(); draw(); };
    const move = d => { test.pos = Math.min(test.items.length - 1, Math.max(0, test.pos + d)); save(); draw(); };
    screen(test.topicTitle, '#/',
      h('div.progress', h('div', { style: `width:${(nAns / test.items.length) * 100}%` })),
      h('div.muted.small', `Pregunta ${test.pos + 1}/${test.items.length} · ${it.topicTitle}`),
      h('p.stem', it.stem),
      it.options.map((o, i) => h(`button.opt${it.given === i ? '.sel' : ''}`, { onclick: () => answer(i) }, h('span.l', L[i]), h('span', o))),
      h('p.muted.small', 'Toca otra vez una opción para quitarla y dejar la pregunta en blanco.'),
      h('div.dots', test.items.map((q, i) =>
        h(`button${q.given != null ? '.done' : ''}${i === test.pos ? '.cur' : ''}`, { onclick: () => { test.pos = i; save(); draw(); } }, i + 1))),
      h('div.navq', h('div.inner',
        h('div.btns',
          h('button.btn', { disabled: test.pos === 0, onclick: () => move(-1) }, 'Anterior'),
          h('button.btn', { disabled: test.pos === test.items.length - 1, onclick: () => move(1) }, 'Siguiente')),
        h('button.btn.primary', { onclick: () => finish(test) }, 'Corregir'))));
    $back.onclick = () => go('#/');
  };
  draw();
}

let finishing = false;
async function finish(test) {
  if (finishing) return; // evita corregir dos veces con un doble toque
  finishing = true;
  try { await finishNow(test); } finally { finishing = false; }
}

async function finishNow(test) {
  const blanks = test.items.filter(i => i.given == null).length;
  if (blanks && !(await confirmBox(`Te quedan ${blanks} preguntas sin responder. Contarán como en blanco (ni suman ni restan).`, 'Corregir'))) return;
  const { pos, ...rest } = test;
  const saved = await store.finishTest(subjectId, { ...rest, date: Date.now() });
  redirect(`#/revisar/${saved.id}/r`);
}

// ---------- Resultado y revisión ----------
const status = it => (it.given == null ? 'blank' : it.given === it.answer ? 'ok' : 'bad');

function reportModal(it) {
  const ta = h('textarea', { placeholder: '¿Qué está mal? (opcional)' });
  const close = modal(h('b', 'Avisar de un error'), h('p.small.muted', 'Se copiará la pregunta para que la pegues en el chat de Claude y la corrija.'), ta,
    h('div.btns', h('button.btn', { onclick: () => close() }, 'Cancelar'),
      h('button.btn.primary', { onclick: async () => {
        const r = await sendReport(reportText(it, ta.value));
        close();
        toast(r === 'copied' ? 'Copiado. Pégalo en el chat de Claude.' : r === 'shared' ? 'Enviado.' : 'No se pudo copiar.');
      } }, 'Enviar')));
}

function questionCard(it, n) {
  const st = status(it);
  return h('div.card',
    h('div.row', h('span.muted.small.grow', `${n}. ${it.topicTitle}`),
      h(`span.tag.${st}`, st === 'ok' ? 'Acierto' : st === 'bad' ? 'Fallo' : 'En blanco')),
    h('p.stem', it.stem),
    it.options.map((o, i) => h(`div.opt${i === it.answer ? '.right' : i === it.given ? '.wrong' : ''}`,
      h('span.l', L[i]), h('span', o, i === it.answer ? ' ✓' : i === it.given ? ' (tu respuesta)' : ''))),
    st !== 'ok' && h('div.expl',
      h('b', `Página ${it.page} de «${it.topicTitle}»`),
      h('div', it.explanation)),
    h('div', { style: 'margin-top:.6rem' }, h('button.link.small', { onclick: () => reportModal(it) }, 'Avisar de un error en esta pregunta')));
}

async function review(id, fromResult) {
  const test = await store.getTest(id);
  if (!test) return redirect('#/historial');
  const c = test.result ?? { ...countResult(test.items), ...score(countResult(test.items)) };
  let filter = 'mal';
  const draw = () => {
    const list = test.items.map((it, i) => [it, i + 1]).filter(([it]) =>
      filter === 'todas' || (filter === 'mal' ? status(it) !== 'ok' : status(it) === 'ok'));
    const chip = (k, label) => h(`button${filter === k ? '.on' : ''}`, { onclick: () => { filter = k; draw(); } }, label);
    screen(fromResult ? 'Resultado' : 'Revisar test', fromResult ? '#/' : '#/historial',
      h('div.card',
        h('div.muted.small', `${test.topicTitle} · ${fdate(test.date)}`),
        h('div.stats', { style: 'margin:.5rem 0' },
          h('div.stat.ok', h('b', c.correct), 'Aciertos'),
          h('div.stat.bad', h('b', c.wrong), 'Fallos'),
          h('div.stat.blank', h('b', c.blank), 'En blanco')),
        h('b', `Nota: ${c.correct} − ${c.wrong}/3 = ${fmt(c.raw)} / ${c.total} → ${fmt(c.outOf10)}`)),
      h('div.chips', chip('mal', 'Fallos y en blanco'), chip('bien', 'Aciertos'), chip('todas', 'Todas')),
      list.length ? list.map(([it, n]) => questionCard(it, n)) : h('p.muted', 'Nada que mostrar aquí.'),
      fromResult && h('button.btn.primary', { onclick: () => go('#/') }, 'Volver al inicio'));
  };
  draw();
}

// ---------- Historial ----------
async function history() {
  const list = await store.listTests(subjectId);
  const modeName = { tema: 'Por tema', general: 'General', fallos: 'Repaso de fallos' };
  screen('Historial', '#/',
    list.length ? list.map(t => h('button.btn', { onclick: () => go(`#/revisar/${t.id}`) },
      h('div.row', h('b.grow', t.topicTitle), h('b', t.result ? fmt(t.result.outOf10) : '–')),
      h('div.muted.small', `${modeName[t.mode] ?? t.mode} · ${fdate(t.date)}` +
        (t.result ? ` · ${t.result.correct} ✓ ${t.result.wrong} ✗ ${t.result.blank} en blanco` : ''))))
      : h('p.muted', 'Todavía no has hecho ningún test.'));
}

// ---------- Copia de seguridad ----------
function backup() {
  const file = h('input', { type: 'file', accept: 'application/json,.json', hidden: true, onchange: async e => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    if (!(await confirmBox('Reemplazará tu progreso actual por el de la copia. ¿Seguro?', 'Importar'))) return;
    const r = await store.importAll(await f.text());
    toast(r.ok ? 'Copia importada.' : r.error);
  } });
  screen('Copia de seguridad', '#/',
    h('div.card', h('p', 'Tu progreso solo se guarda en este móvil. Haz una copia de vez en cuando, y sobre todo antes de cambiar de móvil o borrar los datos del navegador.')),
    h('button.btn.primary', { onclick: async () => {
      const blob = new Blob([await store.exportAll()], { type: 'application/json' });
      const a = h('a', { href: URL.createObjectURL(blob), download: `tests-repaso-${new Date().toISOString().slice(0, 10)}.json` });
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    } }, 'Exportar copia'),
    h('button.btn', { onclick: () => file.click() }, 'Importar copia'), file);
}

// ---------- Router ----------
async function route() {
  const parts = location.hash.replace(/^#\/?/, '').split('/');
  try {
    switch (parts[0]) {
      case 'temas': return await topics();
      case 'test': return await runTest();
      case 'revisar': return await review(parts[1], parts[2] === 'r');
      case 'historial': return await history();
      case 'copia': return backup();
      default: return await home();
    }
  } catch (e) {
    console.error(e);
    screen('Error', '#/', h('div.card', h('p', e.message || 'Algo ha fallado.'), h('button.btn', { onclick: () => location.reload() }, 'Reintentar')));
  }
}

async function init() {
  try {
    store = await openStore();
    subjects = await loadSubjects();
    const saved = localStorage.getItem('subject');
    await setSubject(subjects.some(s => s.id === saved) ? saved : subjects[0].id);
  } catch (e) {
    screen('Error', null, h('div.card', h('p', e.message || 'No se pudo abrir la app.')));
    return;
  }
  addEventListener('hashchange', route);
  route();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}

init();
