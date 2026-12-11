import { activityLabels, bmiLabel, clamp, day, dayIndex, demoState, footballDay, levelLabels, locationLabels, lossModeLabels, mealLabels, measurements, menu, metrics, number, personalState, phaseCalories, plan, shift, timeline, totals, workoutCalories } from './model.js';
import { exercises, homeExerciseVideos, homeWorkoutReferences, weightLossReferences } from './exercises.js';

const icons = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  gym: '<path d="m6 5 13 13M3 8l5-5m8 18 5-5M5 10l5-5m4 14 5-5"/>',
  food: '<path d="M4 3v7a3 3 0 0 0 6 0V3M7 3v18m13 0V3c-2 0-5 4-5 9h5"/>',
  chart: '<path d="M3 3v18h18M7 15l4-4 4 2 5-6"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18m-13 5h2m4 0h2"/>',
  scale: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 11a4 4 0 0 1 8 0m-4 0 2-2"/>',
  pulse: '<path d="M3 12h5l3-7 4 14 3-7h3"/>',
  flame: '<path d="M12 22a7 7 0 0 0 7-7c0-4-3-7-5-9 0 4-3 5-3 5C12 6 8 2 8 2c1 5-3 8-3 13a7 7 0 0 0 7 7Z"/><path d="M10 18c0-2 2-4 2-4s2 2 2 4"/>',
  zap: '<path d="m13 2-9 12h7l-1 8 10-12h-7l1-8Z"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  arrow: '<path d="M5 12h14m-5-5 5 5-5 5"/>',
  trend: '<path d="m4 8 6 6 4-4 6 6m-5 0h5v-5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  play: '<path d="m9 5 11 7-11 7Z"/>',
  home: '<path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Zm6 11v-7h6v7"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  check: '<path d="m4 12 5 5 11-11"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2 6m2-12v6h-6"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/>',
  ruler: '<rect x="3" y="8" width="18" height="8" rx="2"/><path d="M7 8v4m4-4v3m4-3v4m4-4v3"/>'
};
const icon = (name, size = 20) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] ?? ''}</svg>`;
const safe = (value = '') => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const pages = [
  ['tong-quan', 'Tổng quan', 'grid'], ['tap-luyen', 'Tập luyện', 'gym'], ['dinh-duong', 'Dinh dưỡng', 'food'],
  ['tien-do', 'Tiến độ', 'chart'], ['ho-so', 'Hồ sơ & mục tiêu', 'user']
];
const main = document.querySelector('#main');
const dialog = document.querySelector('#dialog');
const today = day();
const key = 'ben.workout.v1';
const weekdays = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const dateText = (date, options) => new Intl.DateTimeFormat('vi-VN', options).format(new Date(date + 'T12:00:00'));
const shortDate = date => dateText(date, { day: 'numeric', month: 'numeric' });
let storageAvailable = true;
let state = load();
let current = 'tong-quan';
let workoutDate = today;
let foodDate = today;
let chartMetric = 'weight';
let chartRange = 30;
let session;
let interval;
let toastTimeout;

function load() {
  try {
    const saved = localStorage.getItem(key);
    if (saved) {
      const data = JSON.parse(saved);
      if (Array.isArray(data.measurements) && Array.isArray(data.sessions) && Array.isArray(data.meals) && Array.isArray(data.activities)) return data;
    }
  } catch {
    storageAvailable = false;
  }
  return demoState(today);
}

function save() {
  try {
    localStorage.setItem(key, JSON.stringify(state));
    storageAvailable = true;
    return true;
  } catch {
    storageAvailable = false;
    return false;
  }
}

function notice(message) {
  const toast = document.querySelector('#toast');
  toast.textContent = message;
  toast.classList.add('shown');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toast.classList.remove('shown'), 3800);
}

function commit(message) {
  const stored = save();
  render();
  notice(stored ? message : 'Trình duyệt không thể lưu dữ liệu. Thay đổi chỉ dùng trong phiên này.');
}

const button = (title, action, symbol, style = '', extra = '') => `<button type="button" class="button ${style}" data-action="${action}" ${extra}>${symbol ? icon(symbol, 18) : ''}${title}</button>`;
const link = (title, page, symbol, style = '') => `<a class="button ${style}" href="#${page}">${symbol ? icon(symbol, 17) : ''}${title}</a>`;
const panelHeader = (title, hint, controls = '') => `<div class="panel-head"><div><h2>${title}</h2>${hint ? `<p>${hint}</p>` : ''}</div>${controls}</div>`;
const empty = (symbol, title, message, action = '') => `<div class="empty"><span class="tile-icon">${icon(symbol)}</span><h3>${title}</h3><p>${message}</p>${action}</div>`;
const field = (label, body) => `<label class="field"><span>${label}</span>${body}</label>`;
const input = (name, type, value, options = '') => `<input name="${name}" type="${type}" value="${safe(value)}" ${options}>`;
const select = (name, labels, chosen) => `<select name="${name}">${Object.entries(labels).map(([value, label]) => `<option value="${value}" ${String(chosen) === value ? 'selected' : ''}>${label}</option>`).join('')}</select>`;
const uid = () => globalThis.crypto.randomUUID();

function render() {
  current = pages.some(([page]) => '#' + page === location.hash) ? location.hash.slice(1) : 'tong-quan';
  document.querySelector('#crumb').textContent = pages.find(([id]) => id === current)[1];
  document.querySelector('#nav').innerHTML = `<span class="nav-label">QUẢN LÝ</span>${pages.map(([id, name, symbol]) => `<a href="#${id}" ${current === id ? 'aria-current="page"' : ''}>${icon(symbol)}<span>${name}</span></a>`).join('')}`;
  document.querySelector('#sidebar-bottom').innerHTML = `<div class="identity"><span class="avatar">${icon('user', 19)}</span><div><strong>${state.demo ? 'Hồ sơ mẫu' : 'Hồ sơ cá nhân'}</strong><small>${storageAvailable ? 'Lưu trên trình duyệt' : 'Chỉ lưu trong phiên'}</small></div></div>${state.demo ? button('Dùng dữ liệu của tôi', 'personal', 'user', 'secondary reset') : ''}`;
  document.querySelector('#top-actions').innerHTML = `<span class="today-date">${icon('calendar', 17)} ${dateText(today, { weekday: 'long', day: 'numeric', month: 'numeric' })}</span>${button('Ghi chỉ số', 'measurement', 'plus', 'primary')}`;
  const view = { 'tong-quan': dashboard, 'tap-luyen': workoutPage, 'dinh-duong': nutritionPage, 'tien-do': progressPage, 'ho-so': profilePage };
  main.innerHTML = view[current]();
}

function dashboard() {
  const m = metrics(state);
  const t = totals(state, today);
  const w = plan(state, today, state.profile?.mode);
  const cards = [
    ['scale', 'lavender', 'Cân nặng', m && number(m.weight, 1), 'kg', m?.target ? 'Mục tiêu ' + number(m.target, 1) + ' kg' : 'Đặt mục tiêu cân nặng'],
    ['pulse', 'lime', 'Chỉ số BMI', m && number(m.bmi, 1), 'kg/m²', m && bmiLabel(m.bmi)],
    ['flame', 'peach', 'Chuyển hóa cơ bản', m && number(m.bmr), 'kcal', 'BMR mỗi ngày'],
    ['zap', 'blue', 'Năng lượng duy trì', m && number(m.tdee), 'kcal', 'TDEE mỗi ngày']
  ];
  return `<section class="hero"><div class="hero-copy"><div class="hero-label"><i></i> KẾ HOẠCH CÁ NHÂN</div><h1>Khỏe hơn,<br><em>từng ngày.</em></h1><p>Giáo án, thực đơn và tiến độ tập luyện của bạn trong một nơi.</p><div class="hero-actions">${m ? link('Đến giáo án', 'tap-luyen', 'play', 'primary') : link('Thiết lập hồ sơ', 'ho-so', 'user', 'primary')}${m ? link('Chỉnh mục tiêu', 'ho-so', 'target', 'secondary') : ''}</div></div>${state.demo ? '<span class="hero-badge">Dữ liệu mẫu</span>' : ''}</section>
    <section class="stats" aria-label="Chỉ số cơ thể">${cards.map(([symbol, color, title, value, unit, hint]) => `<article class="stat"><div class="stat-label"><span class="tile-icon ${color}">${icon(symbol, 18)}</span><span>${title}</span></div><div class="stat-value">${value ?? '—'} <small>${unit}</small></div><p>${hint ?? 'Cần thông tin hồ sơ'}</p></article>`).join('')}</section>
    <div class="dashboard-grid"><section class="panel trend-panel">${panelHeader('Tiến độ cơ thể', 'Theo dõi cân nặng và vòng bụng', chartToggle())}${chart(false)}<div class="panel-foot">${link('Xem nhật ký tiến độ', 'tien-do', 'chart', 'text-button')}</div></section>
    <section class="panel calories-panel">${panelHeader('Năng lượng hôm nay', m ? 'Mục tiêu ' + number(m.budget) + ' kcal' : 'Theo dõi từ nhật ký dinh dưỡng')}${energy(t, m)}<div class="panel-foot">${link('Nhật ký dinh dưỡng', 'dinh-duong', 'food', 'text-button')}</div></section></div>
    <section class="panel today-workout">${panelHeader(w?.active ? 'Buổi tập hôm nay' : 'Lịch tập', w?.active ? w.name : w?.football ? 'Hôm nay dành cho bóng đá.' : w ? 'Hôm nay là ngày phục hồi.' : 'Tạo giáo án sau khi lưu hồ sơ.', link('Xem lịch tập', 'tap-luyen', 'calendar', 'secondary'))}${w?.active ? `<div class="tags"><span>${icon(w.mode === 'home' ? 'home' : 'gym', 15)} ${locationLabels[w.mode]}</span><span>${icon('clock', 15)} ${Math.ceil(w.duration / 60)} phút</span><span>${w.rounds} hiệp mỗi bài</span></div>` : ''}</section>`;
}

function energy(t, m) {
  const percent = m ? Math.round(t.intake / m.budget * 100) : 0;
  return `<div class="energy-ring" style="--fill:${Math.min(100, percent)}%"><div><strong>${number(t.intake)}</strong><small>kcal đã nạp</small></div></div>
    <div class="energy-rows"><div><span><i class="legend-dot"></i> Đã nạp</span><strong>${number(t.intake)} kcal</strong></div><div><span><i class="legend-dot lavender"></i> Tiêu hao khi tập</span><strong>${number(t.burn)} kcal</strong></div>${m ? `<div><span><i class="legend-dot muted"></i> ${t.intake > m.budget ? 'Vượt mục tiêu' : 'Còn lại'}</span><strong>${number(Math.abs(m.budget - t.intake))} kcal</strong></div>` : ''}</div>`;
}

function chartToggle() {
  return `<div class="segmented" aria-label="Chỉ số biểu đồ">${[['weight', 'Cân nặng'], ['waist', 'Vòng bụng']].map(([id, title]) => button(title, 'chart-metric', '', chartMetric === id ? 'selected' : '', `data-value="${id}" aria-pressed="${chartMetric === id}"`)).join('')}</div>`;
}

function chart(showRange) {
  const data = measurements(state).filter(item => item.date >= shift(today, -(showRange ? chartRange : 30) + 1) && Number.isFinite(item[chartMetric]));
  const unit = chartMetric === 'weight' ? 'kg' : 'cm';
  const change = data.length > 1 ? data.at(-1)[chartMetric] - data[0][chartMetric] : 0;
  if (!data.length) return empty('chart', 'Chưa có số đo trong khoảng này', 'Ghi chỉ số để xem tiến độ trên biểu đồ.', button('Ghi chỉ số', 'measurement', 'plus', 'secondary'));
  const values = data.map(item => item[chartMetric]);
  const low = Math.floor(Math.min(...values) - 0.5);
  const high = Math.ceil(Math.max(...values) + 0.5);
  const first = Date.parse(data[0].date);
  const last = Date.parse(data.at(-1).date);
  const datePosition = date => first === last ? 50 : (Date.parse(date) - first) / (last - first) * 100;
  const points = data.map(item => [
    datePosition(item.date),
    (high - item[chartMetric]) / (high - low) * 100
  ]);
  const path = points.map(([x, y]) => `${x},${y}`).join(' ');
  const verticalTicks = [0, 1, 2, 3];
  const days = (last - first) / 86400000;
  const dates = days > 2 ? [data[0].date, shift(data[0].date, Math.round(days / 2)), data.at(-1).date] : days > 0 ? [data[0].date, data.at(-1).date] : [data[0].date];
  return `<div class="chart-summary"><strong>${number(values.at(-1), 1)} <small>${unit}</small></strong>${data.length > 1 ? `<span class="change">${icon('trend', 15)} ${change > 0 ? '+' : ''}${number(change, 1)} ${unit}</span>` : ''}</div>
    <div class="progress-chart" role="img" aria-label="${chartMetric === 'weight' ? 'Cân nặng' : 'Vòng bụng'}: ${data.map(item => shortDate(item.date) + ' ' + number(item[chartMetric], 1) + ' ' + unit).join(', ')}">
      <div class="chart-values" aria-hidden="true">${verticalTicks.map(step => `<span style="top:${step * 100 / 3}%">${number(high - (high - low) * step / 3, 1)}</span>`).join('')}</div>
      <div class="chart-plot" aria-hidden="true"><svg viewBox="0 0 100 100" preserveAspectRatio="none">
        <defs><linearGradient id="chart-fill" x2="0" y2="1"><stop stop-color="#d5fa55" stop-opacity=".23"/><stop offset="100%" stop-color="#d5fa55" stop-opacity="0"/></linearGradient></defs>
        ${verticalTicks.map(step => `<line class="chart-grid" x1="0" y1="${step * 100 / 3}" x2="100" y2="${step * 100 / 3}"/>`).join('')}
        ${points.length > 1 ? `<polygon points="0,100 ${path} 100,100" fill="url(#chart-fill)"/><polyline points="${path}" class="chart-line"/>` : ''}
      </svg>${points.map(([x, y], index) => `<span class="chart-point" style="left:${x}%;top:${y}%" title="${shortDate(data[index].date)} · ${number(values[index], 1)} ${unit}"></span>`).join('')}</div>
      <div class="chart-dates" aria-hidden="true">${dates.map(date => `<span style="left:${datePosition(date)}%">${shortDate(date)}</span>`).join('')}</div>
    </div>`;
}

function pageTitle(title, description, actions = '') {
  return `<div class="page-title"><div><h1>${title}</h1><p>${description}</p></div>${actions}</div>`;
}

function workoutPage() {
  const p = state.profile;
  const description = 'Giáo án theo mục tiêu cân nặng, thể trạng và nơi tập.';
  const intro = pageTitle('Tập luyện', description);
  if (!p) return intro + `<section class="panel">${empty('gym', 'Thiết lập hồ sơ để tạo giáo án', 'Thông tin cơ thể và lịch rảnh giúp Vào Guồng chọn bài tập phù hợp.', link('Thiết lập hồ sơ', 'ho-so', 'user', 'primary'))}</section>`;
  const w = plan(state, workoutDate, p.mode);
  const start = shift(workoutDate, -((dayIndex(workoutDate) + 6) % 7));
  const location = `<div class="segmented" aria-label="Nơi tập">${Object.entries(locationLabels).map(([mode, label]) => button(label, 'mode', mode === 'home' ? 'home' : 'gym', p.mode === mode ? 'selected' : '', `data-value="${mode}" aria-pressed="${p.mode === mode}"`)).join('')}</div>`;
  const rendered = w.active || w.football ? w : plan(state, workoutDate, p.mode, true);
  const weight = metrics(state, workoutDate).weight;
  const done = totals(state, workoutDate).sessions;
  const selectedDate = dateText(workoutDate, { weekday: 'long', day: 'numeric', month: 'long' });
  const header = pageTitle('Tập luyện', description, location) + `
    <section class="panel week-card">${panelHeader('Lịch trong tuần', 'Thứ Ba dành cho bóng đá', `<div class="week-actions">${button('Tuần trước', 'week', '', 'secondary', 'data-value="-7"')}${button('Tuần sau', 'week', '', 'secondary', 'data-value="7"')}</div>`)}
    <div class="week">${Array.from({ length: 7 }, (_, index) => {
      const date = shift(start, index);
      const weekday = dayIndex(date);
      const finished = state.sessions.some(item => item.date === date);
      const label = weekday === footballDay ? 'Đá bóng' : finished ? 'Đã tập' : w.days.includes(weekday) ? 'Tập luyện' : 'Phục hồi';
      return `<button class="day-card ${date === workoutDate ? 'active' : ''}" data-action="workout-date" data-value="${date}" aria-pressed="${date === workoutDate}"><span>${weekdays[weekday]} · ${shortDate(date)}</span><strong>${label}</strong></button>`;
    }).join('')}</div></section>`;
  if (w.football) {
    return header + `<section class="panel">${panelHeader(w.name, selectedDate)}<p class="body-note">Giáo án dành ngày này cho bóng đá. Bạn có thể ghi lượng calo tiêu hao trong nhật ký vận động.</p>${link('Mở nhật ký dinh dưỡng', 'dinh-duong', 'food', 'secondary')}</section>`;
  }
  const challenge = p.challenge ?? 'standard';
  const challengePicker = `<div class="workout-challenge"><strong>Mức thử thách</strong><div class="segmented" role="group" aria-label="Mức thử thách">${[['standard', 'Tiêu chuẩn'], ['higher', 'Tăng tải']].map(([id, title]) => button(title, 'challenge', '', challenge === id ? 'selected' : '', `data-value="${id}" aria-pressed="${challenge === id}"`)).join('')}</div></div>`;
  const lossMode = p.lossMode ?? 'mixed';
  const isLossPlan = w.goal === 'Giảm cân';
  const atHome = p.mode === 'home';
  const references = atHome ? [...homeWorkoutReferences, ...Object.values(weightLossReferences)] : Object.values(weightLossReferences);
  const lossPicker = isLossPlan ? `<div class="workout-challenge"><strong>Cách tập giảm cân</strong><div class="segmented" role="group" aria-label="Cách tập giảm cân">${Object.entries(lossModeLabels).map(([id, title]) => button(title, 'loss-mode', '', lossMode === id ? 'selected' : '', `data-value="${id}" aria-pressed="${lossMode === id}"`)).join('')}</div></div>` : '';
  return header + `
    <div class="workout-layout"><section class="panel">${panelHeader(w.active ? w.name : 'Ngày phục hồi', selectedDate, workoutDate === today && w.active ? button(session ? 'Tiếp tục buổi tập' : 'Bắt đầu tập', 'start-workout', 'play', 'primary') : '')}
    ${lossPicker}${challengePicker}
    ${w.active ? `<div class="tags"><span>${icon('clock', 16)} ${Math.ceil(w.duration / 60)} phút</span><span>${w.rounds} hiệp mỗi bài</span><span>Nghỉ ${w.rest} giây</span>${w.cardioMinutes ? `<span>${w.cardioMinutes} phút tim mạch</span>` : ''}</div>` : `<p class="body-note">Có thể đi bộ nhẹ hoặc nghỉ hoàn toàn. ${workoutDate === today ? 'Bạn cũng có thể mở buổi tập bổ sung nếu đã hồi phục.' : ''}</p>${workoutDate === today ? button(session ? 'Tiếp tục buổi tập' : 'Tập buổi bổ sung', 'start-workout', 'play', 'secondary') : ''}`}
    ${done.length ? `<p class="body-note">${done.length} buổi đã ghi · ${number(done.reduce((sum, item) => sum + item.kcal, 0))} kcal ước tính.</p>` : ''}
    <h3 class="subhead">${w.active ? 'Động tác trong buổi' : 'Động tác tham khảo'}</h3><div class="exercise-list">${rendered.stations.map(station => exerciseCard(station, `${rendered.rounds} hiệp × ${station.reps ? repTarget(station) : station.seconds + ' giây'}`, weight, rendered.rounds, atHome)).join('')}</div>
    ${w.active && w.cardioMinutes ? `<h3 class="subhead">Tim mạch cuối buổi</h3><div class="exercise-list">${exerciseCard(timeline(w).find(phase => phase.kind === 'cardio'), w.cardioMinutes + ' phút · Nhịp còn nói được' + (w.cooldown ? ' · 5 phút thả lỏng' : ''), weight, undefined, atHome)}</div>` : ''}</section>
    <aside class="panel">${panelHeader('Cường độ tập', w.light ? 'Buổi nhẹ' : levelLabels[w.level])}<div class="tags"><span>${icon('target', 16)} ${w.goal}</span><span>${icon('zap', 16)} ${activityLabels[p.activity]}</span></div>
    <p class="body-note">Mức vận động thường ngày điều chỉnh thời gian tập và nghỉ. ${isLossPlan && lossMode === 'walking' && !w.light ? 'Ở chế độ Ưu tiên đi bộ, Tăng tải thêm 2 phút đi bộ khi thể trạng và nhật ký cho phép.' : 'Tăng tải thêm một hiệp mỗi bài khi thể trạng và nhật ký cho phép.'}</p>
    <p class="body-note">${w.light ? 'Buổi sát ngày đá bóng ưu tiên bài nhẹ. ' : ''}${w.note}${w.capped ? ' Giáo án ưu tiên mức khởi đầu dựa trên BMI hiện tại.' : ''}</p>
    <p class="body-note">Khởi động 5 phút. Tập có kiểm soát và kết thúc hiệp khi vẫn có thể thực hiện thêm vài lần với kỹ thuật tốt. Dừng nếu thấy đau hoặc chóng mặt.</p>${link('Chỉnh hồ sơ', 'ho-so', 'user', 'secondary')}
    <details class="workout-sources"><summary>${p.mode === 'home' ? 'Nguồn giáo án tại nhà' : 'Nguồn giáo án giảm cân'}</summary><ul>${references.map(reference => `<li>${referenceLink(reference)}</li>`).join('')}</ul>${isLossPlan ? '' : link('Đặt mục tiêu giảm cân', 'ho-so', 'target', 'text-button')}</details></aside></div>`;
}

function referenceLink(reference) {
  return `<a href="${reference.url}" target="_blank" rel="noopener noreferrer">${safe(reference.label)}</a>`;
}

function repTarget({ reps, perSide }) {
  return `${reps} lần${perSide ? ' mỗi bên' : ''}`;
}

function exerciseCard(phase, target, weight, rounds, atHome) {
  const { id } = phase;
  const e = exercises[id];
  const kcal = phaseCalories(phase, phase.seconds, weight);
  const estimate = rounds ? `${burnText(kcal)}/hiệp · ${burnText(kcal * rounds)} cả bài` : `${burnText(kcal)} cả bài`;
  const label = `Ước tính ${estimate}`;
  if (atHome) {
    const guide = homeExerciseVideos[id];
    const localVideo = `<video class="card-video" controls playsinline preload="none" poster="./assets/${id}.svg" aria-label="Video minh họa ${safe(e.name)}">
      <source src="./assets/${id}.mp4?v=2" type="video/mp4">
      <track src="./assets/${id}.vtt" kind="captions" srclang="vi" label="Tiếng Việt" default>
    </video>`;
    return `<article class="home-exercise-card"><header><h4>${safe(e.name)}</h4><p>${target}</p><p class="exercise-kcal">${safe(label)}</p></header>
      ${guide ? `<iframe class="card-video card-video-embed" src="${safe(guide.embed)}" title="${safe(e.name)} · Muscle &amp; Strength" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="fullscreen; picture-in-picture; encrypted-media" allowfullscreen></iframe>
        <p class="card-video-credit">Video từ ${referenceLink(guide.source)}${guide.variant ? ` <span>${safe(guide.variant)}</span>` : ''}</p>
        <details class="card-video-fallback"><summary>Video minh họa của Vào Guồng</summary>${localVideo}</details>` : `${localVideo}<p class="card-video-credit">Video minh họa của Vào Guồng.${e.source ? ` Xem thêm tại ${referenceLink(e.source)}.` : ''}</p>`}
      ${button('Kỹ thuật động tác', 'exercise', '', 'secondary card-exercise-details', `data-value="${id}" data-estimate="${safe(label)}" aria-label="Kỹ thuật động tác ${safe(e.name)}"`)}</article>`;
  }
  return `<button class="exercise-card" data-action="exercise" data-value="${id}" data-estimate="${safe(label)}"><img src="./assets/${id}.svg" alt="" loading="lazy"><div><strong>${e.name}</strong><span>${target}</span><span class="exercise-kcal">${safe(label)}</span></div><span class="play-icon">${icon('play', 17)}</span></button>`;
}

function nutritionPage() {
  const t = totals(state, foodDate);
  const m = metrics(state, foodDate);
  const variation = state.variants[foodDate] ?? 0;
  const suggestion = menu(state, foodDate, variation);
  return pageTitle('Dinh dưỡng', 'Lên thực đơn và ghi năng lượng theo từng ngày.', field('Ngày nhật ký', input('food-date', 'date', foodDate, 'max="' + today + '"'))) + `
    <div class="nutrition-layout"><section class="panel">${panelHeader(m?.deficit ? 'Thực đơn giảm cân' : 'Thực đơn hằng ngày', m ? `Khoảng ${number(m.budget)} kcal · ${m.deficit ? 'Thấp hơn mức duy trì ' + number(m.deficit) + ' kcal' : 'Theo mức năng lượng duy trì'}` : 'Thiết lập hồ sơ để tạo thực đơn', m ? button('Đổi thực đơn', 'rotate-menu', 'refresh', 'secondary') : '')}
    ${suggestion.length ? `<div class="meal-list">${suggestion.map(({ slot, name, portions, kcal }) => {
      const logged = t.meals.some(item => item.slot === slot && item.fromMenu);
      return `<article class="meal"><span class="tile-icon ${['peach', 'lime', 'lavender', 'blue'][slot]}">${icon(slot === 2 ? 'pulse' : 'food', 18)}</span><div><span class="meal-slot">${mealLabels[slot]}</span><h3>${name}</h3><p>${portions}</p></div><div class="meal-end"><strong>${number(kcal)} kcal</strong>${button(logged ? 'Đã ghi' : 'Ghi món', 'add-menu', logged ? 'check' : 'plus', 'secondary', `data-value="${slot}" ${logged ? 'disabled' : ''}`)}</div></article>`;
    }).join('')}</div><p class="body-note">Khẩu phần dùng khối lượng khi ăn. Năng lượng thực tế thay đổi theo nguyên liệu và cách chế biến.</p>` : link('Thiết lập hồ sơ', 'ho-so', 'user', 'primary')}</section>
    <section class="panel">${panelHeader('Năng lượng trong ngày', m ? 'Mức duy trì ước tính ' + number(m.tdee) + ' kcal' : '')}${energy(t, m)}<p class="body-note">Mục tiêu nạp đã dựa trên mức vận động trong hồ sơ. Calo từ các buổi tập được ghi riêng.</p></section></div>
    <section class="panel log-panel">${panelHeader('Nhật ký năng lượng', shortDate(foodDate), `<div class="row-actions">${button('Ghi món ăn', 'custom-meal', 'plus', 'primary')}${button('Ghi vận động', 'custom-activity', 'plus', 'secondary')}</div>`)}
      ${energyLog(t)}</section>`;
}

function energyLog(t) {
  const entries = [
    ...t.meals.map(item => ({ ...item, detail: mealLabels[item.slot], group: 'meals', sign: '+' })),
    ...t.activities.map(item => ({ ...item, detail: 'Vận động đã ghi', group: 'activities', sign: '−' })),
    ...t.sessions.map(item => ({ ...item, detail: 'Buổi tập đã hoàn thành', group: 'sessions', sign: '−' }))
  ];
  return entries.length ? `<ul class="log-list">${entries.map(item => `<li><div><strong>${safe(item.name)}</strong><small>${item.detail}</small>
    ${item.movements?.length ? `<details class="movement-details"><summary>Calo theo bài</summary>${calorieBreakdown(item)}</details>` : ''}</div><span>${item.sign}${number(item.kcal)} kcal</span>${item.group !== 'sessions' ? button('', 'remove-entry', 'trash', 'icon-button', `data-value="${safe(item.id)}" data-group="${item.group}" aria-label="Xóa ${safe(item.name)}"`) : ''}</li>`).join('')}</ul>` : empty('food', 'Nhật ký còn trống', 'Ghi món ăn hoặc hoạt động để theo dõi năng lượng.');
}

function burnText(kcal) {
  return (kcal > 0 && kcal < 0.1 ? '<0,1' : number(kcal, 1)) + ' kcal';
}

function calorieBreakdown({ movements, preparationKcal }) {
  const rows = movements.map(item => {
    const label = safe(exercises[item.id]?.name ?? item.id) + (item.kind === 'cardio' ? ' · Tim mạch' : '');
    return `<div><dt>${label} <small>${clockText(Math.round(item.seconds))}</small></dt><dd>${safe(burnText(item.kcal))}</dd></div>`;
  });
  if (preparationKcal > 0) rows.push(`<div><dt>Khởi động, nghỉ và thả lỏng</dt><dd>${safe(burnText(preparationKcal))}</dd></div>`);
  return rows.length ? `<dl class="calorie-breakdown">${rows.join('')}</dl>` : '';
}

function progressPage() {
  const m = metrics(state);
  const entries = measurements(state).reverse();
  const goal = state.goal;
  const moved = m && goal ? goal.start - m.weight : 0;
  const distance = goal ? goal.start - goal.weight : 0;
  const progress = goal && m ? distance === 0 ? (Math.abs(m.weight - goal.weight) < 0.05 ? 100 : 0) : clamp(Math.round(moved / distance * 100), 0, 100) : 0;
  return pageTitle('Tiến độ', 'Ghi lại cân nặng và vòng bụng để xem thay đổi theo thời gian.', button('Thêm số đo', 'measurement', 'plus', 'primary')) + `
    <div class="workout-layout"><section class="panel">${panelHeader('Biểu đồ tiến độ', 'Chọn số đo muốn xem', chartToggle())}
      <div class="range-row" aria-label="Khoảng thời gian">${[7, 30, 90].map(value => button(value + ' ngày', 'chart-range', '', chartRange === value ? 'selected' : '', `data-value="${value}" aria-pressed="${chartRange === value}"`)).join('')}</div>${chart(true)}</section>
    <section class="panel">${panelHeader('Mục tiêu cân nặng', goal ? (goal.date ? 'Ngày dự kiến ' + shortDate(goal.date) : 'Theo dõi từ lần đặt mục tiêu') : 'Đặt mức cân nặng bạn muốn đạt')}${goal && m ? `<div class="goal-value">${number(goal.weight, 1)} <small>kg</small></div><progress max="100" value="${progress}" aria-label="Tiến độ mục tiêu"></progress><p class="body-note">${progress}% · ${number(Math.abs(m.weight - goal.weight), 1)} kg so với mục tiêu</p>` : ''}${link('Chỉnh mục tiêu', 'ho-so', 'target', 'secondary')}</section></div>
    <section class="panel log-panel">${panelHeader('Lịch sử số đo', '')}${entries.length ? `<div class="table-wrap"><table><thead><tr><th>Ngày</th><th>Cân nặng</th><th>Vòng bụng</th><th><span class="visually-hidden">Thao tác</span></th></tr></thead><tbody>${entries.map(item => `<tr><td>${dateText(item.date, { day: 'numeric', month: 'numeric', year: 'numeric' })}</td><td>${number(item.weight, 1)} kg</td><td>${item.waist == null ? '—' : number(item.waist, 1) + ' cm'}</td><td>${button('Sửa', 'measurement', '', 'secondary', `data-value="${item.date}"`)}</td></tr>`).join('')}</tbody></table></div>` : empty('scale', 'Chưa có số đo', 'Bạn có thể ghi cân nặng và vòng bụng cho hôm nay hoặc ngày trước.')}</section>`;
}

function profilePage() {
  const p = state.profile;
  const goal = state.goal;
  const m = metrics(state);
  return pageTitle('Hồ sơ & mục tiêu', 'Các chỉ số và giáo án được tính lại khi hồ sơ thay đổi.') + `<div class="workout-layout">
    <section class="panel">${panelHeader('Thông tin cơ thể', 'Dành cho người từ 20 tuổi.')}<form data-form="profile"><div class="form-grid">
    ${field('Tuổi', input('age', 'number', p?.age, 'required min="20" max="100"'))}
    ${field('Giới tính dùng trong công thức BMR', select('sex', { f: 'Nữ', m: 'Nam' }, p?.sex ?? 'f'))}
    ${field('Chiều cao (cm)', input('height', 'number', p?.height, 'required min="120" max="230" step="0.1"'))}
    ${field('Cân nặng ban đầu (kg)', input('weight', 'number', p?.weight, 'required min="30" max="350" step="0.1"'))}
    ${field('Mức vận động thường ngày', select('activity', activityLabels, p?.activity ?? 1))}
    ${field('Kinh nghiệm tập', select('level', levelLabels, p?.level ?? 0))}
    ${field('Số buổi tập mỗi tuần', select('days', { 2: '2 buổi', 3: '3 buổi', 4: '4 buổi' }, p?.days ?? 3))}
    ${field('Nơi tập', select('mode', locationLabels, p?.mode ?? 'home'))}</div>
    <label class="check-field"><input type="checkbox" name="adapt" ${p?.adapt !== false ? 'checked' : ''}> Tự động điều chỉnh cường độ tập</label>
    <p class="body-note">Mức vận động dùng để tính TDEE và thời gian tập, nghỉ trong giáo án. BMI dùng ngưỡng người trưởng thành của CDC. BMR dùng công thức Mifflin–St Jeor.</p>
    <div class="row-actions"><button class="button primary" type="submit">${icon('check', 18)} Lưu hồ sơ</button>${p ? link('Xem giáo án', 'tap-luyen', 'gym', 'secondary') : ''}</div></form></section>
    <section class="panel">${panelHeader('Mục tiêu cân nặng', m ? 'Cân nặng hiện tại ' + number(m.weight, 1) + ' kg' : 'Lưu hồ sơ trước khi đặt mục tiêu.')}
    ${m ? `<form data-form="goal"><div class="form-grid single">
      ${field('Cân nặng mục tiêu (kg)', input('weight', 'number', goal?.weight, 'required min="30" max="350" step="0.1"'))}
      ${field('Ngày dự kiến (tùy chọn)', input('date', 'date', goal?.date, 'min="' + today + '"'))}</div>
      <p class="body-note">Cân nặng mục tiêu dùng để chọn giáo án và phải tương ứng BMI từ 18,5. Ngày dự kiến chỉ dùng để theo dõi.</p><button class="button primary" type="submit">${icon('target', 18)} Lưu mục tiêu</button></form>` : ''}
    ${state.demo ? `<div class="demo-note"><strong>Bạn đang xem hồ sơ mẫu</strong><p>Tạo hồ sơ riêng để bắt đầu với nhật ký trống.</p>${button('Dùng dữ liệu của tôi', 'personal', 'user', 'secondary')}</div>` : ''}</section></div>`;
}

function openDialog(title, body, kind = '') {
  dialog.dataset.kind = kind;
  dialog.setAttribute('aria-labelledby', 'dialog-title');
  dialog.innerHTML = `<div class="dialog-head"><h2 id="dialog-title">${title}</h2>${button('', 'close', 'close', 'icon-button', 'aria-label="Đóng"')}</div>${body}`;
  if (!dialog.open) dialog.showModal();
}

function openMeasurement(date = today) {
  if (!state.profile) {
    location.hash = 'ho-so';
    notice('Lưu hồ sơ trước khi ghi số đo.');
    return;
  }
  const entry = state.measurements.find(item => item.date === date);
  openDialog('Ghi số đo', `<form data-form="measurement"><div class="form-grid single">
    ${field('Ngày đo', input('date', 'date', date, 'required max="' + today + '"'))}
    ${field('Cân nặng (kg)', input('weight', 'number', entry?.weight, 'required min="30" max="350" step="0.1"'))}
    ${field('Vòng bụng (cm, tùy chọn)', input('waist', 'number', entry?.waist, 'min="30" max="250" step="0.1"'))}</div>
    <p class="body-note">Mỗi ngày lưu một lần đo. Chọn lại ngày để cập nhật.</p>
    <button class="button primary" type="submit">${icon('check', 18)} Lưu số đo</button></form>`, 'measurement');
}

function openEnergy(kind) {
  const isMeal = kind === 'custom-meal';
  openDialog(isMeal ? 'Ghi món ăn' : 'Ghi vận động', `<form data-form="${kind}"><div class="form-grid single">
    ${field(isMeal ? 'Tên món' : 'Tên hoạt động', input('name', 'text', '', 'required maxlength="100"'))}
    ${isMeal ? field('Bữa ăn', select('slot', mealLabels, 0)) : ''}
    ${field(isMeal ? 'Năng lượng nạp (kcal)' : 'Năng lượng tiêu hao ước tính (kcal)', input('kcal', 'number', '', 'required min="1" max="10000"'))}</div>
    <p class="body-note">Ghi vào ngày ${shortDate(foodDate)}.</p>
    <button class="button primary" type="submit">${icon('check', 18)} Lưu nhật ký</button></form>`);
}

function openExercise(id, estimate) {
  const e = exercises[id];
  openDialog(e.name, `<div class="exercise-media">
    <video class="exercise-video" playsinline loop muted preload="metadata" poster="./assets/${id}.svg" aria-label="Video minh họa ${e.name}">
      <source src="./assets/${id}.mp4?v=2" type="video/mp4">
      <track src="./assets/${id}.vtt" kind="captions" srclang="vi" label="Tiếng Việt" default>
      Trình duyệt không hỗ trợ phát video.
    </video>
    <p class="exercise-caption">${e.tips[0]}</p>
    <div class="video-controls">
      ${button('Phát', 'video-toggle', 'play', 'secondary', 'aria-label="Phát video"')}
      ${button('Toàn màn hình', 'video-fullscreen', '', 'secondary')}
      <div class="video-position"><input class="video-seek" type="range" min="0" max="0" step="0.25" value="0" aria-label="Vị trí phát"><span class="video-time" aria-hidden="true"></span></div>
    </div>
    </div>
    <div class="exercise-controls">
      <p>${e.group} · ${e.gear}${estimate ? `<br><strong class="exercise-kcal">${safe(estimate)}</strong>` : ''}</p>
      <div class="segmented" role="group" aria-label="Tốc độ phát">
        ${button('Chậm 0,5×', 'video-speed', '', '', 'data-value="0.5" aria-pressed="false"')}
        ${button('Chuẩn 1×', 'video-speed', '', 'selected', 'data-value="1" aria-pressed="true"')}
      </div>
    </div>
    <ol class="tips">${e.tips.map(tip => `<li>${tip}</li>`).join('')}</ol>
    ${e.source ? `<p class="exercise-source">${referenceLink(e.source)}</p>` : ''}`, 'exercise');
  const video = dialog.querySelector('video');
  const track = video.textTracks[0];
  const caption = dialog.querySelector('.exercise-caption');
  const seek = dialog.querySelector('.video-seek');
  const time = dialog.querySelector('.video-time');
  const playback = dialog.querySelector('[data-action="video-toggle"]');
  const stage = video.closest('.exercise-media');
  function refreshPosition() {
    const length = Number.isFinite(video.duration) ? video.duration : 0;
    seek.max = length;
    seek.value = video.currentTime;
    const label = `${clockText(video.currentTime)} / ${clockText(length)}`;
    time.textContent = label;
    seek.setAttribute('aria-valuetext', label);
  }
  function refreshPlayback() {
    playback.innerHTML = video.paused ? icon('play', 18) + 'Phát' : 'Tạm dừng';
    playback.setAttribute('aria-label', video.paused ? 'Phát video' : 'Tạm dừng video');
  }
  if (track) {
    track.mode = 'hidden';
    track.addEventListener('cuechange', () => {
      caption.textContent = track.activeCues?.[0]?.text ?? e.tips[0];
    });
  }
  video.addEventListener('loadedmetadata', refreshPosition);
  video.addEventListener('timeupdate', refreshPosition);
  video.addEventListener('play', refreshPlayback);
  video.addEventListener('pause', refreshPlayback);
  stage.addEventListener('fullscreenchange', () => setVideoExpanded(stage));
  video.addEventListener('webkitendfullscreen', () => {
    video.controls = false;
    if (track) track.mode = 'hidden';
  });
  seek.addEventListener('input', () => { video.currentTime = Number(seek.value); });
  refreshPosition();
}

function setVideoExpanded(stage, expanded = false) {
  stage.classList.toggle('expanded', expanded);
  const active = expanded || document.fullscreenElement === stage;
  stage.querySelector('[data-action="video-fullscreen"]').textContent = active ? 'Thoát toàn màn hình' : 'Toàn màn hình';
}

async function toggleVideoFullscreen() {
  const stage = dialog.querySelector('.exercise-media');
  const video = stage.querySelector('video');
  if (document.fullscreenElement === stage) {
    await document.exitFullscreen().catch(() => {});
    return;
  }
  if (stage.classList.contains('expanded')) {
    setVideoExpanded(stage);
    return;
  }
  if (document.fullscreenEnabled && stage.requestFullscreen) {
    await stage.requestFullscreen().catch(() => {});
    if (document.fullscreenElement === stage) return;
  }
  if (video.webkitSupportsFullscreen && video.webkitEnterFullscreen) {
    video.controls = true;
    if (video.textTracks[0]) video.textTracks[0].mode = 'showing';
    video.webkitEnterFullscreen();
    return;
  }
  setVideoExpanded(stage, true);
}

function clockText(seconds) {
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(Math.floor(seconds) % 60).padStart(2, '0')}`;
}

