import test from 'node:test';
import assert from 'node:assert/strict';
import { EXERCISES, WORKOUTS, SPLITS, CHAINS, DURATIONS, STRETCH_MINUTES, STRETCHES, FREE, VARIATIONS, MOBILITY, GOALS } from '../program.js';
import * as L from '../logic.js';
import { figureOf, figure } from '../figures.js';

const at = (y, m, d) => new Date(y, m - 1, d, 18).toISOString();
const sess = (start, workout, ex, ...sets) =>
  ({ id: start, start, end: start, workout, entries: [{ ex, sets: sets.map(([w, r]) => ({ w, r })) }] });
const now = new Date(2026, 5, 12, 18);
const me = { kg: 70, level: 0, days: 3 };
const one = (ex, feel, ...sets) => ({ ...sess(at(2026, 6, 10), 'A', ex, ...sets), feel });
const advise = (...sets) => L.suggest([one('presse', undefined, ...sets)], 'presse', me, now);
const plan = (o) => L.buildPlan({ workout: 'A', place: 'salle', minutes: 60, stretch: 0, profile: me, sessions: [], now, ...o });

test('programme : références valides', () => {
  assert.equal(new Set(EXERCISES.map((e) => e.id)).size, EXERCISES.length);
  for (const c of Object.values(CHAINS)) assert.ok(c.every((id) => L.exercise(id)?.home));
  for (const w of Object.values(WORKOUTS)) {
    assert.ok(w.salle.every((id) => L.exercise(id)?.mode === 'charge') && w.maison.every((c) => CHAINS[c]));
    assert.equal(new Set(w.salle).size, w.salle.length);
  }
  for (const [d, s] of Object.entries(SPLITS)) assert.ok(s.keys.length === Number(d) && s.keys.every((k) => WORKOUTS[k]));
  const groups = new Set(EXERCISES.map((e) => e.group));
  for (const g of groups) assert.ok(L.ALL_GROUPS.includes(g), g);
});

test('poids libres et variations : pas de doublon, muscle conservé', () => {
  for (const [a, b] of Object.entries({ ...FREE })) assert.ok(L.gearOf(L.exercise(b)) === 'libre', `${a} ${b}`);
  for (const [a, b] of Object.entries(VARIATIONS)) assert.ok(L.exercise(a).group === L.exercise(b).group, `${a} ${b}`);
  for (const w of Object.keys(WORKOUTS)) for (const level of [0, 1]) for (const cycle of [1, 2]) for (const gear of ['mixte', 'libre']) {
    const ids = L.resolveSlots(w, { level, cycle }, gear).map((s) => s.ex);
    assert.equal(new Set(ids).size, ids.length);
    assert.ok(ids.length >= 7, `${w} ${gear} ${ids}`);
    const free = (list) => list.filter((id) => L.gearOf(L.exercise(id)) === 'libre').length / list.length;
    assert.ok(free(ids) >= 0.5 && free(ids.slice(0, 4)) >= 0.5, `mélange ${w} ${level} ${cycle} ${ids}`);
    if (gear === 'libre') assert.ok(ids.every((id) => L.gearOf(L.exercise(id)) === 'libre'), ids.join());
  }
  assert.equal(L.resolveSlots('A', me, 'mixte', { goblet: 'fentes' })[0].ex, 'fentes');
});

test('remplacer : même muscle, poids libres en premier', () => {
  const list = L.alternatives('presse');
  assert.equal(list[0].id, 'goblet');
  assert.ok(list.every((e) => e.group === 'Cuisses') && list.some((e) => e.home));
  assert.ok(!L.alternatives('presse', ['goblet']).some((e) => e.id === 'goblet'));
});

test('chaque exercice, mobilité et étirement a son illustration', () => {
  for (const e of [...EXERCISES, ...MOBILITY, ...STRETCHES]) {
    assert.ok(figureOf(e.id), e.id);
    assert.ok(!/NaN|undefined/.test(figure(e.id, e.name)), e.id);
  }
});

