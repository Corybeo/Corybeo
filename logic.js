// Calculs purs, sans accès à la page : testés dans tests/logic.test.js.
import { EXERCISES, WORKOUTS, SPLITS, LEVELS, BARBELL, CHAINS, FREE, CABLES, CARDIO, VARIATIONS, PHASES, RECOVERY, PAINS, FOCUS, GOALS, DURATIONS, STRETCH_MINUTES, MOBILITY, STRETCHES, METS, CARDIO_MAX, YOGA, PPL, REAR, PHRASES } from './program.js';

const byId = new Map(EXERCISES.map((e) => [e.id, e]));
export const exercise = (id) => byId.get(id);
export const avoided = (id, pains = []) => pains.some((p) => PAINS[p].avoid.includes(id));
export const gearOf = (e) => (e.home ? 'corps' : FREE[e.id] ? 'machine' : 'libre');
// Matériel affiché sur la fiche et dans les listes.
export const toolOf = (e) => (e.station ? 'Barre fixe' : e.home ? 'Poids du corps' : CABLES.includes(e.id) ? 'Câbles' : FREE[e.id] ? 'Machine' : /barre/i.test(e.name) ? 'Barre' : 'Haltères');
export const cardioFor = (place, pains = []) => CARDIO.filter((c) => c.place === place && !avoided(c.id, pains));

// Le même exercice avec la fourchette de répétitions de la phase. À la maison, c'est la variante qui évolue.
export function inPhase(id, phase = 1, goal = 'muscle') {
  const e = exercise(id);
  if (e.home) return e;
  const [min, max] = (GOALS[goal].reps[phase] || GOALS[goal].reps[0])[e.compound ? 0 : 1];
  return { ...e, min, max };
}

// Avancement mesuré en séances faites, pas en dates : une semaine manquée ne fait pas sauter de phase.
export function cycleOf(sessions) {
  const weeks = Math.floor(sessions.reduce((t, s) => t + 1 / (s.days || 3), 0) + 1e-6);
  const length = PHASES.reduce((t, p) => t + p.weeks, 0);
  let week = weeks % length, phase = 0;
  while (week >= PHASES[phase].weeks) week -= PHASES[phase++].weeks;
  return { cycle: Math.floor(weeks / length) + 1, phase, week: week + 1 };
}

const pad = (n) => String(n).padStart(2, '0');
export const dayKey = (d) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
};
export const fromKey = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const addDays = (d, n) => {
  const x = new Date(d);
  return new Date(x.getFullYear(), x.getMonth(), x.getDate() + n);
};
export const daysBetween = (a, b) => {
  const utc = (d) => { const x = new Date(d); return Date.UTC(x.getFullYear(), x.getMonth(), x.getDate()); };
  return Math.round((utc(b) - utc(a)) / 864e5);
};
export const weekStart = (d) => addDays(d, -((new Date(d).getDay() + 6) % 7)); // lundi

export function parseNumber(text) {
  const s = String(text).trim().replace(',', '.');
  return /^\d+(\.\d+)?$/.test(s) ? Number(s) : NaN;
}

const chrono = (sessions) => [...sessions].sort((a, b) => a.start.localeCompare(b.start));
export const lastSession = (sessions) => chrono(sessions).at(-1);

// Séances du tour en cours pas encore faites, dans l'ordre. Une séance sautée reste due tant qu'elle n'est pas faite.
function pending(done, keys) {
  let left = [...keys];
  for (const w of done) {
    left = left.filter((k) => k !== w);
    if (!left.length) left = [...keys];
  }
  return left;
}
const workoutsOf = (sessions) => chrono(sessions).map((s) => s.workout);

// Une séance maison compte comme une séance en salle.
export const keysOf = (days, split) => (split === 'ppl' ? PPL : SPLITS[days].keys);
export const nextWorkout = (sessions, days = 3, split = null) => pending(workoutsOf(sessions), keysOf(days, split))[0];

// Séances faites cette semaine, celles qui restent, et parmi elles celles reportées de la semaine précédente.
// Le nombre de séances par semaine ne change pas : une séance manquée passe en premier et décale les suivantes.
export function weekPlan(sessions, days, now, split = null) {
  const keys = keysOf(days, split);
  const plan = (monday) => {
    const from = dayKey(monday), to = dayKey(addDays(monday, 7));
    const past = chrono(sessions).filter((s) => dayKey(s.start) < to), done = workoutsOf(past.filter((s) => dayKey(s.start) >= from));
    const all = workoutsOf(past), left = [];
    while (done.length + left.length < days) left.push(pending([...all, ...left], keys)[0]);
    return { done, left };
  };
  const monday = weekStart(now), { done, left } = plan(monday);
  const started = sessions.some((s) => dayKey(s.start) < dayKey(monday));
  const late = started ? [...new Set(plan(addDays(monday, -7)).left)].filter((k) => !done.includes(k) && left.includes(k)) : [];
  return { done, left, late };
}

