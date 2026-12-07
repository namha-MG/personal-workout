import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adjustment, bmiLabel, day, demoState, menu, metrics, personalState, plan, shift, timeline, totals } from '../public/model.js';

const date = '2026-12-07';
const profile = {
  age: 30, sex: 'm', height: 180, weight: 80, activity: 2,
  level: 1, days: 3, mode: 'home', adapt: true
};

test('BMI, BMR and TDEE use the latest recorded weight', () => {
  const state = { ...personalState(), profile };
  const initial = metrics(state, date);
  assert.equal(bmiLabel(initial.bmi), 'Cân nặng khỏe mạnh');
  assert.equal(initial.bmr, 1780);
  assert.equal(initial.tdee, 2759);
  state.measurements.push({ date, weight: 82 }, { date: shift(date, 1), weight: 83 });
  assert.equal(metrics(state, date).bmr, 1800);
  state.profile.sex = 'f';
  assert.equal(metrics(state, date).bmr, 1634);
});

test('Menus match the daily budget and use the historical weight', () => {
  const state = { ...personalState(), profile, goal: { weight: 73 } };
  state.measurements.push({ date, weight: 82 });
  assert.equal(metrics(state, date).deficit, 350);
  const meals = menu(state, date);
  assert.equal(meals.reduce((total, item) => total + item.kcal, 0), metrics(state, date).budget);
  assert.notEqual(menu(state, date, 1)[0].name, meals[0].name);
  assert.equal(metrics(state, shift(date, -1)).weight, 80);
  state.goal.weight = 82;
  assert.equal(metrics(state, date).deficit, 0);
});

test('Workout schedule and timer agree in both locations', () => {
  const state = { ...personalState(), profile };
  for (const mode of ['home', 'gym']) {
    const workout = plan(state, date, mode);
    assert.equal(workout.active, true);
    const phases = timeline(workout);
    assert.equal(phases[0].kind, 'warmup');
    assert.equal(phases.at(-1).kind, 'work');
    assert.equal(phases.filter(phase => phase.kind === 'work').length, workout.rounds * workout.ids.length);
    assert.equal(phases.reduce((seconds, phase) => seconds + phase.seconds, 0), workout.duration);
  }
  assert.notDeepEqual(plan(state, date, 'home').ids, plan(state, date, 'gym').ids);
  assert.equal(plan(state, shift(date, 1), 'home').active, false);
});

test('Adaptation uses distinct workout days, responds to effort and reduces load after rapid weight loss', () => {
  const state = { ...personalState(), profile: { ...profile } };
  state.sessions = [1, 3, 5].map(offset => ({ date: shift(date, -offset), effort: 'easy' }));
  assert.equal(adjustment(state, date).delta, 1);
  assert.equal(plan(state, date, 'home').level, 2);
  state.sessions[1].effort = 'hard';
  assert.equal(adjustment(state, date).delta, -1);
  assert.equal(plan(state, date, 'home').level, 0);
  state.sessions = Array.from({ length: 3 }, () => ({ date: shift(date, -1), effort: 'easy' }));
  assert.equal(adjustment(state, date).delta, 0);
  state.measurements = [{ date: shift(date, -10), weight: 82 }, { date: shift(date, -2), weight: 80 }];
  assert.equal(adjustment(state, date).delta, -1);
  state.profile.adapt = false;
  assert.equal(adjustment(state, date).delta, 0);
});

test('Date keys sort predictably and logs keep intake and burn independent', () => {
  assert.match(day(), /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(shift('2026-03-01', -1), '2026-02-28');
  const state = demoState(date);
  state.activities.push({ date, name: 'Đi bộ', kcal: 100 });
  const tally = totals(state, date);
  assert.equal(tally.intake, 1180);
  assert.equal(tally.burn, 100);
  assert.equal(totals(personalState(), date).intake, 0);
});
