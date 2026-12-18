// js/excel.js
function exportToExcel(records) {
  if (!records.length) {
    alert('No records to export.');
    return;
  }
  const wb = XLSX.utils.book_new();
  const byMonth = {};
  records.forEach(r => {
    const m = r.month || 'other';
    if (!byMonth[m]) byMonth[m] = [];
    byMonth[m].push(r);
  });

  Object.keys(byMonth).sort().forEach(month => {
    const rows = byMonth[month].map(r => ({
      'Date': r.date,
      'Type': r.type,
      'Data': JSON.stringify(r.data || {}),
      'Note': r.note || '',
      'By': r.by || '',
      'Created At': r.created_at || ''
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const sheetName = month.replace('pregnancy_', 'Preg_M').replace('postpartum_', 'Post_M').slice(0, 31);
    XLSX.utils.book_append_sheet(wb, ws, sheetName, true);
  });

  XLSX.writeFile(wb, `baby_tracker_${new Date().toISOString().slice(0,10)}.xlsx`);
}