// Phrase du jour : elle change à minuit, heure du téléphone.
export const phraseOf = (now) => PHRASES[daysBetween(new Date(2026, 0, 1), now) % PHRASES.length];

// Même zone travaillée hier ou aujourd'hui ?
export function needsRest(sessions, workout, now) {
  const last = lastSession(sessions);
  if (!last || daysBetween(last.start, now) > 1) return false;
  const x = WORKOUTS[last.workout], y = WORKOUTS[workout], a = x.zone, b = y.zone;
  if (x.partie && y.partie) return x.partie === y.partie;
  return a === b || a === 'tout' || b === 'tout';
}

// Deux séances « dures » de suite : la suivante est allégée.
export function needsLight(sessions) {
  const last = chrono(sessions).slice(-2);
  return last.length === 2 && last.every((s) => s.feel === 'dur');
}

export function historyOf(sessions, ex) {
  return chrono(sessions).flatMap((s) => {
    const sets = s.entries.filter((e) => e.ex === ex).flatMap((e) => e.sets);
    return sets.length ? [{ start: s.start, feel: s.feel, phase: s.phase, goal: s.goal, sets }] : [];
  });
}

const round = (w) => Math.round(w * 100) / 100;
const lower = (w, e) => round(Math.min(w, Math.max(e.floor, Math.floor((w * 0.9) / e.step) * e.step)));

// Charge de départ prudente : poids du corps (plafonné à 100 kg) x ratio x niveau.
export function startWeight(e, profile) {
  const raw = Math.min(profile.kg, 100) * e.ratio * LEVELS[profile.level].factor;
  return round(Math.max(e.floor, Math.floor(raw / e.step + 1e-9) * e.step));
}

// Exercice jamais fait, mais muscle déjà entraîné : on part des progrès faits sur les autres exercices du même muscle,
// avec 20 % de prudence. Jamais moins que la charge d'un débutant, jamais plus du double.
function carriedWeight(sessions, e, profile, now) {
  const base = (x) => Math.min(profile.kg, 100) * x.ratio * LEVELS[profile.level].factor;
  const ratios = EXERCISES.filter((x) => x.group === e.group && x.id !== e.id && x.mode === 'charge').flatMap((x) => {
    const last = training(historyOf(sessions, x.id)).at(-1);
    if (!last || daysBetween(last.start, now) > 60) return [];
    const w = workingWeight(last.sets), r = Math.min(...last.sets.filter((s) => s.w === w).map((s) => s.r));
    return [oneRepMax({ w, r }) / oneRepMax({ w: Math.max(base(x), x.floor), r: 12 })];
  }).sort((a, b) => a - b);
  const start = startWeight(e, profile);
  if (!ratios.length || pausedSince(sessions, lastSession(sessions).start, now)) return start;
  const k = Math.min(2, ratios[(ratios.length - 1) >> 1] * 0.8);
  return Math.max(start, round(Math.floor((base(e) * k) / e.step + 1e-9) * e.step));
}
// Vraie pause : plus de 21 jours sans aucune séance depuis cette date. Un exercice qui revient par rotation n'en est pas une.
function pausedSince(sessions, start, now) {
  const dates = [...chrono(sessions).map((s) => s.start).filter((d) => d >= start), now];
  return dates.some((d, i) => i && daysBetween(dates[i - 1], d) > 21);
}

const atMax = (h, e) => h.sets.length >= 2 && h.sets.every((s) => s.r >= e.max);
const tooHard = (h, e) => h.sets.length >= 2 && h.sets.filter((s) => s.r < e.min).length > h.sets.length / 2;

// Charge de travail : celle de la plupart des séries, la plus récente en cas d'égalité.
function workingWeight(sets) {
  const count = (w) => sets.filter((s) => s.w === w).length;
  return sets.reduce((best, s) => (count(s.w) >= count(best) ? s.w : best), sets[0].w);
}

// Quatre séances de suite sans bouger, ni en charge ni en répétitions.
function stalled(past) {
  const last = past.slice(-4);
  if (last.length < 4 || new Set(last.map((h) => workingWeight(h.sets))).size > 1) return false;
  const avg = last.map((h) => h.sets.reduce((t, s) => t + s.r, 0) / h.sets.length);
  return Math.max(...avg) - Math.min(...avg) < 1;
}
const training = (history) => history.filter((h) => h.phase !== RECOVERY); // la semaine légère ne compte pas

