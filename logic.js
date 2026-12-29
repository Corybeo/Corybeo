// Calculs purs, sans accès à la page : testés dans tests/logic.test.js.
import { EXERCISES, WORKOUTS, SPLITS, LEVELS, BARBELL, CHAINS, FREE, VARIATIONS, PHASES, PHASE_WEEKS, GOALS, DURATIONS, STRETCH_MINUTES, MOBILITY, STRETCHES } from './program.js';

const byId = new Map(EXERCISES.map((e) => [e.id, e]));
export const exercise = (id) => byId.get(id);
export const gearOf = (e) => (e.home ? 'corps' : FREE[e.id] ? 'machine' : 'libre');

// Le même exercice avec la fourchette de répétitions de la phase. À la maison, c'est la variante qui évolue.
export function inPhase(id, phase = 1, goal = 'muscle') {
  const e = exercise(id);
  if (e.home) return e;
  const [min, max] = GOALS[goal].reps[phase][e.compound ? 0 : 1];
  return { ...e, min, max };
}

// Avancement mesuré en séances faites, pas en dates : une semaine manquée ne fait pas sauter de phase.
export function cycleOf(sessions) {
  const weeks = Math.floor(sessions.reduce((t, s) => t + 1 / (s.days || 3), 0) + 1e-6);
  const inCycle = weeks % (PHASE_WEEKS * PHASES.length);
  return { cycle: Math.floor(weeks / (PHASE_WEEKS * PHASES.length)) + 1, phase: Math.floor(inCycle / PHASE_WEEKS), week: (inCycle % PHASE_WEEKS) + 1 };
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

// Séance suivante dans la rotation. Une séance maison compte comme une séance en salle.
export function nextWorkout(sessions, days = 3) {
  const { keys } = SPLITS[days];
  const last = lastSession(sessions);
  return last ? keys[(keys.indexOf(last.workout) + 1) % keys.length] : keys[0];
}

// Séances faites cette semaine, puis celles qui restent.
export function weekPlan(sessions, days, now) {
  const start = dayKey(weekStart(now));
  const done = chrono(sessions).filter((s) => dayKey(weekStart(s.start)) === start).map((s) => s.workout);
  const { keys } = SPLITS[days];
  const from = keys.indexOf(nextWorkout(sessions, days));
  const left = Array.from({ length: Math.max(0, days - done.length) }, (_, i) => keys[(from + i) % keys.length]);
  return { done, left };
}

// Même zone travaillée hier ou aujourd'hui ?
export function needsRest(sessions, workout, now) {
  const last = lastSession(sessions);
  if (!last || daysBetween(last.start, now) > 1) return false;
  const a = WORKOUTS[last.workout].zone, b = WORKOUTS[workout].zone;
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

const atMax = (h, e) => h.sets.length >= 2 && h.sets.every((s) => s.r >= e.max);
const tooHard = (h, e) => h.sets.length >= 2 && h.sets.filter((s) => s.r < e.min).length > h.sets.length / 2;

// Double progression : on gagne des répétitions, puis on augmente la charge. Le ressenti module la vitesse.
export function suggest(sessions, ex, profile, now = new Date()) {
  const e = inPhase(ex, profile.phase, profile.goal);
  const past = historyOf(sessions, ex);
  const last = past.at(-1);
  const loaded = e.mode === 'charge';
  if (!last) return { kind: 'first', weight: loaded ? startWeight(e, profile) : 0, reps: e.min };

  const top = Math.max(...last.sets.map((s) => s.w));
  const heavy = (h) => ({ ...h, sets: h.sets.filter((s) => s.w === top) });
  const work = heavy(last);
  const uniform = work.sets.length === last.sets.length;
  const least = Math.min(...work.sets.map((s) => s.r));
  const gain = e.mode === 'temps' ? 5 : 1;
  const same = (reps) => ({ kind: 'same', weight: top, reps });

  if (daysBetween(last.start, now) > 21) return { kind: 'back', weight: loaded ? lower(top, e) : 0, reps: e.min };
  if (!loaded) {
    // Dernière variante maîtrisée : les répétitions continuent de monter.
    const step = last.feel === 'dur' ? 0 : last.feel === 'facile' ? 3 * gain : gain;
    return { kind: 'same', weight: 0, reps: Math.max(e.min, least >= e.max ? least + step : Math.min(e.max, least + step)) };
  }
  // Changement de phase ou d'objectif : la charge s'ajuste à la nouvelle fourchette de répétitions.
  if (last.phase !== undefined && (last.phase !== (profile.phase ?? 1) || (last.goal ?? 'muscle') !== (profile.goal ?? 'muscle')) && last.feel !== 'dur') {
    const max = Math.max(...work.sets.map(oneRepMax));
    const target = Math.floor(max / (1 + (e.min + 3) / 30) / e.step) * e.step; // 3 répétitions de marge
    const weight = round(Math.max(e.floor, Math.min(target, Math.max(top + e.step, top * 1.1))));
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
  return same(Math.max(e.min, Math.min(e.max, least + (last.feel === 'dur' ? 0 : 1))));
}

// Variante à faire à la maison, d'après la dernière fois où une variante de la suite a été faite.
export function suggestHome(sessions, chain, profile, now = new Date()) {
  const list = CHAINS[chain];
  const last = chrono(sessions).flatMap((s) => s.entries.filter((e) => list.includes(e.ex)).map((e) => e.ex)).at(-1);
  if (!last) {
    const ex = list[Math.min(profile.level, list.length - 1)];
    return { ex, advice: suggest(sessions, ex, profile, now) };
  }
  const past = historyOf(sessions, last), h = past.at(-1), e = exercise(last), i = list.indexOf(last);
  const recent = daysBetween(h.start, now) <= 21;
  if (recent && atMax(h, e) && i < list.length - 1) {
    if (h.feel === 'dur' && !(past.at(-2) && atMax(past.at(-2), e))) return { ex: last, advice: { kind: 'hold', weight: 0, reps: e.max } };
    return { ex: list[i + 1], advice: { kind: 'harder', weight: 0, reps: exercise(list[i + 1]).min } };
  }
  if (recent && tooHard(h, e) && i > 0) return { ex: list[i - 1], advice: { kind: 'easier', weight: 0, reps: exercise(list[i - 1]).min } };
  return { ex: last, advice: suggest(sessions, last, profile, now) };
}

// ---------- Construction d'une séance ----------
const setup = (e) => (e.home ? 0.5 : 1.5); // installation, en minutes
const perSet = (e, { phase = 1, goal = 'muscle' } = {}) => {
  const [big, small, home] = PHASES[phase].time;
  return e.home ? home : e.compound ? big + (GOALS[goal].extraRest || 0) : small;
};
export const WARMUP = 5;
// extra = minutes d'étirements et de cardio.
export const estimateMinutes = (plan, extra = 0, profile = undefined) =>
  Math.round(plan.reduce((t, p) => t + setup(exercise(p.ex)) + p.sets * perSet(exercise(p.ex), profile), WARMUP + extra));

export const stretchMinutesFor = (minutes, goal = 'muscle') => STRETCH_MINUTES[minutes] * (GOALS[goal].stretch || 1);
export const cardioMinutesFor = (minutes, goal = 'muscle') => (minutes < 60 ? GOALS[goal].cardio / 2 : GOALS[goal].cardio);

// Choisit l'exercice de chaque emplacement : niveau, variation du cycle, poids libres, puis choix personnels.
export function resolveSlots(workout, { level, cycle = 1 }, gear = 'mixte', swaps = {}) {
  const used = new Set();
  return WORKOUTS[workout].salle.map((slot) => {
    let id = (level > 0 && BARBELL[slot]) || slot;
    if (cycle % 2 === 0) id = VARIATIONS[id] || id;
    if (gear === 'libre') id = FREE[id] || id;
    if (swaps[slot]) id = swaps[slot];
    if (used.has(id)) {
      const ok = (e) => !e.home && !used.has(e.id) && (gear !== 'libre' || gearOf(e) === 'libre');
      const near = EXERCISES.find((e) => ok(e) && e.group === exercise(id).group);
      id = near ? near.id : null;
    }
    if (id) used.add(id);
    return { slot, ex: id };
  }).filter((s) => s.ex);
}

export function buildPlan({ workout, place, minutes, stretch, cardio = 0, profile, sessions, gear, swaps, now = new Date() }) {
  const home = place === 'maison';
  const slots = home
    ? WORKOUTS[workout].maison.map((c) => suggestHome(sessions, c, profile, now))
    : resolveSlots(workout, profile, gear, swaps).map((s) => ({ ...s, advice: suggest(sessions, s.ex, profile, now) }));
  const light = needsLight(sessions);
  const maxSets = light ? 2 : home || profile.level > 0 || PHASES[profile.phase ?? 1].extraSet ? 4 : 3;
  const n = slots.length, sets = slots.map((_, i) => (i < 4 ? 2 : 0));
  const total = () => estimateMinutes(slots.map((s, i) => ({ ex: s.ex, sets: sets[i] })).filter((p) => p.sets), stretch + cardio, profile);

  // Ordre d'ajout : un 5e exercice, une 3e série pour les premiers, puis un exercice et une série à la fois.
  const steps = [[4, 2], [0, 3], [1, 3], [2, 3], [3, 3]];
  for (let i = 5; i < n; i++) steps.push([i, 2], [i - 1, 3]);
  steps.push([n - 1, 3], ...slots.map((_, i) => [i, 4]));
  for (const [i, k] of steps) {
    if (k > maxSets) continue;
    const before = sets[i];
    sets[i] = k;
    if (total() > minutes) { sets[i] = before; break; }
  }
  return { light, items: slots.map((s, i) => ({ ...s, sets: sets[i] })).filter((p) => p.sets) };
}

export const toEntry = ({ ex, slot, advice, sets }) => ({
  ex, slot, advice, sets: Array.from({ length: sets }, () => ({ w: advice.weight, r: advice.reps, done: false })),
});
export const makeEntry = (sessions, ex, sets, profile, now = new Date()) =>
  toEntry({ ex, sets, advice: suggest(sessions, ex, profile, now) });

// Remplaçants du même muscle : d'abord l'équivalent en poids libres, puis libres, poids du corps, machines.
export function alternatives(id, taken = []) {
  const rank = (e) => (e.id === FREE[id] ? 0 : { libre: 1, corps: 2, machine: 3 }[gearOf(e)]);
  return EXERCISES.filter((e) => e.group === exercise(id).group && e.id !== id && !taken.includes(e.id)).sort((a, b) => rank(a) - rank(b));
}

// ---------- Mobilité et étirements ----------
export function mobilityFor(zone) {
  return MOBILITY.filter((m) => zone === 'tout' || m.zone === 'tout' || m.zone === zone).slice(0, 5).map((m) => m.id);
}
const stretchTime = (s) => (s.sides ? 1.25 : 0.75); // 30 s par côté et le changement de position
export const stretchMinutes = (list) =>
  Math.round(list.reduce((t, x) => t + x.times * stretchTime(STRETCHES.find((s) => s.id === x.id)), 0));

// Couvre d'abord chaque muscle travaillé, puis complète. S'il reste du temps, on refait un tour.
export function stretchesFor(groups, minutes) {
  const left = new Set(groups), pool = STRETCHES.filter((s) => s.groups.some((g) => left.has(g)));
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

export const emptyState = () => ({
  version: 1, profile: null, sessions: [], weights: {}, stretches: [],
  minutes: 60, place: 'salle', mobility: true, stretch: true, gear: 'mixte', swaps: {},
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
    };
  });
  const weights = {};
  for (const [k, kg] of Object.entries(data.weights)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || dayKey(fromKey(k)) !== k || typeof kg !== 'number' || !(kg >= 20 && kg <= 400)) bad();
    weights[k] = kg;
  }
  const stretches = (Array.isArray(data.stretches) ? data.stretches : []).map((s) => {
    if (!s || !date(s.start) || !(s.minutes > 0 && s.minutes <= 120) || typeof s.minutes !== 'number') bad();
    return { start: new Date(s.start).toISOString(), minutes: s.minutes };
  });
  if (data.profile && !validProfile(data.profile)) bad();
  const p = data.profile;
  return {
    ...emptyState(), sessions, weights, stretches,
    profile: p ? { kg: p.kg, level: p.level, days: Number(p.days), goal: p.goal ?? 'muscle', target: p.target ?? null } : null,
    minutes: DURATIONS.includes(data.minutes) ? data.minutes : 60,
    gear: data.gear === 'libre' ? 'libre' : 'mixte',
    swaps: Object.fromEntries(Object.entries(data.swaps || {}).filter(([a, b]) => exercise(a) && exercise(b)?.mode === 'charge')),
    mobility: data.mobility !== false, stretch: data.stretch !== false,
  };
}
