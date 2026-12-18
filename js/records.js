// js/records.js
const RECORD_TYPES = {
  // Pregnancy
  fetal_movement: { label: 'Fetal Movement (Kick Count)', fields: [
    { name: 'count', label: 'Count', type: 'number' },
    { name: 'duration_minutes', label: 'Duration (min)', type: 'number' }
  ]},
  contraction: { label: 'Contraction', fields: [
    { name: 'start_time', label: 'Start Time', type: 'time' },
    { name: 'duration_seconds', label: 'Duration (sec)', type: 'number' },
    { name: 'interval_minutes', label: 'Interval (min)', type: 'number' }
  ]},
  weight: { label: 'Weight', fields: [
    { name: 'kg', label: 'Weight (kg)', type: 'number', step: '0.1' }
  ]},
  blood_pressure: { label: 'Blood Pressure', fields: [
    { name: 'systolic', label: 'Systolic', type: 'number' },
    { name: 'diastolic', label: 'Diastolic', type: 'number' }
  ]},
  symptom: { label: 'Symptom', fields: [
    { name: 'name', label: 'Symptom', type: 'text' },
    { name: 'severity', label: 'Severity (1-5)', type: 'number' }
  ]},
  checkup: { label: 'Prenatal Checkup', fields: [
    { name: 'doctor', label: 'Doctor', type: 'text' },
    { name: 'notes', label: 'Notes', type: 'text' }
  ]},
  ultrasound: { label: 'Ultrasound / Scan', fields: [] },
  bump_photo: { label: 'Bump Photo', fields: [] },

  // Postpartum
  feeding: { label: 'Feeding', fields: [
    { name: 'method', label: 'Method (breast/bottle/solid)', type: 'text' },
    { name: 'amount_ml', label: 'Amount (ml)', type: 'number' },
    { name: 'side', label: 'Side (L/R/both)', type: 'text' },
    { name: 'duration_minutes', label: 'Duration (min)', type: 'number' }
  ]},
  sleep: { label: 'Sleep', fields: [
    { name: 'start_time', label: 'Start Time', type: 'time' },
    { name: 'end_time', label: 'End Time', type: 'time' },
    { name: 'duration_minutes', label: 'Duration (min)', type: 'number' }
  ]},
  diaper: { label: 'Diaper', fields: [
    { name: 'kind', label: 'Kind (wet/dirty/both)', type: 'text' }
  ]},
  pumping: { label: 'Pumping', fields: [
    { name: 'amount_ml', label: 'Amount (ml)', type: 'number' },
    { name: 'duration_minutes', label: 'Duration (min)', type: 'number' }
  ]},
  growth: { label: 'Growth', fields: [
    { name: 'weight_kg', label: 'Weight (kg)', type: 'number', step: '0.01' },
    { name: 'height_cm', label: 'Height (cm)', type: 'number', step: '0.1' },
    { name: 'head_cm', label: 'Head Circumference (cm)', type: 'number', step: '0.1' }
  ]},
  vaccine: { label: 'Vaccine', fields: [
    { name: 'name', label: 'Vaccine Name', type: 'text' },
    { name: 'dose', label: 'Dose', type: 'text' }
  ]},
  medication: { label: 'Medication', fields: [
    { name: 'name', label: 'Medication', type: 'text' },
    { name: 'dose', label: 'Dose', type: 'text' },
    { name: 'reason', label: 'Reason', type: 'text' }
  ]},
  milestone: { label: 'Milestone', fields: [
    { name: 'category', label: 'Category', type: 'text' },
    { name: 'description', label: 'Description', type: 'text' }
  ]}
};

const PREGNANCY_MONTHS = [
  'pregnancy_month_1','pregnancy_month_2','pregnancy_month_3',
  'pregnancy_month_4','pregnancy_month_5','pregnancy_month_6',
  'pregnancy_month_7','pregnancy_month_8','pregnancy_month_9'
];

const POSTPARTUM_MONTHS = [
  'postpartum_month_1','postpartum_month_2','postpartum_month_3',
  'postpartum_month_4','postpartum_month_5','postpartum_month_6',
  'postpartum_month_7','postpartum_month_8','postpartum_month_9',
  'postpartum_month_10','postpartum_month_11','postpartum_month_12'
];

function generateId() {
  return 'r_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
}

function buildMonthOptions(selectEl) {
  selectEl.innerHTML = '';
  const optGroupPreg = document.createElement('optgroup');
  optGroupPreg.label = 'Pregnancy';
  PREGNANCY_MONTHS.forEach(m => {
    const o = document.createElement('option');
    o.value = m;
    o.textContent = 'Pregnancy — Month ' + m.split('_').pop();
    optGroupPreg.appendChild(o);
  });
  selectEl.appendChild(optGroupPreg);
  const optGroupPost = document.createElement('optgroup');
  optGroupPost.label = 'Postpartum';
  POSTPARTUM_MONTHS.forEach(m => {
    const o = document.createElement('option');
    o.value = m;
    o.textContent = 'Postpartum — Month ' + m.split('_').pop();
    optGroupPost.appendChild(o);
  });
  selectEl.appendChild(optGroupPost);
}

function buildTypeOptions(selectEl) {
  selectEl.innerHTML = '';
  Object.entries(RECORD_TYPES).forEach(([key, def]) => {
    const o = document.createElement('option');
    o.value = key;
    o.textContent = def.label;
    selectEl.appendChild(o);
  });
}

function buildDynamicFields(typeKey, container) {
  container.innerHTML = '';
  const def = RECORD_TYPES[typeKey];
  if (!def) return;
  def.fields.forEach(f => {
    const label = document.createElement('label');
    label.textContent = f.label;
    const input = document.createElement('input');
    input.type = f.type;
    if (f.step) input.step = f.step;
    input.name = f.name;
    input.dataset.fieldName = f.name;
    label.appendChild(input);
    container.appendChild(label);
  });
}

function collectDynamicFields(container) {
  const data = {};
  container.querySelectorAll('input[data-field-name]').forEach(inp => {
    if (inp.value !== '') data[inp.dataset.fieldName] = inp.value;
  });
  return data;
}

function renderRecords(records, container) {
  if (!records.length) {
    container.innerHTML = '<p class="muted">No records yet.</p>';
    return;
  }
  const sorted = [...records].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return (b.created_at || '').localeCompare(a.created_at || '');
  });
  container.innerHTML = '';
  sorted.forEach(r => {
    const div = document.createElement('div');
    div.className = 'record';
    const def = RECORD_TYPES[r.type];
    const typeLabel = def ? def.label : r.type;
    const dataStr = Object.entries(r.data || {})
      .map(([k, v]) => `${k}: ${v}`).join(', ');
    div.innerHTML = `
      <div class="meta">${r.date} · ${typeLabel} · by ${r.by}</div>
      <div class="body">${dataStr || '(no data)'}</div>
      ${r.note ? `<div class="note">${escapeHtml(r.note)}</div>` : ''}
    `;
    container.appendChild(div);
  });
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  }[c]));
}