// Double progression : on gagne des répétitions, puis on augmente la charge. Le ressenti module la vitesse.
export function suggest(sessions, ex, profile, now = new Date()) {
  const e = inPhase(ex, profile.phase, profile.goal);
  const all = historyOf(sessions, ex), past = training(all);
  const last = past.at(-1);
  const loaded = e.mode === 'charge';
  if (!last) return { kind: 'first', weight: loaded ? carriedWeight(sessions, e, profile, now) : 0, reps: e.min };

  const top = workingWeight(last.sets);
  if (profile.phase === RECOVERY) {
    return { kind: 'deload', weight: loaded ? round(Math.min(top, Math.max(e.floor, Math.floor((top * 0.8) / e.step) * e.step))) : 0, reps: e.min };
  }
  const heavy = (h) => ({ ...h, sets: h.sets.filter((s) => s.w === top) });
  const work = heavy(last);
  const uniform = work.sets.length === last.sets.length;
  const least = Math.min(...work.sets.map((s) => s.r));
  const gain = e.mode === 'temps' ? 5 : 1;
  const same = (reps) => ({ kind: 'same', weight: top, reps });

  if (pausedSince(sessions, all.at(-1).start, now)) return { kind: 'back', weight: loaded ? lower(top, e) : 0, reps: e.min };
  if (!loaded) {
    // Dernière variante maîtrisée : les répétitions continuent de monter.
    if (stalled(past) && least < e.max) return { kind: 'stall', weight: 0, reps: e.min };
    const step = last.feel === 'dur' ? 0 : last.feel === 'facile' ? 3 * gain : gain;
    return { kind: 'same', weight: 0, reps: Math.max(e.min, least >= e.max ? least + step : Math.min(e.max, least + step)) };
  }
  // Changement de phase ou d'objectif : la charge s'ajuste à la nouvelle fourchette de répétitions.
  if (last.phase !== undefined && (last.phase !== (profile.phase ?? 1) || (last.goal ?? 'muscle') !== (profile.goal ?? 'muscle')) && last.feel !== 'dur') {
    const max = Math.max(...work.sets.map(oneRepMax));
    const target = Math.floor(max / (1 + (e.min + 3) / 30) / e.step) * e.step; // 3 répétitions de marge
    // Déjà assez de répétitions pour la nouvelle fourchette : on ne descend pas.
    const weight = round(Math.max(e.floor, least >= e.min ? top : 0, Math.min(target, Math.max(top + e.step, top * 1.1))));
    if (weight !== top) return { kind: 'phase', weight, reps: e.min };
  }
  if (tooHard(work, e)) {
    const weight = lower(top, e);
    return weight < top ? { kind: 'down', weight, reps: e.min } : same(e.min);
  }
  if (uniform && atMax(work, e)) {
    // Séance dure : on consolide une fois avant de monter.
    const before = past.at(-2);
    if (last.feel === 'dur' && !(before && atMax(heavy(before), e))) return { kind: 'hold', weight: top, reps: e.max };
    const double = last.feel === 'facile' && 2 * e.step <= top * 0.15;
    return { kind: 'up', weight: round(top + e.step * (double ? 2 : 1)), reps: e.min };
  }
  if (last.feel === 'facile' && uniform && work.sets.length >= 2 && least >= e.min && e.step <= top * 0.15) {
    return { kind: 'easy', weight: round(top + e.step), reps: e.min };
  }
  if (stalled(past)) return { kind: 'stall', weight: lower(top, e), reps: e.min };
  return same(Math.max(e.min, Math.min(e.max, least + (last.feel === 'dur' ? 0 : 1))));
}

// Variante à faire à la maison, d'après la dernière fois où une variante de la suite a été faite.
export function suggestHome(sessions, chain, profile, now = new Date()) {
  const list = CHAINS[chain].filter((id) => !avoided(id, profile.pains));
  if (!list.length) return null;
  const last = chrono(sessions).flatMap((s) => s.entries.filter((e) => list.includes(e.ex)).map((e) => e.ex)).at(-1);
  if (!last) {
    const ex = list[Math.min(profile.level, list.length - 1)];
    return { ex, advice: suggest(sessions, ex, profile, now) };
  }
  const past = training(historyOf(sessions, last)), h = past.at(-1), e = exercise(last), i = list.indexOf(last);
  if (!h || profile.phase === RECOVERY) return { ex: last, advice: suggest(sessions, last, profile, now) };
  const recent = !pausedSince(sessions, h.start, now);
  if (recent && atMax(h, e) && i < list.length - 1) {
    if (h.feel === 'dur' && !(past.at(-2) && atMax(past.at(-2), e))) return { ex: last, advice: { kind: 'hold', weight: 0, reps: e.max } };
    return { ex: list[i + 1], advice: { kind: 'harder', weight: 0, reps: exercise(list[i + 1]).min } };
  }
  if (recent && tooHard(h, e) && i > 0) return { ex: list[i - 1], advice: { kind: 'easier', weight: 0, reps: exercise(list[i - 1]).min } };
  return { ex: last, advice: suggest(sessions, last, profile, now) };
}

// ---------- Construction d'une séance ----------
const setup = (e) => (e.home ? 0.5 : e.compound ? 2 : 1.5); // installation et séries légères, en minutes
const PAIRED = 0.7; // deux exercices enchaînés : le repos de l'un sert à l'autre
const perSet = (e, { phase = 1, goal = 'muscle' } = {}) => {
  const [big, small, home] = PHASES[phase].time;
  return e.home ? home : e.compound ? big + (GOALS[goal].extraRest || 0) : small;
};
export const WARMUP = 5;
// extra = minutes d'étirements et de cardio.
export const estimateMinutes = (plan, extra = 0, profile = undefined) =>
  Math.round(plan.reduce((t, p) => t + setup(exercise(p.ex)) + p.sets * perSet(exercise(p.ex), profile) * (p.pair ? PAIRED : 1), WARMUP + extra));

