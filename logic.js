// Calculs purs, sans accès à la page : testés dans tests/logic.test.js.
import { EXERCISES, WORKOUTS, DURATIONS } from './program.js';

const byId = new Map(EXERCISES.map((e) => [e.id, e]));
export const exercise = (id) => byId.get(id);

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

export function nextWorkout(sessions) {
  const keys = Object.keys(WORKOUTS);
  const last = lastSession(sessions);
  return last ? keys[(keys.indexOf(last.workout) + 1) % keys.length] : keys[0];
}

// 5 min d'échauffement, 1,5 min d'installation par exercice, puis effort + repos par série.
export function estimateMinutes(plan) {
  return Math.round(plan.reduce((t, p) => t + 1.5 + p.sets * (exercise(p.ex).min <= 8 ? 2.5 : 2), 5));
}

export const planFor = (workout, minutes) =>
  DURATIONS[minutes].map((sets, i) => ({ ex: WORKOUTS[workout][i], sets }));

export function historyOf(sessions, ex) {
  return chrono(sessions).flatMap((s) => {
    const sets = s.entries.filter((e) => e.ex === ex).flatMap((e) => e.sets);
    return sets.length ? [{ start: s.start, sets }] : [];
  });
}

const round = (w) => Math.round(w * 100) / 100;
function lower(w, step) {
  const target = Math.floor((w * 0.9) / step) * step;
  return round(Math.max(Math.min(step, w), target));
}

// Double progression : on gagne des répétitions, puis on augmente la charge.
export function suggest(sessions, ex, now = new Date()) {
  const e = exercise(ex);
  const last = historyOf(sessions, ex).at(-1);
  if (!last) return { kind: 'first', weight: e.start, reps: e.min };

  const top = Math.max(...last.sets.map((s) => s.w));
  const reps = last.sets.filter((s) => s.w === top).map((s) => s.r);

  if (daysBetween(last.start, now) > 21) return { kind: 'back', weight: lower(top, e.step), reps: e.min };
  if (reps.length >= 2 && reps.length === last.sets.length && reps.every((r) => r >= e.max)) {
    return { kind: 'up', weight: round(top + e.step), reps: e.min };
  }
  if (reps.length >= 2 && reps.filter((r) => r < e.min).length > reps.length / 2) {
    return { kind: 'down', weight: lower(top, e.step), reps: e.min };
  }
  return { kind: 'same', weight: top, reps: Math.max(e.min, Math.min(e.max, Math.min(...reps) + 1)) };
}

export function makeEntry(sessions, ex, sets, now = new Date()) {
  const advice = suggest(sessions, ex, now);
  return {
    ex,
    advice,
    sets: Array.from({ length: sets }, () => ({ w: advice.weight, r: advice.reps, done: false })),
  };
}

// Formule d'Epley.
export const oneRepMax = ({ w, r }) => (r === 1 ? w : w * (1 + r / 30));

export const progression = (sessions, ex) =>
  historyOf(sessions, ex).map((h) => ({
    date: h.start,
    charge: Math.max(...h.sets.map((s) => s.w)),
    force: Math.round(Math.max(...h.sets.map(oneRepMax)) * 10) / 10,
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

export const emptyState = () => ({ version: 1, sessions: [], weights: {}, minutes: 45, active: null, exportedAt: null });

// Valide une sauvegarde : renvoie un état propre, ou lève une erreur sans rien modifier.
export function readBackup(data) {
  const bad = () => { throw new Error('Ce fichier n’est pas une sauvegarde valide de l’appli.'); };
  const date = (s) => typeof s === 'string' && !Number.isNaN(Date.parse(s));
  if (!data || data.version !== 1 || !Array.isArray(data.sessions) || !data.weights || typeof data.weights !== 'object') bad();
  const sessions = data.sessions.map((s, i) => {
    if (!s || !date(s.start) || !date(s.end) || !Object.hasOwn(WORKOUTS, s.workout) || !Array.isArray(s.entries)) bad();
    const entries = s.entries.map((e) => {
      if (!e || !exercise(e.ex) || !Array.isArray(e.sets)) bad();
      return {
        ex: e.ex,
        sets: e.sets.map((x) => {
          if (!x || !(x.w > 0 && x.w <= 1000) || typeof x.w !== 'number' || !Number.isInteger(x.r) || x.r < 1 || x.r > 200) bad();
          return { w: x.w, r: x.r };
        }),
      };
    });
    const start = new Date(s.start).toISOString();
    return { id: `${start}-${i}`, start, end: new Date(s.end).toISOString(), workout: s.workout, entries };
  });
  const weights = {};
  for (const [k, kg] of Object.entries(data.weights)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || dayKey(fromKey(k)) !== k || typeof kg !== 'number' || !(kg >= 20 && kg <= 400)) bad();
    weights[k] = kg;
  }
  return { ...emptyState(), sessions, weights, minutes: Object.hasOwn(DURATIONS, data.minutes) ? data.minutes : 45 };
}
