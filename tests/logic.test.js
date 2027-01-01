import test from 'node:test';
import assert from 'node:assert/strict';
import { EXERCISES, WORKOUTS, SPLITS, CHAINS, DURATIONS, STRETCH_MINUTES, STRETCHES, FREE, VARIATIONS, MOBILITY, CARDIO, GOALS, PAINS, FOCUS, RECOVERY, YOGA, YOGA_MINUTES, PPL, REAR, PHRASES } from '../program.js';
import * as L from '../logic.js';
import { SOUNDS } from '../sounds.js';
import { figureOf, figure, bodyMap } from '../figures.js';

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
  for (const e of [...EXERCISES, ...MOBILITY, ...STRETCHES, ...CARDIO]) {
    assert.ok(figureOf(e.id), e.id);
    assert.ok(!/NaN|undefined/.test(figure(e.id, e.name)), e.id);
  }
});

test('cycle : 3 phases de 4 semaines et une semaine légère, selon les séances faites', () => {
  const n = (k, days) => L.cycleOf(Array.from({ length: k }, () => ({ days })));
  assert.deepEqual(n(0, 3), { cycle: 1, phase: 0, week: 1 });
  assert.deepEqual(n(12, 3), { cycle: 1, phase: 1, week: 1 });
  assert.deepEqual(n(12, 4), { cycle: 1, phase: 0, week: 4 });
  assert.deepEqual(n(36, 3), { cycle: 1, phase: RECOVERY, week: 1 });
  assert.deepEqual(n(39, 3), { cycle: 2, phase: 0, week: 1 });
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
  assert.deepEqual(L.weekPlan(s, 3, now), { done: ['A', 'B'], left: ['C'], late: [] });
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
  assert.deepEqual([back.profile, back.stretches], [{ ...me, goal: 'muscle', target: null, split: null, focus: null, pains: [] }, st.stretches]);
  assert.deepEqual([back.sessions[1].place, back.sessions[1].feel], ['maison', 'dur']);
  assert.equal(L.profileOf({ ...back, weights: { '2026-06-01': 70, '2026-06-09': 72 } }).kg, 72);
  const broken = (f) => { const c = structuredClone(st); f(c); return () => L.readBackup(c); };
  assert.throws(() => L.readBackup(null));
  assert.throws(broken((c) => { c.sessions[0].entries[0].ex = '<img>'; }));
  assert.throws(broken((c) => { c.sessions[0].entries[0].sets[0].w = '40'; }));
  assert.throws(broken((c) => { c.profile.level = 9; }));
  assert.throws(broken((c) => { c.weights['2026-02-31'] = 70; }));
});

// Simule des séances réussies et renvoie l'historique.
function simulate(count, o = {}) {
  const sessions = [], profile = { ...me, ...o.profile };
  for (let i = 0; i < count; i++) {
    const when = new Date(2026, 0, 5 + Math.floor(i / profile.days) * 7 + (i % profile.days) * 2, 18), c = L.cycleOf(sessions);
    const workout = L.nextWorkout(sessions, profile.days);
    const { items } = L.buildPlan({ workout, place: 'salle', minutes: 45, stretch: 5, ...o, profile: { ...profile, ...c }, sessions, now: when });
    sessions.push({ id: String(i), start: when.toISOString(), end: when.toISOString(), workout, days: profile.days, phase: c.phase, feel: 'bien',
      entries: items.map((x) => ({ ex: x.ex, sets: Array.from({ length: x.sets }, () => ({ w: x.advice.weight, r: x.advice.reps + 1 })) })) });
  }
  return sessions;
}
const setsBy = (sessions) => sessions.flatMap((s) => s.entries).reduce((m, e) => { const g = L.exercise(e.ex).group; m[g] = (m[g] || 0) + e.sets.length; return m; }, {});

test('45 min : les petits muscles tournent', () => {
  for (const days of [2, 3, 4]) {
    const by = setsBy(simulate(days * 4, { profile: { days } }));
    for (const g of ['Biceps', 'Triceps', 'Abdos', 'Mollets', 'Épaules']) assert.ok(by[g] >= 2, `${days} ${g} ${JSON.stringify(by)}`);
  }
});