// 8 min au plus dans une séance de 45 min, pour garder 4 exercices.
export const stretchMinutesFor = (minutes, goal = 'muscle') => Math.min(minutes < 60 ? 8 : 20, STRETCH_MINUTES[minutes] * (GOALS[goal].stretch || 1));
export const cardioMinutesFor = (minutes, goal = 'muscle') => (minutes < 60 ? Math.min(5, GOALS[goal].cardio) : GOALS[goal].cardio);

// Choisit l'exercice de chaque emplacement : niveau, variation du cycle, poids libres, choix personnels,
// puis écarte les doublons, les exercices déconseillés et ceux qui stagnent.
export function resolveSlots(workout, profile, gear = 'mixte', swaps = {}, sessions = [], now = new Date()) {
  const { level, cycle = 1, pains = [] } = profile;
  const used = new Set();
  const near = (id, bodyweight) => {
    const { group } = exercise(id);
    const ok = (e) => e.group === group && e.id !== id && !used.has(e.id) && !avoided(e.id, pains)
      && !(workout === 'T' && group === 'Épaules' && !REAR.includes(e.id));
    const loaded = EXERCISES.filter((e) => ok(e) && !e.home && (gear !== 'libre' || gearOf(e) === 'libre'));
    return (loaded.find((e) => e.id === FREE[id]) || loaded[0] || (bodyweight && EXERCISES.find((e) => ok(e) && e.home && !e.station)))?.id ?? null;
  };
  return WORKOUTS[workout].salle.map((slot) => {
    let id = (level > 0 && BARBELL[slot]) || slot, from;
    if (cycle % 2 === 0) id = VARIATIONS[id] || id;
    if (gear === 'libre') id = FREE[id] || id;
    if (swaps[slot]) id = swaps[slot];
    if (avoided(id, pains)) id = near(id, true);
    else if (used.has(id)) id = near(id, pains.length > 0);
    else if (!swaps[slot] && suggest(sessions, id, profile, now).kind === 'stall') {
      const other = near(id, false);
      if (other && suggest(sessions, other, profile, now).kind !== 'stall') { from = id; id = other; }
    }
    if (id) used.add(id);
    return { slot, ex: id, ...(from && { from }) };
  }).filter((s) => s.ex);
}

// Enchaîne par deux les petits exercices voisins de muscles différents.
export function pairUp(items) {
  const out = items.map(({ pair, ...x }) => x);
  const small = out.filter((x, i) => { const e = exercise(x.ex); return e.home ? i >= 4 : !e.compound; });
  let n = 0;
  for (let i = 0; i + 1 < small.length; i++) {
    if (exercise(small[i].ex).group === exercise(small[i + 1].ex).group) continue;
    n++;
    small[i].pair = n; small[i + 1].pair = n;
    i++;
  }
  return out;
}


// Durée de cardio au cran de 5 min suivant ou précédent.
export const stepCardio = (minutes, dir) => Math.min(CARDIO_MAX, Math.max(5, (dir > 0 ? Math.floor(minutes / 5) + 1 : Math.ceil(minutes / 5) - 1) * 5));
const validCardio = (m) => Number.isInteger(m) && m > 0 && m <= CARDIO_MAX;

// Calories estimées : effort (MET) × poids × heures. La muscu est comptée au temps prévu pour les séries faites, repos compris :
// un téléphone oublié ouvert ne change rien. soft = minutes de mobilité et d'étirements.
export function caloriesOf({ entries, cardio = [], soft = 0, place, phase, goal }, kg) {
  const lift = entries.length ? estimateMinutes(entries.map((e) => ({ ex: e.ex, sets: e.sets.length ?? e.sets })), -WARMUP, { phase, goal }) : 0;
  const met = lift * METS[place === 'maison' ? 'maison' : 'salle'] + soft * METS.souple + cardio.reduce((t, c) => t + c.minutes * CARDIO.find((x) => x.id === c.id).met, 0);
  return Math.round((met * kg) / 60 / 10) * 10;
}
// Poids connu à cette date, sinon la première pesée, sinon celui du profil.
export function weightOn(state, iso) {
  const days = Object.keys(state.weights).sort(), key = days.filter((d) => d <= dayKey(iso)).at(-1) ?? days[0];
  return key ? state.weights[key] : state.profile?.kg;
}