const phaseNames = { warmup: 'Khởi động', work: 'Đang tập', rest: 'Nghỉ giữa hiệp', cardio: 'Tim mạch cuối buổi', cooldown: 'Thả lỏng' };

function startWorkout() {
  if (!session) {
    const date = day();
    const w = plan(state, date, state.profile.mode, true);
    if (!w.active) return notice('Thứ Ba dành cho bóng đá.');
    const phases = timeline(w);
    session = {
      date, workout: w, phases, weight: metrics(state, date).weight, elapsed: [],
      index: 0, remaining: phases[0].seconds * 1000, deadline: null
    };
  }
  if (session.index >= session.phases.length) return completeWorkout();
  renderTimer();
}

function renderTimer() {
  const phase = session.phases[session.index];
  const next = session.phases[session.index + 1];
  const previous = session.phases[session.index - 1];
  const previousSeconds = session.elapsed[session.index - 1] ?? 0;
  const e = exercises[phase.id];
  openDialog(session.workout.name, `<div class="timer">
    <img src="./assets/${phase.id}.svg" alt="">
    <p class="timer-phase">${phaseNames[phase.kind]}${phase.round ? ' · Hiệp ' + phase.round + '/' + session.workout.rounds : ''}</p>
    <h3>${phase.kind === 'rest' && next ? 'Tiếp theo: ' + exercises[next.id].name : e.name}</h3>
    ${phase.reps ? `<p class="timer-phase">${repTarget(phase)} · Tập có kiểm soát</p>` : ''}
    ${phase.id === 'walk' && (phase.kind === 'warmup' || phase.kind === 'cooldown') ? '<p class="timer-phase">Đi chậm, thả lỏng vai</p>' : ''}
    <div class="timer-value" id="timer-value" role="timer"></div>
    ${phase.kind === 'work' || phase.kind === 'cardio' ? '<p class="timer-burn"><span>Đã tiêu hao trong bước này</span><strong id="timer-live-burn"></strong><small>ước tính</small></p>' : ''}
    ${phaseBurn(previous, previousSeconds)}
    <div class="row-actions">${button(session.deadline ? 'Tạm dừng' : 'Bắt đầu đếm', 'toggle-timer', session.deadline ? 'clock' : 'play', 'primary')}${button(phase.kind === 'work' ? 'Kết thúc hiệp' : 'Qua bước', 'skip-phase', '', 'secondary')}</div>
    <div class="row-actions">${button('Kết thúc buổi tập', 'finish-early', 'check', 'text-button')}${button('Hủy buổi tập', 'discard-session', '', 'text-button')}</div></div>`, 'timer');
  tick();
}