test('enchaînements : muscles différents et plus de séries dans le même temps', () => {
  const total = (o) => Object.values(setsBy(simulate(12, o))).reduce((a, b) => a + b, 0);
  assert.ok(total({ superset: true }) > total({}));
  for (const w of Object.keys(WORKOUTS)) for (const place of ['salle', 'maison']) {
    const { items } = plan({ workout: w, place, minutes: 60, superset: true });
    assert.ok(L.estimateMinutes(items, 0, me) <= 60);
    const pairs = Object.values(Object.groupBy(items.filter((x) => x.pair), (x) => x.pair));
    assert.ok(pairs.every((p) => p.length === 2 && L.exercise(p[0].ex).group !== L.exercise(p[1].ex).group));
  }
});

test('zone prioritaire : plus de séries, sans dépasser le temps', () => {
  for (const [focus, f] of Object.entries(FOCUS)) for (const days of [2, 3, 4]) {
    const n = (o) => { const by = setsBy(simulate(days * 4, { profile: { days, ...o } })); return f.groups.reduce((t, g) => t + (by[g] || 0), 0); };
    assert.ok(n({ focus }) > n({}), `${focus} ${days}`);
    // Phases Volume et Force, sur une semaine.
    for (const phase of [1, 2]) {
      const week = (o) => SPLITS[days].keys.reduce((t, workout) => t + plan({ workout, minutes: 45, stretch: 5, profile: { ...me, phase, ...o } }).items
        .filter((x) => f.groups.includes(L.exercise(x.ex).group)).reduce((k, x) => k + x.sets, 0), 0);
      assert.ok(week({ focus }) > week({}), `${focus} ${days} phase ${phase} : ${week({})} -> ${week({ focus })}`);
    }
  }
  const { items } = plan({ minutes: 45, stretch: 5, profile: { ...me, focus: 'bras' } });
  assert.ok(L.estimateMinutes(items, 5, me) <= 45 && items.length >= 4);
});

test('douleurs : rien de déconseillé, séance encore complète', () => {
  const ids = new Set([...EXERCISES, ...MOBILITY, ...STRETCHES, ...CARDIO, ...YOGA].map((e) => e.id));
  const all = Object.keys(PAINS);
  for (const p of all) assert.ok(PAINS[p].avoid.every((id) => ids.has(id)), p);
  for (const pains of [...all.map((p) => [p]), all]) for (const w of Object.keys(WORKOUTS)) for (const level of [0, 1]) for (const cycle of [1, 2]) {
    for (const gear of ['mixte', 'libre']) for (const place of ['salle', 'maison']) {
      const { items } = plan({ workout: w, place, gear, minutes: 60, profile: { ...me, level, cycle, pains }, swaps: { goblet: 'squat' } });
      assert.ok(items.length >= 4 && items.every((x) => !L.avoided(x.ex, pains)), `${pains} ${w} ${place} ${gear} ${items.map((x) => x.ex)}`);
      assert.equal(new Set(items.map((x) => x.ex)).size, items.length);
    }
    assert.ok(L.mobilityFor(WORKOUTS[w].zone, pains).length >= 2);
    assert.ok(L.cardioFor('salle', pains).length && L.cardioFor('maison', pains).length);
  }
  assert.ok(L.stretchesFor(L.ALL_GROUPS, 20, all).every((x) => !L.avoided(x.id, all)));
});

test('stagnation : autre variante, ou charge réduite si le choix est imposé', () => {
  const flat = [1, 4, 7, 10].map((d) => ({ ...sess(at(2026, 6, d), 'A', 'goblet', [16, 9], [16, 9]), feel: 'bien' }));
  assert.equal(L.suggest(flat, 'goblet', me, now).kind, 'stall');
  assert.equal(L.suggest(flat.slice(1), 'goblet', me, now).kind, 'same');
  const [first] = L.resolveSlots('A', me, 'mixte', {}, flat, now);
  assert.ok(first.from === 'goblet' && L.exercise(first.ex).group === 'Cuisses');
  assert.equal(L.resolveSlots('A', me, 'mixte', { goblet: 'goblet' }, flat, now)[0].ex, 'goblet');
});

test('semaine légère : moins lourd, 2 séries, et sans effet sur la suite', () => {
  const s = [{ ...one('goblet', 'bien', [20, 9], [20, 9]), phase: 2 }];
  assert.deepEqual(L.suggest(s, 'goblet', { ...me, phase: RECOVERY }, now), { kind: 'deload', weight: 16, reps: 10 });
  assert.ok(plan({ minutes: 90, sessions: s, profile: { ...me, phase: RECOVERY } }).items.every((x) => x.sets === 2));
  const after = [...s, { ...sess(at(2026, 6, 11), 'A', 'goblet', [16, 10], [16, 10]), phase: RECOVERY }];
  assert.deepEqual(L.suggest(after, 'goblet', { ...me, phase: 2 }, now), L.suggest(s, 'goblet', { ...me, phase: 2 }, now));
});