export function buildPlan({ workout, place, minutes, stretch, cardio = 0, profile, sessions, gear, swaps, superset = false, now = new Date() }) {
  const home = place === 'maison';
  const found = home
    ? WORKOUTS[workout].maison.map((c) => suggestHome(sessions, c, profile, now)).filter(Boolean)
    : resolveSlots(workout, profile, gear, swaps, sessions, now).map((s) => ({ ...s, advice: suggest(sessions, s.ex, profile, now) }));

  // Les 4 premiers sont fixes. Ensuite : zone prioritaire, puis muscles travaillés il y a le plus longtemps.
  const group = (s) => exercise(s.ex).group;
  const focus = FOCUS[profile.focus]?.groups || [];
  const seen = {};
  for (const s of chrono(sessions)) for (const e of s.entries) seen[exercise(e.ex).group] = s.start;
  const rank = (s) => (focus.includes(group(s)) ? '0' : `1${seen[group(s)] || ''}`);
  const slots = [...found.slice(0, 4), ...found.slice(4).map((s, i) => ({ s, i })).sort((a, b) => rank(a.s).localeCompare(rank(b.s)) || a.i - b.i).map((x) => x.s)];

  const recovery = profile.phase === RECOVERY;
  const light = !recovery && needsLight(sessions);
  const maxSets = light || recovery ? 2 : home || profile.level > 0 || PHASES[profile.phase ?? 1].extraSet ? 4 : 3;
  const n = slots.length, sets = slots.map((_, i) => (i < 4 ? 2 : 0));
  const draft = () => {
    const items = slots.map((s, i) => ({ ...s, sets: sets[i] })).filter((p) => p.sets);
    return superset ? pairUp(items) : items;
  };
  let dropped = null;
  const fits = (i, k) => {
    const before = sets[i];
    if (k <= before || i === dropped) return true;
    sets[i] = k;
    if (estimateMinutes(draft(), stretch + cardio, profile) <= minutes) return true;
    sets[i] = before;
    return false;
  };

  // Zone prioritaire : 3 séries d'abord, la 4e après les deux premiers exercices.
  const first = slots.map((s, i) => i).filter((i) => focus.includes(group(slots[i])));
  if (maxSets > 2 && first.length && !first.includes(4)) fits(first[0], 3); // avant le 5e exercice
  if (n > 4) fits(4, 2);
  for (const k of maxSets > 2 ? [2, 3] : [2]) for (const i of first) fits(i, k);
  // Aucune place pour la zone prioritaire : on retire un grand exercice en double pour un autre muscle.
  if (maxSets > 2 && first.length && !first.some((i) => sets[i] > 2)) {
    const extra = [3, 2, 1].find((i) => !first.includes(i) && slots.slice(0, 4).some((s, j) => j !== i && group(s) === group(slots[i])));
    if (extra !== undefined) {
      sets[extra] = 0;
      dropped = extra;
      for (const i of first) fits(i, 3);
    }
  }
  // Puis une 3e série pour les premiers, et un exercice et une série à la fois.
  const steps = [[0, 3], [1, 3], [2, 3], [3, 3]];
  for (let i = 5; i < n; i++) steps.push([i, 2], [i - 1, 3]);
  steps.push([n - 1, 3], ...slots.map((_, i) => [i, 4]));
  if (maxSets > 2) steps.splice(2, 0, ...first.map((i) => [i, 4]));
  for (const [i, k] of steps) if ((k <= maxSets || (maxSets > 2 && first.includes(i))) && !fits(i, k)) break;
  return { light, recovery, items: draft() };
}

// Séries légères avant les grands exercices. Deux pour le premier de la séance, une pour les suivants.
export function warmupSets(e, weight, first) {
  if (e.mode !== 'charge' || !e.compound) return [];
  const list = (first ? [[0.5, 8], [0.75, 4]] : [[0.6, 6]])
    .map(([k, r]) => ({ w: round(Math.max(e.floor, Math.floor((weight * k) / e.step) * e.step)), r }));
  return list.filter((s, i) => s.w < weight && (i === 0 || s.w > list[i - 1].w));
}

// Charge corrigée pendant la séance. feel = réponse donnée, sinon déduite des répétitions. null si rien à changer.
export function correct(e, { w, r }, feel) {
  if (e.mode !== 'charge') return null;
  const max = oneRepMax({ w, r }) / (1 + (e.min + 3) / 30);
  const snap = (x) => Math.floor(x / e.step + 1e-9) * e.step;
  if (feel === 'facile' || (!feel && r >= e.max + 3)) return round(Math.max(w + e.step, snap(Math.min(max, w * 1.2))));
  if (feel === 'dur' || (!feel && r <= e.min - 3)) {
    const next = round(Math.max(e.floor, Math.min(lower(w, e), snap(Math.max(max, w * 0.7)))));
    return next < w ? next : null;
  }
  return null;
}

export const toEntry = ({ ex, slot, from, pair, advice, sets }) => ({
  ex, slot, from, pair, advice, sets: Array.from({ length: sets }, () => ({ w: advice.weight, r: advice.reps, done: false })),
});
export const makeEntry = (sessions, ex, sets, profile, now = new Date()) =>
  toEntry({ ex, sets, advice: suggest(sessions, ex, profile, now) });