function phaseBurn(phase, seconds) {
  if (!phase || !['work', 'cardio'].includes(phase.kind) || !(seconds > 0)) return '';
  const label = phase.round ? 'Hiệp ' + phase.round : 'Tim mạch';
  return `<div class="timer-burn" role="status"><span>${exercises[phase.id].name} · ${label}</span><strong>${safe(burnText(phaseCalories(phase, seconds, session.weight)))} <small>ước tính</small></strong></div>`;
}

function remainingTime() {
  return session.deadline ? Math.max(0, session.deadline - Date.now()) : session.remaining;
}

function tick() {
  if (!session || dialog.dataset.kind !== 'timer') return;
  const ms = remainingTime();
  const seconds = Math.ceil(ms / 1000);
  const value = document.querySelector('#timer-value');
  if (value) value.textContent = clockText(seconds);
  const liveBurn = document.querySelector('#timer-live-burn');
  if (liveBurn) {
    const phase = session.phases[session.index];
    liveBurn.textContent = burnText(phaseCalories(phase, phase.seconds - ms / 1000, session.weight));
  }
  if (ms === 0 && session.deadline) advance(true);
}

function pauseTimer() {
  clearInterval(interval);
  if (session?.deadline) {
    session.remaining = remainingTime();
    session.deadline = null;
  }
}