test('échauffement et correction pendant la séance', () => {
  const p = L.inPhase('presse', 1), b = L.inPhase('dev-couche', 1);
  assert.deepEqual(L.warmupSets(p, 80, true), [{ w: 40, r: 8 }, { w: 60, r: 4 }]);
  assert.deepEqual(L.warmupSets(p, 80, false), [{ w: 45, r: 6 }]);
  assert.deepEqual(L.warmupSets(b, 20, true), []); // déjà à la barre vide
  assert.deepEqual(L.warmupSets(L.exercise('curl'), 10, true), []);
  assert.equal(L.correct(p, { w: 80, r: 10 }), null);
  assert.ok(L.correct(p, { w: 80, r: 16 }) > 80 && L.correct(p, { w: 80, r: 16 }) <= 96);
  assert.ok(L.correct(p, { w: 80, r: 4 }) < 80 && L.correct(p, { w: 80, r: 4 }) >= 55);
  assert.equal(L.correct(p, { w: 80, r: 10 }, 'facile'), 85);
  assert.ok(L.correct(p, { w: 80, r: 10 }, 'dur') < 80);
  assert.equal(L.correct(b, { w: 20, r: 3 }, 'dur'), null); // pas moins que la barre
  assert.equal(L.suggest([one('presse', 'bien', [80, 5], [70, 9], [70, 9])], 'presse', me, now).weight, 70); // on repart de la charge corrigée
});

test('câbles et barre : présents dans chaque programme, matériel bien nommé', () => {
  for (const { keys } of Object.values(SPLITS)) {
    const tools = keys.flatMap((k) => WORKOUTS[k].salle).map((id) => L.toolOf(L.exercise(id)));
    for (const t of ['Câbles', 'Haltères', 'Machine']) assert.ok(tools.includes(t), t);
  }
  const name = (id) => L.toolOf(L.exercise(id));
  assert.deepEqual(['face-pull', 'sdt', 'curl', 'presse', 'tractions', 'm-pompes'].map(name), ['Câbles', 'Barre', 'Haltères', 'Machine', 'Barre fixe', 'Poids du corps']);
  assert.ok(L.alternatives('tirage-v').some((e) => e.id === 'tractions'));
});

test('séance manquée : elle glisse sur la semaine suivante, rien ne se perd', () => {
  const s = (d, w) => sess(at(2026, 6, d), w, 'presse', [40, 8]); // le 8 juin 2026 est un lundi
  const two = [s(1, 'A'), s(3, 'B')];
  assert.deepEqual(L.weekPlan(two, 3, now), { done: [], left: ['C', 'A', 'B'], late: ['C'] });
  assert.deepEqual(L.weekPlan([...two, s(9, 'C')], 3, now), { done: ['C'], left: ['A', 'B'], late: [] });
  // Faite dans le désordre : B reste due, puis l'ordre normal reprend.
  const jump = [s(1, 'A'), s(3, 'C')];
  assert.equal(L.nextWorkout(jump, 3), 'B');
  assert.equal(L.nextWorkout([...jump, s(8, 'B')], 3), 'A');
  assert.deepEqual(L.weekPlan([s(1, 'H1'), s(2, 'B1')], 4, now), { done: [], left: ['H2', 'B2', 'H1', 'B1'], late: ['H2', 'B2'] });
  // Semaine complète : rien à reporter. Aucune séance encore : rien non plus.
  assert.deepEqual(L.weekPlan([...two, s(5, 'C')], 3, now).late, []);
  assert.deepEqual(L.weekPlan([], 3, now).late, []);
});

test('muscles de la séance : à venir, commencés, terminés', () => {
  const e = (ex, ...d) => ({ ex, sets: d.map((x) => ({ w: 10, r: 8, done: Boolean(x) })) });
  assert.deepEqual(L.sessionMuscles([e('presse', 1, 1), e('mollets', 0, 0), e('goblet', 0), e('curl', 1, 1)]).map((x) => [x.group, x.done, x.total, x.level]),
    [['Cuisses', 2, 3, 2], ['Mollets', 0, 2, 1], ['Biceps', 2, 2, 3]]);
  // Chaque muscle du programme a sa zone sur la carte.
  const svg = bodyMap({}, '');
  for (const g of L.MUSCLE_GROUPS) assert.ok(svg.includes(`data-group="${g}"`), g);
});