// Remplaçants du même muscle : d'abord l'équivalent en poids libres, puis libres, poids du corps, machines.
export function alternatives(id, taken = [], pains = []) {
  const rank = (e) => (e.id === FREE[id] ? 0 : { libre: 1, corps: 2, machine: 3 }[gearOf(e)]);
  return EXERCISES.filter((e) => e.group === exercise(id).group && e.id !== id && !taken.includes(e.id) && !avoided(e.id, pains)).sort((a, b) => rank(a) - rank(b));
}

// ---------- Mobilité et étirements ----------
export function mobilityFor(zone, pains = []) {
  return MOBILITY.filter((m) => !avoided(m.id, pains) && (zone === 'tout' || m.zone === 'tout' || m.zone === zone)).slice(0, 5).map((m) => m.id);
}
const stretchTime = (s) => (s.sides ? 1.25 : 0.75); // 30 s par côté et le changement de position
export const stretchMinutes = (list) =>
  Math.round(list.reduce((t, x) => t + x.times * stretchTime(STRETCHES.find((s) => s.id === x.id)), 0));

// Séance de yoga : les postures prioritaires qui tiennent dans la durée, puis on allonge chacune pour tomber juste.
export const yogaPose = (id) => YOGA.find((y) => y.id === id);
export function yogaFor(minutes, pains = []) {
  const n = (y) => (y.sides ? 2 : 1), picked = [];
  let left = minutes * 6;
  for (const y of YOGA.filter((x) => !avoided(x.id, pains)).sort((a, b) => a.rang - b.rang)) {
    if (y.base * n(y) <= left) { picked.push({ y, units: y.base }); left -= y.base * n(y); }
  }
  for (let grew = true; left > 0 && grew;) {
    grew = false;
    for (const x of picked) if (x.units < x.y.max && n(x.y) <= left) { x.units++; left -= n(x.y); grew = true; }
  }
  return picked.sort((a, b) => YOGA.indexOf(a.y) - YOGA.indexOf(b.y))
    .flatMap(({ y, units }) => (y.sides ? [1, 2] : [0]).map((side) => ({ id: y.id, side, seconds: units * 10 })));
}
// Respiration guidée : 4 s pour inspirer, 6 s pour expirer. size va de 0 (vide) à 1 (plein).
export function breath(t) {
  const s = t % 10;
  return s < 4 ? { in: true, size: s / 4 } : { in: false, size: 1 - (s - 4) / 6 };
}

// Couvre d'abord chaque muscle travaillé, puis complète. S'il reste du temps, on refait un tour.
export function stretchesFor(groups, minutes, pains = []) {
  const left = new Set(groups), pool = STRETCHES.filter((s) => s.groups.some((g) => left.has(g)) && !avoided(s.id, pains));
  const order = [];
  while (pool.length) {
    const gain = (s) => s.groups.filter((g) => left.has(g)).length;
    const best = pool.reduce((a, b) => (gain(b) > gain(a) ? b : a));
    best.groups.forEach((g) => left.delete(g));
    order.push(...pool.splice(pool.indexOf(best), 1));
  }
  const out = [];
  let time = 0;
  for (const times of [1, 2]) {
    for (const s of order) {
      if (time + stretchTime(s) > minutes) continue;
      const found = out.find((x) => x.id === s.id);
      if (times === 1) out.push({ id: s.id, times }); else if (found) found.times = 2; else continue;
      time += stretchTime(s);
    }
  }
  return out;
}
export const ALL_GROUPS = [...new Set(STRETCHES.flatMap((s) => s.groups))];

// Formule d'Epley.
export const oneRepMax = ({ w, r }) => (r === 1 ? w : w * (1 + r / 30));

export const progression = (sessions, ex) =>
  historyOf(sessions, ex).map((h) => ({
    date: h.start,
    charge: Math.max(...h.sets.map((s) => s.w)),
    force: Math.round(Math.max(...h.sets.map(oneRepMax)) * 10) / 10,
    reps: Math.max(...h.sets.map((s) => s.r)),
    sets: h.sets,
  }));

export function weeklyCounts(sessions, now, weeks) {
  const first = addDays(weekStart(now), -7 * (weeks - 1));
  const counts = Array.from({ length: weeks }, (_, i) => ({ week: addDays(first, 7 * i), n: 0 }));
  for (const s of sessions) {
    const i = Math.floor(daysBetween(first, s.start) / 7);
    if (i >= 0 && i < weeks) counts[i].n++;
  }
  return counts;
}

// Semaines d'affilée avec au moins une séance. La semaine en cours ne casse pas la série.
export function weekStreak(sessions, now) {
  const weeks = new Set(sessions.map((s) => dayKey(weekStart(s.start))));
  let w = weekStart(now);
  if (!weeks.has(dayKey(w))) w = addDays(w, -7);
  let n = 0;
  while (weeks.has(dayKey(w))) { n++; w = addDays(w, -7); }
  return n;
}