function advance(automatic = false) {
  const phase = session.phases[session.index];
  session.elapsed[session.index] = clamp(phase.seconds - remainingTime() / 1000, 0, phase.seconds);
  pauseTimer();
  session.index++;
  if (session.index >= session.phases.length) return completeWorkout();
  session.remaining = session.phases[session.index].seconds * 1000;
  if (automatic) {
    session.deadline = Date.now() + session.remaining;
    interval = setInterval(tick, 200);
  }
  renderTimer();
}

function sessionCalories() {
  const elapsed = session.elapsed.slice();
  const phase = session.phases[session.index];
  if (phase) elapsed[session.index] = clamp(phase.seconds - session.remaining / 1000, 0, phase.seconds);
  return workoutCalories(session.phases, elapsed, session.weight);
}

function completeWorkout() {
  pauseTimer();
  const energy = sessionCalories();
  if (!energy.movements.length && energy.preparationKcal === 0) {
    if (session.phases[session.index]) renderTimer();
    else { session = null; dialog.close(); render(); }
    notice('Bắt đầu đếm thời gian tập trước khi lưu buổi.');
    return;
  }
  const phase = session.phases[session.index];
  const lastBurn = phase
    ? phaseBurn(phase, phase.seconds - session.remaining / 1000)
    : phaseBurn(session.phases.at(-1), session.elapsed.at(-1));
  openDialog('Kết thúc buổi tập', `<form data-form="finish">${lastBurn}<p class="body-note">${energy.kcal ? number(energy.kcal) : '&lt;1'} kcal tiêu hao ước tính cho cả buổi.</p>
    ${calorieBreakdown(energy)}
    ${field('Bạn thấy buổi tập thế nào?', select('effort', { easy: 'Dễ', ok: 'Vừa sức', hard: 'Quá sức' }, 'ok'))}
    <p class="body-note">Cảm nhận này được dùng để điều chỉnh những buổi sau.</p><button class="button primary" type="submit">${icon('check', 18)} Lưu buổi tập</button></form>`, 'finish');
}

