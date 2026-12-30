// js/quick.js — v5 (postpartum quick actions: feeding, sleep timer, diaper)
console.log('[quick.js] v5 loaded — postpartum quick actions');

const quickState = {
  role: null,
  allRecords: [],
  currentMonth: '',
  lastContractionStartMs: null,
  timerIntervalId: null,
  lastSleepStartMs: null,
  sleepTimerIntervalId: null,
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
   1) Contraction Timer (pre-birth)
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
    if (!todayContractions.length) { statsEl.textContent = ''; return; }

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
   2) Quick-add yesterday's kicks (pre-birth)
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
  const isPostpartum = typeof isBabyDelivered === 'function' ? isBabyDelivered(records) : false;

  if (has || isPostpartum) {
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
  if (typeof computeBirthInfo === 'function') info = computeBirthInfo(records);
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
    if (info.ageDays > 0) subParts.push(info.ageDays === 1 ? '1 day old' : `${info.ageDays} days old`);

    banner.innerHTML = `
      <span class="db-icon">👶</span>
      <div class="db-text">
        <div class="db-days">${escapeHtml(headline)}</div>
        <div class="db-sub">${escapeHtml(subParts.join(' · ') || info.label + ' · ' + formatDate(info.dateIso))}</div>
      </div>
    `;
  } else {
    const daysTxt = info.days === 0 ? 'Today!' : info.days === 1 ? '1 day to go' : `${info.days} days to go`;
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
   Postpartum Quick Actions
   - Feeding quick-log
   - Sleep timer
   - Diaper quick-log
   ============================================================ */

function initPostpartumQuickActions() {
  const container = document.getElementById('quickActions');
  if (!container) return;

  // Only show when baby is delivered
  const delivered = typeof isBabyDelivered === 'function' && isBabyDelivered(quickState.allRecords);
  const existingFeeding = document.getElementById('feedingQuickCard');
  const existingSleep = document.getElementById('sleepTimerCard');
  const existingDiaper = document.getElementById('diaperQuickCard');

  if (!delivered) {
    // Hide pre-birth cards? No, they're already hidden in renderQuickActions when postpartum.
    // Remove postpartum cards if they exist and we're back to pre-birth.
    if (existingFeeding) existingFeeding.remove();
    if (existingSleep) existingSleep.remove();
    if (existingDiaper) existingDiaper.remove();
    return;
  }

  // Remove pre-birth cards if they exist
  const preContraction = document.getElementById('contractionCard');
  const preKicks = document.getElementById('quickKicksCard');
  if (preContraction) preContraction.remove();
  if (preKicks) preKicks.remove();

  /* --- Feeding Quick-Log --- */
  if (!existingFeeding) {
    const card = document.createElement('div');
    card.id = 'feedingQuickCard';
    card.className = 'qa-card qa-feeding';
    card.innerHTML = `
      <div class="qa-head">
        <div class="qa-title-row">
          <span class="qa-icon">🍼</span>
          <span class="qa-title">Feeding Quick-Log</span>
        </div>
        <span class="qa-status" id="fdStatus">Ready</span>
      </div>
      <div class="qa-body">
        <div class="qa-btn-row">
          <button type="button" class="qa-chip-btn" data-feed="breast" data-side="L">🍼 Left</button>
          <button type="button" class="qa-chip-btn" data-feed="breast" data-side="R">🍼 Right</button>
          <button type="button" class="qa-chip-btn" data-feed="breast" data-side="both">🍼 Both</button>
          <button type="button" class="qa-chip-btn" data-feed="bottle">🍼 Bottle</button>
        </div>
        <div class="qk-row">
          <label>Bottle ml (optional)
            <input type="number" id="fdAmount" min="0" step="1" placeholder="e.g. 60">
          </label>
          <label>Duration min (optional)
            <input type="number" id="fdDuration" min="0" step="1" placeholder="e.g. 15">
          </label>
        </div>
        <div class="ct-meta" id="fdMeta"></div>
      </div>
    `;
    container.appendChild(card);
  }

  // Wire feeding buttons (only once — check via flag)
  const feedingCard = document.getElementById('feedingQuickCard');
  if (feedingCard && feedingCard.dataset.bound !== '1') {
    feedingCard.dataset.bound = '1';
    feedingCard.querySelectorAll('.qa-chip-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const method = btn.dataset.feed; // 'breast' | 'bottle'
        const side = btn.dataset.side || '';
        const amount = feedingCard.querySelector('#fdAmount').value.trim();
        const duration = feedingCard.querySelector('#fdDuration').value.trim();

        const today = todayISO();
        const recs = quickState.allRecords || [];
        const now = new Date();
        const record = {
          id: generateId(),
          date: today,
          month: quickPostpartumMonth(recs),
          type: 'feeding',
          data: {
            method,
            ...(side ? { side } : {}),
            ...(amount ? { amount_ml: amount } : {}),
            ...(duration ? { duration_minutes: duration } : {})
          },
          note: '',
          by: quickState.role || 'other',
          created_at: now.toISOString()
        };

        const origText = btn.textContent;
        btn.disabled = true;
        btn.textContent = 'Saving…';
        try {
          await quickAppendRecord(record);
          feedingCard.querySelector('#fdAmount').value = '';
          feedingCard.querySelector('#fdDuration').value = '';
          feedingCard.querySelector('#fdStatus').textContent = 'Saved';
          refreshFeedingMeta();
        } catch (err) {
          console.error(err);
          alert('Feed save failed: ' + err.message);
        } finally {
          btn.disabled = false;
          btn.textContent = origText;
        }
      });
    });
  }

  function refreshFeedingMeta() {
    const card = document.getElementById('feedingQuickCard');
    if (!card) return;
    const metaEl = card.querySelector('#fdMeta');
    const feeds = (quickState.allRecords || []).filter(r => r.type === 'feeding');
    if (!feeds.length) {
      metaEl.textContent = 'Tap a button to log a feed.';
      return;
    }
    feeds.sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
    const last = feeds[0];
    const d = last.data || {};
    const parts = [];
    if (d.method) parts.push(d.method);
    if (d.side) parts.push(d.side === 'both' ? 'both sides' : d.side === 'L' ? 'Left' : d.side === 'R' ? 'Right' : d.side);
    if (d.amount_ml) parts.push(`${d.amount_ml} ml`);
    if (d.duration_minutes) parts.push(`${d.duration_minutes} min`);
    const ago = last.created_at ? formatRelativeAgo(last.created_at) : '';
    metaEl.textContent = `Last feed: ${parts.join(' · ') || 'Feed'}${ago ? ' · ' + ago : ''}`;
  }
  refreshFeedingMeta();

  /* --- Sleep Timer --- */
  if (!existingSleep) {
    const card = document.createElement('div');
    card.id = 'sleepTimerCard';
    card.className = 'qa-card qa-sleep';
    card.innerHTML = `
      <div class="qa-head">
        <div class="qa-title-row">
          <span class="qa-icon">😴</span>
          <span class="qa-title">Sleep Timer</span>
        </div>
        <span class="qa-status" id="slStatus">Idle</span>
      </div>
      <div class="qa-body">
        <div class="ct-timer" id="slTimer" aria-live="polite">00:00</div>
        <div class="ct-meta" id="slMeta">Tap Start when baby falls asleep.</div>
        <div class="ct-actions">
          <button type="button" class="ct-btn ct-start" id="slStartBtn">▶ Start</button>
          <button type="button" class="ct-btn ct-stop" id="slStopBtn" style="display:none;">■ Stop</button>
        </div>
        <div class="ct-stats" id="slStats"></div>
      </div>
    `;
    container.appendChild(card);
  }

  const sleepCard = document.getElementById('sleepTimerCard');
  const slStartBtn = sleepCard.querySelector('#slStartBtn');
  const slStopBtn = sleepCard.querySelector('#slStopBtn');
  const slTimer = sleepCard.querySelector('#slTimer');
  const slMeta = sleepCard.querySelector('#slMeta');
  const slStatus = sleepCard.querySelector('#slStatus');
  const slStats = sleepCard.querySelector('#slStats');

  function fmtSleepTimer(ms) {
    const s = Math.floor(ms / 1000);
    const hh = String(Math.floor(s / 3600)).padStart(2, '0');
    const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
    const ss = String(s % 60).padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
  }

  function stopSleepLoop() {
    if (quickState.sleepTimerIntervalId) {
      clearInterval(quickState.sleepTimerIntervalId);
      quickState.sleepTimerIntervalId = null;
    }
  }

  function refreshSleepStats() {
    const today = todayISO();
    const sleeps = (quickState.allRecords || []).filter(r => r.type === 'sleep' && r.date === today);
    let totalMin = 0;
    sleeps.forEach(r => {
      const m = parseInt(r.data && r.data.duration_minutes, 10);
      if (!isNaN(m) && m > 0) totalMin += m;
    });
    if (!totalMin) { slStats.textContent = ''; return; }
    const h = Math.floor(totalMin / 60);
    const mm = totalMin % 60;
    slStats.textContent = `Today total: ${h ? h + 'h ' : ''}${mm}m (${sleeps.length} sleep${sleeps.length === 1 ? '' : 's'})`;
  }

  slStartBtn.addEventListener('click', () => {
    if (quickState.lastSleepStartMs) return;
    quickState.lastSleepStartMs = Date.now();
    slStartBtn.style.display = 'none';
    slStopBtn.style.display = '';
    slStatus.textContent = 'Sleeping';
    slStatus.classList.add('running');

    const startedAt = new Date();
    slMeta.textContent = `Started at ${formatTime(`${String(startedAt.getHours()).padStart(2,'0')}:${String(startedAt.getMinutes()).padStart(2,'0')}`)}`;

    slTimer.textContent = '00:00:00';
    stopSleepLoop();
    quickState.sleepTimerIntervalId = setInterval(() => {
      if (!quickState.lastSleepStartMs) return;
      slTimer.textContent = fmtSleepTimer(Date.now() - quickState.lastSleepStartMs);
    }, 250);
  });

  slStopBtn.addEventListener('click', async () => {
    if (!quickState.lastSleepStartMs) return;
    const startMs = quickState.lastSleepStartMs;
    const durMs = Date.now() - startMs;
    const durMin = Math.max(1, Math.round(durMs / 60000));

    stopSleepLoop();
    quickState.lastSleepStartMs = null;

    const startedAt = new Date(startMs);
    const endedAt = new Date();
    const startHHMM = `${String(startedAt.getHours()).padStart(2,'0')}:${String(startedAt.getMinutes()).padStart(2,'0')}`;
    const endHHMM = `${String(endedAt.getHours()).padStart(2,'0')}:${String(endedAt.getMinutes()).padStart(2,'0')}`;

    const today = todayISO();
    const recs = quickState.allRecords || [];
    const record = {
      id: generateId(),
      date: today,
      month: quickPostpartumMonth(recs),
      type: 'sleep',
      data: {
        start_time: startHHMM,
        end_time: endHHMM,
        duration_minutes: String(durMin)
      },
      note: '',
      by: quickState.role || 'other',
      created_at: new Date().toISOString()
    };

    try {
      await quickAppendRecord(record);
      slTimer.textContent = fmtSleepTimer(durMs);
      slMeta.textContent = `Saved — slept ${durMin} min (${formatTime(startHHMM)} → ${formatTime(endHHMM)})`;
      slStatus.textContent = 'Saved';
      slStatus.classList.remove('running');
      slStartBtn.style.display = '';
      slStopBtn.style.display = 'none';
      refreshSleepStats();
    } catch (err) {
      console.error('Sleep save failed:', err);
      alert('Could not save sleep: ' + err.message);
      slTimer.textContent = '00:00:00';
      slMeta.textContent = 'Save failed — try again.';
      slStatus.textContent = 'Idle';
      slStatus.classList.remove('running');
      slStartBtn.style.display = '';
      slStopBtn.style.display = 'none';
    }
  });
  refreshSleepStats();
  quickState._refreshSleepStats = refreshSleepStats;

  /* --- Diaper Quick-Log --- */
  if (!existingDiaper) {
    const card = document.createElement('div');
    card.id = 'diaperQuickCard';
    card.className = 'qa-card qa-diaper';
    card.innerHTML = `
      <div class="qa-head">
        <div class="qa-title-row">
          <span class="qa-icon">🧷</span>
          <span class="qa-title">Diaper Quick-Log</span>
        </div>
        <span class="qa-status" id="dpStatus">Ready</span>
      </div>
      <div class="qa-body">
        <div class="qa-btn-row">
          <button type="button" class="qa-chip-btn" data-diaper="wet">💧 Wet</button>
          <button type="button" class="qa-chip-btn" data-diaper="dirty">💩 Dirty</button>
          <button type="button" class="qa-chip-btn" data-diaper="both">🔀 Mixed</button>
        </div>
        <div class="ct-meta" id="dpMeta"></div>
      </div>
    `;
    container.appendChild(card);
  }

  const diaperCard = document.getElementById('diaperQuickCard');
  if (diaperCard && diaperCard.dataset.bound !== '1') {
    diaperCard.dataset.bound = '1';
    diaperCard.querySelectorAll('.qa-chip-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const kind = btn.dataset.diaper;
        const today = todayISO();
        const recs = quickState.allRecords || [];
        const record = {
          id: generateId(),
          date: today,
          month: quickPostpartumMonth(recs),
          type: 'diaper',
          data: { kind },
          note: '',
          by: quickState.role || 'other',
          created_at: new Date().toISOString()
        };
        const origText = btn.textContent;
        btn.disabled = true;
        btn.textContent = 'Saving…';
        try {
          await quickAppendRecord(record);
          diaperCard.querySelector('#dpStatus').textContent = 'Saved';
          refreshDiaperMeta();
        } catch (err) {
          console.error(err);
          alert('Diaper save failed: ' + err.message);
        } finally {
          btn.disabled = false;
          btn.textContent = origText;
        }
      });
    });
  }

  function refreshDiaperMeta() {
    const card = document.getElementById('diaperQuickCard');
    if (!card) return;
    const metaEl = card.querySelector('#dpMeta');
    const diapers = (quickState.allRecords || []).filter(r => r.type === 'diaper');
    if (!diapers.length) {
      metaEl.textContent = 'Tap a button to log a diaper.';
      return;
    }
    const today = todayISO();
    const todayDiapers = diapers.filter(r => r.date === today);
    diapers.sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
    const last = diapers[0];
    const kind = (last.data && last.data.kind) ? last.data.kind : 'diaper';
    const ago = last.created_at ? formatRelativeAgo(last.created_at) : '';
    metaEl.textContent = `Today: ${todayDiapers.length} diaper${todayDiapers.length === 1 ? '' : 's'} · Last: ${kind}${ago ? ' · ' + ago : ''}`;
  }
  refreshDiaperMeta();
  quickState._refreshDiaperMeta = refreshDiaperMeta;

  function quickPostpartumMonth(records) {
    if (!records || !records.length) return 'postpartum_month_1';
    const sorted = [...records].sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return (b.created_at || '').localeCompare(a.created_at || '');
    });
    return sorted[0].month || 'postpartum_month_1';
  }
}

/* ============================================================
   Master refresh
   ============================================================ */

function renderQuickActions(records, container) {
  const quickCard = document.getElementById('quickActionsCard');
  if (quickCard) quickCard.style.display = '';

  quickState.allRecords = records || [];

  const delivered = typeof isBabyDelivered === 'function' && isBabyDelivered(quickState.allRecords);

  if (delivered) {
    // Postpartum: hide pre-birth cards
    const preContraction = document.getElementById('contractionCard');
    const preKicks = document.getElementById('quickKicksCard');
    if (preContraction) preContraction.style.display = 'none';
    if (preKicks) preKicks.style.display = 'none';
  } else {
    // Pre-birth: show pre-birth cards
    const preContraction = document.getElementById('contractionCard');
    if (preContraction) preContraction.style.display = '';
    initQuickAddKicks();
    if (quickState._refreshContractionStats) {
      quickState._refreshContractionStats();
    }
  }

  // Init postpartum actions (will no-op if not delivered)
  initPostpartumQuickActions();

  // Refresh meta lines after records change
  if (delivered) {
    const feedingCard = document.getElementById('feedingQuickCard');
    if (feedingCard) {
      // Trigger meta refresh via a small re-render — handled inside init
    }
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