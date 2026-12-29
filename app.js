import { EXERCISES, WORKOUTS, DURATIONS } from './program.js';
import * as L from './logic.js';
import { lineChart, barChart, bindCharts } from './charts.js';

const KEY = 'muscu';
const $ = (s, root = document) => root.querySelector(s);
const view = $('#view'), picker = $('#picker');

let state = load();
const ui = { tab: 'seance', open: null, month: null, day: null, ex: null, metric: 'charge', workout: null };

function load() {
  let raw = null;
  try {
    raw = localStorage.getItem(KEY);
    if (!raw) return L.emptyState();
    const s = JSON.parse(raw);
    if (!Array.isArray(s.sessions) || !s.weights) throw new Error('format');
    return { ...L.emptyState(), ...s };
  } catch {
    // Données illisibles : on les met de côté au lieu de les écraser.
    try { if (raw) localStorage.setItem(`${KEY}-illisible`, raw); } catch { /* stockage indisponible */ }
    return L.emptyState();
  }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch {
    toast('Enregistrement impossible : mémoire pleine ou navigation privée.');
    return false;
  }
}

let toastTimer;
function toast(text) {
  const t = $('#toast');
  t.textContent = text;
  t.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('on'), 3500);
}

const num = (n) => n.toLocaleString('fr-FR', { maximumFractionDigits: 2, useGrouping: false });
const plural = (n, word) => `${n} ${word}${n > 1 ? 's' : ''}`;
const date = (d, o = { weekday: 'long', day: 'numeric', month: 'long' }) => new Date(d).toLocaleDateString('fr-FR', o);
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const plate = (w, cls = '') => `<span class="plate ${w} ${cls}" aria-hidden="true">${w}</span>`;
const setsText = (sets) => sets.map((s) => `${num(s.w)} kg × ${s.r}`).join(', ');

const TABS = { seance: 'Séance', calendrier: 'Calendrier', progres: 'Progrès', poids: 'Poids', reglages: 'Réglages' };
const ICONS = {
  seance: '<path d="M3 12h18M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5"/>',
  calendrier: '<path d="M4 6h16v14H4zM4 10.5h16M8.5 3.5V7M15.5 3.5V7"/>',
  progres: '<path d="M4 18l5.5-6 4 3.5L20 7M15 7h5v5"/>',
  poids: '<path d="M5 4h14a1 1 0 011 1v14a1 1 0 01-1 1H5a1 1 0 01-1-1V5a1 1 0 011-1zM8 10a5.5 5.5 0 018 0M12 11l1.5-3"/>',
  reglages: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.5"/><circle cx="8" cy="17" r="2.5"/>',
};

function render(top = false) {
  view.innerHTML = { seance: state.active ? sessionView : homeView, calendrier: calendarView, progres: progressView, poids: weightView, reglages: settingsView }[ui.tab]();
  $('#tabs').innerHTML = Object.entries(TABS).map(([k, t]) =>
    `<button data-act="tab" data-v="${k}" ${k === ui.tab ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[k]}</svg>${t}</button>`).join('');
  bindCharts(view);
  if (top) scrollTo(0, 0);
}

/* ---------- Séance ---------- */
const standalone = () => navigator.standalone || matchMedia('(display-mode: standalone)').matches;

