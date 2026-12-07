import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adjustment, bmiLabel, day, demoState, footballDay, menu, metrics, personalState, plan, shift, timeline, totals } from '../public/model.js';

const date = '2026-12-07';
const thursday = shift(date, 3);
const profile = {
  age: 30, sex: 'm', height: 180, weight: 80, activity: 2,
  level: 1, days: 3, mode: 'home', adapt: true
};

test('BMI, BMR and TDEE use the latest recorded weight', () => {
  const state = { ...personalState(), profile: { ...profile } };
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
    const workout = plan(state, thursday, mode);
    assert.equal(workout.active, true);
    const phases = timeline(workout);
    assert.equal(phases[0].kind, 'warmup');
    assert.equal(phases.at(-1).kind, 'work');
    assert.equal(phases.filter(phase => phase.kind === 'work').length, workout.rounds * workout.ids.length);
    assert.equal(phases.reduce((seconds, phase) => seconds + phase.seconds, 0), workout.duration);
  }
  assert.notDeepEqual(plan(state, thursday, 'home').ids, plan(state, thursday, 'gym').ids);
  assert.equal(plan(state, shift(date, 1), 'home').active, false);
});

test('A weight goal changes the exercise mix and timing in both locations', () => {
  const state = { ...personalState(), profile: { ...profile } };
  for (const mode of ['home', 'gym']) {
    state.goal = { weight: 73, start: 80 };
    const loss = plan(state, thursday, mode);
    assert.equal(loss.goal, 'Giảm cân');
    assert.ok(loss.ids.includes('march'));
    state.goal = { weight: 86, start: 80 };
    const gain = plan(state, thursday, mode);
    assert.equal(gain.goal, 'Tăng cân');
    assert.ok(!gain.ids.includes('march'));
    assert.ok(gain.rest > loss.rest);
    assert.ok(gain.exerciseSeconds < loss.exerciseSeconds);
  }
  state.measurements.push({ date: thursday, weight: 87 });
  assert.equal(plan(state, thursday, 'gym').goal, 'Duy trì thể lực');
  state.goal = null;
  assert.equal(plan(state, thursday, 'gym').goal, 'Duy trì thể lực');
});

test('Tuesday is reserved for football and nearby workouts are light', () => {
  const state = { ...personalState(), profile: { ...profile, level: 2 }, goal: { weight: 73, start: 80 } };
  for (const days of [2, 3, 4]) {
    state.profile.days = days;
    const week = Array.from({ length: 7 }, (_, offset) => plan(state, shift(date, offset), 'gym'));
    assert.equal(week.filter(workout => workout.active).length, days);
    assert.ok(!week[0].days.includes(footballDay));
    const tuesday = plan(state, shift(date, 1), 'gym', true);
    assert.equal(tuesday.football, true);
    assert.equal(tuesday.active, false);
    assert.deepEqual(timeline(tuesday), []);
    for (const nearFootball of [week[0], week[2]].filter(workout => workout.active)) {
      assert.equal(nearFootball.light, true);
      assert.equal(nearFootball.rounds, 1);
      assert.ok(nearFootball.duration < week.find(workout => workout.active && !workout.light).duration);
    }
  }
});

test('Changing daily activity changes both workout timing and timer phases', () => {
  const state = { ...personalState(), profile: { ...profile, level: 0, adapt: false } };
  for (const mode of ['home', 'gym']) {
    for (const scheduledDay of [date, thursday]) {
      const variants = Array.from({ length: 5 }, (_, activity) => {
        state.profile.activity = activity;
        const workout = plan(state, scheduledDay, mode);
        const phases = timeline(workout);
        assert.equal(phases.find(phase => phase.kind === 'work').seconds, workout.exerciseSeconds);
        assert.equal(phases.find(phase => phase.kind === 'rest').seconds, workout.rest);
        assert.equal(phases.reduce((sum, phase) => sum + phase.seconds, 0), workout.duration);
        return workout;
      });
      for (let i = 1; i < variants.length; i++) {
        assert.ok(variants[i].exerciseSeconds > variants[i - 1].exerciseSeconds);
        assert.ok(variants[i].rest < variants[i - 1].rest);
        assert.equal(variants[i].level, variants[i - 1].level);
      }
    }
  }
});

test('Adaptation uses distinct workout days, responds to effort and reduces load after rapid weight loss', () => {
  const state = { ...personalState(), profile: { ...profile } };
  state.sessions = [1, 3, 5].map(offset => ({ date: shift(thursday, -offset), effort: 'easy' }));
  assert.equal(adjustment(state, thursday).delta, 1);
  assert.equal(plan(state, thursday, 'home').level, 2);
  state.sessions[1].effort = 'hard';
  assert.equal(adjustment(state, thursday).delta, -1);
  assert.equal(plan(state, thursday, 'home').level, 0);
  state.sessions = Array.from({ length: 3 }, () => ({ date: shift(thursday, -1), effort: 'easy' }));
  assert.equal(adjustment(state, thursday).delta, 0);
  state.measurements = [{ date: shift(thursday, -10), weight: 82 }, { date: shift(thursday, -2), weight: 80 }];
  assert.equal(adjustment(state, thursday).delta, -1);
  state.profile.adapt = false;
  assert.equal(adjustment(state, thursday).delta, 0);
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
