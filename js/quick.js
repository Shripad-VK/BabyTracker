// js/quick.js — v4 (adds gestational age e.g. 37w 4d to top countdown banner)
console.log('[quick.js] v4 loaded — gestation age in countdown banner');

const quickState = {
  role: null,
  allRecords: [],
  currentMonth: '',
  lastContractionStartMs: null,
  timerIntervalId: null,
  onDataChanged: null,
  reminderInitialised: false
};

function quickSetRole(role) { quickState.role = role; }
function quickSetOnDataChanged(fn) { quickState.onDataChanged = fn; }

function quickLatestPregnancyOrPostpartumMonth(records) {
  if (!records || !records.length) return 'pregnancy_month_9';
  const sorted = [...records].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return (b.created_at || '').localeCompare(a.created_at || '');
  });
  return sorted[0].month || 'pregnancy_month_9';
}

function quickHasRecordOnDate(records, type, isoDate) {
  return records.some(r => r.type === type && r.date === isoDate);
}

async function quickAppendRecord(record) {
  if (!isAuthorized()) {
    alert('Connect Google Drive first.');
    return false;
  }
  const current = await readData();
  current.records = current.records || [];
  current.records.push(record);
  await writeData(current);
  quickState.allRecords = current.records;
  if (quickState.onDataChanged) quickState.onDataChanged(current.records);
  return true;
}

/* ============================================================
   Gestational age helper
   ============================================================ */

function computeGestationalAge(daysUntilDue) {
  const d = parseInt(daysUntilDue, 10);
  if (isNaN(d)) return '';
  const daysPregnant = Math.max(0, 280 - d);
  const weeks = Math.floor(daysPregnant / 7);
  const days = daysPregnant % 7;
  return `${weeks}w ${days}d`;
}

/* ============================================================
   1) Contraction Timer
   ============================================================ */

