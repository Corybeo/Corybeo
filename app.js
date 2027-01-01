import { EXERCISES, WORKOUTS, SPLITS, LEVELS, PHASES, RECOVERY, PAINS, FOCUS, GOALS, DURATIONS, CARDIO, CARDIO_MAX, MOBILITY, STRETCHES, YOGA_MINUTES } from './program.js';
import * as L from './logic.js';
import { lineChart, barChart, bindCharts } from './charts.js';
import { figure, bodyMap } from './figures.js';
import { SOUNDS, play, stop, ring } from './sounds.js';

const KEY = 'muscu';
const $ = (s, root = document) => root.querySelector(s);
const view = $('#view'), picker = $('#picker');

let state = load();
const ui = { tab: 'seance', open: null, month: null, day: null, ex: null, metric: 'charge', map: false, note: null, options: false, workout: null, form: null };

function load() {
  let raw = null;
  try {
    raw = localStorage.getItem(KEY);
    if (!raw) return L.emptyState();
    const s = JSON.parse(raw);
    if (!Array.isArray(s.sessions) || !s.weights) throw new Error('format');
    const next = { ...L.emptyState(), ...s };
    if (!DURATIONS.includes(next.minutes)) next.minutes = next.minutes < 60 ? 45 : 90;
    return next;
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
const setText = (e, s) => (e.mode === 'charge' ? `${num(s.w)} kg × ${s.r}` : e.mode === 'temps' ? `${s.r} s` : `${s.r} rép.`);
const setsText = (id, sets) => sets.map((s) => setText(L.exercise(id), s)).join(', ');
const still = matchMedia('(prefers-reduced-motion: reduce)');
const draw = (e) => figure(e.id, e.name, !still.matches, e.group || e.groups?.[0] || (e.place && 'Cardio'));
const video = (e) => `https://www.youtube.com/results?search_query=${encodeURIComponent(`${e.name} musculation technique`)}`;
const choice = (name, act, options, current) => `<fieldset class="choice"><legend>${name}</legend>${options.map(([v, label]) =>
  `<button type="button" data-act="${act}" data-v="${v}" aria-pressed="${String(v) === String(current)}">${label}</button>`).join('')}</fieldset>`;

const TABS = { seance: 'Séance', calendrier: 'Calendrier', progres: 'Progrès', poids: 'Poids', reglages: 'Réglages' };
const ICONS = {
  seance: '<path d="M3 12h18M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5"/>',
  calendrier: '<path d="M4 6h16v14H4zM4 10.5h16M8.5 3.5V7M15.5 3.5V7"/>',
  progres: '<path d="M4 18l5.5-6 4 3.5L20 7M15 7h5v5"/>',
  poids: '<path d="M5 4h14a1 1 0 011 1v14a1 1 0 01-1 1H5a1 1 0 01-1-1V5a1 1 0 011-1zM8 10a5.5 5.5 0 018 0M12 11l1.5-3"/>',
  reglages: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.5"/><circle cx="8" cy="17" r="2.5"/>',
};

// Couleur choisie dans les réglages, et ses nuances sur fond sombre.
function applyAccent() {
  const c = (L.ACCENTS[state.accent] || L.ACCENTS.jaune)[1];
  for (const [k, v] of Object.entries({ accent: c, press: L.mix(c, '#000000', 0.88), tint: L.mix(c, '#17191D', 0.17), low: L.mix(c, '#17191D', 0.42), mid: L.mix(c, '#17191D', 0.7) })) document.documentElement.style.setProperty(`--${k}`, v);
  document.documentElement.style.setProperty('--rgb', [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)).join(' '));
  document.documentElement.dataset.style = L.STYLES.includes(state.style) ? state.style : 'classique';
}

let shownOpen = null, shownDay = null;
function render(top = false) {
  view.innerHTML = { seance: !state.profile ? onboardingView : !state.active ? homeView : state.active.type === 'yoga' ? yogaView : state.active.type === 'stretch' ? stretchView : sessionView, calendrier: calendarView, progres: progressView, poids: weightView, reglages: settingsView }[ui.tab]();
  $('#tabs').innerHTML = Object.entries(TABS).map(([k, t]) =>
    `<button data-act="tab" data-v="${k}" ${k === ui.tab ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[k]}</svg>${t}</button>`).join('');
  bindCharts(view);
  if (ui.tab === 'seance' && state.active?.type === 'yoga') paintYoga();
  if (top) scrollTo(0, 0);
  // Un autre bloc vient de s'ouvrir : on l'amène sous l'en-tête, au lieu de garder l'ancienne position.
  else if (ui.tab === 'seance' && state.active && ui.open !== null && ui.open !== shownOpen) $('.ex.open:not(.map)')?.scrollIntoView({ block: 'start' });
  shownOpen = ui.open; shownDay = L.dayKey(new Date());
}

/* ---------- Séance ---------- */
const standalone = () => navigator.standalone || matchMedia('(display-mode: standalone)').matches;

function onboardingView() {
  const f = ui.form ??= { level: 0, days: 3, goal: 'muscle', pains: [] };
  return `<h1>Ton programme</h1>
    <p>Quelques infos pour estimer tes charges de départ et répartir tes séances. Tu peux tout changer ensuite.</p>
    <form class="stackform" data-submit="profile">
      <label class="field">Ton prénom, facultatif<input name="prenom" autocomplete="given-name" maxlength="${L.NAME_MAX}" value="${esc(f.name ?? '')}"></label>
      <label class="field">Ton poids (kg)<input name="kg" inputmode="decimal" autocomplete="off" placeholder="70" required value="${f.kg ?? ''}"></label>
      ${goalChoice('form-goal', f.goal)}
      ${levelChoice('form-level', f.level)}
      ${daysChoice('form-days', f.days)}
      ${painsChoice('form-pains', f.pains)}
      <button class="primary">Créer mon programme</button></form>
    ${standalone() ? '' : `<p class="note">Avant de commencer, installe l’appli : bouton Partager de Safari, puis « Sur l’écran d’accueil ». Ouvre-la ensuite depuis son icône pour y garder tes données.</p>`}`;
}
const goalChoice = (act, v) => `<fieldset class="goals"><legend>Objectif</legend>${Object.entries(GOALS).map(([k, g]) =>
  `<button type="button" data-act="${act}" data-v="${k}" aria-pressed="${k === v}">${g.name}<small>${g.hint}</small></button>`).join('')}</fieldset>`;
// La perte de poids n'est proposée qu'après cette confirmation.
const goalAllowed = (goal) => goal !== 'perte' || confirm('La perte de poids est réservée aux adultes. Ne la choisis pas si tu es enceinte, si ton poids est déjà bas ou si tu as eu un trouble alimentaire : parles-en d’abord à un médecin. Continuer ?');
const painsChoice = (act, list) => `<fieldset class="choice"><legend>Douleurs à ménager, facultatif</legend>${Object.entries(PAINS).map(([k, x]) =>
  `<button type="button" data-act="${act}" data-v="${k}" aria-pressed="${list.includes(k)}">${x.name}</button>`).join('')}</fieldset>
  ${list.length ? '<p class="fine">Les exercices les plus à risque sont écartés. Cela ne remplace pas l’avis d’un médecin ou d’un kiné, surtout si la douleur dure.</p>' : ''}`;
const keepForm = () => { ui.form.kg = $('[name=kg]').value; ui.form.name = $('[name=prenom]').value; };
const flip = (list, v) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
const levelChoice = (act, v) => choice('Niveau', act, LEVELS.map((l, i) => [i, `${l.name}<small>${l.hint}</small>`]), v);
const daysChoice = (act, v) => choice('Séances par semaine', act, Object.keys(SPLITS).map((d) => [d, d]), v);

const stretchTime = () => (state.stretch ? L.stretchMinutesFor(state.minutes, state.profile.goal) : 0);
const cardioTime = () => (state.cardio === false ? 0 : state.cardioMinutes ?? L.cardioMinutesFor(state.minutes, state.profile.goal));
// Réglage de la durée du cardio, par 5 min. where : accueil (gardé) ou séance en cours seulement.
const cardioStepper = (minutes, where) => `<div class="minutes"><span>Durée du cardio</span><button data-act="cardio-time" data-v="${where}" data-d="-1" aria-label="Moins de cardio" ${minutes <= 5 ? 'disabled' : ''}>−</button><b aria-live="polite">${minutes} min</b><button data-act="cardio-time" data-v="${where}" data-d="1" aria-label="Plus de cardio" ${minutes >= CARDIO_MAX ? 'disabled' : ''}>+</button></div>`;
const softOf = (a) => Math.round((a.mobility || []).filter((x) => x.done).length * 0.75) + L.stretchMinutes((a.stretches || []).filter((x) => x.done));
const kcalText = (session, start) => { const n = state.kcal === false ? 0 : L.caloriesOf(session, L.weightOn(state, start)); return n ? `environ ${n} kcal` : ''; };
const cardioList = (place) => L.cardioFor(place, L.profileOf(state).pains);
const cardioPick = () => { const list = cardioList(state.place); return list.find((c) => c.id === state.cardioId) || list[0]; };
const currentWorkout = () => ui.workout || L.nextWorkout(state.sessions, state.profile.days, state.profile.split);
const currentPlan = (workout) => L.buildPlan({
  workout, place: state.place, minutes: state.minutes, stretch: stretchTime(), cardio: cardioTime(), profile: L.profileOf(state),
  sessions: state.sessions, gear: state.gear, swaps: state.swaps, superset: state.superset,
});
const partnerName = (items, x) => L.exercise(items.find((y) => y !== x && y.pair === x.pair)?.ex)?.name ?? 'le suivant';
const goalText = (e) => `${e.min} à ${e.max}${e.mode === 'temps' ? ' s' : ''}`;

const toggle = (key, label, on) => `<label>${label}<input type="checkbox" role="switch" data-change="${key}" ${on ? 'checked' : ''}></label>`;
const thumb = (e) => `<span class="thumb" aria-hidden="true">${figure(e.id, e.name, false, e.group || 'Cardio')}</span>`;
const optionsText = (days) => [`${days} séances par semaine`, cardioTime() ? `cardio ${cardioTime()} min` : 'sans cardio', state.mobility && 'mobilité', state.stretch && 'étirements'].filter(Boolean).join(', ');

function homeView() {
  const w = currentWorkout(), info = WORKOUTS[w], p = L.profileOf(state), { days } = state.profile;
  const { items, light, recovery } = currentPlan(w);
  const last = L.lastSession(state.sessions);
  const week = L.weekPlan(state.sessions, days, new Date(), state.profile.split);
  const est = L.estimateMinutes(items, stretchTime() + cardioTime(), p);
  const groups = [...new Set(items.map((x) => L.exercise(x.ex).group))];
  const kcal = kcalText({ entries: items, cardio: cardioTime() ? [{ id: cardioPick().id, minutes: cardioTime() }] : [], soft: stretchTime() + (state.mobility ? 4 : 0), place: state.place, phase: p.phase, goal: p.goal }, new Date());
  const since = state.sessions.filter((s) => !state.exportedAt || s.end > state.exportedAt).length;
  return `
    <section class="next"><div class="hello"><p>Bonjour${state.name ? ` ${esc(state.name)}` : ''},</p><p>${L.phraseOf(new Date())}</p>${state.name ? '' : '<button class="link" data-act="tab" data-v="reglages">Ajouter ton prénom</button>'}</div><header class="hero"><div>${plate(w, 'big')}<h1>${info.name}</h1><p>${groups.map((g, i) => (i ? g.toLowerCase() : g)).join(', ')}</p></div>${bodyMap(Object.fromEntries(groups.map((g) => [g, 3])), 'Muscles de la séance, de face et de dos')}</header>
      <div class="facts"><div><b>${est}</b>min</div><div><b>${items.reduce((t, x) => t + x.sets, 0)}</b>séries</div>${kcal ? `<div><b>${kcal.match(/\d+/)[0]}</b>kcal environ</div>` : `<div><b>${items.length}</b>exercices</div>`}</div>
      <div class="week"><span>Cette semaine</span>${week.done.map((k) => plate(k, 'past')).join('')}${week.left.map((k) => plate(k, 'todo')).join('')}<small>${week.done.length} sur ${days}</small></div>
      ${week.late.length ? `<p class="fine">${week.late.length > 1 ? 'Reportées' : 'Reportée'} de la semaine dernière : ${week.late.map((k) => WORKOUTS[k].name).join(', ')}. ${week.late.length > 1 ? 'Elles passent' : 'Elle passe'} en premier, les autres se décalent.</p>` : ''}</section>
    ${L.needsRest(state.sessions, w, new Date()) ? '<p class="note">Tu as travaillé les mêmes muscles hier ou aujourd’hui. Laisse-leur un jour de repos, ou fais des étirements.</p>' : ''}
    ${light ? '<p class="note">Tes deux dernières séances étaient dures : celle-ci est allégée à 2 séries par exercice.</p>' : ''}
    ${recovery ? '<p class="note">Semaine légère : charges réduites d’environ 20 % et 2 séries par exercice. C’est voulu, garde de la marge.</p>' : ''}
    <div class="when">${choice('Où ?', 'place', [['salle', 'En salle'], ['maison', 'Maison, tapis']], state.place)}
    ${choice('Combien de temps ?', 'minutes', [[45, '45 min'], [60, '1 h'], [90, '1 h 30']], state.minutes)}</div>
    <section class="card options"><button class="fold" data-act="toggle-options" aria-expanded="${ui.options}"><span>Options<small>${optionsText(days)}</small></span></button>
      ${ui.options ? `${daysChoice('set-days', days)}<div class="toggles">
      ${toggle('cardio', 'Cardio au début', state.cardio !== false)}
      ${state.cardio === false ? '' : `${cardioStepper(cardioTime(), 'accueil')}${state.cardioMinutes ? `<button class="link" data-act="cardio-auto">Revenir à la durée conseillée, ${L.cardioMinutesFor(state.minutes, p.goal)} min</button>` : ''}`}
      ${toggle('mobility', 'Mobilité avant la muscu', state.mobility)}
      ${toggle('stretch', `Étirements après, ${L.stretchMinutesFor(state.minutes, p.goal)} min`, state.stretch)}
      ${toggle('superset', 'Enchaîner les petits exercices par deux', state.superset)}
      ${toggle('kcal', 'Afficher les calories estimées', state.kcal !== false)}</div>` : ''}</section>
    <h2>Au programme</h2>
    <ol class="plan card">${cardioTime() ? `<li class="cardio">${thumb(cardioPick())}<span>Cardio<small>${cardioPick().name.toLowerCase()}, ou ${plural(cardioList(state.place).length - 1, 'autre')} au choix</small></span><b>${cardioTime()} min</b></li>` : ''}${items.map((x) => {
      const e = L.inPhase(x.ex, p.phase, p.goal);
      return `<li><button data-act="detail" data-v="${x.ex}" data-slot="${x.slot || ''}">${thumb(e)}<span>${e.name}<small>${x.sets} × ${goalText(e)}, ${L.toolOf(e).toLowerCase()}${x.pair ? `<br>enchaîné avec ${partnerName(items, x)}` : ''}${x.from ? `<br>remplace ${L.exercise(x.from).name}, qui stagnait` : ''}</small></span><b>${e.mode === 'charge' ? `${num(x.advice.weight)} kg` : ''}<small>${e.each || ''}</small></b></button></li>`;
    }).join('')}</ol>
    <div class="start"><button class="primary" data-act="start" data-v="${w}">Démarrer la séance</button></div>
    <p class="fine">Durée avec l’échauffement et ${PHASES[p.phase].rest} sur les grands exercices${GOALS[p.goal].extraRest ? ', un peu plus si besoin' : ''}.${kcal ? ' Calories à titre indicatif.' : ''}${state.cardioMinutes && est > state.minutes + 2 ? ' Avec autant de cardio, la séance dépasse le temps choisi : réduis-le ou choisis une durée plus longue.' : ''}${state.minutes - est > 8 && !recovery ? ' C’est plus court que ton temps : pas besoin d’en faire plus, prends des repos plus longs.' : ''}${state.place === 'maison' ? ' Elle remplace une séance en salle. Sans matériel, le dos travaille moins : garde des séances en salle pour lui.' : ''}</p>
    <div class="swap">Autre séance ${L.keysOf(days, state.profile.split).filter((k) => k !== w).map((k) => `<button data-act="workout" data-v="${k}" aria-label="${WORKOUTS[k].name}">${plate(k)}</button>`).join('')}</div>
    <section class="card phase"><div><b>Phase ${PHASES[p.phase].name}</b><span>semaine ${p.week} sur ${PHASES[p.phase].weeks}</span></div>
      <div class="phases" role="img" aria-label="Cycle ${p.cycle}, phase ${p.phase + 1} sur ${PHASES.length}">${PHASES.map((_, i) => `<i><b style="width:${i < p.phase ? 100 : i > p.phase ? 0 : (p.week / PHASES[p.phase].weeks) * 100}%"></b></i>`).join('')}</div>
      <p class="fine">${GOALS[p.goal].name}. ${cap(PHASES[p.phase].goal)}. </p><button class="link" data-act="program">Voir la progression</button></section>
    <section class="card"><h2>Étirements seuls</h2><p>Pour un jour de repos, sur ton tapis.</p><div class="choice three">${[10, 15, 20].map((m) => `<button data-act="start-stretch" data-v="${m}">${m} min</button>`).join('')}</div></section>
    <section class="card"><h2>Yoga</h2><p>Séance guidée pour débutant : les postures s’enchaînent, avec la respiration et un son relaxant.</p><div class="choice three">${YOGA_MINUTES.map((m) => `<button data-act="start-yoga" data-v="${m}">${m} min</button>`).join('')}</div></section>
    ${since >= 8 ? '<p class="note">Pense à sauvegarder tes données. <button class="link" data-act="tab" data-v="reglages">Ouvrir les réglages</button></p>' : ''}`;
}

const ADVICE = {
  first: (a, e) => (e.home ? `Première fois : vise ${a.reps}${e.mode === 'temps' ? ' secondes' : ' répétitions'} propres, arrête avant l’échec.`
    : `Charge estimée. Ajuste-la pour finir avec 2 ou 3 répétitions en réserve.`),
  up: (a) => `Toutes tes séries étaient au maximum : passe à ${num(a.weight)} kg.`,
  easy: (a) => `Séance facile la dernière fois : passe à ${num(a.weight)} kg.`,
  phase: (a, e) => `Nouvelle phase : ${num(a.weight)} kg pour ${goalText(e)} répétitions.`,
  hold: (a, e) => `${e.home ? 'Même variante' : `Garde ${num(a.weight)} kg`} encore une fois : c’était dur, on consolide avant de monter.`,
  same: (a, e) => (e.home ? `Vise ${a.reps}${e.mode === 'temps' ? ' secondes' : ' répétitions'} à chaque série.` : `Garde ${num(a.weight)} kg et vise ${a.reps} répétitions.`),
  down: (a) => `C’était trop lourd la dernière fois : descends à ${num(a.weight)} kg.`,
  back: (a, e) => (e.home ? 'Plus de trois semaines de pause : reprends doucement.' : `Plus de trois semaines de pause : reprends à ${num(a.weight)} kg.`),
  deload: (a, e) => (e.home ? `Semaine légère : ${a.reps}${e.mode === 'temps' ? ' secondes' : ' répétitions'} suffisent.` : `Semaine légère : ${num(a.weight)} kg, sans forcer.`),
  stall: (a, e) => (e.home ? 'Tu stagnes depuis 4 séances : repars avec moins de répétitions, en descendant très lentement.' : `Tu stagnes depuis 4 séances : redescends à ${num(a.weight)} kg pour repartir de l’avant.`),
  harder: () => 'Variante précédente maîtrisée : voici la suivante, plus difficile.',
  easier: () => 'La variante précédente était trop dure : celle-ci est plus accessible.',
};

// Note libre sur un exercice (réglage du siège, prise…) : elle revient à chaque séance.
const esc = (t) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const noteField = (id) => `<label class="field memo">Ma note<textarea data-note="${id}" rows="2" maxlength="${L.NOTE_MAX}" placeholder="Siège au cran 4, prise large…">${esc(state.notes[id] || '')}</textarea></label>`;
function writeNote(input) {
  const id = input.dataset.note;
  if (input.value.trim()) state.notes[id] = input.value; else delete state.notes[id];
  document.querySelectorAll(`[data-note="${id}"]`).forEach((x) => { if (x !== input) x.value = input.value; });
  save();
}

// Fiche d'un exercice : mouvement, machine, conseil, remplaçants. i = exercice de la séance en cours.
function openDetail(id, slot, i = null) {
  const p = L.profileOf(state), e = L.inPhase(id, i === null ? p.phase : state.active.phase ?? p.phase, i === null ? p.goal : state.active.goal), live = i !== null;
  const taken = live ? state.active.entries.map((x) => x.ex) : currentPlan(currentWorkout()).items.map((x) => x.ex);
  const canSwap = live ? !state.active.entries[i].sets.some((s) => s.done) : Boolean(slot);
  // Un choix gardé pour la salle reste un exercice avec charge.
  const list = canSwap ? L.alternatives(id, taken, p.pains).filter((x) => (live ? state.active.place !== 'maison' || !x.station : !x.home || x.station)) : [];
  picker.innerHTML = `<header><h2 id="picker-title">${e.name}</h2><button class="link" data-act="close">Fermer</button></header>
    ${draw(e)}
    <p class="fine">${e.group}. ${L.toolOf(e)}. ${goalText(e)}${e.mode === 'temps' ? '' : ' répétitions'}.</p>
    <p>${e.tip}</p>
    <a class="link" href="${video(e)}" target="_blank" rel="noopener noreferrer">Voir des vidéos</a>
    ${noteField(id)}
    ${list.length ? `<h2>Remplacer par</h2>${live && slot ? '<label class="keep"><input type="checkbox" id="keep">Garder ce choix pour les prochaines séances en salle</label>' : ''}
      ${list.map((x) => `<button class="pick" data-act="${live ? 'swap-ex' : 'swap-slot'}" data-v="${x.id}" data-i="${i ?? ''}" data-slot="${slot || ''}"><span>${x.name}</span><small>${L.toolOf(x)}</small></button>`).join('')}` : ''}
    ${!live && state.swaps[slot] ? `<button class="secondary" data-act="unswap" data-slot="${slot}">Revenir au programme d’origine</button>` : ''}`;
  if (!picker.open) picker.showModal();
  picker.scrollTop = 0;
}

function openProgram() {
  const p = L.profileOf(state), split = SPLITS[state.profile.days];
  picker.innerHTML = `<header><h2 id="picker-title">Ta progression</h2><button class="link" data-act="close">Fermer</button></header>
    <p>${state.profile.days} séances par semaine, ${split.days} : ${L.keysOf(state.profile.days, state.profile.split).map((k) => WORKOUTS[k].name.toLowerCase()).join(', ')}.</p>
    <p>Objectif : ${GOALS[p.goal].name.toLowerCase()}. ${GOALS[p.goal].advice}</p>
    <p>Un cycle dure ${PHASES.reduce((t, x) => t + x.weeks, 0)} semaines. Tu es au cycle ${p.cycle}.</p>
    ${PHASES.map((x, i) => `<h3>${i + 1}. ${x.name}${i === p.phase ? ' (en cours)' : ''}</h3><p>${plural(x.weeks, 'semaine')}. ${cap(x.goal)}.${GOALS[p.goal].reps[i] ? ` Grands exercices : ${GOALS[p.goal].reps[i][0].join(' à ')} répétitions. Autres : ${GOALS[p.goal].reps[i][1].join(' à ')}.` : ''}</p>`).join('')}
    <h3>Cycle suivant</h3><p>Une partie des exercices change, avec des charges reprises de tes résultats.</p>
    <h3>D’une séance à l’autre</h3><p>Tu gagnes des répétitions, puis la charge augmente quand toutes les séries atteignent le maximum. Ton ressenti accélère ou ralentit la hausse. Après 4 séances sans progrès sur un exercice, l’appli le remplace pendant environ 3 semaines. À la maison, tu passes à une variante plus difficile.</p>
    <p class="fine">Une séance manquée glisse sur la semaine suivante : elle passe en premier et les autres se décalent. Aucune n’est perdue.</p>`;
  picker.showModal();
}

const nextOpen = (entries, from = 0) => {
  const order = entries.map((_, i) => (i + from) % entries.length);
  return order.find((i) => entries[i].sets.some((s) => !s.done)) ?? null;
};

// Bloc à ouvrir : cardio, mobilité, puis le premier exercice pas fini. Une fois la muscu commencée, on n'y revient plus.
const firstOpen = (a) => {
  const started = a.entries.some((e) => e.sets.some((x) => x.done));
  return (!started && ['cardio', 'mobility'].find((k) => Array.isArray(a[k]) && a[k].some((x) => !x.done))) || nextOpen(a.entries);
};

const checkRow = (list, kind) => (item, j) => {
  const x = list.find((m) => m.id === item.id);
  const dose = kind === 'mobility' ? x.dose : `${item.times > 1 ? '2 fois ' : ''}30 s${x.sides ? ' de chaque côté' : ''}`;
  return `<li class="${item.done ? 'done' : ''}">${draw(x)}<div><b>${x.name}</b><small>${dose}</small><p>${x.tip}</p></div>
    <button class="check" data-act="tick" data-kind="${kind}" data-j="${j}" aria-pressed="${item.done}" aria-label="${x.name}, fait">✓</button></li>`;
};
const checklist = (items, kind) => `<ul class="checks">${items.map(checkRow(kind === 'mobility' ? MOBILITY : STRETCHES, kind)).join('')}</ul>`;

function checkBlock(kind, title, hint) {
  const items = state.active[kind];
  if (!items?.length) return '';
  const open = ui.open === kind;
  return `<section class="ex ${open ? 'open' : items.every((x) => x.done) ? 'done' : ''}">
    <button class="ex-head" data-act="open" data-i="${kind}" aria-expanded="${open}"><span>${title}</span><span class="dots" aria-label="${items.filter((x) => x.done).length} sur ${items.length}">${items.map((x) => `<i class="${x.done ? 'on' : ''}"></i>`).join('')}</span></button>
    ${open ? `<p class="tip-text">${hint}</p>${checklist(items, kind)}` : ''}</section>`;
}
// Carte des muscles de la séance en cours. Elle s'ouvre sans refermer l'exercice.
function musclesBlock() {
  const list = L.sessionMuscles(state.active.entries);
  return `<section class="ex map ${ui.map ? 'open' : ''}">
    <button class="ex-head" data-act="toggle-map" aria-expanded="${ui.map}"><span>Muscles de la séance</span><span class="dots" aria-label="${list.filter((x) => x.level === 3).length} sur ${list.length} terminés">${list.map((x) => `<i class="${x.level === 3 ? 'on' : ''}"></i>`).join('')}</span></button>
    ${ui.map ? `<div>${bodyMap(Object.fromEntries(list.map((x) => [x.group, x.level])), 'Muscles de la séance, de face et de dos. Le détail est dans la liste.')}
      <ul class="scale" aria-hidden="true">${['À venir', 'Commencé', 'Terminé'].map((t, i) => `<li><i class="l${i + 1}"></i>${t}</li>`).join('')}</ul>
      <ul class="muscles">${list.map((x) => `<li><span>${x.group}</span><i><b class="l${x.level}" style="width:${(x.done / x.total) * 100}%"></b></i><small>${x.done} sur ${x.total}</small></li>`).join('')}</ul></div>` : ''}</section>`;
}

// Cardio, toujours en premier : une machine au choix.
function cardioBlock() {
  const item = state.active.cardio?.[0];
  if (!item) return '';
  const open = ui.open === 'cardio', c = CARDIO.find((x) => x.id === item.id), others = cardioList(state.active.place).filter((x) => x.id !== item.id);
  return `<section class="ex ${open ? 'open' : item.done ? 'done' : ''}">
    <button class="ex-head" data-act="open" data-i="cardio" aria-expanded="${open}"><span>Cardio, ${item.minutes} min</span><span class="dots" aria-label="${item.done ? 'fait' : 'à faire'}"><i class="${item.done ? 'on' : ''}"></i></span></button>
    ${open ? `${item.done ? '' : cardioStepper(item.minutes, 'seance')}${draw(c)}<h3>${c.name}</h3><p class="tip-text">${c.tip} Tu dois pouvoir encore parler : garde des jambes pour la suite.</p>
      <button class="primary" data-act="tick" data-kind="cardio" data-j="0" aria-pressed="${item.done}">${item.done ? 'Fait, annuler' : 'Cardio fait'}</button>
      ${item.done ? '' : '<div class="row"><button class="link" data-act="skip-cardio">Passer aujourd’hui</button><button class="link" data-act="drop-cardio">Ne plus proposer</button></div>'}
      ${others.length ? `<div class="row wrap">${others.map((x) => `<button class="link" data-act="set-cardio" data-v="${x.id}">${x.name}</button>`).join('')}</div>` : ''}` : ''}</section>`;
}
const HOLD = 'Tiens environ 6 respirations lentes. Tu dois sentir une tension, jamais une douleur.';

// Ce qui est fait dans la séance en cours, au format enregistré.
const doneOf = (a) => ({
  place: a.place || 'salle', phase: a.phase, goal: a.goal,
  entries: a.entries.map((e) => ({ ex: e.ex, sets: e.sets.filter((s) => s.done).map(({ w, r }) => ({ w, r })) })).filter((e) => e.sets.length),
  cardio: (Array.isArray(a.cardio) ? a.cardio : []).filter((c) => c.done).map(({ id, minutes }) => ({ id, minutes })), soft: a.soft ?? softOf(a),
});

function sessionView() {
  const s = state.active;
  const done = s.entries.reduce((t, e) => t + e.sets.filter((x) => x.done).length, 0);
  const total = s.entries.reduce((t, e) => t + e.sets.length, 0);
  const kcal = kcalText(doneOf(s), s.start);
  return `
    <div class="stick"><header class="live">${plate(s.workout)}<div><h1>${s.entries[ui.open] ? L.exercise(s.entries[ui.open].ex).name : s.editing ? 'Modifier' : WORKOUTS[s.workout].name}</h1><p>${s.place === 'maison' ? 'Maison, ' : ''}${done} sur ${plural(total, 'série')}${kcal ? `, ${kcal.replace('environ', '≈')}` : ''}</p></div>
      <button class="remove" data-act="cancel" aria-label="${s.editing ? 'Annuler les modifications' : 'Abandonner la séance'}">×</button></header>
    <div class="meter"><i style="width:${total ? (done / total) * 100 : 0}%"></i></div></div>
    ${musclesBlock()}
    ${cardioBlock()}
    ${checkBlock('mobility', 'Mobilité', `Environ 5 min.`)}
    ${s.entries.map((e, i) => entryView(e, i)).join('')}
    ${checkBlock('stretches', 'Étirements', HOLD)}
    <button class="secondary" data-act="pick-add">Ajouter un exercice</button>
    <button class="${done === total ? 'primary' : 'secondary'}" data-act="finish">${s.editing ? 'Enregistrer' : 'Terminer la séance'}</button>`;
}

function stretchView() {
  const { minutes, stretches } = state.active;
  return `<header class="live"><div><h1>Étirements</h1><p>${minutes} min, ${stretches.filter((x) => x.done).length} sur ${stretches.length}</p></div><button class="link" data-act="cancel">Abandonner</button></header>
    <p>${HOLD}</p><section class="ex open">${checklist(stretches, 'stretches')}</section>
    <button class="primary" data-act="finish-stretch">Terminer</button>`;
}

function entryView(entry, i) {
  const e = L.inPhase(entry.ex, state.active.phase ?? 1, state.active.goal);
  const n = entry.sets.filter((s) => s.done).length;
  const open = ui.open === i;
  const cur = entry.sets.findIndex((s) => !s.done);
  const head = `<button class="ex-head" data-act="open" data-i="${i}" aria-expanded="${open}"><span>${e.name}</span><span class="dots" aria-label="${n} sur ${entry.sets.length}">${entry.sets.map((s) => `<i class="${s.done ? 'on' : ''}"></i>`).join('')}</span></button>`;
  if (!open) return `<section class="ex ${cur < 0 ? 'done' : ''}">${head}</section>`;
  const all = state.active.entries, mate = entry.pair && all.find((x) => x !== entry && x.pair === entry.pair);
  const warm = n || !entry.advice ? [] : L.warmupSets(e, entry.sets[0].w, i === 0);
  // Charge encore incertaine : on demande après chaque série, jusqu'à « Bien ».
  const ask = e.mode === 'charge' && n > 0 && cur > 0 && entry.asked !== n && entry.asked !== 'ok' && ['first', 'back', 'phase'].includes(entry.advice?.kind);
  return `<section class="ex open">${head}
    <button class="demo" data-act="detail" data-v="${entry.ex}" data-i="${i}" data-slot="${entry.slot || ''}" aria-label="Voir le mouvement en grand">${draw(e)}<span>${e.tip}</span></button>
    ${state.notes[entry.ex] || ui.note === entry.ex ? noteField(entry.ex) : ''}
    ${entry.advice ? `<p class="advice">${ADVICE[entry.advice.kind](entry.advice, e)}</p>` : ''}
    ${entry.from ? `<p class="advice">Remplace ${L.exercise(entry.from).name}, qui stagnait depuis 4 séances.</p>` : ''}
    ${mate ? `<p class="advice">Enchaîne avec ${L.exercise(mate.ex).name}, puis repose-toi environ 1 min.</p>` : ''}
    ${warm.length ? `<div class="warm"><b>Échauffement</b>${warm.map((x) => `<span>${num(x.w)} kg × ${x.r}</span>`).join('')}<small>à ne pas noter</small></div>` : ''}
    ${ask ? `<div class="ask"><p>Comment était cette charge ?</p><div class="choice">${[['facile', 'Trop facile'], ['bien', 'Bien'], ['dur', 'Trop dur']].map(([v, l]) => `<button data-act="calibrate" data-i="${i}" data-v="${v}">${l}</button>`).join('')}</div></div>` : ''}
    <ol class="sets">${entry.sets.map((s, j) => (j === cur ? currentSet(s, i, j, e) : `
      <li class="${s.done ? 'done' : ''}"><span>Série ${j + 1}</span><b>${setText(e, s)}</b>${s.done ? `<button class="link" data-act="undo" data-i="${i}" data-j="${j}">Corriger</button>` : ''}</li>`)).join('')}</ol>
    <div class="row">${state.notes[entry.ex] || ui.note === entry.ex ? '' : `<button class="link" data-act="add-note" data-v="${entry.ex}" aria-label="Ajouter une note">+ Note</button>`}<button class="link" data-act="add-set" data-i="${i}" aria-label="Ajouter une série">+ Série</button><button class="link" data-act="detail" data-v="${entry.ex}" data-i="${i}" data-slot="${entry.slot || ''}">${n ? 'Fiche' : 'Remplacer'}</button></div>
  </section>`;
}

function currentSet(s, i, j, e) {
  const stepper = (f, label, value, step, mode) => `<div class="stepper"><div>
    <button data-act="step" data-f="${f}" data-d="${-step}" aria-label="Moins ${num(step)}">−</button>
    <input id="in-${f}" data-f="${f}" data-i="${i}" data-j="${j}" inputmode="${mode}" autocomplete="off" enterkeyhint="done" value="${value}"><label for="in-${f}">${label}</label>
    <button data-act="step" data-f="${f}" data-d="${step}" aria-label="Plus ${num(step)}">+</button></div></div>`;
  const timed = e.mode === 'temps';
  return `<li class="current"><span>Série ${j + 1} <small>objectif ${goalText(e)}${timed ? '' : ' répétitions'}</small></span>
    ${e.mode === 'charge' ? stepper('w', e.each ? `Charge ${e.each} (kg)` : 'Charge (kg)', num(s.w), e.step, 'decimal') : ''}
    ${stepper('r', timed ? 'Durée (secondes)' : 'Répétitions', s.r, timed ? 5 : 1, 'numeric')}
    <button class="primary" data-act="validate" data-i="${i}" data-j="${j}">Valider la série</button></li>`;
}

// La charge modifiée est reportée sur les séries suivantes non faites.
function writeField(input) {
  const v = L.parseNumber(input.value), f = input.dataset.f;
  const ok = f === 'w' ? v > 0 && v <= 1000 : Number.isInteger(v) && v >= 1 && v <= 600;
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
    ${list.length ? groups.map((g) => `<h3>${g}</h3>${list.filter((e) => e.group === g).map((e) => `<button class="pick" data-act="${act}" data-v="${e.id}" data-i="${i}"><span>${e.name}</span><small>${L.toolOf(e)}</small></button>`).join('')}`).join('') : '<p>Aucun autre exercice disponible.</p>'}`;
  picker.showModal();
}
const unused = () => EXERCISES.filter((e) => !(e.station && state.active.place === 'maison') && !L.avoided(e.id, L.profileOf(state).pains) && !state.active.entries.some((x) => x.ex === e.id));

/* ---------- Yoga ---------- */
const SETTLE = 10; // secondes pour s'installer au début de chaque posture
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const poseName = (x) => L.yogaPose(x.id).name + (x.side ? `, ${x.side === 1 ? 'premier côté' : 'autre côté'}` : '');
let ticker = null, lastTick = 0, lock = null, lockFailed = false;

function yogaView() {
  const { steps, i, minutes } = state.active, x = steps[i], pose = L.yogaPose(x.id), next = steps[i + 1];
  return `<div class="stick"><header class="live"><div><h1>Yoga, ${minutes} min</h1><p>Posture ${i + 1} sur ${steps.length}</p></div><button class="link" data-act="cancel">Abandonner</button></header>
      <div class="meter"><i id="yoga-bar"></i></div></div>
    <section class="card yoga ${x.side === 2 ? 'flip' : ''}"><h2>${poseName(x)}</h2>${draw(pose)}<p>${pose.tip}</p>
      <div class="breath"><span class="ball"><i id="ball"></i></span><div><b id="cue"></b><span id="left"></span></div></div>
      <div class="playrow"><button class="secondary" data-act="yoga-go" data-d="-1" aria-label="Posture précédente" ${i ? '' : 'disabled'}>‹</button>
        <button class="primary" data-act="yoga-play">${ticker ? 'Pause' : yogaSpent() ? 'Reprendre' : 'Commencer'}</button>
        <button class="secondary" data-act="yoga-go" data-d="1" aria-label="Posture suivante" ${next ? '' : 'disabled'}>›</button></div>
      <p class="fine">${next ? `Ensuite : ${poseName(next)}.` : 'Dernière posture.'} Tu dois sentir une tension, jamais une douleur.</p></section>
    <section class="card">${choice('Son', 'yoga-sound', Object.entries(SOUNDS), state.sound).replace('"choice"', '"choice wrap trio"')}
      <p class="fine">« Cloche » : seulement un tintement à chaque changement. Rien ne s’entend ? Enlève le mode silencieux de l’iPhone et monte le volume.</p></section>
    ${ticker && lockFailed ? '<p class="note">Ton téléphone peut se verrouiller et mettre la séance en pause. Pour l’éviter : Réglages de l’iPhone, Luminosité et affichage, Verrouillage auto.</p>' : ''}
    <button class="secondary" data-act="yoga-end">Terminer maintenant</button>`;
}
const yogaSpent = () => state.active.spent;
function paintYoga() {
  if (!$('#cue')) return;
  const { steps, i, at } = state.active, x = steps[i], b = L.breath(at), total = steps.reduce((t, s) => t + s.seconds, 0);
  const cue = !ticker ? 'En pause' : at < SETTLE ? 'Installe-toi' : b.in ? 'Inspire' : 'Expire';
  if ($('#cue').textContent !== cue) $('#cue').textContent = cue;
  $('#left').textContent = `encore ${clock(Math.ceil(x.seconds - at))}`;
  $('#ball').style.transform = `scale(${!ticker || at < SETTLE || still.matches ? 0.5 : 0.35 + 0.65 * b.size})`;
  $('#yoga-bar').style.width = `${((steps.slice(0, i).reduce((t, s) => t + s.seconds, 0) + at) / total) * 100}%`;
}
function yogaRun() {
  lastTick = performance.now();
  clearInterval(ticker);
  ticker = setInterval(yogaTick, 200);
  play(state.sound);
  lockFailed = !navigator.wakeLock;
  navigator.wakeLock?.request('screen').then((l) => { if (ticker) lock = l; else l.release(); }).catch(() => { lockFailed = true; if (ticker && ui.tab === 'seance') render(); });
}
function yogaPause() {
  clearInterval(ticker); ticker = null;
  stop();
  lock?.release().catch(() => {}); lock = null;
}
function yogaTick() {
  const a = state.active, now = performance.now();
  // Un écran figé ne fait pas sauter de posture : on compte au plus une seconde à la fois.
  const d = Math.min(1, (now - lastTick) / 1000);
  lastTick = now; a.at += d; a.spent += d;
  if (a.at >= a.steps[a.i].seconds) {
    ring();
    if (a.i === a.steps.length - 1) { setTimeout(yogaFinish, 0); clearInterval(ticker); return; }
    a.i++; a.at = 0; save();
    if (ui.tab === 'seance') render();
  } else paintYoga();
}
function yogaFinish() {
  const { start, spent } = state.active, minutes = Math.round(spent / 60);
  yogaPause();
  if (minutes) state.stretches.push({ start, minutes, kind: 'yoga' });
  state.active = null;
  if (save()) toast(minutes ? `Yoga enregistré, ${minutes} min.` : 'Moins d’une minute : rien n’est enregistré.');
  if (minutes) { ui.tab = 'calendrier'; ui.month = null; ui.day = null; } else ui.tab = 'seance';
  render(true);
}
// Écran verrouillé ou autre appli : l'iPhone arrête la page, donc on met en pause proprement.
document.addEventListener('visibilitychange', () => {
  // Appli rouverte un autre jour : la phrase et la semaine se mettent à jour.
  if (!document.hidden && shownDay !== L.dayKey(new Date()) && ui.tab === 'seance' && !state.active && state.profile) render();
  if (document.hidden && ticker) { yogaPause(); save(); if (ui.tab === 'seance') render(); }
});

/* ---------- Calendrier ---------- */
function calendarView() {
  const now = new Date();
  const m = ui.month || new Date(now.getFullYear(), now.getMonth(), 1);
  const days = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
  const byDay = Map.groupBy ? Map.groupBy(state.sessions, (s) => L.dayKey(s.start)) : state.sessions.reduce((map, s) => {
    const k = L.dayKey(s.start); map.set(k, [...(map.get(k) || []), s]); return map;
  }, new Map());
  const soft = new Set(state.stretches.map((s) => L.dayKey(s.start)));
  const cells = Array.from({ length: days }, (_, i) => {
    const d = L.addDays(m, i), key = L.dayKey(d), list = byDay.get(key);
    const today = `${key === L.dayKey(now) ? 'today' : ''} ${soft.has(key) ? 'soft' : ''}`;
    return list
      ? `<button class="${today}" data-act="day" data-v="${key}" aria-pressed="${ui.day === key}" aria-label="${date(d)}, séance ${list.map((s) => s.workout).join(' et ')}">${plate(list.at(-1).workout)}</button>`
      : `<span class="${today}" ${soft.has(key) ? `aria-label="${date(d)}, étirements ou yoga"` : ''}>${i + 1}</span>`;
  }).join('');
  const weeks = L.weeklyCounts(state.sessions, now, 8);
  const streak = L.weekStreak(state.sessions, now);
  const inMonth = state.sessions.filter((s) => L.dayKey(s.start).startsWith(L.dayKey(m).slice(0, 7)));
  const shown = (ui.day ? byDay.get(ui.day) || [] : [...inMonth]).sort((a, b) => b.start.localeCompare(a.start));
  return `<h1>Calendrier</h1>
    <div class="stats"><div><b>${weeks.at(-1).n}</b>${state.profile ? `sur ${state.profile.days} ` : ''}cette semaine</div><div><b>${streak}</b>${streak > 1 ? 'semaines' : 'semaine'} d’affilée</div><div><b>${state.sessions.length}</b>au total</div></div>
    <section class="card"><div class="month"><button data-act="month" data-d="-1" aria-label="Mois précédent">‹</button><h2>${cap(date(m, { month: 'long', year: 'numeric' }))}</h2><button data-act="month" data-d="1" aria-label="Mois suivant" ${m >= new Date(now.getFullYear(), now.getMonth(), 1) ? 'disabled' : ''}>›</button></div>
      <div class="cal"><i>L</i><i>M</i><i>M</i><i>J</i><i>V</i><i>S</i><i>D</i>${'<span></span>'.repeat((m.getDay() + 6) % 7)}${cells}</div>${soft.size ? '<p class="legend"><i class="s"></i>Étirements ou yoga</p>' : ''}</section>
    <section class="card"><h2>Séances par semaine</h2>${barChart(weeks, 'Séances par semaine')}</section>
    <h2>${ui.day ? cap(date(L.fromKey(ui.day))) : 'Séances du mois'}</h2>
    ${shown.length ? shown.map(sessionCard).join('') : '<p class="empty">Aucune séance ce mois-ci.</p>'}`;
}

function sessionCard(s) {
  return `<details class="card" ${ui.day ? 'open' : ''}><summary>${plate(s.workout)}<span>${cap(date(s.start))}<small>${WORKOUTS[s.workout].name}${s.place === 'maison' ? ', maison' : ''}, ${Math.max(1, Math.round((new Date(s.end) - new Date(s.start)) / 6e4))} min</small></span></summary>
    <p class="fine recap">${[plural(s.entries.length, 'exercice'), s.feel && `ressenti : ${s.feel}`, kcalText(s, s.start)].filter(Boolean).join(', ')}.</p>
    <dl>${s.entries.map((e) => `<dt>${L.exercise(e.ex)?.name ?? 'Exercice retiré'}</dt><dd>${setsText(e.ex, e.sets)}</dd>`).join('')}</dl>
    <div class="row"><button class="link" data-act="edit" data-v="${s.id}">Modifier</button><button class="link" data-act="delete" data-v="${s.id}">Supprimer</button></div></details>`;
}

/* ---------- Progrès ---------- */
function progressView() {
  const done = EXERCISES.filter((e) => state.sessions.some((s) => s.entries.some((x) => x.ex === e.id)));
  if (!done.length) return `<h1>Progrès</h1><p class="empty">Termine une première séance pour voir ta courbe ici.</p>`;
  const recent = L.lastSession(state.sessions).entries[0].ex;
  const id = ui.ex && done.some((e) => e.id === ui.ex) ? ui.ex : done.some((e) => e.id === recent) ? recent : done[0].id;
  const pts = L.progression(state.sessions, id);
  const e = L.exercise(id), loaded = e.mode === 'charge', unit = loaded ? 'kg' : e.mode === 'temps' ? 's' : 'rép.';
  const m = loaded ? ui.metric : 'reps', first = pts[0][m], last = pts.at(-1)[m], diff = Math.round((last - first) * 10) / 10;
  return `<h1>Progrès</h1>
    <label class="field">Exercice<select data-change="ex">${done.map((e) => `<option value="${e.id}" ${e.id === id ? 'selected' : ''}>${e.name}</option>`).join('')}</select></label>
    ${loaded ? `<div class="choice two"><button data-act="metric" data-v="charge" aria-pressed="${m === 'charge'}">Charge</button><button data-act="metric" data-v="force" aria-pressed="${m === 'force'}">Force estimée</button></div>` : ''}
    <section class="card"><p class="figure"><b>${num(last)}</b> ${unit} ${pts.length > 1 ? `<small>${diff > 0 ? '+' : diff < 0 ? '−' : ''}${num(Math.abs(diff))} ${unit} depuis le ${date(pts[0].date, { day: 'numeric', month: 'long' })}</small>` : ''}</p>
      ${pts.length < 2 ? '<p>La courbe apparaîtra après ta prochaine séance avec cet exercice.</p>' : lineChart(pts.map((p) => ({ date: p.date, line: p[m] })), { charge: 'Charge maximale', force: 'Force estimée', reps: 'Meilleure série' }[m], unit)}
      <p class="fine">${m === 'reps' ? 'Meilleure série de chaque séance.' : m === 'charge' ? 'Charge la plus lourde de chaque séance.' : 'Charge que tu pourrais soulever une seule fois, calculée d’après tes séries. Elle monte aussi quand tu gagnes des répétitions.'}</p></section>
    <button class="secondary" data-act="detail" data-v="${id}">Voir l’exercice</button>
    <h2>Historique</h2><section class="card"><dl>${[...pts].reverse().map((p) => `<dt>${cap(date(p.date))}</dt><dd>${setsText(id, p.sets)}</dd>`).join('')}</dl></section>`;
}

/* ---------- Poids ---------- */
const WEIGHT_ADVICE = {
  soon: 'Continue à te peser : un conseil apparaîtra ici après deux semaines.',
  'loss-fast': 'Tu perds plus de 1 % de ton poids par semaine, c’est rapide. Mange un peu plus pour protéger ton muscle.',
  'loss-ok': 'Tu perds du poids à un bon rythme. Continue comme ça.',
  'loss-flat': 'Ton poids ne baisse pas en ce moment. Marche un peu plus ou réduis légèrement les portions, sans sauter de repas.',
  'gain-fast': 'Ton poids monte vite : une partie est sûrement de la graisse. Mange un peu moins.',
  'gain-ok': 'Ton poids monte doucement, c’est le bon rythme.',
  'gain-flat': 'Ton poids ne monte pas. Pour prendre du muscle, mange un peu plus, par exemple une collation par jour.',
};
function targetCard() {
  const p = state.profile && L.profileOf(state);
  if (!p || !['muscle', 'perte'].includes(p.goal)) return '';
  if (p.target) {
    const left = Math.round((p.goal === 'perte' ? p.kg - p.target : p.target - p.kg) * 10) / 10;
    return `<section class="card"><h2>Poids cible : ${num(p.target)} kg</h2><p>${left > 0 ? `Encore ${num(left)} kg.` : 'Cible atteinte, bravo ! Garde ce poids quelques semaines avant d’en choisir une autre.'}</p><button class="link" data-act="del-target">Retirer la cible</button></section>`;
  }
  return `<form class="card" data-submit="target"><label class="field">Poids cible en kg, facultatif<input name="kg" inputmode="decimal" autocomplete="off" required></label><button class="secondary">Fixer la cible</button></form>`;
}

function weightView() {
  const advice = L.weightAdvice(state.weights, state.profile?.goal ?? 'muscle', state.profile?.target);
  const pts = L.smoothWeights(state.weights), today = L.dayKey(new Date());
  const weighings = [...pts].reverse(), weighRow = (p) => `<div><span>${cap(date(p.date))}</span><b>${num(p.kg)} kg</b><button class="remove" data-act="del-weight" data-v="${p.key}" aria-label="Supprimer la pesée du ${date(p.date)}">×</button></div>`;
  return `<h1>Poids</h1>
    <form class="card weigh" data-submit="weight">
      <label class="field">Date<input type="date" name="date" value="${today}" max="${today}" required></label>
      <label class="field">Poids (kg)<input name="kg" inputmode="decimal" autocomplete="off" placeholder="${pts.length ? num(pts.at(-1).kg) : '70,5'}" required></label>
      <button class="primary">Enregistrer</button></form>
    ${pts.length ? `<section class="card"><p class="figure"><b>${num(pts.at(-1).avg)}</b> kg <small>moyenne sur 7 jours</small></p>
      ${lineChart(pts.map((p) => ({ date: p.date, line: p.avg, dot: p.kg })), 'Moyenne du poids', 'kg', state.profile?.target ?? null)}
      ${WEIGHT_ADVICE[advice] ? `<p>${WEIGHT_ADVICE[advice]}</p>` : ''}
      <p class="legend"><i class="l"></i>Moyenne sur 7 jours <i class="d"></i>Pesée</p></section>
      ${targetCard()}
      <h2>Pesées</h2><section class="card list">${weighings.slice(0, 5).map(weighRow).join('')}${weighings.length > 5 ? `<details><summary>${plural(weighings.length - 5, 'pesée')} plus ancienne${weighings.length > 6 ? 's' : ''}</summary>${weighings.slice(5).map(weighRow).join('')}</details>` : ''}</section>`
    : '<p class="empty">Pèse-toi de préférence le matin. La courbe apparaît dès la première pesée.</p>'}`;
}

/* ---------- Réglages ---------- */
function settingsView() {
  const swaps = Object.keys(state.swaps).length;
  return `<h1>Réglages</h1>
    <section class="card"><label class="field">Ton prénom<input data-change="name" autocomplete="given-name" enterkeyhint="done" maxlength="${L.NAME_MAX}" value="${esc(state.name)}"></label><p class="fine">Affiché sur l’accueil. Il reste sur ce téléphone.</p></section>
    <section class="card"><h2>Apparence</h2>${choice('Style', 'set-style', [['classique', 'Classique<small>fond uni</small>'], ['verre', 'Verre<small>reflets</small>'], ['riviera', 'Riviera<small>soir d’été</small>']], state.style)}<div class="swatches" role="group" aria-label="Couleur de l’appli">${Object.entries(L.ACCENTS).map(([k, [name, c]]) => `<button data-act="accent" data-v="${k}" aria-pressed="${state.accent === k}"><i style="background:${c}"></i>${name}</button>`).join('')}</div></section>
    ${state.profile ? `<section class="card"><h2>Programme</h2>${daysChoice('set-days', state.profile.days)}<p class="fine">${cap(SPLITS[state.profile.days].days)}.</p>
      ${choice('Répartition', 'set-split', [['', 'Recommandé<small>chaque muscle revient souvent</small>'], ['ppl', 'Push Pull Legs<small>une zone par séance</small>']], state.profile.split ?? '')}
      <p class="fine">${state.profile.split !== 'ppl' ? `${state.profile.days === 4 ? 'Haut du corps et bas du corps, deux fois chacun' : 'Tout le corps à chaque séance'}.` : `Pousser (P) : pectoraux, épaules, triceps. Tirer (T) : dos, biceps. Jambes (J). ${{ 2: 'Avec 2 séances, un tour complet prend une semaine et demie : passe à 3 si tu peux.', 3: 'Chaque muscle travaille une fois par semaine.', 4: 'Les trois tournent : la 4e séance reprend le début du tour.' }[state.profile.days]}`}</p>
      ${choice('Objectif', 'set-goal', Object.entries(GOALS).map(([k, g]) => [k, g.name]), L.profileOf(state).goal).replace('class="choice"', 'class="choice wrap half"')}<p class="fine">${cap(GOALS[L.profileOf(state).goal].hint)}.</p>
      ${levelChoice('set-level', state.profile.level)}
      ${choice('Zone prioritaire', 'set-focus', [['', 'Aucune'], ...Object.entries(FOCUS).map(([k, f]) => [k, f.name])], state.profile.focus ?? '').replace('class="choice"', 'class="choice wrap"')}
      ${painsChoice('set-pains', state.profile.pains ?? [])}
      ${choice('Matériel en salle', 'set-gear', [['mixte', 'Mélange<small>libres et machines</small>'], ['libre', 'Poids libres<small>uniquement</small>']], state.gear)}
      ${swaps ? `<button class="secondary" data-act="reset-swaps">Annuler mes remplacements (${swaps})</button>` : ''}</section>` : ''}
    <section class="card"><h2>Installer sur l’iPhone</h2><p>${standalone() ? 'L’appli est installée. Elle fonctionne aussi sans réseau.' : 'Dans Safari, touche Partager puis « Sur l’écran d’accueil ». Ouvre ensuite l’appli depuis son icône : ses données sont séparées de celles de Safari.'}</p></section>
    <section class="card"><h2>Sauvegarde</h2><p>Tes données sont uniquement sur ce téléphone. Enregistre une copie de temps en temps, par exemple dans Fichiers.</p>
      <p class="fine">${state.exportedAt ? `Dernière copie : ${date(state.exportedAt)}.` : 'Aucune copie pour l’instant.'}</p>
      <button class="primary" data-act="export">Enregistrer une copie</button>
      <label class="secondary file">Restaurer une copie<input type="file" accept="application/json,.json" data-change="import"></label></section>
    <section class="card"><h2>Tout effacer</h2><p>Supprime les séances et les pesées de ce téléphone.</p><button class="danger" data-act="erase">Effacer mes données</button></section>
    <p class="fine">En cas de douleur, arrête l’exercice et demande conseil à un professionnel.</p>`;
}

async function exportData() {
  const { active, exportedAt, ...data } = state;
  const name = `muscu-${L.dayKey(new Date())}.json`;
  const file = new File([JSON.stringify(data, null, 1)], name, { type: 'application/json' });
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
  state = { ...next, exportedAt: new Date().toISOString() };
  if (save()) toast('Copie restaurée.');
  render();
}

/* ---------- Actions ---------- */
// Corrige les séries restantes d'après la série faite ou la réponse donnée.
function applyCorrection(entry, e, set, feel) {
  const left = entry.sets.filter((s) => !s.done), w = L.correct(e, set, feel);
  if (w === null || !left.length) return false;
  for (const s of left) { s.w = w; s.r = e.min; }
  if (!feel) entry.asked = entry.sets.length - left.length;
  toast(`${w > set.w ? 'Trop facile' : 'Trop lourd'} : séries suivantes à ${num(w)} kg.`);
  return true;
}

const actions = {
  tab: (b) => { ui.tab = b.dataset.v; render(true); },
  minutes: (b) => { state.minutes = Number(b.dataset.v); save(); render(); },
  place: (b) => { state.place = b.dataset.v; save(); render(); },
  workout: (b) => { ui.workout = b.dataset.v; render(true); },
  program: openProgram,
  detail: (b) => openDetail(b.dataset.v, b.dataset.slot, b.dataset.i === undefined ? null : Number(b.dataset.i)),
  'form-level': (b) => { keepForm(); ui.form.level = Number(b.dataset.v); render(); },
  'form-days': (b) => { keepForm(); ui.form.days = Number(b.dataset.v); render(); },
  'form-goal': (b) => { if (!goalAllowed(b.dataset.v)) return; keepForm(); ui.form.goal = b.dataset.v; render(); },
  'set-goal': (b) => {
    if (b.dataset.v === state.profile.goal || !goalAllowed(b.dataset.v)) return;
    Object.assign(state.profile, { goal: b.dataset.v, target: null }); // l'ancienne cible n'a plus de sens
    save(); render();
  },
  'del-target': () => { state.profile.target = null; save(); render(); },
  'form-pains': (b) => { keepForm(); ui.form.pains = flip(ui.form.pains, b.dataset.v); render(); },
  'set-pains': (b) => { state.profile.pains = flip(state.profile.pains ?? [], b.dataset.v); save(); render(); },
  'set-focus': (b) => { state.profile.focus = b.dataset.v || null; save(); render(); },
  'set-level': (b) => { state.profile.level = Number(b.dataset.v); save(); render(); },
  'set-split': (b) => { state.profile.split = b.dataset.v || null; ui.workout = null; save(); render(); },
  'set-days': (b) => { state.profile.days = Number(b.dataset.v); ui.workout = null; save(); render(); },
  'set-gear': (b) => { state.gear = b.dataset.v; save(); render(); },
  'reset-swaps': () => { state.swaps = {}; save(); render(); },
  start: (b) => {
    const now = new Date(), start = now.toISOString(), workout = b.dataset.v;
    const entries = currentPlan(workout).items.map(L.toEntry);
    const groups = entries.map((e) => L.exercise(e.ex).group);
    state.active = {
      id: start, start, workout, place: state.place, days: state.profile.days, phase: L.profileOf(state).phase, goal: L.profileOf(state).goal, entries,
      cardio: cardioTime() ? [{ id: cardioPick().id, minutes: cardioTime(), done: false }] : [],
      mobility: state.mobility ? L.mobilityFor(WORKOUTS[workout].zone, L.profileOf(state).pains).map((id) => ({ id, done: false })) : [],
      stretches: state.stretch ? L.stretchesFor(groups, stretchTime(), L.profileOf(state).pains).map((x) => ({ ...x, done: false })) : [],
    };
    ui.open = firstOpen(state.active); ui.workout = null;
    save(); render(true);
    navigator.storage?.persist?.().catch(() => {});
  },
  'start-stretch': (b) => {
    const minutes = Number(b.dataset.v);
    state.active = { type: 'stretch', start: new Date().toISOString(), minutes, stretches: L.stretchesFor(L.ALL_GROUPS, minutes, L.profileOf(state).pains).map((x) => ({ ...x, done: false })) };
    save(); render(true);
  },
  'start-yoga': (b) => {
    const minutes = Number(b.dataset.v);
    state.active = { type: 'yoga', start: new Date().toISOString(), minutes, steps: L.yogaFor(minutes, L.profileOf(state).pains), i: 0, at: 0, spent: 0 };
    save(); render(true);
  },
  'yoga-play': () => { if (ticker) yogaPause(); else yogaRun(); save(); render(); $('[data-act="yoga-play"]').focus({ preventScroll: true }); },
  'yoga-go': (b) => { const a = state.active; a.i = Math.max(0, Math.min(a.steps.length - 1, a.i + Number(b.dataset.d))); a.at = 0; save(); render(); },
  'yoga-sound': (b) => { state.sound = b.dataset.v; if (ticker) play(state.sound); save(); render(); },
  'yoga-end': () => { if (confirm('Terminer le yoga maintenant ? Le temps déjà fait sera enregistré.')) yogaFinish(); },
  'skip-cardio': () => { state.active.cardio = []; ui.open = firstOpen(state.active); save(); render(); },
  'drop-cardio': () => { state.cardio = false; actions['skip-cardio'](); toast('Cardio retiré. Tu peux le remettre dans les options, sur l’accueil.'); },
  'cardio-time': (b) => {
    const live = b.dataset.v === 'seance', d = Number(b.dataset.d);
    if (live) { const c = state.active.cardio[0]; c.minutes = L.stepCardio(c.minutes, d); } else state.cardioMinutes = L.stepCardio(cardioTime(), d);
    save(); render();
    $(`[data-act="cardio-time"][data-d="${d}"]`)?.focus({ preventScroll: true });
  },
  'cardio-auto': () => { state.cardioMinutes = null; save(); render(); },
  'set-cardio': (b) => { state.cardioId = b.dataset.v; state.active.cardio[0].id = b.dataset.v; save(); render(); },
  tick: (b) => {
    const list = state.active[b.dataset.kind], item = list[b.dataset.j];
    item.done = !item.done;
    if (b.dataset.kind !== 'stretches' && list.every((x) => x.done)) ui.open = firstOpen(state.active);
    save(); render();
  },
  'finish-stretch': () => {
    const { start, minutes } = state.active;
    if (!state.active.stretches.some((x) => x.done)) { toast('Coche au moins un étirement avant de terminer.'); return; }
    state.stretches.push({ start, minutes });
    state.active = null;
    if (save()) toast('Étirements enregistrés.');
    ui.tab = 'calendrier'; ui.month = null; ui.day = null; render(true);
  },
  open: (b) => { const i = Number.isNaN(Number(b.dataset.i)) ? b.dataset.i : Number(b.dataset.i); ui.open = ui.open === i ? null : i; render(); },
  step: (b) => {
    const input = $(`#in-${b.dataset.f}`), step = Number(b.dataset.d), v = L.parseNumber(input.value);
    const next = Math.round(((Number.isNaN(v) ? 0 : v) + step) * 100) / 100;
    if (next <= 0) return;
    input.value = num(next);
    writeField(input);
  },
  validate: (b) => {
    const i = Number(b.dataset.i);
    for (const input of [$('#in-w'), $('#in-r')].filter(Boolean)) {
      if (!writeField(input)) { toast(input.dataset.f === 'w' ? 'Indique une charge en kg.' : 'Indique un nombre entier de répétitions.'); input.focus(); return; }
    }
    const { entries } = state.active;
    entries[i].sets[b.dataset.j].done = true;
    const entry = entries[i], e = L.inPhase(entry.ex, state.active.phase ?? 1, state.active.goal);
    if (!state.active.editing) applyCorrection(entry, e, entry.sets[b.dataset.j]);
    const mate = entry.pair ? entries.findIndex((x) => x !== entry && x.pair === entry.pair && x.sets.some((s) => !s.done)) : -1;
    if (mate >= 0) ui.open = mate;
    else if (entries[i].sets.every((s) => s.done)) ui.open = nextOpen(entries, i) ?? (state.active.stretches?.length ? 'stretches' : null);
    save(); render();
    if (ui.open === i) $('.current')?.scrollIntoView({ block: 'nearest' }); // série suivante du même exercice
  },
  calibrate: (b) => {
    const entry = state.active.entries[b.dataset.i], e = L.inPhase(entry.ex, state.active.phase ?? 1, state.active.goal);
    const n = entry.sets.filter((s) => s.done).length;
    entry.asked = b.dataset.v === 'bien' ? 'ok' : n;
    if (b.dataset.v !== 'bien' && !applyCorrection(entry, e, entry.sets.filter((s) => s.done).at(-1), b.dataset.v)) toast('C’est déjà la charge la plus légère. Remplace l’exercice s’il reste trop dur.');
    save(); render();
  },
  undo: (b) => { state.active.entries[b.dataset.i].sets[b.dataset.j].done = false; save(); render(); },
  'add-set': (b) => {
    const { sets } = state.active.entries[b.dataset.i], last = sets.at(-1);
    sets.push({ w: last.w, r: last.r, done: false });
    save(); render();
  },
  'pick-add': () => openPicker('Ajouter un exercice', unused(), 'add-ex'),
  close: () => picker.close(),
  'add-ex': (b) => {
    state.active.entries.push(L.makeEntry(state.sessions, b.dataset.v, 2, L.profileOf(state)));
    ui.open = state.active.entries.length - 1;
    picker.close(); save(); render();
  },
  'swap-ex': (b) => {
    const { entries } = state.active, { v, i, slot } = b.dataset;
    if ($('#keep')?.checked) {
      if (L.exercise(v).mode === 'charge') state.swaps[slot] = v; else toast('Remplacé pour cette séance seulement : c’est un exercice au poids du corps.');
    }
    entries[i] = { ...L.makeEntry(state.sessions, v, entries[i].sets.length, L.profileOf(state)), slot, pair: entries[i].pair };
    picker.close(); save(); render();
  },
  'swap-slot': (b) => { state.swaps[b.dataset.slot] = b.dataset.v; picker.close(); save(); render(); },
  unswap: (b) => { delete state.swaps[b.dataset.slot]; picker.close(); save(); render(); },
  cancel: () => {
    if (!confirm(state.active.type === 'yoga' ? 'Abandonner le yoga ? Rien ne sera enregistré.' : state.active.type === 'stretch' ? 'Abandonner les étirements ?' : state.active.editing ? 'Annuler les modifications ?' : 'Abandonner cette séance ? Les séries validées seront perdues.')) return;
    yogaPause();
    state.active = null; save(); render(true);
  },
  finish: () => {
    const a = state.active;
    const { entries } = doneOf(a);
    if (!entries.length) { toast('Valide au moins une série avant de terminer.'); return; }
    const left = a.entries.some((e) => e.sets.some((s) => !s.done));
    if (left && !confirm('Il reste des séries non validées. Elles ne seront pas enregistrées. Terminer ?')) return;
    picker.innerHTML = `<header><h2 id="picker-title">Comment était la séance ?</h2><button class="link" data-act="close">Retour</button></header>
      <p>Ta réponse règle les prochaines charges.</p>
      ${[['facile', 'Facile', 'j’aurais pu faire bien plus'], ['bien', 'Bien', 'difficile mais maîtrisé'], ['dur', 'Dur', 'j’ai fini épuisé ou en échec']].map(([v, t, h]) => `<button class="pick" data-act="feel" data-v="${v}" ${a.feel === v ? 'aria-current="true"' : ''}><span>${t}</span><small>${h}</small></button>`).join('')}
      <button class="secondary" data-act="feel" data-v="">Enregistrer sans répondre</button>`;
    picker.showModal();
    ui.done = entries;
  },
  feel: (b) => {
    const a = state.active;
    const session = { id: a.id, start: a.start, end: a.end || new Date().toISOString(), workout: a.workout, place: a.place || 'salle', days: a.days, phase: a.phase, goal: a.goal, entries: ui.done, cardio: doneOf(a).cardio, soft: doneOf(a).soft };
    if (b.dataset.v) session.feel = b.dataset.v;
    state.sessions = [...state.sessions.filter((s) => s.id !== a.id), session];
    state.active = null;
    picker.close();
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
    state.active = { ...s, editing: true, soft: s.soft ?? 0, cardio: (s.cardio || []).map((c) => ({ ...c, done: true })), entries: s.entries.map((e) => ({ ex: e.ex, sets: e.sets.map((x) => ({ ...x, done: true })) })) };
    ui.open = 0; ui.tab = 'seance'; save(); render(true);
  },
  delete: (b) => {
    if (!confirm('Supprimer définitivement cette séance ?')) return;
    state.sessions = state.sessions.filter((s) => s.id !== b.dataset.v);
    if (state.active?.id === b.dataset.v) state.active = null;
    ui.day = null; save(); render();
  },
  'toggle-options': () => { ui.options = !ui.options; render(); },
  'set-style': (b) => { state.style = b.dataset.v; applyAccent(); save(); render(); },
  accent: (b) => { state.accent = b.dataset.v; applyAccent(); save(); render(); $(`[data-act="accent"][data-v="${state.accent}"]`).focus({ preventScroll: true }); },
  'add-note': (b) => { ui.note = b.dataset.v; render(); $('.memo textarea').focus(); },
  'toggle-map': () => { ui.map = !ui.map; render(); },
  metric: (b) => { ui.metric = b.dataset.v; render(); },
  'del-weight': (b) => {
    if (!confirm('Supprimer cette pesée ?')) return;
    delete state.weights[b.dataset.v]; save(); render();
  },
  export: exportData,
  erase: () => {
    if (!confirm('Effacer toutes tes séances et pesées ? Cette action est définitive.')) return;
    state = L.emptyState(); applyAccent(); save(); render(true); toast('Données effacées.');
  },
};