// Moyenne des pesées des 7 derniers jours, pour chaque pesée.
export function smoothWeights(weights) {
  const all = Object.entries(weights).sort(([a], [b]) => a.localeCompare(b))
    .map(([key, kg]) => ({ key, date: fromKey(key), kg }));
  return all.map((p) => {
    const near = all.filter((q) => { const d = daysBetween(q.date, p.date); return d >= 0 && d < 7; });
    return { ...p, avg: Math.round((near.reduce((t, q) => t + q.kg, 0) / near.length) * 10) / 10 };
  });
}

const FEELS = ['facile', 'bien', 'dur'];
// Évolution du poids sur les 2 à 4 dernières semaines, en % du poids par semaine. null si trop peu de pesées.
export function weightTrend(weights) {
  const pts = smoothWeights(weights), last = pts.at(-1);
  const from = pts.find((p) => { const d = last ? daysBetween(p.date, last.date) : 0; return d >= 14 && d <= 28; });
  if (!from) return null;
  return ((last.avg - from.avg) / from.avg) * 100 / (daysBetween(from.date, last.date) / 7);
}

export function weightAdvice(weights, goal, target = null) {
  const last = smoothWeights(weights).at(-1);
  if (target && last && (goal === 'perte' ? last.avg <= target : last.avg >= target)) return null; // cible atteinte
  const t = weightTrend(weights);
  if (t === null) return goal === 'muscle' || goal === 'perte' ? 'soon' : null;
  if (goal === 'perte') return t < -1 ? 'loss-fast' : t < -0.1 ? 'loss-ok' : 'loss-flat';
  if (goal === 'muscle') return t > 0.5 ? 'gain-fast' : t > 0.05 ? 'gain-ok' : 'gain-flat';
  return null;
}

// Poids cible : du bon côté, et par étapes de 10 % au plus.
export function targetError(kg, target, goal) {
  if (!(target >= 20 && target <= 400)) return 'Indique un poids entre 20 et 400 kg.';
  if (goal === 'perte' && target >= kg) return 'Pour une perte, la cible doit être sous ton poids actuel.';
  if (goal === 'muscle' && target <= kg) return 'Pour une prise, la cible doit être au-dessus de ton poids actuel.';
  if (Math.abs(target - kg) > kg * 0.1 + 1e-9) return `Avance par étapes : au plus 10 % à la fois, soit ${Math.floor(kg * 0.1)} kg.`;
  return null;
}

// Muscles principaux d'une séance, dans l'ordre : séries faites, prévues, et niveau de couleur (1 à venir, 2 commencé, 3 terminé).
export const MUSCLE_GROUPS = [...new Set(EXERCISES.map((e) => e.group))];
export function sessionMuscles(entries) {
  const map = new Map();
  for (const e of entries) {
    const g = exercise(e.ex).group, x = map.get(g) || { group: g, done: 0, total: 0 };
    x.done += e.sets.filter((s) => s.done).length; x.total += e.sets.length;
    map.set(g, x);
  }
  return [...map.values()].map((x) => ({ ...x, level: !x.done ? 1 : x.done < x.total ? 2 : 3 }));
}

// Couleurs d'accent : claires, pour rester lisibles sur fond sombre et porter du texte foncé.
export const ACCENTS = {
  jaune: ['Jaune', '#FFCF1F'], orange: ['Orange', '#FF9A3D'], corail: ['Corail', '#FF8178'], rose: ['Rose', '#FF8AC0'],
  violet: ['Violet', '#B79CFF'], bleu: ['Bleu', '#6CB4FF'], turquoise: ['Turquoise', '#3FD9C8'], vert: ['Vert', '#6FDD7A'],
};
// Mélange de deux couleurs, calculé ici car les anciens iPhone ne savent pas le faire en CSS.
export const mix = (a, b, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * k + parseInt(b.slice(i, i + 2), 16) * (1 - k)).toString(16).padStart(2, '0')).join('');

export const STYLES = ['classique', 'verre', 'riviera'];
export const NOTE_MAX = 200, NAME_MAX = 20;
export const cleanName = (t) => (typeof t === 'string' ? t.replace(/\s+/g, ' ').trim().slice(0, NAME_MAX).trim() : '');
export const emptyState = () => ({
  version: 1, profile: null, sessions: [], weights: {}, stretches: [],
  minutes: 60, place: 'salle', cardio: true, cardioMinutes: null, kcal: true, mobility: true, stretch: true, superset: false, gear: 'mixte', swaps: {}, notes: {}, accent: 'jaune', name: '', style: 'classique', sound: 'vagues',
  active: null, exportedAt: null,
});

// Le poids du profil suit la dernière pesée.
export function profileOf(state) {
  const last = Object.keys(state.weights).sort().at(-1);
  return { goal: 'muscle', ...state.profile, kg: last ? state.weights[last] : state.profile.kg, ...cycleOf(state.sessions) };
}