const actions = {
  personal: () => openDialog('Bắt đầu hồ sơ cá nhân', `<p class="body-note">Vào Guồng sẽ xóa hồ sơ và mọi thay đổi bạn đã nhập trong chế độ mẫu để mở nhật ký cá nhân trống.</p><div class="row-actions">${button('Tạo hồ sơ riêng', 'confirm-personal', 'user', 'primary')}${button('Quay lại', 'close', '', 'secondary')}</div>`),
  'confirm-personal': () => { state = personalState(); session = null; dialog.close(); location.hash = 'ho-so'; commit('Đã chuyển sang hồ sơ cá nhân.'); },
  measurement: target => openMeasurement(target.dataset.value),
  'chart-metric': target => { chartMetric = target.dataset.value; render(); restoreActionFocus(target); },
  'chart-range': target => { chartRange = Number(target.dataset.value); render(); restoreActionFocus(target); },
  mode: target => { state.profile.mode = target.dataset.value; commit('Đã cập nhật nơi tập.'); restoreActionFocus(target); },
  challenge: target => {
    state.profile.challenge = target.dataset.value;
    commit(session ? 'Đã cập nhật mức thử thách cho buổi tập tiếp theo.' : 'Đã cập nhật mức thử thách.');
    restoreActionFocus(target);
  },
  'loss-mode': target => {
    state.profile.lossMode = target.dataset.value;
    commit(session ? 'Đã cập nhật cách tập cho buổi tiếp theo.' : 'Đã cập nhật cách tập giảm cân.');
    restoreActionFocus(target);
  },
  'workout-date': target => { workoutDate = target.dataset.value; render(); restoreActionFocus(target); },
  week: target => { workoutDate = shift(workoutDate, Number(target.dataset.value)); render(); restoreActionFocus(target); },
  'rotate-menu': () => { state.variants[foodDate] = (state.variants[foodDate] ?? 0) + 1; commit('Đã đổi thực đơn.'); },
  'add-menu': target => {
    const slot = Number(target.dataset.value);
    if (totals(state, foodDate).meals.some(item => item.slot === slot && item.fromMenu)) return;
    const { name, kcal } = menu(state, foodDate, state.variants[foodDate] ?? 0)[slot];
    state.meals.push({ id: uid(), date: foodDate, slot, name, kcal, fromMenu: true });
    commit('Đã ghi món ăn vào nhật ký.');
  },
  'custom-meal': () => openEnergy('custom-meal'),
  'custom-activity': () => openEnergy('custom-activity'),
  'remove-entry': target => {
    const { group, value } = target.dataset;
    state[group] = state[group].filter(item => item.id !== value);
    commit('Đã xóa mục nhật ký.');
  },
  exercise: target => openExercise(target.dataset.value, target.dataset.estimate),
  'video-toggle': () => {
    const video = dialog.querySelector('video');
    const caption = dialog.querySelector('.exercise-caption');
    if (video.paused) video.play().catch(() => {
      caption.textContent = 'Không phát được video. Bạn có thể xem các bước hướng dẫn bên dưới.';
    });
    else video.pause();
  },
  'video-fullscreen': toggleVideoFullscreen,
  'video-speed': target => {
    dialog.querySelector('video').playbackRate = Number(target.dataset.value);
    for (const control of dialog.querySelectorAll('[data-action="video-speed"]')) {
      control.classList.toggle('selected', control === target);
      control.setAttribute('aria-pressed', String(control === target));
    }
  },
  'start-workout': startWorkout,
  'toggle-timer': () => {
    if (session.deadline) pauseTimer();
    else {
      session.deadline = Date.now() + session.remaining;
      interval = setInterval(tick, 200);
    }
    renderTimer();
  },
  'skip-phase': () => advance(),
  'finish-early': completeWorkout,
  'discard-session': () => {
    pauseTimer();
    openDialog('Hủy buổi tập này?', `<p class="body-note">Thời gian tập trong phiên hiện tại sẽ bị xóa.</p><div class="row-actions">${button('Hủy buổi tập', 'confirm-discard', '', 'primary')}${button('Quay lại buổi tập', 'start-workout', '', 'secondary')}</div>`, 'discard');
  },
  'confirm-discard': () => { pauseTimer(); session = null; dialog.close(); render(); },
  close: () => dialog.close()
};