function homeView() {
  const w = ui.workout || L.nextWorkout(state.sessions);
  const plan = L.planFor(w, state.minutes);
  const last = L.lastSession(state.sessions);
  const gap = last ? L.daysBetween(last.start, new Date()) : null;
  const rest = gap !== null && gap <= 1
    ? `<p class="note">Dernière séance ${gap <= 0 ? 'aujourd’hui' : 'hier'}. Ce programme travaille tout le corps : mieux vaut laisser un jour de repos entre deux séances.</p>` : '';
  const since = state.sessions.filter((s) => !state.exportedAt || s.end > state.exportedAt).length;
  return `
    <header class="hero">${plate(w, 'big')}<div><h1>Séance ${w}</h1><p>${last ? `Dernière : ${last.workout}, ${date(last.start)}` : 'Ta première séance'}</p></div></header>
    ${standalone() || state.sessions.length ? '' : `<p class="note">Avant de commencer, installe l’appli : bouton Partager de Safari, puis « Sur l’écran d’accueil ». Ouvre-la ensuite depuis son icône pour y garder tes données.</p>`}
    ${rest}
    <fieldset class="choice"><legend>Combien de temps as-tu ?</legend>
      ${Object.keys(DURATIONS).map((m) => `<button data-act="minutes" data-v="${m}" aria-pressed="${Number(m) === state.minutes}">${m}<small>min</small></button>`).join('')}
    </fieldset>
    <ol class="plan">${plan.map((p) => {
      const e = L.exercise(p.ex), a = L.suggest(state.sessions, p.ex);
      return `<li><span>${e.name}<small>${p.sets} × ${e.min} à ${e.max}</small></span><b>${a.kind === 'first' ? '' : `${num(a.weight)} kg`}</b></li>`;
    }).join('')}</ol>
    <button class="primary" data-act="start" data-v="${w}">Démarrer la séance</button>
    <p class="fine">Environ ${L.estimateMinutes(plan)} min, avec 5 min d’échauffement et 1 à 2 min de repos entre les séries.</p>
    <div class="swap">Faire une autre séance ${Object.keys(WORKOUTS).filter((k) => k !== w).map((k) => `<button data-act="workout" data-v="${k}" aria-label="Séance ${k}">${plate(k)}</button>`).join('')}</div>
    ${since >= 8 ? '<p class="note">Pense à sauvegarder tes données. <button class="link" data-act="tab" data-v="reglages">Ouvrir les réglages</button></p>' : ''}`;
}

const ADVICE = {
  first: () => 'Première fois : ajuste la charge pour finir en pouvant encore faire 2 ou 3 répétitions.',
  up: (a) => `Toutes tes séries étaient au maximum : passe à ${num(a.weight)} kg.`,
  same: (a) => `Garde ${num(a.weight)} kg et vise ${a.reps} répétitions.`,
  down: (a) => `C’était trop lourd la dernière fois : descends à ${num(a.weight)} kg.`,
  back: (a) => `Plus de trois semaines sans cet exercice : reprends à ${num(a.weight)} kg.`,
};

const nextOpen = (entries, from = 0) => {
  const order = entries.map((_, i) => (i + from) % entries.length);
  return order.find((i) => entries[i].sets.some((s) => !s.done)) ?? null;
};

function sessionView() {
  const s = state.active;
  const done = s.entries.reduce((t, e) => t + e.sets.filter((x) => x.done).length, 0);
  const total = s.entries.reduce((t, e) => t + e.sets.length, 0);
  return `
    <header class="live">${plate(s.workout)}<div><h1>${s.editing ? 'Modifier la séance' : `Séance ${s.workout}`}</h1><p>${done} sur ${plural(total, 'série')}</p></div>
      <button class="link" data-act="cancel">${s.editing ? 'Annuler' : 'Abandonner'}</button></header>
    <div class="meter"><i style="width:${total ? (done / total) * 100 : 0}%"></i></div>
    ${s.entries.map((e, i) => entryView(e, i)).join('')}
    <button class="secondary" data-act="pick-add">Ajouter un exercice</button>
    <button class="${done === total ? 'primary' : 'secondary'}" data-act="finish">${s.editing ? 'Enregistrer' : 'Terminer la séance'}</button>`;
}

