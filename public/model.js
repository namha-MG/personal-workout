export const activityFactors = [1.2, 1.375, 1.55, 1.725, 1.9];
export const activityLabels = ['Ít vận động', 'Vận động nhẹ', 'Vận động vừa', 'Vận động nhiều', 'Vận động rất nhiều'];
const activityTiming = [
  { work: -4, rest: 10 },
  { work: -2, rest: 5 },
  { work: 0, rest: 0 },
  { work: 2, rest: -5 },
  { work: 4, rest: -10 }
];
export const levelLabels = ['Mới bắt đầu', 'Đã tập đều', 'Có kinh nghiệm'];
export const locationLabels = { home: 'Tại nhà', gym: 'Phòng gym' };
export const lossModeLabels = { mixed: 'Sức mạnh + tim mạch', walking: 'Ưu tiên đi bộ' };
export const number = (value, digits = 0) => new Intl.NumberFormat('vi-VN', { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(value);
export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function day(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}

export function shift(date, days) {
  const result = new Date(date + 'T12:00:00Z');
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}

export function dayIndex(date) {
  return new Date(date + 'T12:00:00Z').getUTCDay();
}

export function measurements(state, through = day()) {
  return state.measurements.filter(item => item.date <= through).sort((a, b) => a.date.localeCompare(b.date));
}

export function metrics(state, date = day()) {
  const p = state.profile;
  if (!p) return null;
  const last = measurements(state, date).at(-1);
  const weight = last?.weight ?? p.weight;
  const bmi = weight / (p.height / 100) ** 2;
  const bmr = Math.round(10 * weight + 6.25 * p.height - 5 * p.age + (p.sex === 'm' ? 5 : -161));
  const tdee = Math.round(bmr * activityFactors[p.activity]);
  const target = state.goal?.weight;
  const canReduce = bmi >= 18.5 && target != null && weight - target >= 0.05;
  const deficit = canReduce ? Math.min(350, Math.round(tdee * 0.15), Math.max(0, tdee - Math.max(1500, bmr))) : 0;
  return { weight, bmi, bmr, tdee, target, deficit, budget: tdee - deficit, waist: last?.waist };
}

export function bmiLabel(bmi) {
  if (bmi < 18.5) return 'Thiếu cân';
  if (bmi < 25) return 'Cân nặng khỏe mạnh';
  if (bmi < 30) return 'Thừa cân';
  return 'Béo phì';
}

export function totals(state, date) {
  const meals = state.meals.filter(entry => entry.date === date);
  const activities = state.activities.filter(entry => entry.date === date);
  const sessions = state.sessions.filter(entry => entry.date === date);
  return {
    intake: meals.reduce((sum, entry) => sum + entry.kcal, 0),
    burn: [...activities, ...sessions].reduce((sum, entry) => sum + entry.kcal, 0),
    meals, activities, sessions
  };
}

export function adjustment(state, date) {
  const p = state.profile;
  if (!p || !p.adapt) return { delta: 0, note: 'Điều chỉnh theo nhật ký tập đang tắt.' };
  const history = state.sessions.filter(item => item.date < date).slice().sort((a, b) => b.date.localeCompare(a.date) || b.created - a.created);
  const recent = history.filter(item => item.date >= shift(date, -21));
  if (recent.slice(0, 2).some(item => item.effort === 'hard')) {
    return { delta: -1, note: 'Giảm tải vì có buổi gần đây được đánh giá là quá sức.' };
  }
  const data = measurements(state, shift(date, -1)).filter(item => item.date >= shift(date, -21));
  if (data.length > 1) {
    const first = data[0];
    const last = data.at(-1);
    const elapsed = (Date.parse(last.date) - Date.parse(first.date)) / 86400000;
    if (elapsed >= 7 && (first.weight - last.weight) / first.weight * 7 / elapsed > 0.01) {
      return { delta: -1, note: 'Giảm tải vì cân nặng giảm nhanh trong các lần đo gần đây.' };
    }
  }
  const regular = recent.filter(item => !(item.light ?? isLightDay(dayIndex(item.date)))).slice(0, 3);
  if (new Set(regular.map(item => item.date)).size === 3 && regular.every(item => item.effort === 'easy')) {
    return { delta: 1, note: 'Tăng tải sau ba ngày tập chính được đánh giá là dễ.' };
  }
  return { delta: 0, note: 'Nhật ký tập chưa yêu cầu tăng hoặc giảm thêm cường độ.' };
}

export const footballDay = 2;
export const trainingDays = { 2: [4, 0], 3: [1, 4, 6], 4: [1, 3, 5, 0] };
const isLightDay = weekday => Math.abs(weekday - footballDay) === 1;
const perSideExercises = new Set(['bird', 'deadbug', 'row', 'lunge']);

const programs = {
  loss: {
    label: 'Giảm cân',
    name: 'Sức mạnh toàn thân & tim mạch',
    gym: [['goblet', 'row', 'press', 'bridge'], ['chair', 'press', 'row', 'calf']],
    rest: 60, cardioMinutes: 5
  },
  gain: {
    label: 'Tăng cân',
    name: 'Sức mạnh toàn thân',
    gym: [['goblet', 'row', 'press', 'bridge'], ['goblet', 'press', 'row', 'bird']],
    rest: 90, cardioMinutes: 0
  },
  maintain: {
    label: 'Duy trì thể lực',
    name: 'Sức mạnh & thăng bằng',
    gym: [['goblet', 'press', 'row', 'bird'], ['goblet', 'row', 'press', 'deadbug']],
    rest: 65, cardioMinutes: 2
  }
};

function homeCircuit(index, level) {
  const push = level === 0 ? 'pushup' : 'incline';
  return index === 0
    ? [level === 0 ? 'chair' : 'squat', push, 'bridge', 'bird']
    : [level === 0 ? 'squat' : 'lunge', push, 'calf', 'deadbug'];
}

function goalProgram(goal, weight) {
  if (!goal) return programs.maintain;
  const start = goal.start ?? weight;
  if (goal.weight < start && weight - goal.weight > 0.5) return programs.loss;
  if (goal.weight > start && goal.weight - weight > 0.5) return programs.gain;
  return programs.maintain;
}

export function plan(state, date, mode, override = false) {
  if (!state.profile) return null;
  const p = state.profile;
  const index = dayIndex(date);
  const days = trainingDays[p.days];
  const baseline = metrics(state, date);
  const program = goalProgram(state.goal, baseline.weight);
  if (index === footballDay) {
    return { active: false, football: true, days, mode, name: 'Đá bóng', stations: [], goal: program.label };
  }
  const order = days.indexOf(index);
  const strain = adjustment(state, date);
  const light = isLightDay(index);
  const losing = program === programs.loss;
  const walking = losing && p.lossMode === 'walking' && !light;
  const capped = baseline.bmi >= 35 || baseline.bmi < 18.5;
  const level = clamp(p.level + strain.delta, 0, light || capped ? 0 : 2);
  const active = order !== -1 || override;
  const more = p.challenge === 'higher' && !capped && strain.delta >= 0;
  const mainDays = days.filter(weekday => !isLightDay(weekday));
  const homeDay = (order === -1 ? index : mainDays.indexOf(index)) % 2;
  const gymDay = (order === -1 ? index : order) % program.gym.length;
  const mainCircuit = mode === 'home' ? homeCircuit(homeDay, level) : program.gym[gymDay];
  const ids = light ? ['march', 'bird', 'bridge'] : mainCircuit;
  const timing = activityTiming[p.activity];
  const rest = (light ? 65 : program.rest) + timing.rest;
  const reduced = level === 0 && strain.delta < 0;
  const regularRounds = walking ? 2 : [2, 3, 3][level];
  const rounds = (light || reduced ? 1 : regularRounds) + Number(more && !walking);
  const cardioBase = walking ? [10, 15, 20][level] : program.cardioMinutes + level;
  const cardioMinutes = light || !program.cardioMinutes ? 0 : cardioBase + (more ? 2 : 0) - Number(reduced);
  const stations = ids.map(id => {
    const perSide = perSideExercises.has(id);
    const targets = perSide ? [5, 6, 7] : [8, 10, 12];
    const reps = id === 'march' ? 0 : targets[level];
    const seconds = (light ? 36 : [42, 50, 58][level]) + (id === 'march' ? 9 : 0) + timing.work;
    return { id, reps, perSide, seconds, met: light ? 3 : 4 };
  });
  const name = mode === 'home' ? 'Toàn thân ' + (homeDay === 0 ? 'A' : 'B') : program.name;
  const workout = {
    active, days, name: light ? 'Vận động nhẹ quanh buổi đá bóng' : name + (walking ? ' · Ưu tiên đi bộ' : ''),
    goal: program.label, stations, mode, level, rest, rounds, cardioMinutes, note: strain.note, light, capped,
    cardioId: losing ? 'walk' : 'march', cooldown: losing && cardioMinutes > 0
  };
  const phases = timeline({ ...workout, active: true });
  const duration = phases.reduce((total, phase) => total + phase.seconds, 0);
  const kcal = Math.round(phases.reduce((total, phase) => total + phaseCalories(phase, phase.seconds, baseline.weight), 0));
  return { ...workout, duration, kcal };
}

export function timeline(workout) {
  if (!workout.active) return [];
  const phases = [{ kind: 'warmup', seconds: 300, id: workout.cooldown ? 'walk' : 'march', met: 2 }];
  for (let round = 1; round <= workout.rounds; round++) {
    for (const station of workout.stations) {
      phases.push({ ...station, kind: 'work', round });
      if (round !== workout.rounds || station !== workout.stations.at(-1) || workout.cardioMinutes) {
        phases.push({ kind: 'rest', seconds: workout.rest, id: station.id, round, met: 2 });
      }
    }
  }
  if (workout.cardioMinutes) {
    phases.push({ kind: 'cardio', seconds: workout.cardioMinutes * 60, id: workout.cardioId, met: workout.cardioId === 'walk' ? 3.5 : 4 });
  }
  if (workout.cooldown) phases.push({ kind: 'cooldown', seconds: 300, id: 'walk', met: 2 });
  return phases;
}

export function phaseCalories(phase, seconds, weight) {
  return phase.met * clamp(seconds, 0, phase.seconds) * weight / 3600;
}

export function workoutCalories(phases, elapsed, weight) {
  const movements = new Map();
  let preparationKcal = 0;
  let total = 0;
  for (const [index, phase] of phases.entries()) {
    const seconds = clamp(elapsed[index] ?? 0, 0, phase.seconds);
    if (seconds === 0) continue;
    const kcal = phaseCalories(phase, seconds, weight);
    total += kcal;
    if (phase.kind === 'warmup' || phase.kind === 'rest' || phase.kind === 'cooldown') {
      preparationKcal += kcal;
      continue;
    }
    const key = phase.kind + ':' + phase.id;
    const entry = movements.get(key) ?? { id: phase.id, kind: phase.kind, seconds: 0, kcal: 0 };
    entry.seconds += seconds;
    entry.kcal += kcal;
    movements.set(key, entry);
  }
  return { kcal: Math.round(total), preparationKcal, movements: [...movements.values()] };
}

const menus = [
  [
    ['Yến mạch, sữa chua và chuối', 'Yến mạch 45 g · sữa chua 150 g · chuối 100 g · đậu phộng 15 g', 435],
    ['Cơm gạo lứt và gà áp chảo', 'Cơm 180 g · ức gà 150 g · bông cải 150 g · dầu 10 g', 585],
    ['Táo và sữa chua', 'Táo 160 g · sữa chua 170 g · hạnh nhân 10 g', 240],
    ['Cá hồi, khoai lang và rau luộc', 'Cá hồi 130 g · khoai lang 200 g · rau 150 g · dầu 5 g', 540]
  ],
  [
    ['Bánh mì nguyên cám và trứng', 'Bánh mì 75 g · trứng 2 quả · cà chua 100 g · bơ 45 g', 440],
    ['Cơm, bò xào và rau cải', 'Cơm 180 g · bò nạc 130 g · cải 180 g · dầu 10 g', 600],
    ['Sữa đậu nành và ổi', 'Sữa đậu nành 250 ml · ổi 150 g · hạt điều 10 g', 250],
    ['Đậu phụ sốt cà, cơm và canh rau', 'Đậu phụ 200 g · cơm 175 g · cà chua và rau 250 g · dầu 7 g', 510]
  ],
  [
    ['Khoai lang, trứng và sữa', 'Khoai lang 180 g · trứng 2 quả · sữa tươi 180 ml', 450],
    ['Bún gà và rau trộn', 'Bún 220 g · gà 150 g · rau 160 g · đậu phộng 15 g', 590],
    ['Thanh long và sữa chua', 'Thanh long 180 g · sữa chua 170 g · hạt chia 10 g', 235],
    ['Cơm, cá hấp và đậu que', 'Cơm 180 g · cá 160 g · đậu que 150 g · dầu 7 g', 525]
  ]
];
export const mealLabels = ['Bữa sáng', 'Bữa trưa', 'Bữa phụ', 'Bữa tối'];

export function menu(state, date, variation = 0) {
  const calculation = metrics(state, date);
  if (!calculation) return [];
  const budget = calculation.budget;
  const index = Math.floor(Date.parse(date) / 86400000);
  const selected = menus[((index + variation) % menus.length + menus.length) % menus.length];
  let assigned = 0;
  return selected.map(([name, portions, standard], slot) => {
    const kcal = slot === 3 ? budget - assigned : Math.round(budget * standard / 1800);
    assigned += kcal;
    const quantities = portions.replace(/(\d+(?:\.\d+)?) (g|ml|quả)(?= ·|$)/g, (_, amount, unit) => {
      const scaled = Number(amount) * kcal / standard;
      return (unit === 'quả' ? number(Math.round(scaled * 2) / 2, scaled % 1 < 0.25 || scaled % 1 >= 0.75 ? 0 : 1) : Math.max(1, Math.round(scaled))) + ' ' + unit;
    });
    return { slot, name, portions: quantities, kcal };
  });
}

export function personalState() {
  return { demo: false, profile: null, goal: null, measurements: [], meals: [], activities: [], sessions: [], variants: {} };
}

export function demoState(date = day()) {
  const state = personalState();
  const history = [76.8, 76.4, 76.5, 75.9, 75.3, 75.5, 74.8];
  return {
    ...state, demo: true,
    profile: { age: 29, sex: 'f', height: 168, weight: 76.8, activity: 2, level: 0, days: 3, mode: 'home', adapt: true },
    goal: { weight: 69, date: shift(date, 90), start: 76.8 },
    measurements: history.map((weight, index) => ({ date: shift(date, (index - 6) * 4), weight, waist: [86, 85.6, 85.2, 84.5, 84.4, 84, 83.5][index] })),
    meals: [
      { id: 'sample1', date, name: 'Yến mạch và sữa chua', kcal: 380, slot: 0 },
      { id: 'sample2', date, name: 'Cơm gạo lứt và ức gà', kcal: 540, slot: 1 },
      { id: 'sample3', date, name: 'Táo và hạnh nhân', kcal: 260, slot: 2 }
    ],
    sessions: [-2, -4].map((offset, index) => ({ id: 'sampleSession' + index, date: shift(date, offset), name: 'Sức mạnh toàn thân', effort: 'ok', kcal: 78, created: index }))
  };
}