function initContractionTimer() {
  const container = document.getElementById('quickActions');
  if (!container) return;

  let card = document.getElementById('contractionCard');
  if (!card) {
    card = document.createElement('div');
    card.id = 'contractionCard';
    card.className = 'qa-card qa-contraction';
    card.innerHTML = `
      <div class="qa-head">
        <div class="qa-title-row">
          <span class="qa-icon">⏱️</span>
          <span class="qa-title">Contraction Timer</span>
        </div>
        <span class="qa-status" id="ctStatus">Idle</span>
      </div>
      <div class="qa-body">
        <div class="ct-timer" id="ctTimer" aria-live="polite">00:00</div>
        <div class="ct-meta" id="ctMeta">Tap Start when a contraction begins.</div>
        <div class="ct-actions">
          <button type="button" class="ct-btn ct-start" id="ctStartBtn">▶ Start</button>
          <button type="button" class="ct-btn ct-stop" id="ctStopBtn" style="display:none;">■ Stop</button>
        </div>
        <div class="ct-stats" id="ctStats"></div>
      </div>
    `;
    container.appendChild(card);
  }

  const startBtn = card.querySelector('#ctStartBtn');
  const stopBtn = card.querySelector('#ctStopBtn');
  const timerEl = card.querySelector('#ctTimer');
  const metaEl = card.querySelector('#ctMeta');
  const statusEl = card.querySelector('#ctStatus');
  const statsEl = card.querySelector('#ctStats');

  function refreshLastHourStats() {
    const recs = quickState.allRecords || [];
    const now = Date.now();
    const hourAgo = now - 60 * 60 * 1000;
    const today = todayISO();

    const todayContractions = recs.filter(r => r.type === 'contraction' && r.date === today);
    if (!todayContractions.length) {
      statsEl.textContent = '';
      return;
    }

    const inLastHour = todayContractions.filter(r => {
      const st = r.data && r.data.start_time;
      if (!st) return false;
      const m = String(st).match(/^(\d{1,2}):(\d{2})/);
      if (!m) return false;
      const d = new Date();
      d.setHours(parseInt(m[1], 10), parseInt(m[2], 10), 0, 0);
      return d.getTime() >= hourAgo;
    });

    const durs = todayContractions
      .map(r => parseInt(r.data && r.data.duration_seconds, 10))
      .filter(n => !isNaN(n) && n > 0);
    const avgDur = durs.length ? Math.round(durs.reduce((a, b) => a + b, 0) / durs.length) : 0;

    const gaps = todayContractions
      .map(r => parseInt(r.data && r.data.interval_minutes, 10))
      .filter(n => !isNaN(n) && n > 0);
    const avgGap = gaps.length ? Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length) : 0;

    const parts = [`Last hour: ${inLastHour.length} contraction${inLastHour.length === 1 ? '' : 's'}`];
    if (avgDur) parts.push(`avg ${avgDur}s`);
    if (avgGap) parts.push(`every ${avgGap} min`);
    statsEl.textContent = parts.join(' · ');
  }

  function fmtTimer(ms) {
    const s = Math.floor(ms / 1000);
    const mm = String(Math.floor(s / 60)).padStart(2, '0');
    const ss = String(s % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  }

  function stopTimerLoop() {
    if (quickState.timerIntervalId) {
      clearInterval(quickState.timerIntervalId);
      quickState.timerIntervalId = null;
    }
  }

  startBtn.addEventListener('click', () => {
    if (quickState.lastContractionStartMs) return;
    quickState.lastContractionStartMs = Date.now();
    startBtn.style.display = 'none';
    stopBtn.style.display = '';
    statusEl.textContent = 'Running';
    statusEl.classList.add('running');

    const startedAt = new Date();
    metaEl.textContent = `Started at ${formatTime(`${String(startedAt.getHours()).padStart(2,'0')}:${String(startedAt.getMinutes()).padStart(2,'0')}`)}`;

    timerEl.textContent = '00:00';
    stopTimerLoop();
    quickState.timerIntervalId = setInterval(() => {
      if (!quickState.lastContractionStartMs) return;
      timerEl.textContent = fmtTimer(Date.now() - quickState.lastContractionStartMs);
    }, 250);
  });

  stopBtn.addEventListener('click', async () => {
    if (!quickState.lastContractionStartMs) return;
    const startMs = quickState.lastContractionStartMs;
    const durMs = Date.now() - startMs;
    const durSec = Math.round(durMs / 1000);

    stopTimerLoop();
    quickState.lastContractionStartMs = null;

    const startedAt = new Date(startMs);
    const startHHMM = `${String(startedAt.getHours()).padStart(2,'0')}:${String(startedAt.getMinutes()).padStart(2,'0')}`;

    const today = todayISO();
    const recs = quickState.allRecords || [];
    const prevToday = recs
      .filter(r => r.type === 'contraction' && r.date === today)
      .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))[0];

    let intervalMin = '';
    if (prevToday && prevToday.data && prevToday.data.start_time) {
      const m = String(prevToday.data.start_time).match(/^(\d{1,2}):(\d{2})/);
      if (m) {
        const prev = new Date();
        prev.setHours(parseInt(m[1], 10), parseInt(m[2], 10), 0, 0);
        const diff = Math.round((startMs - prev.getTime()) / 60000);
        if (diff > 0) intervalMin = String(diff);
      }
    }

    const record = {
      id: generateId(),
      date: today,
      month: quickLatestPregnancyOrPostpartumMonth(recs),
      type: 'contraction',
      data: {
        start_time: startHHMM,
        duration_seconds: String(durSec),
        ...(intervalMin ? { interval_minutes: intervalMin } : {})
      },
      note: '',
      by: quickState.role || 'other',
      created_at: new Date().toISOString()
    };

    try {
      await quickAppendRecord(record);
      timerEl.textContent = fmtTimer(durMs);
      metaEl.textContent = `Saved — lasted ${durSec}s from ${formatTime(startHHMM)}`;
      statusEl.textContent = 'Saved';
      statusEl.classList.remove('running');
      startBtn.style.display = '';
      stopBtn.style.display = 'none';
      refreshLastHourStats();
    } catch (err) {
      console.error('Contraction save failed:', err);
      alert('Could not save contraction: ' + err.message);
      timerEl.textContent = '00:00';
      metaEl.textContent = 'Save failed — try again.';
      statusEl.textContent = 'Idle';
      statusEl.classList.remove('running');
      startBtn.style.display = '';
      stopBtn.style.display = 'none';
    }
  });

  refreshLastHourStats();
  quickState._refreshContractionStats = refreshLastHourStats;
}

/* ============================================================
   2) Quick-add yesterday's kicks
   ============================================================ */