function entryView(entry, i) {
  const e = L.exercise(entry.ex);
  const n = entry.sets.filter((s) => s.done).length;
  const open = ui.open === i;
  const cur = entry.sets.findIndex((s) => !s.done);
  const head = `<button class="ex-head" data-act="open" data-i="${i}" aria-expanded="${open}"><span>${e.name}</span><span class="dots" aria-label="${n} sur ${entry.sets.length}">${entry.sets.map((s) => `<i class="${s.done ? 'on' : ''}"></i>`).join('')}</span></button>`;
  if (!open) return `<section class="ex ${cur < 0 ? 'done' : ''}">${head}</section>`;
  return `<section class="ex open">${head}
    <p class="tip-text">${e.tip}</p>
    ${entry.advice ? `<p class="advice">${ADVICE[entry.advice.kind](entry.advice)}</p>` : ''}
    <ol class="sets">${entry.sets.map((s, j) => (j === cur ? currentSet(s, i, j, e) : `
      <li class="${s.done ? 'done' : ''}"><span>Série ${j + 1}</span><b>${num(s.w)} kg × ${s.r}</b>${s.done ? `<button class="link" data-act="undo" data-i="${i}" data-j="${j}">Corriger</button>` : ''}</li>`)).join('')}</ol>
    <div class="row"><button class="link" data-act="add-set" data-i="${i}">Ajouter une série</button>${n ? '' : `<button class="link" data-act="pick-swap" data-i="${i}">Remplacer l’exercice</button>`}</div>
  </section>`;
}

function currentSet(s, i, j, e) {
  const stepper = (f, label, value, step, mode) => `<div class="stepper"><label for="in-${f}">${label}</label><div>
    <button data-act="step" data-f="${f}" data-d="${-step}" aria-label="Moins ${num(step)}">−</button>
    <input id="in-${f}" data-f="${f}" data-i="${i}" data-j="${j}" inputmode="${mode}" autocomplete="off" enterkeyhint="done" value="${value}">
    <button data-act="step" data-f="${f}" data-d="${step}" aria-label="Plus ${num(step)}">+</button></div></div>`;
  return `<li class="current"><span>Série ${j + 1} <small>objectif ${e.min} à ${e.max} répétitions</small></span>
    ${stepper('w', 'Charge (kg)', num(s.w), e.step, 'decimal')}${stepper('r', 'Répétitions', s.r, 1, 'numeric')}
    <button class="primary" data-act="validate" data-i="${i}" data-j="${j}">Valider la série</button></li>`;
}

// La charge modifiée est reportée sur les séries suivantes non faites.
function writeField(input) {
  const v = L.parseNumber(input.value), f = input.dataset.f;
  const ok = f === 'w' ? v > 0 && v <= 1000 : Number.isInteger(v) && v >= 1 && v <= 200;
  input.toggleAttribute('aria-invalid', !ok);
  if (!ok) return false;
  const { sets } = state.active.entries[input.dataset.i];
  sets.forEach((s, j) => { if (j === Number(input.dataset.j) || (f === 'w' && j > input.dataset.j && !s.done)) s[f] = v; });
  save();
  return true;
}

function openPicker(title, list, act, i = '') {
  const groups = [...new Set(list.map((e) => e.group))];
  picker.innerHTML = `<header><h2 id="picker-title">${title}</h2><button class="link" data-act="close">Fermer</button></header>
    ${list.length ? groups.map((g) => `<h3>${g}</h3>${list.filter((e) => e.group === g).map((e) => `<button class="pick" data-act="${act}" data-v="${e.id}" data-i="${i}">${e.name}</button>`).join('')}`).join('') : '<p>Aucun autre exercice disponible.</p>'}`;
  picker.showModal();
}
const unused = () => EXERCISES.filter((e) => !state.active.entries.some((x) => x.ex === e.id));