test('notes : gardées dans la copie, les entrées invalides sont ignorées', () => {
  const st = { ...L.emptyState(), notes: { presse: 'Siège <4>', inconnu: 'x', goblet: 3, squat: 'a'.repeat(500) } };
  const { notes } = L.readBackup(JSON.parse(JSON.stringify(st)));
  assert.deepEqual(Object.keys(notes), ['presse', 'squat']);
  assert.equal(notes.presse, 'Siège <4>');
  assert.equal(notes.squat.length, L.NOTE_MAX);
});

test('cardio : durée au choix, par 5 min', () => {
  assert.deepEqual([[3, 1], [3, -1], [10, 1], [10, -1], [5, -1], [60, 1]].map(([m, d]) => L.stepCardio(m, d)), [5, 5, 15, 5, 5, 60]);
});

test('calories : proportionnelles au poids et au travail fait, gardées dans la copie', () => {
  const sets = (n) => Array(n).fill({ w: 40, r: 10 }), cardio = [{ id: 'c-velo', minutes: 20 }];
  const base = { entries: [{ ex: 'presse', sets: sets(3) }], place: 'salle', phase: 1, goal: 'muscle' };
  const k = (x, kg = 80) => L.caloriesOf({ ...base, ...x }, kg);
  assert.equal(L.caloriesOf({ entries: [], cardio }, 60), Math.round((20 * CARDIO.find((c) => c.id === 'c-velo').met) / 10) * 10);
  assert.ok(k({}) < k({ cardio }) && k({ cardio }) < k({ cardio, soft: 10 }) && k({ cardio }, 60) < k({ cardio }, 90));
  assert.equal(L.caloriesOf({ entries: [] }, 80), 0);
  const st = { ...L.emptyState(), profile: me, cardioMinutes: 25, kcal: false, weights: { '2026-06-01': 80, '2026-06-20': 76 }, sessions: [{ ...sess(at(2026, 6, 8), 'A', 'presse', [40, 8]), cardio, soft: 9 }] };
  const back = L.readBackup(JSON.parse(JSON.stringify(st)));
  assert.deepEqual([back.cardioMinutes, back.kcal, back.sessions[0].cardio, back.sessions[0].soft], [25, false, cardio, 9]);
  assert.deepEqual(['2026-05-01', '2026-06-08', '2026-06-25'].map((d) => L.weightOn(st, L.fromKey(d))), [80, 80, 76]);
  assert.equal(L.readBackup({ ...JSON.parse(JSON.stringify(st)), cardioMinutes: 999 }).cardioMinutes, null);
});

