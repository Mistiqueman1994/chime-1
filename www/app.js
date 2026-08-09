// ---------- state ----------
let reminders = [];
let currentYear = new Date().getFullYear();
let currentMonth = new Date().getMonth(); // 0-11
if (currentYear < 2000) currentYear = 2000;
if (currentYear > 2999) currentYear = 2999;
let selectedDate = null; // 'YYYY-MM-DD'
let voiceEnabled = false;

const STORAGE_KEY = 'reminder-app.reminders';

const pad2 = n => String(n).padStart(2, '0');
const dateKey = (y, m, d) => `${y}-${pad2(m + 1)}-${pad2(d)}`;

// ---------- storage ----------
function loadReminders() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    reminders = raw ? JSON.parse(raw) : [];
  } catch (e) {
    reminders = [];
  }
}
function persist() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(reminders));
  } catch (e) {
    console.error('Could not save reminders', e);
  }
}

// ---------- voice ----------
const statusDot = document.getElementById('statusDot');
const statusText = document.getElementById('statusText');
const eq = document.getElementById('eq');

function speak(text) {
  eq.classList.remove('idle');
  window.AppTTS.speak(text, null, () => eq.classList.add('idle'));
}

document.getElementById('enableVoiceBtn').addEventListener('click', () => {
  voiceEnabled = true;
  statusDot.classList.add('on');
  statusText.textContent = 'Voice ready';
  speak('Voice alerts are on.');
});

if (window.AppTTS.isNativeAvailable()) {
  const hint = document.getElementById('persistenceHint');
  if (hint) {
    hint.textContent = "Keep notifications enabled for this app so reminders can be spoken even while it's in the background. At the time you set, it will speak the reminder, then speak it again one minute later, then stay quiet.";
  }
}

// ---------- month nav ----------
const monthSelect = document.getElementById('monthSelect');
const yearInput = document.getElementById('yearInput');
const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
monthNames.forEach((m, i) => {
  const opt = document.createElement('option');
  opt.value = i; opt.textContent = m;
  monthSelect.appendChild(opt);
});
function syncNavInputs() {
  monthSelect.value = currentMonth;
  yearInput.value = currentYear;
}
monthSelect.addEventListener('change', () => { currentMonth = parseInt(monthSelect.value, 10); renderCalendar(); });
yearInput.addEventListener('change', () => {
  let y = parseInt(yearInput.value, 10);
  if (isNaN(y)) y = new Date().getFullYear();
  if (y < 2000) y = 2000;
  if (y > 2999) y = 2999;
  currentYear = y;
  renderCalendar();
});
document.getElementById('prevMonth').addEventListener('click', () => {
  currentMonth--;
  if (currentMonth < 0) { currentMonth = 11; currentYear--; }
  if (currentYear < 2000) { currentYear = 2000; currentMonth = 0; }
  renderCalendar();
});
document.getElementById('nextMonth').addEventListener('click', () => {
  currentMonth++;
  if (currentMonth > 11) { currentMonth = 0; currentYear++; }
  if (currentYear > 2999) { currentYear = 2999; currentMonth = 11; }
  renderCalendar();
});

// ---------- calendar render ----------
const grid = document.getElementById('grid');
function renderCalendar() {
  syncNavInputs();
  grid.innerHTML = '';
  const firstOfMonth = new Date(currentYear, currentMonth, 1);
  const startOffset = (firstOfMonth.getDay() + 6) % 7; // Monday-first
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const today = new Date();
  const todayKey = dateKey(today.getFullYear(), today.getMonth(), today.getDate());

  for (let i = 0; i < startOffset; i++) {
    const pad = document.createElement('div');
    pad.className = 'cell pad';
    grid.appendChild(pad);
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const key = dateKey(currentYear, currentMonth, d);
    const cell = document.createElement('div');
    cell.className = 'cell';
    if (key === todayKey) cell.classList.add('today');
    if (key === selectedDate) cell.classList.add('selected');
    cell.textContent = d;
    if (reminders.some(r => r.date === key)) {
      const dot = document.createElement('span');
      dot.className = 'dot';
      cell.appendChild(dot);
    }
    cell.addEventListener('click', () => selectDate(key));
    grid.appendChild(cell);
  }
}

// ---------- time selects for form ----------
const fHour = document.getElementById('fHour');
const fMinute = document.getElementById('fMinute');
for (let h = 1; h <= 12; h++) {
  const o = document.createElement('option'); o.value = h; o.textContent = h; fHour.appendChild(o);
}
for (let m = 0; m < 60; m++) {
  const o = document.createElement('option'); o.value = m; o.textContent = pad2(m); fMinute.appendChild(o);
}
document.getElementById('fLead').addEventListener('change', (e) => {
  document.getElementById('fLeadCustom').style.display = e.target.value === 'custom' ? 'block' : 'none';
});

// ---------- day selection & panel ----------
const panel = document.getElementById('panel');
const panelDate = document.getElementById('panelDate');
const itemList = document.getElementById('itemList');

function selectDate(key) {
  selectedDate = key;
  renderCalendar();
  renderPanel();
}
function formatDateHeading(key) {
  const [y, m, d] = key.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}