const validProfile = (p) => p && typeof p.kg === 'number' && p.kg >= 20 && p.kg <= 400
  && Number.isInteger(p.level) && Boolean(LEVELS[p.level]) && Object.hasOwn(SPLITS, p.days)
  && (p.goal === undefined || Object.hasOwn(GOALS, p.goal))
  && (p.split == null || p.split === 'ppl')
  && (p.focus == null || Object.hasOwn(FOCUS, p.focus))
  && (p.pains === undefined || (Array.isArray(p.pains) && p.pains.every((x) => Object.hasOwn(PAINS, x))))
  && (p.target == null || (typeof p.target === 'number' && p.target >= 20 && p.target <= 400));

// Valide une sauvegarde : renvoie un état propre, ou lève une erreur sans rien modifier.
export function readBackup(data) {
  const bad = () => { throw new Error('Ce fichier n’est pas une sauvegarde valide de l’appli.'); };
  const date = (s) => typeof s === 'string' && !Number.isNaN(Date.parse(s));
  if (!data || data.version !== 1 || !Array.isArray(data.sessions) || !data.weights || typeof data.weights !== 'object') bad();
  const sessions = data.sessions.map((s, i) => {
    if (!s || !date(s.start) || !date(s.end) || !Object.hasOwn(WORKOUTS, s.workout) || !Array.isArray(s.entries) || !s.entries.length) bad();
    const entries = s.entries.map((e) => {
      const known = e && exercise(e.ex);
      if (!known || !Array.isArray(e.sets) || !e.sets.length) bad();
      return {
        ex: e.ex,
        sets: e.sets.map((x) => {
          const w = known.mode === 'charge' ? x?.w > 0 && x.w <= 1000 : x?.w === 0;
          if (!x || !w || typeof x.w !== 'number' || !Number.isInteger(x.r) || x.r < 1 || x.r > 600) bad();
          return { w: x.w, r: x.r };
        }),
      };
    });
    const start = new Date(s.start).toISOString();
    return {
      id: `${start}-${i}`, start, end: new Date(s.end).toISOString(), workout: s.workout,
      place: s.place === 'maison' ? 'maison' : 'salle', ...(FEELS.includes(s.feel) && { feel: s.feel }),
      ...(Object.hasOwn(SPLITS, s.days) && { days: Number(s.days) }), ...(PHASES[s.phase] && { phase: Number(s.phase) }),
      ...(Object.hasOwn(GOALS, s.goal) && { goal: s.goal }), entries,
      ...(Array.isArray(s.cardio) && { cardio: s.cardio.filter((c) => validCardio(c?.minutes) && CARDIO.some((x) => x.id === c.id)).slice(0, 1).map(({ id, minutes }) => ({ id, minutes })) }),
      ...(s.soft > 0 && s.soft <= 120 && typeof s.soft === 'number' && { soft: s.soft }),
    };
  });
  const weights = {};
  for (const [k, kg] of Object.entries(data.weights)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || dayKey(fromKey(k)) !== k || typeof kg !== 'number' || !(kg >= 20 && kg <= 400)) bad();
    weights[k] = kg;
  }
  const stretches = (Array.isArray(data.stretches) ? data.stretches : []).map((s) => {
    if (!s || !date(s.start) || !(s.minutes > 0 && s.minutes <= 120) || typeof s.minutes !== 'number') bad();
    return { start: new Date(s.start).toISOString(), minutes: s.minutes, ...(s.kind === 'yoga' && { kind: 'yoga' }) };
  });
  if (data.profile && !validProfile(data.profile)) bad();
  const p = data.profile;
  return {
    ...emptyState(), sessions, weights, stretches,
    profile: p ? { kg: p.kg, level: p.level, days: Number(p.days), goal: p.goal ?? 'muscle', target: p.target ?? null, focus: p.focus ?? null, split: p.split ?? null, pains: p.pains ?? [] } : null,
    minutes: DURATIONS.includes(data.minutes) ? data.minutes : 60,
    name: cleanName(data.name),
    sound: ['vagues', 'pluie', 'nappe', 'cloche', 'coupe'].includes(data.sound) ? data.sound : 'vagues',
    style: STYLES.includes(data.style) ? data.style : 'classique',
    accent: Object.hasOwn(ACCENTS, data.accent) ? data.accent : 'jaune',
    gear: data.gear === 'libre' ? 'libre' : 'mixte',
    swaps: Object.fromEntries(Object.entries(data.swaps || {}).filter(([a, b]) => exercise(a) && (exercise(b)?.mode === 'charge' || exercise(b)?.station))),
    notes: Object.fromEntries(Object.entries(data.notes || {}).filter(([id, t]) => exercise(id) && typeof t === 'string' && t.trim()).map(([id, t]) => [id, t.slice(0, NOTE_MAX)])),
    cardioMinutes: validCardio(data.cardioMinutes) ? data.cardioMinutes : null, kcal: data.kcal !== false,
    cardio: data.cardio !== false, mobility: data.mobility !== false, stretch: data.stretch !== false, superset: data.superset === true,
  };
}