document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-act]');
  if (b) actions[b.dataset.act](b);
  else if (ev.target === picker) picker.close();
});
document.addEventListener('input', (ev) => { if (ev.target.dataset.f) writeField(ev.target); if (ev.target.dataset.note) writeNote(ev.target); });
document.addEventListener('change', (ev) => {
  if (ev.target.dataset.change === 'ex') { ui.ex = ev.target.value; render(); }
  if (['cardio', 'mobility', 'stretch', 'superset', 'kcal'].includes(ev.target.dataset.change)) { state[ev.target.dataset.change] = ev.target.checked; save(); render(); }
  if (ev.target.dataset.change === 'name') { state.name = ev.target.value = L.cleanName(ev.target.value); if (save()) toast(state.name ? 'Prénom enregistré.' : 'Prénom retiré.'); }
  if (ev.target.dataset.change === 'import') importData(ev.target);
});
document.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && (ev.target.dataset.f || ev.target.dataset.change === 'name')) ev.target.blur(); });
document.addEventListener('submit', (ev) => {
  ev.preventDefault();
  const form = new FormData(ev.target), kg = L.parseNumber(form.get('kg')), key = form.get('date');
  if (ev.target.dataset.submit === 'target') {
    const p = L.profileOf(state), error = L.targetError(p.kg, kg, p.goal);
    if (error) { toast(error); return; }
    state.profile.target = kg; save(); render();
    return;
  }
  if (!(kg >= 20 && kg <= 400)) { toast('Indique un poids entre 20 et 400 kg.'); return; }
  if (ev.target.dataset.submit === 'profile') {
    state.profile = { kg, level: ui.form.level, days: ui.form.days, goal: ui.form.goal, pains: ui.form.pains, focus: null, split: null, target: null };
    state.name = L.cleanName(form.get('prenom'));
    state.weights[L.dayKey(new Date())] = kg;
    ui.form = null; save(); render(true);
    return;
  }
  if (key > L.dayKey(new Date())) { toast('La date ne peut pas être dans le futur.'); return; }
  state.weights[key] = kg;
  if (save()) toast('Pesée enregistrée.');
  render();
});

if (state.active?.entries) {
  const a = state.active;
  ui.open = firstOpen(a) ?? 'stretches';
}
applyAccent();
render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