test('cycle : 3 phases de 4 semaines, selon les séances faites', () => {
  const n = (k, days) => L.cycleOf(Array.from({ length: k }, () => ({ days })));
  assert.deepEqual(n(0, 3), { cycle: 1, phase: 0, week: 1 });
  assert.deepEqual(n(12, 3), { cycle: 1, phase: 1, week: 1 });
  assert.deepEqual(n(12, 4), { cycle: 1, phase: 0, week: 4 });
  assert.deepEqual(n(36, 3), { cycle: 2, phase: 0, week: 1 });
});

test('changement de phase : charge ajustée', () => {
  const f = (from, to, ...sets) => L.suggest([{ ...one('presse', 'bien', ...sets), phase: from }], 'presse', { ...me, phase: to }, now);
  assert.deepEqual(f(1, 2, [100, 11], [100, 11]), { kind: 'phase', weight: 105, reps: 6 });
  const down = f(2, 0, [100, 7], [100, 7]);
  assert.ok(down.kind === 'phase' && down.weight === 85 && down.reps === 10);
});

test('douze semaines : la charge monte vraiment', () => {
  const sessions = [];
  let first, last;
  for (let i = 0; i < 36; i++) {
    const when = new Date(2026, 0, 5 + Math.floor(i / 3) * 7 + (i % 3) * 2, 18), c = L.cycleOf(sessions);
    const p = { ...me, ...c }, w = L.nextWorkout(sessions, 3);
    const { items } = L.buildPlan({ workout: w, place: 'salle', minutes: 60, stretch: 7, profile: p, sessions, now: when });
    // Réussit la cible, plus une répétition.
    sessions.push({ id: String(i), start: when.toISOString(), end: when.toISOString(), workout: w, days: 3, phase: c.phase, feel: 'bien',
      entries: items.map((x) => ({ ex: x.ex, sets: Array.from({ length: x.sets }, () => ({ w: x.advice.weight, r: x.advice.reps + 1 })) })) });
    const p1 = items.find((x) => x.ex === 'presse');
    if (p1) { first ??= p1.advice.weight; last = p1.advice.weight; }
  }
  assert.ok(last >= first * 1.2 && last <= first * 2, `${first} -> ${last}`);
});

test('durée tenue pour chaque séance, niveau, lieu et option', () => {
  for (const workout of Object.keys(WORKOUTS)) for (const place of ['salle', 'maison']) for (const level of [0, 1, 2]) {
    let before = 0;
    for (const minutes of DURATIONS) for (const stretch of [STRETCH_MINUTES[minutes], 0]) {
      const { items } = plan({ workout, place, minutes, stretch, profile: { ...me, level } });
      const est = L.estimateMinutes(items, stretch, me), sets = items.reduce((t, p) => t + p.sets, 0);
      const id = `${workout} ${place} ${level} ${minutes} ${stretch} -> ${est}`;
      assert.ok(est <= minutes, id);
      assert.ok(items.length >= 4 && sets >= before, id);
      if (place === 'salle' && minutes < 90) assert.ok(est >= minutes - 6, id);
      before = stretch ? before : sets;
    }
  }
});

test('objectifs : durée tenue, et la phase Volume ajoute vraiment des séries', () => {
  for (const goal of Object.keys(GOALS)) for (const days of [2, 3, 4]) for (const minutes of DURATIONS) {
    const count = (phase) => SPLITS[days].keys.reduce((t, workout) => {
      const stretch = L.stretchMinutesFor(minutes, goal), cardio = L.cardioMinutesFor(minutes, goal);
      const profile = { ...me, goal, phase }, { items } = plan({ workout, minutes, stretch, cardio, profile });
      const est = L.estimateMinutes(items, stretch + cardio, profile);
      assert.ok(est <= minutes && items.length >= 4, `${goal} ${workout} ${minutes} ${est}`);
      return t + items.reduce((n, p) => n + p.sets, 0);
    }, 0);
    assert.ok(count(1) > count(0), `${goal} ${days} ${minutes} : ${count(0)} -> ${count(1)}`);
  }
});