test('couleurs : lisibles sur fond sombre et avec du texte foncé', () => {
  const lum = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((t, v, i) => t + v * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  for (const [name, c] of Object.values(L.ACCENTS)) {
    assert.ok(ratio(c, '#23262C') >= 4.5 && ratio(c, '#17130A') >= 4.5, name);
    assert.ok(ratio('#F4F3EE', L.mix(c, '#17191D', 0.17)) >= 4.5, name);
  }
  assert.equal(L.mix('#FFFFFF', '#000000', 0.5), '#808080');
  assert.equal(L.readBackup({ ...L.emptyState(), accent: 'bleu' }).accent, 'bleu');
  assert.equal(L.readBackup({ ...L.emptyState(), accent: 'x' }).accent, 'jaune');
  assert.deepEqual(['verre', 'riviera', 'x', undefined].map((style) => L.readBackup({ ...L.emptyState(), style }).style), ['verre', 'riviera', 'classique', 'classique']);
});

test('yoga : durée exacte, douleurs respectées, deux côtés, repos à la fin', () => {
  const zones = Object.keys(PAINS);
  for (let mask = 0; mask < 2 ** zones.length; mask++) {
    const pains = zones.filter((_, i) => mask & (1 << i));
    for (const minutes of YOGA_MINUTES) {
      const steps = L.yogaFor(minutes, pains), id = `${minutes} ${pains}`;
      assert.equal(steps.reduce((t, x) => t + x.seconds, 0), minutes * 60, id);
      assert.equal(steps.at(-1).id, 'y-repos', id);
      for (const x of steps) {
        assert.ok(!L.avoided(x.id, pains) && x.seconds >= 40 && x.seconds <= L.yogaPose(x.id).max * 10, `${id} ${x.id}`);
        assert.equal(steps.filter((s) => s.id === x.id).length, L.yogaPose(x.id).sides ? 2 : 1, id);
      }
    }
  }
  for (const y of YOGA) assert.ok(figureOf(y.id) && y.tip, y.id);
  assert.deepEqual([L.breath(0), L.breath(4), L.breath(17)], [{ in: true, size: 0 }, { in: false, size: 1 }, { in: false, size: 0.5 }]);
});

test('yoga : son et séances gardés dans la sauvegarde', () => {
  const read = (o) => L.readBackup({ ...L.emptyState(), ...o });
  for (const sound of Object.keys(SOUNDS)) assert.equal(read({ sound }).sound, sound);
  assert.equal(read({ sound: 'x' }).sound, 'vagues');
  const start = new Date(2026, 5, 1).toISOString();
  assert.deepEqual(read({ stretches: [{ start, minutes: 12, kind: 'yoga' }, { start, minutes: 10, kind: 'x' }] }).stretches, [{ start, minutes: 12, kind: 'yoga' }, { start, minutes: 10 }]);
});

test('Push Pull Legs : rotation, muscles à leur place, repos', () => {
  const s = (d, w) => sess(at(2026, 6, d), w, 'presse', [40, 8]); // le 8 juin 2026 est un lundi
  const allowed = { P: ['Pectoraux', 'Épaules', 'Triceps'], T: ['Dos', 'Épaules', 'Biceps'], J: ['Cuisses', 'Ischios et fessiers', 'Mollets', 'Abdos'] };
  for (const w of PPL) for (const level of [0, 1, 2]) for (const cycle of [1, 2]) for (const gear of ['mixte', 'libre']) for (const pains of [[], ...Object.keys(PAINS).map((p) => [p])]) {
    for (const { ex } of L.resolveSlots(w, { level, cycle, pains }, gear)) {
      assert.ok(allowed[w].includes(L.exercise(ex).group), `${w} ${ex}`);
      if (w === 'T' && L.exercise(ex).group === 'Épaules') assert.ok(REAR.includes(ex), ex);
    }
  }
  assert.equal(L.nextWorkout([s(8, 'A')], 3, 'ppl'), 'P'); // on change de programme en cours de route
  assert.equal(L.nextWorkout([s(8, 'P'), s(9, 'T')], 3, 'ppl'), 'J');
  assert.equal(L.nextWorkout([s(8, 'P'), s(9, 'T')], 3), 'A');
  assert.deepEqual(L.weekPlan([], 4, new Date(2026, 5, 8), 'ppl').left, ['P', 'T', 'J', 'P']);
  assert.deepEqual(L.weekPlan([s(8, 'P'), s(9, 'T')], 2, new Date(2026, 5, 15), 'ppl'), { done: [], left: ['J', 'P'], late: [] });
  assert.deepEqual(L.weekPlan([s(1, 'P'), s(8, 'T')], 3, new Date(2026, 5, 15), 'ppl').late, ['J', 'P']);
  assert.equal(L.needsRest([s(8, 'P')], 'T', new Date(2026, 5, 9)), false);
  assert.equal(L.needsRest([s(8, 'P')], 'P', new Date(2026, 5, 9)), true);
  assert.equal(L.needsRest([s(8, 'P')], 'H1', new Date(2026, 5, 9)), true);
  const saved = L.readBackup({ ...L.emptyState(), profile: { ...me, split: 'ppl' }, sessions: [s(8, 'P')] });
  assert.equal(saved.profile.split, 'ppl'); assert.equal(saved.sessions[0].workout, 'P');
  assert.throws(() => L.readBackup({ ...L.emptyState(), profile: { ...me, split: 'x' } }));
});

test('accueil : prénom nettoyé, phrase différente chaque jour', () => {
  const read = (name) => L.readBackup({ ...L.emptyState(), name }).name;
  assert.deepEqual([read('  Léa   Rose '), read(5), read(undefined), read('x'.repeat(50)).length], ['Léa Rose', '', '', 20]);
  const days = Array.from({ length: 400 }, (_, i) => L.phraseOf(new Date(2026, 11, 1 + i, 9)));
  assert.ok(days.every((p, i) => p && p !== days[i + 1]) && new Set(days).size === PHRASES.length);
  assert.equal(L.phraseOf(new Date(2026, 11, 5, 0, 5)), L.phraseOf(new Date(2026, 11, 5, 23, 55)));
});

test('sur un an : un exercice qui revient par rotation ne perd pas de charge, une vraie pause si', () => {
  const day = (n) => new Date(2026, 0, 5 + n, 18), p = { ...me, phase: 1 };
  const s = (n, ex, ...sets) => ({ ...sess(day(n).toISOString(), 'A', ex, ...sets), phase: 1 });
  const curl = s(0, 'curl', [8, 12], [8, 12]), others = [7, 14, 21, 28].map((n) => s(n, 'presse', [80, 10], [80, 10]));
  assert.equal(L.suggest([curl, ...others], 'curl', p, day(30)).weight, 8);
  assert.equal(L.suggest([curl], 'curl', p, day(30)).kind, 'back');
  assert.equal(L.suggest([curl, s(7, 'presse', [80, 10])], 'curl', p, day(35)).kind, 'back'); // pause au milieu
  assert.equal(L.suggest([curl, s(30, 'presse', [80, 10])], 'curl', p, day(32)).kind, 'back'); // muscle repris après la pause
  // Nouvel exercice : les progrès du muscle comptent, dans la limite du double.
  const start = L.startWeight(L.exercise('squat'), p), carried = L.suggest(others, 'squat', p, day(30));
  assert.equal(carried.kind, 'first'); assert.ok(carried.weight > start && carried.weight <= start * 2);
  assert.equal(L.suggest(others, 'curl', p, day(30)).weight, L.startWeight(L.exercise('curl'), p));
  assert.equal(L.suggest(others, 'squat', p, day(60)).weight, start);
  // Changement de phase : pas de baisse si les répétitions suffisent déjà.
  assert.ok(L.suggest([{ ...s(0, 'presse', [80, 10], [80, 10]), phase: 2 }], 'presse', { ...me, phase: 0 }, day(3)).weight >= 80);
});

test('un an simulé : chaque exercice régulier progresse, pour chaque rythme', () => {
  for (const o of [{ days: 2 }, { days: 3 }, { days: 4 }, { split: 'ppl' }, { goal: 'force' }, { goal: 'forme' }]) {
    const sessions = [], profile = { ...me, ...o }, real = (ex, week) => L.startWeight(L.exercise(ex), profile) * (1.6 + 0.02 * week);
    for (let i = 0; i < 52 * profile.days; i++) {
      const week = Math.floor(i / profile.days), when = new Date(2026, 0, 5 + week * 7 + (i % profile.days) * 2, 18), c = L.cycleOf(sessions);
      const workout = L.nextWorkout(sessions, profile.days, o.split);
      const { items } = L.buildPlan({ workout, place: 'salle', minutes: 60, stretch: 7, profile: { ...profile, ...c }, sessions, now: when });
      assert.ok(items.every((x) => x.advice.kind !== 'back'), `fausse pause ${JSON.stringify(o)} semaine ${week}`);
      sessions.push({ id: String(i), start: when.toISOString(), end: when.toISOString(), days: profile.days, phase: c.phase, goal: profile.goal ?? 'muscle', feel: 'bien', workout,
        entries: items.map((x) => {
          const e = L.inPhase(x.ex, c.phase, profile.goal), r = Math.floor(30 * (real(x.ex, week) / x.advice.weight - 1)) - 2;
          return { ex: x.ex, sets: Array.from({ length: x.sets }, () => ({ w: x.advice.weight, r: Math.max(1, Math.min(e.max, r)) })) };
        }) });
    }
    for (const e of EXERCISES) {
      const h = L.historyOf(sessions, e.id).filter((x) => x.phase !== RECOVERY);
      if (h.length < 8) continue;
      const best = (list) => Math.max(...list.flatMap((x) => x.sets.map(L.oneRepMax)));
      assert.ok(best(h.slice(-3)) >= best(h.slice(0, 2)) * 1.05, `${JSON.stringify(o)} ${e.id}`);
    }
  }
});

test('peu d’exercices à apprendre : un seul par petit muscle pendant un cycle, un autre au suivant', () => {
  for (const days of [2, 3, 4]) for (const level of [0, 1]) {
    const small = (cycle) => {
      const m = {};
      for (const w of SPLITS[days].keys) for (const { ex } of L.resolveSlots(w, { level, cycle })) (m[L.exercise(ex).group] ??= new Set()).add(ex);
      return m;
    };
    const one = small(1), two = small(2);
    for (const g of ['Biceps', 'Triceps', 'Mollets', ...(days < 4 ? ['Abdos'] : ['Abdos', 'Adducteurs'])]) assert.equal(one[g].size, 1, `${days} ${level} ${g} ${[...one[g]]}`);
    for (const g of ['Biceps', 'Triceps', 'Abdos']) assert.notDeepEqual([...one[g]], [...two[g]], g);
  }
});
