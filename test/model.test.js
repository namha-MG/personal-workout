import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adjustment, bmiLabel, day, demoState, footballDay, menu, metrics, personalState, phaseCalories, plan, shift, timeline, totals, workoutCalories } from '../public/model.js';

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
    assert.equal(phases.at(-1).kind, 'cardio');
    assert.equal(phases.filter(phase => phase.kind === 'work').length, workout.rounds * workout.stations.length);
    assert.equal(phases.reduce((seconds, phase) => seconds + phase.seconds, 0), workout.duration);
  }
  assert.notDeepEqual(plan(state, thursday, 'home').stations, plan(state, thursday, 'gym').stations);
  assert.equal(plan(state, shift(date, 1), 'home').active, false);
});

test('Weight loss adds cardio while weight gain prioritizes longer strength rest', () => {
  const state = { ...personalState(), profile: { ...profile } };
  for (const mode of ['home', 'gym']) {
    state.goal = { weight: 73, start: 80 };
    const loss = plan(state, thursday, mode);
    assert.equal(loss.goal, 'Giảm cân');
    assert.equal(timeline(loss).find(phase => phase.kind === 'cardio').id, 'walk');
    state.goal = { weight: 86, start: 80 };
    const gain = plan(state, thursday, mode);
    assert.equal(gain.goal, 'Tăng cân');
    assert.equal(timeline(gain).at(-1).kind, 'work');
    assert.ok(gain.rest > loss.rest);
  }
  state.measurements.push({ date: thursday, weight: 87 });
  assert.equal(plan(state, thursday, 'gym').goal, 'Duy trì thể lực');
  state.goal = null;
  assert.equal(plan(state, thursday, 'gym').goal, 'Duy trì thể lực');
});

test('Walking-focused weight loss keeps strength sets and adds a walk, warmup and cooldown', () => {
  const state = { ...personalState(), profile: { ...profile, level: 1 }, goal: { weight: 73, start: 80 } };
  for (const mode of ['home', 'gym']) {
    delete state.profile.lossMode;
    const blended = plan(state, thursday, mode);
    assert.equal(blended.stations.length, 4);
    state.profile.lossMode = 'walking';
    const walking = plan(state, thursday, mode);
    assert.equal(walking.rounds, 2);
    assert.equal(walking.cardioMinutes, 15);
    assert.ok(walking.cardioMinutes > blended.cardioMinutes);
    const phases = timeline(walking);
    assert.equal(phases[0].kind, 'warmup');
    assert.equal(phases[0].id, 'walk');
    assert.deepEqual(phases.at(-1), { kind: 'cooldown', seconds: 300, id: 'walk', met: 2 });
    const kcal = workoutCalories(phases, phases.map(phase => phase.seconds), profile.weight);
    assert.equal(kcal.kcal, walking.kcal);
    assert.equal(kcal.movements.find(movement => movement.id === 'walk').seconds, 900);
    assert.equal(kcal.movements.filter(movement => movement.id === 'walk').length, 1);
    assert.equal(plan(state, date, mode).cardioMinutes, 0);
    assert.equal(plan(state, shift(date, 1), mode, true).active, false);
  }
  state.goal = null;
  assert.equal(plan(state, thursday, 'home').cardioId, 'march');
});

test('At-home circuits alternate on main training days and progress to harder bodyweight variants', () => {
  const saturday = shift(thursday, 2);
  const state = { ...personalState(), profile: { ...profile, level: 0 } };
  const ids = day => plan(state, day, 'home').stations.map(item => item.id);
  assert.deepEqual(ids(thursday), ['chair', 'pushup', 'bridge', 'bird']);
  assert.deepEqual(ids(saturday), ['squat', 'pushup', 'calf', 'deadbug']);
  state.profile.level = 1;
  assert.deepEqual(ids(thursday), ['squat', 'incline', 'bridge', 'bird']);
  assert.deepEqual(ids(saturday), ['lunge', 'incline', 'calf', 'deadbug']);
  const lunge = timeline(plan(state, saturday, 'home')).find(phase => phase.kind === 'work' && phase.id === 'lunge');
  assert.equal(lunge.perSide, true);
  assert.equal(lunge.reps, 6);
  assert.deepEqual(ids(date), ['march', 'bird', 'bridge']);
  assert.equal(plan(state, shift(date, 1), 'home', true).active, false);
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
        assert.equal(phases.find(phase => phase.kind === 'work').seconds, workout.stations[0].seconds);
        assert.equal(phases.find(phase => phase.kind === 'rest').seconds, workout.rest);
        assert.equal(phases.reduce((sum, phase) => sum + phase.seconds, 0), workout.duration);
        return workout;
      });
      for (let i = 1; i < variants.length; i++) {
        assert.ok(variants[i].stations[0].seconds > variants[i - 1].stations[0].seconds);
        assert.ok(variants[i].rest < variants[i - 1].rest);
        assert.equal(variants[i].level, variants[i - 1].level);
      }
    }
  }
});