/* ---------- Calendrier ---------- */
function calendarView() {
  const now = new Date();
  const m = ui.month || new Date(now.getFullYear(), now.getMonth(), 1);
  const days = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
  const byDay = Map.groupBy ? Map.groupBy(state.sessions, (s) => L.dayKey(s.start)) : state.sessions.reduce((map, s) => {
    const k = L.dayKey(s.start); map.set(k, [...(map.get(k) || []), s]); return map;
  }, new Map());
  const cells = Array.from({ length: days }, (_, i) => {
    const d = L.addDays(m, i), key = L.dayKey(d), list = byDay.get(key);
    const today = key === L.dayKey(now) ? 'today' : '';
    return list
      ? `<button class="${today}" data-act="day" data-v="${key}" aria-pressed="${ui.day === key}" aria-label="${date(d)}, séance ${list.map((s) => s.workout).join(' et ')}">${plate(list.at(-1).workout)}</button>`
      : `<span class="${today}">${i + 1}</span>`;
  }).join('');
  const weeks = L.weeklyCounts(state.sessions, now, 8);
  const streak = L.weekStreak(state.sessions, now);
  const inMonth = state.sessions.filter((s) => L.dayKey(s.start).startsWith(L.dayKey(m).slice(0, 7)));
  const shown = (ui.day ? byDay.get(ui.day) || [] : [...inMonth]).sort((a, b) => b.start.localeCompare(a.start));
  return `<h1>Calendrier</h1>
    <div class="stats"><div><b>${weeks.at(-1).n}</b>cette semaine</div><div><b>${streak}</b>${streak > 1 ? 'semaines' : 'semaine'} d’affilée</div><div><b>${state.sessions.length}</b>au total</div></div>
    <section class="card"><div class="month"><button data-act="month" data-d="-1" aria-label="Mois précédent">‹</button><h2>${cap(date(m, { month: 'long', year: 'numeric' }))}</h2><button data-act="month" data-d="1" aria-label="Mois suivant" ${m >= new Date(now.getFullYear(), now.getMonth(), 1) ? 'disabled' : ''}>›</button></div>
      <div class="cal"><i>L</i><i>M</i><i>M</i><i>J</i><i>V</i><i>S</i><i>D</i>${'<span></span>'.repeat((m.getDay() + 6) % 7)}${cells}</div></section>
    <section class="card"><h2>Séances par semaine</h2>${barChart(weeks, 'Séances par semaine')}</section>
    <h2>${ui.day ? cap(date(L.fromKey(ui.day))) : 'Séances du mois'}</h2>
    ${shown.length ? shown.map(sessionCard).join('') : '<p class="empty">Aucune séance ce mois-ci.</p>'}`;
}

function sessionCard(s) {
  return `<details class="card" ${ui.day ? 'open' : ''}><summary>${plate(s.workout)}<span>${cap(date(s.start))}<small>${plural(s.entries.length, 'exercice')}, ${Math.max(1, Math.round((new Date(s.end) - new Date(s.start)) / 6e4))} min</small></span></summary>
    <dl>${s.entries.map((e) => `<dt>${L.exercise(e.ex)?.name ?? 'Exercice retiré'}</dt><dd>${setsText(e.sets)}</dd>`).join('')}</dl>
    <div class="row"><button class="link" data-act="edit" data-v="${s.id}">Modifier</button><button class="link" data-act="delete" data-v="${s.id}">Supprimer</button></div></details>`;
}

