// js/excel.js — v2 (options + Drive links + printable summary)
function exportToExcel(records, options) {
  options = options || {};
  const includeLinks = options.includeLinks !== false; // default true

  if (!records || !records.length) {
    alert('No records to export.');
    return;
  }

  const wb = XLSX.utils.book_new();

  // ---------- Summary sheet ----------
  const byMonth = {};
  const byType = {};
  records.forEach(r => {
    const m = r.month || 'other';
    if (!byMonth[m]) byMonth[m] = [];
    byMonth[m].push(r);
    const t = r.type || 'unknown';
    byType[t] = (byType[t] || 0) + 1;
  });

  const dates = records.map(r => r.date).filter(Boolean).sort();
  const minDate = dates[0] || '';
  const maxDate = dates[dates.length - 1] || '';

  const summaryRows = [];
  summaryRows.push({ 'Metric': 'Total Records', 'Value': String(records.length) });
  summaryRows.push({ 'Metric': 'Date Range', 'Value': `${formatDate(minDate)} to ${formatDate(maxDate)}` });
  summaryRows.push({ 'Metric': 'Generated On', 'Value': formatDateTime(new Date().toISOString()) });
  summaryRows.push({ 'Metric': '', 'Value': '' });
  summaryRows.push({ 'Metric': 'Records per Month', 'Value': '' });
  Object.keys(byMonth).sort().forEach(m => {
    summaryRows.push({ 'Metric': monthLabel(m), 'Value': String(byMonth[m].length) });
  });
  summaryRows.push({ 'Metric': '', 'Value': '' });
  summaryRows.push({ 'Metric': 'Records per Type', 'Value': '' });
  Object.entries(byType).sort((a, b) => b[1] - a[1]).forEach(([t, count]) => {
    const label = RECORD_TYPES[t] ? RECORD_TYPES[t].label : t;
    summaryRows.push({ 'Metric': label, 'Value': String(count) });
  });

  const wsSummary = XLSX.utils.json_to_sheet(summaryRows);
  wsSummary['!cols'] = [{ wch: 38 }, { wch: 38 }];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Summary');

  // ---------- Per-month sheets ----------
  Object.keys(byMonth).sort().forEach(month => {
    const monthRecords = [...byMonth[month]].sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return (a.created_at || '').localeCompare(b.created_at || '');
    });

    const rows = monthRecords.map(r => {
      const details = [];
      Object.entries(r.data || {}).forEach(([k, v]) => {
        if (k === 'image_file_id' || k === 'image_name') return;
        const lbl = fieldLabel(r.type, k);
        const val = formatFieldValue(r.type, k, v);
        details.push(`${lbl}: ${val}`);
      });

      const row = {
        'Date': formatDate(r.date),
        'Type': RECORD_TYPES[r.type] ? RECORD_TYPES[r.type].label : r.type,
        'Details': details.join(' | '),
        'Note': r.note || '',
        'By': r.by || '',
        'Created At': formatDateTime(r.created_at)
      };

      if (includeLinks) {
        row['Image Link'] = (r.data && r.data.image_file_id)
          ? `https://drive.google.com/open?id=${r.data.image_file_id}`
          : '';
      }
      return row;
    });

    const headers = ['Date', 'Type', 'Details', 'Note', 'By', 'Created At'];
    if (includeLinks) headers.push('Image Link');

    const ws = XLSX.utils.json_to_sheet(rows, { header: headers });

    ws['!cols'] = [
      { wch: 12 },
      { wch: 28 },
      { wch: 60 },
      { wch: 30 },
      { wch: 12 },
      { wch: 22 },
      ...(includeLinks ? [{ wch: 60 }] : [])
    ];
    ws['!freeze'] = { xSplit: 0, ySplit: 1 };

    const sheetName = month
      .replace('pregnancy_month_', 'Preg_M')
      .replace('postpartum_month_', 'Post_M')
      .slice(0, 31);
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
  });

  const now = new Date();
  const d = String(now.getDate()).padStart(2, '0');
  const mo = String(now.getMonth() + 1).padStart(2, '0');
  const y = now.getFullYear();
  XLSX.writeFile(wb, `baby_tracker_${d}-${mo}-${y}.xlsx`);
}

/* ============================================================
   Printable one-page PDF summary (last 30 days)
   ============================================================ */

