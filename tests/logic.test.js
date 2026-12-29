import test from 'node:test';
import assert from 'node:assert/strict';
import { EXERCISES, WORKOUTS, DURATIONS } from '../program.js';
import * as L from '../logic.js';

const at = (y, m, d) => new Date(y, m - 1, d, 18).toISOString();
const sess = (start, workout, ex, ...sets) =>
  ({ id: start, start, end: start, workout, entries: [{ ex, sets: sets.map(([w, r]) => ({ w, r })) }] });
const now = new Date(2026, 5, 12, 18);
const advise = (...sets) => L.suggest([sess(at(2026, 6, 10), 'A', 'presse', ...sets)], 'presse', now);

test('programme : exercices connus et durées tenues', () => {
  assert.equal(new Set(EXERCISES.map((e) => e.id)).size, EXERCISES.length);
  for (const [k, list] of Object.entries(WORKOUTS)) {
    assert.ok(list.every(L.exercise));
    assert.equal(new Set(list).size, list.length);
    for (const m of Object.keys(DURATIONS)) {
      const est = L.estimateMinutes(L.planFor(k, m));
      assert.ok(est <= Number(m) + 2 && est >= m - 8, `${k} ${m} -> ${est}`);
    }
  }
});

test('rotation A, B, C', () => {
  assert.equal(L.nextWorkout([]), 'A');
  assert.equal(L.nextWorkout([sess(at(2026, 6, 10), 'C', 'presse', [40, 8]), sess(at(2026, 6, 8), 'B', 'presse', [40, 8])]), 'A');
});

test('suggestion de charge', () => {
  assert.deepEqual(L.suggest([], 'presse', now), { kind: 'first', weight: 40, reps: 8 });
  assert.deepEqual(advise([40, 12], [40, 12], [40, 12]), { kind: 'up', weight: 45, reps: 8 });
  assert.deepEqual(advise([40, 12], [40, 10], [40, 9]), { kind: 'same', weight: 40, reps: 10 });
  assert.deepEqual(advise([60, 7], [60, 6], [60, 5]), { kind: 'down', weight: 50, reps: 8 });
  assert.equal(advise([40, 12]).kind, 'same'); // une seule série ne suffit pas
  assert.equal(advise([40, 15], [45, 12], [45, 12]).kind, 'same');
  assert.equal(advise([5, 5], [5, 5]).weight, 5); // jamais zéro
});

test('reprise après une longue pause : charge réduite', () => {
  const s = [sess(at(2026, 5, 1), 'A', 'presse', [60, 12], [60, 12])];
  assert.deepEqual(L.suggest(s, 'presse', now), { kind: 'back', weight: 50, reps: 8 });
});

test('semaines et régularité', () => {
  const s = [at(2026, 6, 1), at(2026, 6, 3), at(2026, 5, 31)].map((d) => sess(d, 'A', 'presse', [40, 8]));
  assert.equal(L.dayKey(L.weekStart(new Date(2026, 5, 7))), '2026-06-01'); // dimanche -> lundi
  assert.deepEqual(L.weeklyCounts(s, now, 3).map((w) => w.n), [1, 2, 0]);
  assert.equal(L.weekStreak(s, now), 2);
  assert.equal(L.weekStreak(s, new Date(2026, 5, 20)), 0);
});

test('nombres avec virgule', () => {
  assert.equal(L.parseNumber(' 72,5 '), 72.5);
  for (const bad of ['', '-3', 'abc', '1,2,3']) assert.ok(Number.isNaN(L.parseNumber(bad)));
});

test('moyenne du poids sur 7 jours', () => {
  const p = L.smoothWeights({ '2026-06-08': 71, '2026-06-01': 80, '2026-06-02': 70 });
  assert.deepEqual(p.map((x) => x.avg), [80, 75, 70.5]);
});

test('sauvegarde : aller-retour et rejet', () => {
  const st = { ...L.emptyState(), sessions: [sess(at(2026, 6, 1), 'A', 'presse', [40, 8])], weights: { '2026-06-01': 70.5 } };
  const back = L.readBackup(JSON.parse(JSON.stringify(st)));
  assert.deepEqual(back.sessions[0].entries, st.sessions[0].entries);
  assert.deepEqual(back.weights, st.weights);
  const broken = (f) => { const c = structuredClone(st); f(c); return () => L.readBackup(c); };
  assert.throws(() => L.readBackup(null));
  assert.throws(broken((c) => { c.sessions[0].entries[0].ex = '<img>'; }));
  assert.throws(broken((c) => { c.sessions[0].entries[0].sets[0].w = '40'; }));
  assert.throws(broken((c) => { c.weights['2026-02-31'] = 70; }));
});