test('Higher challenge adds a full set, longer conditioning and respects recovery limits', () => {
  const state = { ...personalState(), profile: { ...profile, level: 0 }, goal: { weight: 73, start: 80 } };
  for (const mode of ['home', 'gym']) {
    state.profile.challenge = 'standard';
    const standard = plan(state, thursday, mode);
    assert.equal(standard.rounds, 2);
    assert.equal(standard.stations.find(station => !station.perSide).reps, 8);
    state.profile.challenge = 'higher';
    const higher = plan(state, thursday, mode);
    assert.equal(higher.rounds, 3);
    assert.equal(higher.cardioMinutes, standard.cardioMinutes + 2);
    assert.ok(higher.duration - standard.duration >= 5 * 60);
    assert.equal(timeline(higher).filter(phase => phase.kind === 'work').length - timeline(standard).filter(phase => phase.kind === 'work').length, higher.stations.length);
    const light = plan(state, date, mode);
    assert.equal(light.rounds, 2);
    assert.equal(light.light, true);
    assert.equal(light.cardioMinutes, 0);
    assert.deepEqual(light.stations.map(item => item.id), ['march', 'bird', 'bridge']);
    assert.equal(plan(state, shift(date, 1), mode, true).active, false);
  }
  state.sessions = [{ date: shift(thursday, -5), effort: 'hard' }];
  assert.equal(plan(state, thursday, 'gym').rounds, 1);
  state.sessions = [];
  state.profile.weight = 120;
  assert.equal(plan(state, thursday, 'gym').rounds, 2);
});

test('Adaptation uses distinct workout days, responds to effort and reduces load after rapid weight loss', () => {
  const state = { ...personalState(), profile: { ...profile } };
  state.sessions = [5, 7, 12].map(offset => ({ date: shift(thursday, -offset), effort: 'easy' }));
  assert.equal(adjustment(state, thursday).delta, 1);
  assert.equal(plan(state, thursday, 'home').level, 2);
  state.sessions[1].effort = 'hard';
  assert.equal(adjustment(state, thursday).delta, -1);
  assert.equal(plan(state, thursday, 'home').level, 0);
  state.sessions = Array.from({ length: 3 }, () => ({ date: shift(thursday, -5), effort: 'easy' }));
  assert.equal(adjustment(state, thursday).delta, 0);
  state.sessions = [1, 3, 5].map(offset => ({ date: shift(thursday, -offset), effort: 'easy' }));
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

test('Exercise calories use tracked time, group repeated sets and count rest only in the session total', () => {
  const phases = [
    { kind: 'warmup', id: 'march', met: 2, seconds: 300 },
    { kind: 'work', id: 'squat', met: 4, seconds: 60 },
    { kind: 'rest', id: 'squat', met: 2, seconds: 60 },
    { kind: 'work', id: 'pushup', met: 4, seconds: 60 },
    { kind: 'work', id: 'squat', met: 4, seconds: 60 },
    { kind: 'cardio', id: 'march', met: 4, seconds: 180 }
  ];
  const effort = workoutCalories(phases, [120, 60, 30, 0, 30, 90], 100);
  assert.equal(effort.kcal, 28);
  assert.deepEqual(effort.movements, [
    { kind: 'work', id: 'squat', seconds: 90, kcal: 10 },
    { kind: 'cardio', id: 'march', seconds: 90, kcal: 10 }
  ]);
  assert.ok(Math.abs(effort.preparationKcal - 25 / 3) < 0.001);
  assert.equal(phaseCalories(phases[1], -1, 100), 0);
  assert.equal(phaseCalories(phases[1], 70, 100), phaseCalories(phases[1], 60, 100));
  const state = { ...personalState(), sessions: [{ date, kcal: 12 }, { date, ...effort }] };
  assert.equal(totals(state, date).burn, 40);
});