function initQuickAddKicks() {
  const container = document.getElementById('quickActions');
  if (!container) return;

  const existing = document.getElementById('quickKicksCard');
  if (existing) existing.remove();

  const yesterday = yesterdayISO();
  const has = quickHasRecordOnDate(quickState.allRecords || [], 'fetal_movement', yesterday);
  if (has) return;

  const card = document.createElement('div');
  card.id = 'quickKicksCard';
  card.className = 'qa-card qa-kicks';
  card.innerHTML = `
    <div class="qa-head">
      <div class="qa-title-row">
        <span class="qa-icon">🦶</span>
        <span class="qa-title">Yesterday's Kicks</span>
      </div>
      <span class="qa-status">Not logged</span>
    </div>
    <div class="qa-body">
      <div class="ct-meta">No kick count saved for <b>${escapeHtml(formatDate(yesterday))}</b> yet.</div>
      <form class="qk-form" id="qkForm">
        <div class="qk-row">
          <label>Kicks
            <input type="number" id="qkCount" min="0" step="1" placeholder="e.g. 16" required>
          </label>
          <label>Duration (min)
            <input type="number" id="qkDuration" min="0" step="1" value="180">
          </label>
        </div>
        <div class="qk-row">
          <label class="full">Note (optional)
            <input type="text" id="qkNote" placeholder="e.g. 10-11 AM, 2-3 PM, 10-11 PM">
          </label>
        </div>
        <button type="submit" class="qk-submit" id="qkSubmit">Save Yesterday's Kicks</button>
        <p class="msg" id="qkMsg"></p>
      </form>
    </div>
  `;
  const contraction = document.getElementById('contractionCard');
  if (contraction && contraction.parentElement === container) {
    container.insertBefore(card, contraction);
  } else {
    container.appendChild(card);
  }

  const form = card.querySelector('#qkForm');
  const msg = card.querySelector('#qkMsg');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const count = card.querySelector('#qkCount').value.trim();
    const duration = card.querySelector('#qkDuration').value.trim();
    const note = card.querySelector('#qkNote').value.trim();
    if (!count) { msg.textContent = 'Enter kick count.'; msg.classList.add('error'); return; }

    msg.classList.remove('error');
    msg.textContent = 'Saving…';
    const btn = card.querySelector('#qkSubmit');
    btn.disabled = true;

    const record = {
      id: generateId(),
      date: yesterday,
      month: quickLatestPregnancyOrPostpartumMonth(quickState.allRecords),
      type: 'fetal_movement',
      data: {
        count,
        ...(duration ? { duration_minutes: duration } : {})
      },
      note,
      by: quickState.role || 'other',
      created_at: new Date().toISOString()
    };

    try {
      await quickAppendRecord(record);
      msg.textContent = 'Saved.';
    } catch (err) {
      console.error(err);
      msg.textContent = 'Error: ' + err.message;
      msg.classList.add('error');
    } finally {
      btn.disabled = false;
    }
  });
}

/* ============================================================
   3) Daily reminder banner
   ============================================================ */

