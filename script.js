// ---- Storage ----
const STORAGE_KEY = 'corrente_estudos_v1';

function loadData() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || { marked: [] };
  } catch {
    return { marked: [] };
  }
}

function saveData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

// ---- State ----
const today = new Date();
today.setHours(0, 0, 0, 0);

let viewYear  = today.getFullYear();
let viewMonth = today.getMonth(); // 0-indexed

let data = loadData();

// ---- Helpers ----
function dateKey(year, month, day) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function isMarked(key) {
  return data.marked.includes(key);
}

function isFuture(year, month, day) {
  const d = new Date(year, month, day);
  return d > today;
}

function isToday(year, month, day) {
  return year === today.getFullYear() &&
         month === today.getMonth() &&
         day === today.getDate();
}

// ---- Streak Calculation ----
function calcCurrentStreak() {
  let streak = 0;
  let cursor = new Date(today);

  // if today is not marked, start from yesterday
  const todayKey = dateKey(today.getFullYear(), today.getMonth(), today.getDate());
  if (!isMarked(todayKey)) {
    cursor.setDate(cursor.getDate() - 1);
  }

  while (true) {
    const key = dateKey(cursor.getFullYear(), cursor.getMonth(), cursor.getDate());
    if (!isMarked(key)) break;
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function calcBestStreak() {
  if (data.marked.length === 0) return 0;

  const sorted = [...data.marked].sort();
  let best = 1, current = 1;

  for (let i = 1; i < sorted.length; i++) {
    const prev = new Date(sorted[i - 1]);
    const curr = new Date(sorted[i]);
    const diff = (curr - prev) / (1000 * 60 * 60 * 24);
    if (diff === 1) {
      current++;
      best = Math.max(best, current);
    } else {
      current = 1;
    }
  }
  return best;
}

function calcMonthProgress() {
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const passedDays = viewYear === today.getFullYear() && viewMonth === today.getMonth()
    ? today.getDate()
    : (new Date(viewYear, viewMonth + 1, 0) <= today ? daysInMonth : 0);

  if (passedDays === 0) return '0%';

  let count = 0;
  for (let d = 1; d <= passedDays; d++) {
    if (isMarked(dateKey(viewYear, viewMonth, d))) count++;
  }
  return Math.round((count / passedDays) * 100) + '%';
}

// ---- Motivation Messages ----
function getMotivation(streak) {
  if (streak === 0) return '✏️ Marque o dia de hoje e comece sua sequência!';
  if (streak === 1) return '🎉 Primeiro dia! O começo é o passo mais importante.';
  if (streak < 4)  return `🔥 ${streak} dias seguidos! Tá pegando fogo!`;
  if (streak < 7)  return `⚡ ${streak} dias! Não para agora, você tá no ritmo!`;
  if (streak === 7) return '🏆 7 dias seguidos! Uma semana completa, incrível!';
  if (streak < 14) return `💪 ${streak} dias consecutivos! Você virou uma máquina!`;
  if (streak < 30) return `🚀 ${streak} dias! Isso já é hábito de verdade!`;
  return `🌟 ${streak} dias!!!! Você é IMPARÁVEL!`;
}

// ---- Toast ----
let toastTimeout;
function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => el.classList.remove('show'), 2400);
}

// ---- Render ----
function renderStats() {
  const streak = calcCurrentStreak();
  document.getElementById('streakNumber').textContent = streak;
  document.getElementById('totalDays').textContent = data.marked.length;
  document.getElementById('bestStreak').textContent = calcBestStreak();
  document.getElementById('monthProgress').textContent = calcMonthProgress();
  document.getElementById('motivationText').textContent = getMotivation(streak);

  // Pulse streak badge when active
  const badge = document.getElementById('streakBadge');
  badge.style.animation = streak > 0 ? 'none' : '';
}

function renderCalendar() {
  const grid    = document.getElementById('calendarGrid');
  const title   = document.getElementById('calendarTitle');
  const prevBtn = document.getElementById('prevMonth');
  const nextBtn = document.getElementById('nextMonth');

  const monthNames = [
    'Janeiro','Fevereiro','Março','Abril','Maio','Junho',
    'Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'
  ];

  title.textContent = `${monthNames[viewMonth]} ${viewYear}`;

  // Disable next if we're already at current month
  const isCurrentMonth = viewYear === today.getFullYear() && viewMonth === today.getMonth();
  nextBtn.disabled = isCurrentMonth;

  grid.innerHTML = '';

  const firstDay    = new Date(viewYear, viewMonth, 1).getDay(); // 0=Sun
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  // Empty cells before first day
  for (let i = 0; i < firstDay; i++) {
    const empty = document.createElement('div');
    empty.className = 'day empty';
    grid.appendChild(empty);
  }

  // Day cells
  for (let d = 1; d <= daysInMonth; d++) {
    const key    = dateKey(viewYear, viewMonth, d);
    const marked  = isMarked(key);
    const future  = isFuture(viewYear, viewMonth, d);
    const todayDay = isToday(viewYear, viewMonth, d);

    const cell = document.createElement('div');
    cell.className = ['day',
      marked  ? 'marked'  : '',
      future  ? 'future'  : '',
      todayDay ? 'today'  : '',
    ].filter(Boolean).join(' ');

    // Day number
    const numEl = document.createElement('span');
    numEl.className = 'day-num';
    numEl.textContent = d;
    cell.appendChild(numEl);

    // X mark
    if (marked) {
      const x = document.createElement('span');
      x.className = 'x-mark';
      x.textContent = '✕';
      cell.appendChild(x);
    }

    // Today dot (only if not marked)
    if (todayDay && !marked) {
      const dot = document.createElement('span');
      dot.className = 'today-dot';
      cell.appendChild(dot);
    }

    // Click handler
    if (!future) {
      cell.addEventListener('click', () => toggleDay(key));
    }

    grid.appendChild(cell);
  }
}

// ---- Toggle ----
function toggleDay(key) {
  const idx = data.marked.indexOf(key);
  if (idx === -1) {
    data.marked.push(key);
    showToast('✅ Aula marcada! Bora!');
  } else {
    data.marked.splice(idx, 1);
    showToast('❌ Dia desmarcado.');
  }
  saveData(data);
  renderCalendar();
  renderStats();
}

// ---- Navigation ----
function changeMonth(delta) {
  viewMonth += delta;
  if (viewMonth < 0)  { viewMonth = 11; viewYear--; }
  if (viewMonth > 11) { viewMonth = 0;  viewYear++; }
  renderCalendar();
  renderStats();
}

// ---- Init ----
function init() {
  renderCalendar();
  renderStats();
}

init();