/* ---------- Progrès ---------- */
function progressView() {
  const done = EXERCISES.filter((e) => state.sessions.some((s) => s.entries.some((x) => x.ex === e.id)));
  if (!done.length) return `<h1>Progrès</h1><p class="empty">Termine une première séance pour voir ta courbe ici.</p>`;
  const recent = L.lastSession(state.sessions).entries[0].ex;
  const id = ui.ex && done.some((e) => e.id === ui.ex) ? ui.ex : done.some((e) => e.id === recent) ? recent : done[0].id;
  const pts = L.progression(state.sessions, id);
  const m = ui.metric, first = pts[0][m], last = pts.at(-1)[m], diff = Math.round((last - first) * 10) / 10;
  return `<h1>Progrès</h1>
    <label class="field">Exercice<select data-change="ex">${done.map((e) => `<option value="${e.id}" ${e.id === id ? 'selected' : ''}>${e.name}</option>`).join('')}</select></label>
    <div class="choice two"><button data-act="metric" data-v="charge" aria-pressed="${m === 'charge'}">Charge</button><button data-act="metric" data-v="force" aria-pressed="${m === 'force'}">Force estimée</button></div>
    <section class="card"><p class="figure"><b>${num(last)}</b> kg ${pts.length > 1 ? `<small>${diff > 0 ? '+' : diff < 0 ? '−' : ''}${num(Math.abs(diff))} kg depuis le ${date(pts[0].date, { day: 'numeric', month: 'long' })}</small>` : ''}</p>
      ${lineChart(pts.map((p) => ({ date: p.date, line: p[m] })), m === 'charge' ? 'Charge maximale' : 'Force estimée', 'kg')}
      <p class="fine">${m === 'charge' ? 'Charge la plus lourde de chaque séance.' : 'Charge que tu pourrais soulever une seule fois, calculée d’après tes séries. Elle monte aussi quand tu gagnes des répétitions.'}</p></section>
    <h2>Historique</h2><section class="card"><dl>${[...pts].reverse().map((p) => `<dt>${cap(date(p.date))}</dt><dd>${setsText(p.sets)}</dd>`).join('')}</dl></section>`;
}

/* ---------- Poids ---------- */
function weightView() {
  const pts = L.smoothWeights(state.weights), today = L.dayKey(new Date());
  return `<h1>Poids</h1>
    <form class="card weigh" data-submit="weight">
      <label class="field">Date<input type="date" name="date" value="${today}" max="${today}" required></label>
      <label class="field">Poids (kg)<input name="kg" inputmode="decimal" autocomplete="off" placeholder="${pts.length ? num(pts.at(-1).kg) : '70,5'}" required></label>
      <button class="primary">Enregistrer</button></form>
    ${pts.length ? `<section class="card"><p class="figure"><b>${num(pts.at(-1).avg)}</b> kg <small>moyenne sur 7 jours</small></p>
      ${lineChart(pts.map((p) => ({ date: p.date, line: p.avg, dot: p.kg })), 'Moyenne du poids', 'kg')}
      <p class="legend"><i class="l"></i>Moyenne sur 7 jours <i class="d"></i>Pesée</p></section>
      <h2>Pesées</h2><section class="card list">${[...pts].reverse().map((p) => `<div><span>${cap(date(p.date))}</span><b>${num(p.kg)} kg</b><button class="link" data-act="del-weight" data-v="${p.key}" aria-label="Supprimer la pesée du ${date(p.date)}">Supprimer</button></div>`).join('')}</section>`
    : '<p class="empty">Pèse-toi de préférence le matin. La courbe apparaît dès la première pesée.</p>'}`;
}

/* ---------- Réglages ---------- */
function settingsView() {
  return `<h1>Réglages</h1>
    <section class="card"><h2>Installer sur l’iPhone</h2><p>${standalone() ? 'L’appli est installée. Elle fonctionne aussi sans réseau.' : 'Dans Safari, touche Partager puis « Sur l’écran d’accueil ». Ouvre ensuite l’appli depuis son icône : ses données sont séparées de celles de Safari.'}</p></section>
    <section class="card"><h2>Sauvegarde</h2><p>Tes données sont uniquement sur ce téléphone. Enregistre une copie de temps en temps, par exemple dans Fichiers.</p>
      <p class="fine">${state.exportedAt ? `Dernière copie : ${date(state.exportedAt)}.` : 'Aucune copie pour l’instant.'}</p>
      <button class="primary" data-act="export">Enregistrer une copie</button>
      <label class="secondary file">Restaurer une copie<input type="file" accept="application/json,.json" data-change="import"></label></section>
    <section class="card"><h2>Tout effacer</h2><p>Supprime les séances et les pesées de ce téléphone.</p><button class="danger" data-act="erase">Effacer mes données</button></section>
    <p class="fine">En cas de douleur, arrête l’exercice et demande conseil à un professionnel.</p>`;
}