function buildPdfSummaryHtml(records) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const cutoff = new Date(today);
  cutoff.setDate(today.getDate() - 29);

  const inRange = (records || []).filter(r => {
    const m = String(r.date || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return false;
    const d = new Date(+m[1], +m[2] - 1, +m[3]);
    d.setHours(0, 0, 0, 0);
    return d >= cutoff && d <= today;
  }).sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return (b.created_at || '').localeCompare(a.created_at || '');
  });

  const stats = computeDashboard(records || []);
  const birthCard = buildBirthCardText(stats.birthInfo);

  const rowsHtml = inRange.map(r => {
    const meta = humanTypeMeta(r.type);
    const human = buildHumanSummary(r);
    const who = roleAvatar(r.by);
    const note = (r.note || '').trim();
    const summary = note && (r.type === 'ultrasound' || r.type === 'checkup')
      ? note
      : human.summary;
    const details = human.details || '';
    return `
      <tr>
        <td class="p-date">${escapeHtml(formatDate(r.date))}</td>
        <td class="p-type"><span class="p-icon">${meta.icon}</span> ${escapeHtml(meta.title)}</td>
        <td class="p-summary">
          <b>${escapeHtml(summary)}</b>
          ${details ? `<div class="p-detail">${escapeHtml(details)}</div>` : ''}
          ${(note && note !== summary) ? `<div class="p-note">${escapeHtml(note)}</div>` : ''}
        </td>
        <td class="p-by">${escapeHtml(who.label)}</td>
      </tr>
    `;
  }).join('');

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<title>Baby Tracker — Last 30 Days Summary</title>
<style>
  @page { margin: 14mm; }
  * { box-sizing: border-box; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #1a2233; margin: 0; padding: 0; }
  h1 { font-size: 20pt; margin: 0 0 4pt; }
  .sub { color: #5b6b85; font-size: 10pt; margin-bottom: 12pt; }
  .stats { display: flex; flex-wrap: wrap; gap: 8pt; margin-bottom: 14pt; }
  .stat { border: 1px solid #d7dfeb; border-radius: 8pt; padding: 8pt 10pt; min-width: 120pt; }
  .stat-label { font-size: 8pt; letter-spacing: .06em; text-transform: uppercase; color: #7b8aa3; font-weight: 700; }
  .stat-val { font-size: 13pt; font-weight: 800; margin-top: 2pt; }
  .stat-sub { font-size: 9pt; color: #5b6b85; margin-top: 1pt; }
  table { width: 100%; border-collapse: collapse; font-size: 10pt; }
  th { text-align: left; font-size: 8pt; letter-spacing: .06em; text-transform: uppercase; color: #7b8aa3; border-bottom: 1.5px solid #d7dfeb; padding: 6pt 4pt; }
  td { border-bottom: 1px solid #eef2f9; padding: 6pt 4pt; vertical-align: top; }
  .p-date { white-space: nowrap; font-weight: 700; width: 74pt; }
  .p-type { white-space: nowrap; width: 110pt; color: #5b6b85; font-weight: 700; }
  .p-icon { font-size: 11pt; }
  .p-summary b { font-size: 10.5pt; }
  .p-detail { color: #5b6b85; font-size: 9pt; margin-top: 2pt; }
  .p-note { color: #334155; font-style: italic; font-size: 9pt; margin-top: 2pt; }
  .p-by { white-space: nowrap; width: 60pt; color: #5b6b85; font-weight: 700; }
  .footer { margin-top: 14pt; font-size: 8pt; color: #94a3b8; text-align: right; }
</style>
</head>
<body>
  <h1>Baby Tracker — Last 30 Days</h1>
  <div class="sub">Generated ${escapeHtml(formatDateTime(new Date().toISOString()))}</div>

  <div class="stats">
    <div class="stat">
      <div class="stat-label">Current Stage</div>
      <div class="stat-val">${escapeHtml(stats.currentMonthLabel || '—')}</div>
    </div>
    <div class="stat">
      <div class="stat-label">Total Records</div>
      <div class="stat-val">${stats.total}</div>
    </div>
    <div class="stat">
      <div class="stat-label">Latest Weight</div>
      <div class="stat-val">${stats.latestWeight ? escapeHtml(String(stats.latestWeight.data.kg)) + ' kg' : '—'}</div>
      <div class="stat-sub">${stats.latestWeight ? formatDate(stats.latestWeight.date) : ''}</div>
    </div>
    <div class="stat">
      <div class="stat-label">Latest BP</div>
      <div class="stat-val">${stats.latestBP ? escapeHtml(String(stats.latestBP.data.systolic || '?')) + '/' + escapeHtml(String(stats.latestBP.data.diastolic || '?')) : '—'}</div>
      <div class="stat-sub">${stats.latestBP ? formatDate(stats.latestBP.date) : ''}</div>
    </div>
    <div class="stat">
      <div class="stat-label">${escapeHtml(birthCard.label)}</div>
      <div class="stat-val">${escapeHtml(birthCard.value)}</div>
      <div class="stat-sub">${escapeHtml(birthCard.sub)}</div>
    </div>
  </div>

  ${inRange.length ? `
  <table>
    <thead>
      <tr>
        <th>Date</th>
        <th>Type</th>
        <th>Summary</th>
        <th>By</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>` : `<p class="sub">No records in the last 30 days.</p>`}

  <div class="footer">Baby Tracker — family-only, generated from Google Drive data</div>
</body>
</html>`;
}

function printPdfSummary(records) {
  const html = buildPdfSummaryHtml(records);
  const w = window.open('', '_blank', 'width=900,height=700');
  if (!w) {
    alert('Please allow pop-ups to print the PDF summary.');
    return;
  }
  w.document.open();
  w.document.write(html);
  w.document.close();
  setTimeout(() => {
    try {
      w.focus();
      w.print();
    } catch (e) { /* noop */ }
  }, 400);
}