function to12h(hour24, minute) {
  const ampm = hour24 >= 12 ? 'PM' : 'AM';
  let h = hour24 % 12; if (h === 0) h = 12;
  return `${h}:${pad2(minute)} ${ampm}`;
}
function renderPanel() {
  if (!selectedDate) { panel.style.display = 'none'; return; }
  panel.style.display = 'block';
  panelDate.textContent = formatDateHeading(selectedDate);
  const dayReminders = reminders
    .filter(r => r.date === selectedDate)
    .sort((a, b) => (a.hour24 * 60 + a.minute) - (b.hour24 * 60 + b.minute));

  itemList.innerHTML = '';
  if (dayReminders.length === 0) {
    const p = document.createElement('div');
    p.className = 'empty';
    p.textContent = 'No reminders on this date yet.';
    itemList.appendChild(p);
  }
  dayReminders.forEach(r => {
    const item = document.createElement('div');
    item.className = 'item';
    const statusLine = r.firedMain2 ? '<div class="fired">Already announced</div>' : '';
    const leadLine = r.leadMinutes > 0 ? `<div class="lead">Heads-up ${r.leadMinutes} min before${r.firedLead ? ' — sent' : ''}</div>` : '';
    item.innerHTML = `
      <div class="time">${to12h(r.hour24, r.minute)}</div>
      <div class="info">
        <div class="title">${escapeHtml(r.title)}</div>
        ${r.location ? `<div class="loc">${escapeHtml(r.location)}</div>` : ''}
        ${leadLine}
        ${statusLine}
      </div>
      <button class="btn-danger btn-small" data-id="${r.id}">Delete</button>
    `;
    item.querySelector('button').addEventListener('click', () => deleteReminder(r.id));
    itemList.appendChild(item);
  });

  // reset form
  document.getElementById('fTitle').value = '';
  document.getElementById('fLocation').value = '';
  document.getElementById('fLead').value = '0';
  document.getElementById('fLeadCustom').style.display = 'none';
  document.getElementById('fLeadCustom').value = '';
  fHour.value = '9';
  fMinute.value = '0';
  document.getElementById('fAmPm').value = 'AM';
}
function escapeHtml(s) {
  const d = document.createElement('div');
  d.textContent = s;
  return d.innerHTML;
}

document.getElementById('cancelForm').addEventListener('click', () => {
  selectedDate = null;
  panel.style.display = 'none';
  renderCalendar();
});

document.getElementById('saveReminder').addEventListener('click', () => {
  const title = document.getElementById('fTitle').value.trim();
  if (!title) { alert('Give the reminder a title first.'); return; }
  const location = document.getElementById('fLocation').value.trim();
  let hour12 = parseInt(fHour.value, 10);
  const minute = parseInt(fMinute.value, 10);
  const ampm = document.getElementById('fAmPm').value;
  let hour24 = hour12 % 12;
  if (ampm === 'PM') hour24 += 12;

  let leadVal = document.getElementById('fLead').value;
  let leadMinutes = 0;
  if (leadVal === 'custom') {
    leadMinutes = parseInt(document.getElementById('fLeadCustom').value, 10) || 0;
  } else {
    leadMinutes = parseInt(leadVal, 10) || 0;
  }

  reminders.push({
    id: Date.now() + '-' + Math.random().toString(36).slice(2, 8),
    date: selectedDate,
    hour24, minute,
    title, location,
    leadMinutes,
    firedLead: leadMinutes === 0,
    firedMain1: false,
    firedMain2: false,
    firedMain1At: null
  });
  persist();
  renderCalendar();
  renderPanel();
});

function deleteReminder(id) {
  reminders = reminders.filter(r => r.id !== id);
  persist();
  renderCalendar();
  renderPanel();
}

// ---------- reminder checker ----------
function checkReminders() {
  const now = new Date();
  let changed = false;
  reminders.forEach(r => {
    const [y, m, d] = r.date.split('-').map(Number);
    const t = new Date(y, m - 1, d, r.hour24, r.minute, 0);
    const leadTarget = new Date(t.getTime() - (r.leadMinutes || 0) * 60000);

    if (r.leadMinutes > 0 && !r.firedLead && now >= leadTarget && now < t) {
      speak(`Heads up. In ${r.leadMinutes} minute${r.leadMinutes === 1 ? '' : 's'}: ${r.title}${r.location ? ', at ' + r.location : ''}.`);
      r.firedLead = true;
      changed = true;
    }
    if (!r.firedMain1 && now >= t) {
      speak(`Reminder. ${r.title}${r.location ? ', at ' + r.location : ''}.`);
      r.firedMain1 = true;
      r.firedMain1At = now.getTime();
      changed = true;
    } else if (r.firedMain1 && !r.firedMain2 && r.firedMain1At && (now.getTime() - r.firedMain1At) >= 60000) {
      speak(`Reminder again. ${r.title}${r.location ? ', at ' + r.location : ''}.`);
      r.firedMain2 = true;
      changed = true;
    }
  });
  if (changed) {
    persist();
    if (selectedDate) renderPanel();
  }
}
setInterval(checkReminders, 5000);

// ---------- init ----------
(function init() {
  loadReminders();
  syncNavInputs();
  renderCalendar();
  checkReminders();
})();