async function exportData() {
  const { version, sessions, weights, minutes } = state;
  const name = `muscu-${L.dayKey(new Date())}.json`;
  const file = new File([JSON.stringify({ version, sessions, weights, minutes }, null, 1)], name, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); } catch (err) {
      if (err.name !== 'AbortError') toast('Le partage a échoué. Réessaie.');
      return;
    }
  } else {
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: name });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1e4);
  }
  state.exportedAt = new Date().toISOString();
  save(); render();
}

async function importData(input) {
  const file = input.files[0];
  input.value = '';
  if (!file) return;
  let next;
  try { next = L.readBackup(JSON.parse(await file.text())); } catch {
    toast('Ce fichier n’est pas une sauvegarde valide. Rien n’a été modifié.');
    return;
  }
  if (!confirm(`Remplacer les données de ce téléphone par cette copie (${plural(next.sessions.length, 'séance')}, ${plural(Object.keys(next.weights).length, 'pesée')}) ?`)) return;
  state = next;
  if (save()) toast('Copie restaurée.');
  render();
}

/* ---------- Actions ---------- */
const actions = {
  tab: (b) => { ui.tab = b.dataset.v; render(true); },
  minutes: (b) => { state.minutes = Number(b.dataset.v); save(); render(); },
  workout: (b) => { ui.workout = b.dataset.v; render(true); },
  start: (b) => {
    const now = new Date(), start = now.toISOString();
    state.active = {
      id: start, start, workout: b.dataset.v,
      entries: L.planFor(b.dataset.v, state.minutes).map((p) => L.makeEntry(state.sessions, p.ex, p.sets, now)),
    };
    ui.open = 0; ui.workout = null;
    save(); render(true);
    navigator.storage?.persist?.().catch(() => {});
  },
  open: (b) => { const i = Number(b.dataset.i); ui.open = ui.open === i ? null : i; render(); },
  step: (b) => {
    const input = $(`#in-${b.dataset.f}`), step = Number(b.dataset.d), v = L.parseNumber(input.value);
    const next = Math.round(((Number.isNaN(v) ? 0 : v) + step) * 100) / 100;
    if (next <= 0) return;
    input.value = num(next);
    writeField(input);
  },
  validate: (b) => {
    const i = Number(b.dataset.i);
    for (const input of [$('#in-w'), $('#in-r')]) {
      if (!writeField(input)) { toast(input.dataset.f === 'w' ? 'Indique une charge en kg.' : 'Indique un nombre entier de répétitions.'); input.focus(); return; }
    }
    const { entries } = state.active;
    entries[i].sets[b.dataset.j].done = true;
    if (entries[i].sets.every((s) => s.done)) ui.open = nextOpen(entries, i);
    save(); render();
    $('.ex.open')?.scrollIntoView({ block: 'nearest' });
  },
  undo: (b) => { state.active.entries[b.dataset.i].sets[b.dataset.j].done = false; save(); render(); },
  'add-set': (b) => {
    const { sets } = state.active.entries[b.dataset.i], last = sets.at(-1);
    sets.push({ w: last.w, r: last.r, done: false });
    save(); render();
  },
  'pick-add': () => openPicker('Ajouter un exercice', unused(), 'add-ex'),
  'pick-swap': (b) => {
    const g = L.exercise(state.active.entries[b.dataset.i].ex).group;
    openPicker('Remplacer par', unused().filter((e) => e.group === g), 'swap-ex', b.dataset.i);
  },
  close: () => picker.close(),
  'add-ex': (b) => {
    state.active.entries.push(L.makeEntry(state.sessions, b.dataset.v, 2));
    ui.open = state.active.entries.length - 1;
    picker.close(); save(); render();
  },
  'swap-ex': (b) => {
    const { entries } = state.active;
    entries[b.dataset.i] = L.makeEntry(state.sessions, b.dataset.v, entries[b.dataset.i].sets.length);
    picker.close(); save(); render();
  },
  cancel: () => {
    if (!confirm(state.active.editing ? 'Annuler les modifications ?' : 'Abandonner cette séance ? Les séries validées seront perdues.')) return;
    state.active = null; save(); render(true);
  },
  finish: () => {
    const a = state.active;
    const entries = a.entries.map((e) => ({ ex: e.ex, sets: e.sets.filter((s) => s.done).map(({ w, r }) => ({ w, r })) })).filter((e) => e.sets.length);
    if (!entries.length) { toast('Valide au moins une série avant de terminer.'); return; }
    const left = a.entries.some((e) => e.sets.some((s) => !s.done));
    if (left && !confirm('Il reste des séries non validées. Elles ne seront pas enregistrées. Terminer ?')) return;
    const session = { id: a.id, start: a.start, end: a.end || new Date().toISOString(), workout: a.workout, entries };
    state.sessions = [...state.sessions.filter((s) => s.id !== a.id), session];
    state.active = null;
    if (save()) toast(a.editing ? 'Séance modifiée.' : 'Séance enregistrée.');
    ui.tab = 'calendrier'; ui.month = a.editing ? ui.month : null; ui.day = L.dayKey(a.start);
    render(true);
  },
  month: (b) => {
    const now = new Date(), m = ui.month || new Date(now.getFullYear(), now.getMonth(), 1);
    ui.month = new Date(m.getFullYear(), m.getMonth() + Number(b.dataset.d), 1); ui.day = null; render();
  },
  day: (b) => { ui.day = ui.day === b.dataset.v ? null : b.dataset.v; render(); },
  edit: (b) => {
    if (state.active) { toast('Termine d’abord la séance en cours.'); return; }
    const s = state.sessions.find((x) => x.id === b.dataset.v);
    state.active = { ...s, editing: true, entries: s.entries.map((e) => ({ ex: e.ex, sets: e.sets.map((x) => ({ ...x, done: true })) })) };
    ui.open = 0; ui.tab = 'seance'; save(); render(true);
  },
  delete: (b) => {
    if (!confirm('Supprimer définitivement cette séance ?')) return;
    state.sessions = state.sessions.filter((s) => s.id !== b.dataset.v);
    if (state.active?.id === b.dataset.v) state.active = null;
    ui.day = null; save(); render();
  },
  metric: (b) => { ui.metric = b.dataset.v; render(); },
  'del-weight': (b) => {
    if (!confirm('Supprimer cette pesée ?')) return;
    delete state.weights[b.dataset.v]; save(); render();
  },
  export: exportData,
  erase: () => {
    if (!confirm('Effacer toutes tes séances et pesées ? Cette action est définitive.')) return;
    state = L.emptyState(); save(); render(true); toast('Données effacées.');
  },
};

document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act]');
  if (b) actions[b.dataset.act](b);
});
document.addEventListener('input', (ev) => { if (ev.target.dataset.f) writeField(ev.target); });
document.addEventListener('change', (ev) => {
  if (ev.target.dataset.change === 'ex') { ui.ex = ev.target.value; render(); }
  if (ev.target.dataset.change === 'import') importData(ev.target);
});
document.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && ev.target.dataset.f) ev.target.blur(); });
document.addEventListener('submit', (ev) => {
  ev.preventDefault();
  const form = new FormData(ev.target), kg = L.parseNumber(form.get('kg')), key = form.get('date');
  if (!(kg >= 20 && kg <= 400)) { toast('Indique un poids entre 20 et 400 kg.'); return; }
  if (key > L.dayKey(new Date())) { toast('La date ne peut pas être dans le futur.'); return; }
  state.weights[key] = kg;
  if (save()) toast('Pesée enregistrée.');
  render();
});

if (state.active) ui.open = nextOpen(state.active.entries);
render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