function initReminderBanner(records) {
  const banner = document.getElementById('reminderBanner');
  if (!banner) return;

  const yesterday = yesterdayISO();
  const has = quickHasRecordOnDate(records || [], 'fetal_movement', yesterday);

  if (has) {
    banner.style.display = 'none';
    banner.innerHTML = '';
    return;
  }

  banner.style.display = '';
  banner.innerHTML = `
    <div class="rb-icon">🔔</div>
    <div class="rb-text">
      <b>Yesterday's kicks aren't logged.</b>
      <span>Tap to add — it takes 5 seconds.</span>
    </div>
    <button type="button" class="rb-cta" id="rbAddBtn">Add now</button>
    <button type="button" class="rb-close" id="rbCloseBtn" aria-label="Dismiss">✕</button>
  `;

  banner.querySelector('#rbAddBtn').addEventListener('click', () => {
    const qk = document.getElementById('quickKicksCard');
    if (qk) {
      qk.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const inp = qk.querySelector('#qkCount');
      if (inp) inp.focus();
    } else {
      const form = document.getElementById('recordForm');
      if (form) form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
  banner.querySelector('#rbCloseBtn').addEventListener('click', () => {
    banner.style.display = 'none';
  });

  try {
    if ('Notification' in window && Notification.permission === 'granted') {
      maybeFireDailyNotification(yesterday);
    }
  } catch (e) { /* noop */ }
}

function maybeFireDailyNotification(yesterdayIso) {
  const today = todayISO();
  const last = localStorage.getItem('bt_last_notify_date');
  if (last === today) return;
  const now = new Date();
  if (now.getHours() < 20) return;

  try {
    new Notification('Baby Tracker', {
      body: `Yesterday's (${formatDate(yesterdayIso)}) kick count is not logged yet.`,
      tag: 'baby-tracker-kicks'
    });
    localStorage.setItem('bt_last_notify_date', today);
  } catch (e) { /* noop */ }
}

/* ============================================================
   4) Delivery countdown / birth announcement banner
   ============================================================ */

function renderDeliveryCountdown(records, container) {
  if (!container) return;

  const old = container.querySelector('.delivery-banner');
  if (old) old.remove();

  let info = null;
  if (typeof computeBirthInfo === 'function') {
    info = computeBirthInfo(records);
  }

  if (!info || info.state === 'none') return;

  const banner = document.createElement('div');
  banner.className = 'delivery-banner';

  if (info.state === 'delivered') {
    const b = info.birthRecord || {};
    const d = b.data || {};
    const g = String(d.gender || '').trim().toLowerCase();

    let headline = 'Baby is here! 🎉';
    if (g.startsWith('boy') || g === 'm' || g === 'male') headline = "It's a Boy! 🎉";
    else if (g.startsWith('girl') || g === 'f' || g === 'female') headline = "It's a Girl! 🎉";

    const subParts = [];
    const birthDate = info.dateIso ? formatDate(info.dateIso) : '';
    const birthTime = d.birth_time ? formatTime(d.birth_time) : '';
    if (birthDate) subParts.push(birthDate);
    if (birthTime) subParts.push(birthTime);
    if (d.weight_kg) subParts.push(`${d.weight_kg} kg`);
    if (d.height_cm) subParts.push(`${d.height_cm} cm`);
    if (d.blood_group) subParts.push(d.blood_group);

    if (info.ageDays > 0) {
      subParts.push(info.ageDays === 1 ? '1 day old' : `${info.ageDays} days old`);
    }

    banner.innerHTML = `
      <span class="db-icon">👶</span>
      <div class="db-text">
        <div class="db-days">${escapeHtml(headline)}</div>
        <div class="db-sub">${escapeHtml(subParts.join(' · ') || info.label + ' · ' + formatDate(info.dateIso))}</div>
      </div>
    `;
  } else {
    const daysTxt = info.days === 0
      ? 'Today!'
      : info.days === 1
        ? '1 day to go'
        : `${info.days} days to go`;

    const gestation = computeGestationalAge(info.days);
    const headline = gestation ? `${daysTxt} · ${gestation}` : daysTxt;

    banner.innerHTML = `
      <span class="db-icon">👶</span>
      <div class="db-text">
        <div class="db-days">${escapeHtml(headline)}</div>
        <div class="db-sub">${escapeHtml(info.label)} · ${escapeHtml(formatDate(info.dateIso))}</div>
      </div>
    `;
  }

  container.insertBefore(banner, container.firstChild);
}

/* ============================================================
   5) Latest scan report card
   ============================================================ */

function renderLatestScanCard(records) {
  const card = document.getElementById('latestScanCard');
  if (!card) return;

  const scans = (records || [])
    .filter(r => r.type === 'ultrasound')
    .sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return (b.created_at || '').localeCompare(a.created_at || '');
    });

  if (!scans.length) {
    card.style.display = 'none';
    card.innerHTML = '';
    return;
  }

  const latest = scans[0];
  const note = (latest.note || '').trim() || 'Scan report';
  const who = roleAvatar(latest.by);
  const hasImage = !!(latest.data && latest.data.image_file_id);

  card.style.display = '';
  card.innerHTML = `
    <h2>Latest Scan Report</h2>
    <div class="scan-card">
      <div class="scan-head">
        <span class="scan-icon" aria-hidden="true">📷</span>
        <div class="scan-headtext">
          <div class="scan-date">${escapeHtml(formatDateHuman(latest.date))}</div>
          <div class="scan-author">
            <span class="rec-avatar" style="background:${who.color}">${escapeHtml(who.short)}</span>
            ${escapeHtml(who.label)}
          </div>
        </div>
      </div>
      <div class="scan-note">${escapeHtml(note)}</div>
      ${hasImage ? `<button type="button" class="scan-view-photo" data-record-id="${escapeHtml(latest.id)}">📎 View Scan Photo</button>` : ''}
    </div>
  `;

  const btn = card.querySelector('.scan-view-photo');
  if (btn) {
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      const orig = btn.textContent;
      btn.textContent = 'Loading…';
      try {
        const url = await getRecordImageUrl(latest.data.image_file_id);
        openLightbox(latest, url);
      } catch (err) {
        console.error(err);
        alert('Could not load scan photo: ' + err.message);
      } finally {
        btn.disabled = false;
        btn.textContent = orig;
      }
    });
  }
}

/* ============================================================
   Master refresh
   ============================================================ */

function renderQuickActions(records, container) {
  const quickCard = document.getElementById('quickActionsCard');
  if (quickCard) quickCard.style.display = '';

  quickState.allRecords = records || [];
  const contractionCard = document.getElementById('contractionCard');
  if (contractionCard) contractionCard.style.display = '';

  initQuickAddKicks();
  if (quickState._refreshContractionStats) {
    quickState._refreshContractionStats();
  }
}

function renderAllQuickFeatures(records, dashboardContainer) {
  renderDeliveryCountdown(records, dashboardContainer);
  renderLatestScanCard(records);
  renderQuickActions(records);
  initReminderBanner(records);
}

function initQuickOnce() {
  if (quickState.reminderInitialised) return;
  quickState.reminderInitialised = true;
  initContractionTimer();
}

window.quickFeatures = {
  initQuickOnce,
  renderAllQuickFeatures,
  setRole: quickSetRole,
  setOnDataChanged: quickSetOnDataChanged,
  getRecordImageUrl: (id) => getRecordImageUrl(id)
};