test('objectifs : répétitions, changement et conseils de poids', () => {
  assert.equal(L.inPhase('presse', 2, 'force').max, 8);
  const s = [{ ...one('presse', 'bien', [100, 11], [100, 11]), phase: 2, goal: 'muscle' }];
  assert.equal(L.suggest(s, 'presse', { ...me, phase: 2, goal: 'force' }, now).kind, 'phase');
  const w = (a, b) => ({ '2026-06-01': a, '2026-06-22': b });
  assert.equal(L.weightAdvice({ '2026-06-01': 80 }, 'perte'), 'soon');
  assert.equal(L.weightAdvice(w(80, 76), 'perte'), 'loss-fast');
  assert.equal(L.weightAdvice(w(80, 79), 'perte'), 'loss-ok');
  assert.equal(L.weightAdvice(w(80, 80), 'muscle'), 'gain-flat');
  assert.equal(L.weightAdvice(w(80, 81), 'muscle'), 'gain-ok');
  assert.equal(L.weightAdvice(w(80, 81), 'forme'), null);
  assert.equal(L.weightAdvice(w(80, 80), 'perte', 80), null); // cible atteinte : plus de conseil de perte
  assert.equal(L.targetError(80, 74, 'perte'), null);
  for (const [k, g] of [[82, 'perte'], [70, 'perte'], [78, 'muscle'], [NaN, 'muscle']]) assert.ok(L.targetError(80, k, g));
});

test('charges de départ selon poids et niveau', () => {
  const w = (ex, p) => L.suggest([], ex, { ...me, ...p }, now).weight;
  assert.equal(w('presse'), 40);
  assert.ok(w('presse', { kg: 90 }) > w('presse') && w('presse', { level: 2 }) > w('presse', { level: 1 }));
  assert.equal(w('squat', { kg: 45 }), 20); // jamais moins que la barre vide
  assert.equal(w('presse', { kg: 160 }), w('presse', { kg: 100 }));
  for (const e of EXERCISES.filter((x) => !x.home)) assert.ok(w(e.id, { kg: 40 }) > 0, e.id);
});

test('rotation et semaine', () => {
  const s = [sess(at(2026, 6, 10), 'B', 'presse', [40, 8]), sess(at(2026, 6, 8), 'A', 'presse', [40, 8])];
  assert.equal(L.nextWorkout([]), 'A');
  assert.equal(L.nextWorkout(s, 3), 'C');
  assert.equal(L.nextWorkout(s, 2), 'A');
  assert.equal(L.nextWorkout(s, 4), 'H1'); // changement de rythme
  assert.deepEqual(L.weekPlan(s, 3, now), { done: ['A', 'B'], left: ['C'] });
  assert.deepEqual(L.weekPlan([], 4, now).left, ['H1', 'B1', 'H2', 'B2']);
  assert.ok(!L.needsRest(s, 'C', now));
  const y = [sess(at(2026, 6, 11), 'H1', 'curl', [5, 8])];
  assert.ok(!L.needsRest(y, 'B1', now) && L.needsRest(y, 'H2', now) && L.needsRest(y, 'A', now));
});

test('suggestion de charge', () => {
  assert.deepEqual(advise([40, 12], [40, 12], [40, 12]), { kind: 'up', weight: 45, reps: 8 });
  assert.deepEqual(advise([40, 12], [40, 10], [40, 9]), { kind: 'same', weight: 40, reps: 10 });
  assert.deepEqual(advise([60, 7], [60, 6], [60, 5]), { kind: 'down', weight: 50, reps: 8 });
  assert.equal(advise([40, 12]).kind, 'same'); // une seule série ne suffit pas
  assert.equal(advise([40, 15], [45, 12], [45, 12]).kind, 'same');
  assert.deepEqual(advise([5, 5], [5, 5]), { kind: 'same', weight: 5, reps: 8 }); // jamais zéro
});

