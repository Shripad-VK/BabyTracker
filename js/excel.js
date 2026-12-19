// js/excel.js
function exportToExcel(records) {
  if (!records.length) {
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

    // Build unified columns across all records in this month:
    // fixed: Date, Type, Note, By, Created At
    // dynamic: one column per field key encountered, prefixed with type?
    // To keep it readable, we use a generic "Details" column with key: value pairs
    // formatted with human-readable field labels.

    const rows = monthRecords.map(r => {
      const details = [];
      Object.entries(r.data || {}).forEach(([k, v]) => {
        if (k === 'image_file_id' || k === 'image_name') return;
        const lbl = fieldLabel(r.type, k);
        const val = formatFieldValue(r.type, k, v);
        details.push(`${lbl}: ${val}`);
      });
      if (r.data && r.data.image_file_id) {
        details.push(`Image: ${r.data.image_name || r.data.image_file_id}`);
      }
      return {
        'Date': formatDate(r.date),
        'Type': RECORD_TYPES[r.type] ? RECORD_TYPES[r.type].label : r.type,
        'Details': details.join(' | '),
        'Note': r.note || '',
        'By': r.by || '',
        'Created At': formatDateTime(r.created_at)
      };
    });

    const ws = XLSX.utils.json_to_sheet(rows, {
      header: ['Date', 'Type', 'Details', 'Note', 'By', 'Created At']
    });

    // Header styling (SheetJS community edition has limited style support;
    // bold headers via cell style only work in pro, so we just set widths).
    ws['!cols'] = [
      { wch: 12 },  // Date
      { wch: 28 },  // Type
      { wch: 60 },  // Details
      { wch: 30 },  // Note
      { wch: 12 },  // By
      { wch: 22 }   // Created At
    ];

    // Freeze header row (this works in community edition via !freeze)
    ws['!freeze'] = { xSplit: 0, ySplit: 1 };

    const sheetName = month
      .replace('pregnancy_month_', 'Preg_M')
      .replace('postpartum_month_', 'Post_M')
      .slice(0, 31);
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
  });

  // Filename uses DD-MM-YYYY
  const now = new Date();
  const d = String(now.getDate()).padStart(2, '0');
  const mo = String(now.getMonth() + 1).padStart(2, '0');
  const y = now.getFullYear();
  XLSX.writeFile(wb, `baby_tracker_${d}-${mo}-${y}.xlsx`);
}