function restoreActionFocus(target) {
  document.querySelector(`[data-action="${target.dataset.action}"][data-value="${target.dataset.value}"]`)?.focus();
}

document.addEventListener('click', event => {
  const control = event.target.closest('[data-action]');
  if (control && !control.disabled && actions[control.dataset.action]) actions[control.dataset.action](control);
});

document.addEventListener('change', event => {
  if (event.target.name === 'food-date' && event.target.value && event.target.validity.valid) {
    foodDate = event.target.value;
    render();
    document.querySelector('[name="food-date"]')?.focus();
  }
  if (dialog.dataset.kind === 'measurement' && dialog.open && event.target.name === 'date' && event.target.value && event.target.validity.valid) {
    const entry = state.measurements.find(item => item.date === event.target.value);
    dialog.querySelector('[name="weight"]').value = entry?.weight ?? '';
    dialog.querySelector('[name="waist"]').value = entry?.waist ?? '';
  }
});

document.addEventListener('submit', event => {
  const form = event.target;
  const type = form.dataset.form;
  if (!type) return;
  event.preventDefault();
  const data = new FormData(form);
  const value = name => data.get(name);
  const numeric = name => Number(value(name));
  let message;
  if (type === 'profile') {
    const height = numeric('height');
    if (state.goal && state.goal.weight / (height / 100) ** 2 < 18.5) state.goal = null;
    state.profile = {
      age: numeric('age'), sex: value('sex'), height, weight: numeric('weight'), activity: numeric('activity'),
      level: numeric('level'), days: numeric('days'), mode: value('mode'), adapt: data.has('adapt'),
      challenge: state.profile?.challenge ?? 'standard', lossMode: state.profile?.lossMode ?? 'mixed'
    };
    message = 'Đã lưu hồ sơ và cập nhật giáo án.';
  } else if (type === 'goal') {
    if (numeric('weight') / (state.profile.height / 100) ** 2 < 18.5) {
      const weight = form.elements.weight;
      weight.setCustomValidity('Mục tiêu này tương ứng BMI dưới 18,5. Chọn cân nặng cao hơn.');
      weight.reportValidity();
      weight.addEventListener('input', () => weight.setCustomValidity(''), { once: true });
      return;
    }
    const weight = numeric('weight');
    const start = state.goal?.weight === weight ? state.goal.start : metrics(state).weight;
    state.goal = { weight, date: value('date'), start };
    message = 'Đã lưu mục tiêu cân nặng và cập nhật giáo án.';
  } else if (type === 'measurement') {
    const entry = { date: value('date'), weight: numeric('weight'), waist: value('waist') ? numeric('waist') : null };
    state.measurements = state.measurements.filter(item => item.date !== entry.date);
    state.measurements.push(entry);
    message = 'Đã lưu số đo.';
  } else if (type === 'custom-meal' || type === 'custom-activity') {
    const name = value('name').trim();
    if (!name) {
      form.elements.name.setCustomValidity('Nhập tên để lưu mục nhật ký.');
      form.elements.name.reportValidity();
      form.elements.name.addEventListener('input', () => form.elements.name.setCustomValidity(''), { once: true });
      return;
    }
    const entry = { id: uid(), date: foodDate, name, kcal: numeric('kcal') };
    if (type === 'custom-meal') state.meals.push({ ...entry, slot: numeric('slot') });
    else state.activities.push(entry);
    message = 'Đã lưu nhật ký năng lượng.';
  } else if (type === 'finish') {
    if (!session) return;
    state.sessions.push({
      id: uid(), date: session.date, name: session.workout.name, effort: value('effort'),
      ...sessionCalories(), light: session.workout.light, created: Date.now()
    });
    session = null;
    message = 'Đã lưu buổi tập.';
  }
  if (dialog.open) dialog.close();
  commit(message);
});

dialog.addEventListener('close', () => {
  if (dialog.dataset.kind === 'exercise') dialog.querySelector('video')?.pause();
  pauseTimer();
});
dialog.addEventListener('cancel', event => {
  const expanded = dialog.querySelector('.exercise-media.expanded');
  if (expanded) {
    event.preventDefault();
    setVideoExpanded(expanded);
  }
});
window.addEventListener('hashchange', () => { render(); main.focus({ preventScroll: true }); window.scrollTo(0, 0); });
render();