test('le ressenti module la progression', () => {
  const f = (feel, ...sets) => L.suggest([one('presse', feel, ...sets)], 'presse', me, now);
  assert.deepEqual(f('facile', [80, 12], [80, 12]), { kind: 'up', weight: 90, reps: 8 });
  assert.equal(f('facile', [40, 12], [40, 12]).weight, 45); // jamais plus de 15 % d'un coup
  assert.deepEqual(f('facile', [80, 9], [80, 9]), { kind: 'easy', weight: 85, reps: 8 });
  assert.deepEqual(f('dur', [80, 12], [80, 12]), { kind: 'hold', weight: 80, reps: 12 });
  assert.equal(f('dur', [80, 10], [80, 9]).reps, 9);
  const twice = [{ ...one('presse', 'dur', [80, 12], [80, 12]), start: at(2026, 6, 8) }, one('presse', 'dur', [80, 12], [80, 12])];
  assert.equal(L.suggest(twice, 'presse', me, now).kind, 'up'); // pas de blocage sans fin
  const light = plan({ sessions: twice, minutes: 90 });
  assert.ok(light.light && light.items.every((p) => p.sets === 2));
});

test('maison : variantes plus dures ou plus faciles', () => {
  const h = (ex, feel, ...reps) => L.suggestHome([one(ex, feel, ...reps.map((r) => [0, r]))], 'pompes', me, now);
  assert.equal(L.suggestHome([], 'pompes', me, now).ex, 'm-pompes-g');
  assert.equal(L.suggestHome([], 'fentes', { ...me, level: 2 }, now).ex, 'm-fentes-lentes');
  assert.equal(h('m-pompes', 'bien', 15, 15).ex, 'm-pompes-lentes');
  assert.equal(h('m-pompes', 'dur', 15, 15).advice.kind, 'hold');
  assert.equal(h('m-pompes', 'bien', 4, 3).ex, 'm-pompes-g');
  assert.deepEqual(h('m-pompes', 'bien', 10, 8), { ex: 'm-pompes', advice: { kind: 'same', weight: 0, reps: 9 } });
  assert.deepEqual(h('m-pompes-archer', 'bien', 12, 12), { ex: 'm-pompes-archer', advice: { kind: 'same', weight: 0, reps: 13 } });
});

test('étirements : muscles du jour et temps', () => {
  for (const m of [5, 7, 10, 15, 20]) {
    const list = L.stretchesFor(L.ALL_GROUPS, m);
    assert.ok(L.stretchMinutes(list) <= m && L.stretchMinutes(list) >= m - 2, `${m}`);
  }
  const legs = L.stretchesFor(['Cuisses'], 5).map((x) => STRETCHES.find((s) => s.id === x.id));
  assert.ok(legs.length && legs.every((s) => s.groups.includes('Cuisses')));
  assert.equal(L.mobilityFor('tout').length, 5);
  assert.ok(L.mobilityFor('haut').length >= 4 && !L.mobilityFor('haut').includes('squat-leger'));
});

test('reprise après une longue pause : charge réduite', () => {
  const s = [sess(at(2026, 5, 1), 'A', 'presse', [60, 12], [60, 12])];
  assert.deepEqual(L.suggest(s, 'presse', me, now), { kind: 'back', weight: 50, reps: 8 });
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
  const st = { ...L.emptyState(), sessions: [sess(at(2026, 6, 1), 'A', 'presse', [40, 8])], weights: { '2026-06-01': 70.5 }, profile: me, stretches: [{ start: at(2026, 6, 2), minutes: 10 }] };
  st.sessions.push({ ...one('m-pompes', 'dur', [0, 10]), place: 'maison' });
  const back = L.readBackup(JSON.parse(JSON.stringify(st)));
  assert.deepEqual(back.sessions[0].entries, st.sessions[0].entries);
  assert.deepEqual(back.weights, st.weights);
  assert.deepEqual([back.profile, back.stretches], [{ ...me, goal: 'muscle', target: null }, st.stretches]);
  assert.deepEqual([back.sessions[1].place, back.sessions[1].feel], ['maison', 'dur']);
  assert.equal(L.profileOf({ ...back, weights: { '2026-06-01': 70, '2026-06-09': 72 } }).kg, 72);
  const broken = (f) => { const c = structuredClone(st); f(c); return () => L.readBackup(c); };
  assert.throws(() => L.readBackup(null));
  assert.throws(broken((c) => { c.sessions[0].entries[0].ex = '<img>'; }));
  assert.throws(broken((c) => { c.sessions[0].entries[0].sets[0].w = '40'; }));
  assert.throws(broken((c) => { c.profile.level = 9; }));
  assert.throws(broken((c) => { c.weights['2026-02-31'] = 70; }));
});
