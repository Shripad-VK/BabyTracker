// js/records.js — v22 (Postpartum dashboard auto-switch + feeding/sleep/diaper stats)
console.log('[records.js] v22 loaded — postpartum dashboard cards');

const RECORD_TYPES = {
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
  ]},
  birth_details: { label: 'Birth Details', fields: [
    { name: 'gender', label: 'Gender (Boy / Girl)', type: 'text' },
    { name: 'baby_name', label: 'Baby Name', type: 'text' },
    { name: 'birth_date', label: 'Birth Date', type: 'date' },
    { name: 'birth_time', label: 'Birth Time', type: 'time' },
    { name: 'weight_kg', label: 'Birth Weight (kg)', type: 'number', step: '0.01' },
    { name: 'height_cm', label: 'Birth Length (cm)', type: 'number', step: '0.1' },
    { name: 'head_cm', label: 'Head Circumference (cm)', type: 'number', step: '0.1' },
    { name: 'blood_group', label: 'Blood Group', type: 'text' },
    { name: 'delivery_type', label: 'Delivery Type (Normal / C-section)', type: 'text' },
    { name: 'hospital', label: 'Hospital', type: 'text' },
    { name: 'doctor', label: 'Doctor', type: 'text' },
    { name: 'apgar_1min', label: 'APGAR 1 min', type: 'number' },
    { name: 'apgar_5min', label: 'APGAR 5 min', type: 'number' },
    { name: 'notes', label: 'Notes', type: 'text' }
  ]},
  appointment: { label: 'Doctor Appointment', fields: [
    { name: 'patient', label: 'Patient (Mother / Baby / Both)', type: 'text' },
    { name: 'doctor', label: 'Doctor Name', type: 'text' },
    { name: 'specialty', label: 'Specialty (Gynaecologist / Paediatrician etc.)', type: 'text' },
    { name: 'hospital', label: 'Hospital / Clinic', type: 'text' },
    { name: 'purpose', label: 'Purpose (Scan / Checkup / Vaccine etc.)', type: 'text' },
    { name: 'appointment_time', label: 'Appointment Time', type: 'time' },
    { name: 'notes', label: 'Notes / Questions to ask', type: 'text' }
  ]},
  id_proof: { label: 'ID Proof (Aadhaar / PAN etc.)', fields: [
    { name: 'holder', label: 'Whose ID (Mother / Father / Child)', type: 'text' },
    { name: 'proof_type', label: 'Document Type (Aadhaar / PAN / Passport etc.)', type: 'text' },
    { name: 'document_number', label: 'Document Number', type: 'text' },
    { name: 'issued_date', label: 'Issued Date', type: 'date' },
    { name: 'expiry_date', label: 'Expiry Date (if any)', type: 'date' },
    { name: 'issued_by', label: 'Issued By / Authority', type: 'text' },
    { name: 'notes', label: 'Notes (address / linked mobile etc.)', type: 'text' }
  ]},
  hospital_bag: { label: 'Hospital Bag', fields: [] },
  todo_checklist: { label: 'To-Do / Shopping', fields: [] }
};

const DEFAULT_BAG_ITEMS = [
  "Mother's clothes & maternity gowns",
  "Sanitary / maternity pads",
  "Nursing bras & breast pads",
  "Toiletries (toothbrush, soap, towel, comb)",
  "ID cards (Aadhaar, insurance, hospital card)",
  "Insurance / cash / UPI phone",
  "Phone charger & power bank",
  "Baby clothes (3–4 sets, cap, mittens, booties)",
  "Baby blankets / swaddle",
  "Baby diapers & wipes",
  "Baby feeding bottle / formula (if needed)",
  "Snacks / water bottle for partner",
  "Discharge papers & scan reports folder"
];

const DEFAULT_TODO_ITEMS = [
  "Birth certificate registration",
  "Aadhaar / insurance / ID documents for baby",
  "Paediatrician first visit booked",
  "Diapers & wipes stock (newborn size)",
  "Baby bath tub & mild baby soap / shampoo",
  "Baby massage oil / moisturiser",
  "Baby nail cutter & soft brush / comb",
  "Baby towel (2–3 soft hooded towels)",
  "Baby clothes & swaddle stock",
  "Cradle / cot / baby bed sheet set",
  "Diaper bag for outings & hospital return",
  "Paracetamol drops / saline drops (ask doctor)",
  "Vaccination schedule noted",
  "Feeding bottle & steriliser (if needed)",
  "Hand sanitiser & masks for visitors",
  "Car seat / infant carrier (when travelling)"
];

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

/* Permissions */

function canEditRecords(role) {
  const r = String(role || '').toLowerCase();
  return r === 'mother' || r === 'father';
}

function canDeleteRecords(role) {
  return canEditRecords(role);
}

/* Date / Time Formatters */

function pad2(n) { return String(n).padStart(2, '0'); }

function formatDate(isoDate) {
  if (!isoDate) return '';
  const m = String(isoDate).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return String(isoDate);
  return `${m[3]}-${m[2]}-${m[1]}`;
}

function formatDateHuman(isoDate) {
  if (!isoDate) return '';
  const m = String(isoDate).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return String(isoDate);
  const y = +m[1], mo = +m[2], d = +m[3];
  const target = new Date(y, mo - 1, d);
  const today = new Date(); today.setHours(0,0,0,0);
  const diffDays = Math.round((today - target) / 86400000);
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const short = `${d} ${months[mo-1]} ${y}`;
  if (diffDays === 0) return `Today · ${short}`;
  if (diffDays === 1) return `Yesterday · ${short}`;
  if (diffDays === 2) return `2 days ago · ${short}`;
  if (diffDays >= 3 && diffDays <= 6) return `${days[target.getDay()]} · ${short}`;
  return short;
}

function formatDateHumanFuture(isoDate) {
  if (!isoDate) return '';
  const m = String(isoDate).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return String(isoDate);
  const y = +m[1], mo = +m[2], d = +m[3];
  const target = new Date(y, mo - 1, d);
  const today = new Date(); today.setHours(0,0,0,0);
  const diffDays = Math.round((target - today) / 86400000);
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const short = `${d} ${months[mo-1]} ${y}`;
  if (diffDays === 0) return `Today · ${short}`;
  if (diffDays === 1) return `Tomorrow · ${short}`;
  if (diffDays === 2) return `In 2 days · ${short}`;
  if (diffDays >= 3 && diffDays <= 6) return `${days[target.getDay()]} · ${short}`;
  return short;
}

function formatTime(hhmm) {
  if (!hhmm) return '';
  const m = String(hhmm).match(/^(\d{1,2}):(\d{2})/);
  if (!m) return String(hhmm);
  let h = parseInt(m[1], 10);
  const min = m[2];
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12;
  if (h === 0) h = 12;
  return `${pad2(h)}:${min} ${ampm}`;
}

function formatDateTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return String(iso);
  const day = pad2(d.getDate());
  const month = pad2(d.getMonth() + 1);
  const year = d.getFullYear();
  let h = d.getHours();
  const min = pad2(d.getMinutes());
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12;
  if (h === 0) h = 12;
  return `${day}-${month}-${year} ${pad2(h)}:${min} ${ampm}`;
}

function formatRelativeAgo(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const diffSec = Math.round((Date.now() - d.getTime()) / 1000);
  if (diffSec < 60) return 'just now';
  const m = Math.floor(diffSec / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const days = Math.floor(h / 24);
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days}d ago`;
  return formatDate(iso.slice(0, 10));
}

function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function yesterdayISO() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

/* Record Helpers */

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
    if (key === 'hospital_bag' || key === 'todo_checklist') return;
    const o = document.createElement('option');
    o.value = key;
    o.textContent = def.label;
    selectEl.appendChild(o);
  });
}

function buildTypeFilterOptions(selectEl, records, onlyWithImages) {
  if (!selectEl) return;
  const currentVal = selectEl.value || 'all';
  const present = new Set();
  records.forEach(r => {
    if (!r || !r.type) return;
    if (r.type === 'hospital_bag' || r.type === 'todo_checklist') return;
    if (onlyWithImages && !(r.data && r.data.image_file_id)) return;
    present.add(r.type);
  });

  const options = Array.from(present).sort((a, b) => {
    const la = RECORD_TYPES[a] ? RECORD_TYPES[a].label : a;
    const lb = RECORD_TYPES[b] ? RECORD_TYPES[b].label : b;
    return la.localeCompare(lb);
  });

  selectEl.innerHTML = '';
  const allOpt = document.createElement('option');
  allOpt.value = 'all';
  allOpt.textContent = 'All Types';
  selectEl.appendChild(allOpt);

  options.forEach(typeKey => {
    const o = document.createElement('option');
    o.value = typeKey;
    o.textContent = RECORD_TYPES[typeKey] ? RECORD_TYPES[typeKey].label : typeKey;
    selectEl.appendChild(o);
  });

  if (Array.from(selectEl.options).some(o => o.value === currentVal)) {
    selectEl.value = currentVal;
  } else {
    selectEl.value = 'all';
  }
}

function buildAuthorFilterOptions(selectEl, records) {
  if (!selectEl) return;
  const currentVal = selectEl.value || 'all';
  const present = new Set();
  (records || []).forEach(r => {
    if (!r || !r.by) return;
    if (r.type === 'hospital_bag' || r.type === 'todo_checklist') return;
    present.add(String(r.by).toLowerCase());
  });

  const order = ['mother','father','grandma','grandpa','aunt','uncle','other'];
  const sorted = Array.from(present).sort((a, b) => {
    const ia = order.indexOf(a);
    const ib = order.indexOf(b);
    if (ia === -1 && ib === -1) return a.localeCompare(b);
    if (ia === -1) return 1;
    if (ib === -1) return -1;
    return ia - ib;
  });

  selectEl.innerHTML = '';
  const allOpt = document.createElement('option');
  allOpt.value = 'all';
  allOpt.textContent = 'All authors';
  selectEl.appendChild(allOpt);

  sorted.forEach(roleKey => {
    const o = document.createElement('option');
    o.value = roleKey;
    o.textContent = roleAvatar(roleKey).label;
    selectEl.appendChild(o);
  });

  if (Array.from(selectEl.options).some(o => o.value === currentVal)) {
    selectEl.value = currentVal;
  } else {
    selectEl.value = 'all';
  }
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

function fieldLabel(typeKey, fieldName) {
  const def = RECORD_TYPES[typeKey];
  if (def) {
    const f = def.fields.find(x => x.name === fieldName);
    if (f) return f.label;
  }
  return fieldName.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

function formatFieldValue(typeKey, fieldName, value) {
  const def = RECORD_TYPES[typeKey];
  const f = def ? def.fields.find(x => x.name === fieldName) : null;
  if (f && f.type === 'time') return formatTime(value);
  if (f && f.type === 'date') return formatDate(value);
  return value;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  }[c]));
}

/* Human-readable record rendering */

const TYPE_META = {
  fetal_movement: { icon: '🦶', title: 'Kick Count' },
  contraction:    { icon: '⏱️', title: 'Contraction' },
  weight:         { icon: '⚖️', title: 'Mom Weight' },
  blood_pressure: { icon: '❤️', title: 'Blood Pressure' },
  symptom:        { icon: '🩹', title: 'Symptom' },
  checkup:        { icon: '🩺', title: 'Prenatal Checkup' },
  ultrasound:     { icon: '📷', title: 'Scan Report' },
  bump_photo:     { icon: '🤰', title: 'Bump Photo' },
  feeding:        { icon: '🍼', title: 'Feeding' },
  sleep:          { icon: '😴', title: 'Sleep' },
  diaper:         { icon: '🧷', title: 'Diaper' },
  pumping:        { icon: '🥛', title: 'Pumping' },
  growth:         { icon: '📏', title: 'Growth Check' },
  vaccine:        { icon: '💉', title: 'Vaccine' },
  medication:     { icon: '💊', title: 'Medication' },
  milestone:      { icon: '🎉', title: 'Milestone' },
  birth_details:  { icon: '👶', title: 'Birth Details' },
  appointment:    { icon: '📅', title: 'Doctor Appointment' },
  id_proof:       { icon: '🪪', title: 'ID Proof' },
  hospital_bag:   { icon: '🧳', title: 'Hospital Bag' },
  todo_checklist: { icon: '🛒', title: 'To-Do / Shopping' }
};

function humanTypeMeta(typeKey) {
  if (TYPE_META[typeKey]) return TYPE_META[typeKey];
  const def = RECORD_TYPES[typeKey];
  return { icon: '📝', title: def ? def.label : typeKey };
}

function formatDurationShort(mins) {
  const n = parseInt(mins, 10);
  if (isNaN(n) || n <= 0) return '';
  if (n < 60) return `${n} min`;
  const h = Math.floor(n / 60);
  const m = n % 60;
  if (m === 0) return h === 1 ? '1 hour' : `${h} hours`;
  return `${h}h ${m}m`;
}

function buildHumanSummary(r) {
  const d = r.data || {};
  switch (r.type) {
    case 'fetal_movement': {
      const c = parseInt(d.count, 10);
      const dur = formatDurationShort(d.duration_minutes);
      return { summary: isNaN(c) ? 'Kick count recorded' : `${c} kicks`, details: dur ? `over ${dur}` : '' };
    }
    case 'contraction': {
      const st = formatTime(d.start_time);
      const dur = d.duration_seconds ? `${d.duration_seconds} sec` : '';
      const gap = d.interval_minutes ? `every ${d.interval_minutes} min` : '';
      return { summary: st ? `Started ${st}` : 'Contraction', details: [dur, gap].filter(Boolean).join(' · ') };
    }
    case 'weight': {
      const v = parseFloat(d.kg);
      return { summary: isNaN(v) ? 'Weight recorded' : `${v} kg`, details: '' };
    }
    case 'blood_pressure': {
      if (d.systolic || d.diastolic) return { summary: `${d.systolic || '?'} / ${d.diastolic || '?'}`, details: '' };
      return { summary: 'Blood pressure recorded', details: '' };
    }
    case 'growth': {
      const parts = [];
      if (d.weight_kg) parts.push(`${d.weight_kg} kg`);
      if (d.height_cm) parts.push(`${d.height_cm} cm`);
      if (d.head_cm) parts.push(`head ${d.head_cm} cm`);
      return { summary: parts.join(' · ') || 'Growth recorded', details: '' };
    }
    case 'symptom': {
      const name = d.name || 'Symptom';
      const sev = d.severity ? `severity ${d.severity}/5` : '';
      return { summary: name, details: sev };
    }
    case 'checkup': {
      const doc = d.doctor ? `Doctor: ${d.doctor}` : 'Checkup';
      return { summary: doc, details: d.notes || '' };
    }
    case 'ultrasound': return { summary: 'Scan report', details: '' };
    case 'bump_photo': return { summary: 'Bump photo', details: '' };
    case 'feeding': {
      const parts = [];
      if (d.method) parts.push(d.method);
      if (d.amount_ml) parts.push(`${d.amount_ml} ml`);
      if (d.side) parts.push(d.side === 'both' ? 'both sides' : d.side === 'L' ? 'left' : d.side === 'R' ? 'right' : d.side);
      const dur = formatDurationShort(d.duration_minutes);
      return { summary: parts.join(' · ') || 'Feeding recorded', details: dur ? `${dur}` : '' };
    }
    case 'sleep': {
      const st = formatTime(d.start_time);
      const en = formatTime(d.end_time);
      const dur = formatDurationShort(d.duration_minutes);
      return { summary: (st && en) ? `${st} → ${en}` : 'Sleep recorded', details: dur };
    }
    case 'diaper': return { summary: d.kind ? capitalize(d.kind) + ' diaper' : 'Diaper change', details: '' };
    case 'pumping': {
      const parts = [];
      if (d.amount_ml) parts.push(`${d.amount_ml} ml`);
      const dur = formatDurationShort(d.duration_minutes);
      if (dur) parts.push(dur);
      return { summary: parts.join(' · ') || 'Pumping recorded', details: '' };
    }
    case 'vaccine': {
      const parts = [];
      if (d.name) parts.push(d.name);
      if (d.dose) parts.push(d.dose);
      return { summary: parts.join(' · ') || 'Vaccine', details: '' };
    }
    case 'medication': {
      const parts = [];
      if (d.name) parts.push(d.name);
      if (d.dose) parts.push(d.dose);
      return { summary: parts.join(' · ') || 'Medication', details: d.reason || '' };
    }
    case 'milestone': {
      const parts = [];
      if (d.category) parts.push(d.category);
      if (d.description) parts.push(d.description);
      return { summary: parts.join(' — ') || 'Milestone', details: '' };
    }
    case 'birth_details': {
      const name = d.baby_name || 'Baby';
      const measures = [];
      if (d.gender) measures.push(d.gender);
      if (d.weight_kg) measures.push(`${d.weight_kg} kg`);
      if (d.height_cm) measures.push(`${d.height_cm} cm`);
      if (d.blood_group) measures.push(d.blood_group);
      const summaryLine = measures.length ? `${name} · ${measures.join(' · ')}` : name;
      const subParts = [];
      if (d.birth_date) subParts.push(`Born ${formatDate(d.birth_date)}`);
      if (d.birth_time) subParts.push(formatTime(d.birth_time));
      if (d.delivery_type) subParts.push(d.delivery_type);
      if (d.apgar_1min || d.apgar_5min) subParts.push(`Apgar ${d.apgar_1min || '?'}/${d.apgar_5min || '?'}`);
      if (d.hospital) subParts.push(d.hospital);
      if (d.doctor) subParts.push(`Dr. ${d.doctor}`);
      return { summary: summaryLine, details: subParts.join(' · ') };
    }
    case 'appointment': {
      const purpose = (d.purpose || '').trim();
      const doctor = (d.doctor || '').trim();
      const specialty = (d.specialty || '').trim();
      let summaryLine = '';
      if (purpose && doctor) summaryLine = `${purpose} — Dr. ${doctor}`;
      else if (purpose) summaryLine = purpose;
      else if (doctor) summaryLine = `Appointment with Dr. ${doctor}`;
      else summaryLine = 'Doctor appointment';
      const subParts = [];
      if (d.patient) subParts.push(`For ${d.patient}`);
      if (specialty && !purpose.toLowerCase().includes(specialty.toLowerCase())) subParts.push(specialty);
      if (d.hospital) subParts.push(d.hospital);
      if (d.appointment_time) subParts.push(formatTime(d.appointment_time));
      return { summary: summaryLine, details: subParts.join(' · ') };
    }
    case 'id_proof': {
      const holder = (d.holder || '').trim();
      const docType = (d.proof_type || '').trim();
      const num = (d.document_number || '').trim();
      const parts = [];
      if (holder) parts.push(holder);
      if (docType) parts.push(docType);
      let head = parts.join(' · ');
      if (num) head = head ? `${head} — ${num}` : num;
      const summary = head || 'ID proof';
      const subParts = [];
      if (d.issued_by) subParts.push(`Issued by ${d.issued_by}`);
      if (d.issued_date) subParts.push(`Issued ${formatDate(d.issued_date)}`);
      if (d.expiry_date) subParts.push(`Valid till ${formatDate(d.expiry_date)}`);
      if (d.notes) subParts.push(String(d.notes));
      return { summary, details: subParts.join(' · ') };
    }
    case 'hospital_bag':
    case 'todo_checklist': {
      const items = Array.isArray(d.items) ? d.items : [];
      const packed = items.filter(i => i && i.packed).length;
      const word = r.type === 'hospital_bag' ? 'packed' : 'done';
      return { summary: `${packed} / ${items.length} ${word}`, details: '' };
    }
    default: {
      const parts = Object.entries(d)
        .filter(([k, v]) => v != null && v !== '' && k !== 'image_file_id' && k !== 'image_name')
        .map(([k, v]) => `${fieldLabel(r.type, k)}: ${v}`);
      return { summary: parts[0] || 'Record', details: parts.slice(1).join(' · ') };
    }
  }
}

function capitalize(s) {
  s = String(s);
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

function roleAvatar(role) {
  const r = (role || '?').toLowerCase();
  const map = {
    mother: { label: 'Mother', short: 'M', color: '#ec4899' },
    father: { label: 'Father', short: 'F', color: '#3b82f6' },
    grandma: { label: 'Grandma', short: 'GM', color: '#a855f7' },
    grandpa: { label: 'Grandpa', short: 'GP', color: '#6366f1' },
    aunt: { label: 'Aunt', short: 'A', color: '#f59e0b' },
    uncle: { label: 'Uncle', short: 'U', color: '#10b981' },
    other: { label: 'Family', short: '?', color: '#64748b' }
  };
  return map[r] || { label: capitalize(role || 'Family'), short: '?', color: '#64748b' };
}

function buildRecordItemHtml(r, opts) {
  opts = opts || {};
  const canEdit = opts.canEdit !== false;
  const meta = humanTypeMeta(r.type);
  const human = buildHumanSummary(r);
  const who = roleAvatar(r.by);
  const hasImage = r.data && r.data.image_file_id;
  const note = (r.note || '').trim();
  const comments = Array.isArray(r.comments) ? r.comments : [];
  const commentCount = comments.length;

  let summaryLine = human.summary;
  if (note && (r.type === 'ultrasound' || r.type === 'checkup')) summaryLine = note;

  const detailPieces = [];
  if (human.details && !(note && r.type === 'ultrasound' && human.details === note)) detailPieces.push(human.details);
  const showNoteBelow = note && !(r.type === 'ultrasound' || r.type === 'checkup');

  const photoBtn = hasImage
    ? `<button type="button" class="rec-view-photo" data-record-id="${escapeHtml(r.id)}" aria-label="View attached photo">📎 View Photo</button>`
    : '';

  const commentBtn = `<button type="button" class="rec-action rec-comment" data-action="comments" data-record-id="${escapeHtml(r.id)}" aria-label="Comments">💬 ${commentCount > 0 ? commentCount : 'Comment'}</button>`;

  const editBtn = canEdit
    ? `<button type="button" class="rec-action rec-edit" data-action="edit" data-record-id="${escapeHtml(r.id)}" aria-label="Edit record">✏️ Edit</button>`
    : '';
  const delBtn = canEdit
    ? `<button type="button" class="rec-action rec-delete" data-action="delete" data-record-id="${escapeHtml(r.id)}" aria-label="Delete record">🗑️</button>`
    : '';

  let commentPreviewHtml = '';
  if (commentCount > 0) {
    const last = comments[comments.length - 1];
    const whoC = roleAvatar(last.by);
    commentPreviewHtml = `
      <div class="rec-comment-preview">
        <span class="rec-comment-who" style="color:${whoC.color}">${escapeHtml(whoC.label)}:</span>
        ${escapeHtml(last.text || '')}
      </div>
    `;
  }

  const dateHuman = r.type === 'appointment' ? formatDateHumanFuture(r.date) : formatDateHuman(r.date);

  return `
    <div class="rec-row" data-record-id="${escapeHtml(r.id)}" ${hasImage ? 'data-has-image="1"' : ''}>
      <div class="rec-icon" aria-hidden="true">${meta.icon}</div>
      <div class="rec-main">
        <div class="rec-head">
          <span class="rec-title">${escapeHtml(meta.title)}</span>
          <span class="rec-date">${escapeHtml(dateHuman)}</span>
        </div>
        <div class="rec-summary">${escapeHtml(summaryLine)}</div>
        ${detailPieces.length ? `<div class="rec-details">${detailPieces.map(escapeHtml).join(' · ')}</div>` : ''}
        ${showNoteBelow ? `<div class="rec-note">${escapeHtml(note)}</div>` : ''}
        ${commentPreviewHtml}
        <div class="rec-foot">
          <span class="rec-author">
            <span class="rec-avatar" style="background:${who.color}">${escapeHtml(who.short)}</span>
            ${escapeHtml(who.label)}
          </span>
          ${photoBtn}
          ${commentBtn}
          <span class="rec-spacer"></span>
          ${editBtn}
          ${delBtn}
        </div>
      </div>
    </div>
  `;
}

/* Clickable record images */

const recordImageCache = new Map();

async function getRecordImageUrl(fileId) {
  if (recordImageCache.has(fileId)) return recordImageCache.get(fileId);
  const url = await fetchImageBlobUrl(fileId);
  recordImageCache.set(fileId, url);
  return url;
}

let recordImageLookup = {};

function rebuildRecordImageLookup(records) {
  recordImageLookup = {};
  (records || []).forEach(r => { if (r && r.id) recordImageLookup[r.id] = r; });
}

function findRecordById(id) {
  return recordImageLookup[id] || null;
}

async function openRecordImageLightbox(recordId, btn) {
  const rec = recordImageLookup[recordId];
  if (!rec || !(rec.data && rec.data.image_file_id)) return;

  if (btn) {
    btn.disabled = true;
    btn.dataset.originalText = btn.dataset.originalText || btn.textContent;
    btn.textContent = 'Loading photo…';
  }

  try {
    const url = await getRecordImageUrl(rec.data.image_file_id);
    openLightbox(rec, url);
  } catch (err) {
    console.error('Failed to load record image:', err);
    alert('Could not load photo: ' + err.message);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = btn.dataset.originalText || '📎 View Photo';
    }
  }
}

function attachRecordImageClickHandler(container) {
  if (!container || container.dataset.imgClickBound === '1') return;
  container.dataset.imgClickBound = '1';

  container.addEventListener('click', (e) => {
    if (e.target.closest('[data-action]')) return;

    const photoBtn = e.target.closest('.rec-view-photo');
    if (photoBtn) {
      e.stopPropagation();
      openRecordImageLightbox(photoBtn.dataset.recordId, photoBtn);
      return;
    }

    const row = e.target.closest('.rec-row[data-has-image="1"]');
    if (row) {
      const id = row.dataset.recordId;
      const btn = row.querySelector('.rec-view-photo');
      openRecordImageLightbox(id, btn);
    }
  });
}

/* Record actions */

function attachRecordActions(container, handlers) {
  if (!container || container.dataset.actionsBound === '1') return;
  container.dataset.actionsBound = '1';

  container.addEventListener('click', (e) => {
    const editBtn = e.target.closest('[data-action="edit"]');
    if (editBtn) {
      e.stopPropagation();
      const rec = findRecordById(editBtn.dataset.recordId);
      if (rec && handlers && handlers.onEdit) handlers.onEdit(rec);
      return;
    }
    const delBtn = e.target.closest('[data-action="delete"]');
    if (delBtn) {
      e.stopPropagation();
      const rec = findRecordById(delBtn.dataset.recordId);
      if (rec && handlers && handlers.onDelete) handlers.onDelete(rec);
      return;
    }
    const commentBtn = e.target.closest('[data-action="comments"]');
    if (commentBtn) {
      e.stopPropagation();
      const rec = findRecordById(commentBtn.dataset.recordId);
      if (rec && handlers && handlers.onComments) handlers.onComments(rec);
      return;
    }
  });
}

/* Records list */

const RECORDS_PER_PAGE = 10;

const recordsState = {
  page: 1,
  filterType: 'all',
  authorFilter: 'all',
  rangeFilter: 'all',
  search: ''
};

function setRecordsFilter(partial) {
  if (partial.filterType !== undefined) recordsState.filterType = partial.filterType;
  if (partial.authorFilter !== undefined) recordsState.authorFilter = partial.authorFilter;
  if (partial.rangeFilter !== undefined) recordsState.rangeFilter = partial.rangeFilter;
  if (partial.search !== undefined) recordsState.search = partial.search;
  recordsState.page = 1;
}

function dateRangeFilterRecord(r, rangeVal) {
  if (!rangeVal || rangeVal === 'all') return true;
  const days = parseInt(rangeVal, 10);
  if (isNaN(days) || days <= 0) return true;
  const m = String(r.date || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return false;
  const target = new Date(+m[1], +m[2] - 1, +m[3]);
  target.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const cutoff = new Date(today);
  cutoff.setDate(today.getDate() - (days - 1));
  return target >= cutoff && target <= today;
}

function searchFilterRecord(r, query) {
  if (!query) return true;
  const q = query.toLowerCase().trim();
  if (!q) return true;

  const meta = humanTypeMeta(r.type);
  const who = roleAvatar(r.by);
  const human = buildHumanSummary(r);

  const commentText = (Array.isArray(r.comments) ? r.comments : [])
    .map(c => c && c.text ? c.text : '')
    .join(' ');

  const haystack = [
    meta.title,
    (RECORD_TYPES[r.type] && RECORD_TYPES[r.type].label) || '',
    r.type || '',
    who.label,
    r.by || '',
    r.note || '',
    human.summary || '',
    human.details || '',
    commentText,
    formatDate(r.date),
    formatDateHuman(r.date)
  ].join(' ').toLowerCase();

  return haystack.includes(q);
}

function filterAndSortRecords(records, filterType, rangeFilter, search, authorFilter) {
  let list = (records || []).filter(r => r && r.type !== 'hospital_bag' && r.type !== 'todo_checklist');

  if (filterType && filterType !== 'all') list = list.filter(r => r.type === filterType);
  if (authorFilter && authorFilter !== 'all') list = list.filter(r => String(r.by || '').toLowerCase() === authorFilter);
  if (rangeFilter && rangeFilter !== 'all') list = list.filter(r => dateRangeFilterRecord(r, rangeFilter));
  if (search) list = list.filter(r => searchFilterRecord(r, search));

  return [...list].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return (b.created_at || '').localeCompare(a.created_at || '');
  });
}

function getFilteredRecords(records) {
  return filterAndSortRecords(
    records,
    recordsState.filterType,
    recordsState.rangeFilter,
    recordsState.search,
    recordsState.authorFilter
  );
}

function renderRecordsPaged(records, container, pagerContainer, onPageChange, actionHandlers, viewerRole) {
  rebuildRecordImageLookup(records);

  const filtered = filterAndSortRecords(
    records,
    recordsState.filterType,
    recordsState.rangeFilter,
    recordsState.search,
    recordsState.authorFilter
  );
  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / RECORDS_PER_PAGE));

  if (recordsState.page > totalPages) recordsState.page = totalPages;
  if (recordsState.page < 1) recordsState.page = 1;

  if (!total) {
    container.innerHTML = '<p class="muted">No records match these filters.</p>';
    if (pagerContainer) pagerContainer.innerHTML = '';
    return;
  }

  const canEdit = canEditRecords(viewerRole);
  const start = (recordsState.page - 1) * RECORDS_PER_PAGE;
  const pageItems = filtered.slice(start, start + RECORDS_PER_PAGE);

  container.innerHTML = '';
  pageItems.forEach(r => {
    const div = document.createElement('div');
    div.className = 'record rec-card';
    div.innerHTML = buildRecordItemHtml(r, { canEdit });
    container.appendChild(div);
  });

  attachRecordImageClickHandler(container);
  attachRecordActions(container, actionHandlers);

  if (!pagerContainer) return;

  const infoText = `Showing ${start + 1}–${Math.min(start + RECORDS_PER_PAGE, total)} of ${total}`;
  pagerContainer.innerHTML = `
    <button type="button" class="pager-btn" data-page="prev" ${recordsState.page <= 1 ? 'disabled' : ''}>‹ Prev</button>
    <span class="pager-info">${infoText} · Page ${recordsState.page} of ${totalPages}</span>
    <button type="button" class="pager-btn" data-page="next" ${recordsState.page >= totalPages ? 'disabled' : ''}>Next ›</button>
  `;

  pagerContainer.querySelector('[data-page="prev"]').addEventListener('click', () => {
    if (recordsState.page > 1) {
      recordsState.page -= 1;
      if (onPageChange) onPageChange();
      renderRecordsPaged(records, container, pagerContainer, onPageChange, actionHandlers, viewerRole);
    }
  });
  pagerContainer.querySelector('[data-page="next"]').addEventListener('click', () => {
    if (recordsState.page < totalPages) {
      recordsState.page += 1;
      if (onPageChange) onPageChange();
      renderRecordsPaged(records, container, pagerContainer, onPageChange, actionHandlers, viewerRole);
    }
  });
}

function renderRecords(records, container) {
  rebuildRecordImageLookup(records);
  const filtered = filterAndSortRecords(records, 'all', 'all', '', 'all');
  if (!filtered.length) {
    container.innerHTML = '<p class="muted">No records yet.</p>';
    return;
  }
  container.innerHTML = '';
  filtered.forEach(r => {
    const div = document.createElement('div');
    div.className = 'record rec-card';
    div.innerHTML = buildRecordItemHtml(r, { canEdit: true });
    container.appendChild(div);
  });
  attachRecordImageClickHandler(container);
}

/* Birth info */

function computeBirthInfo(records) {
  const today = new Date(); today.setHours(0, 0, 0, 0);

  const births = (records || [])
    .filter(r => r.type === 'birth_details')
    .sort((a, b) => {
      const da = (a.data && a.data.birth_date) || a.date || '';
      const db = (b.data && b.data.birth_date) || b.date || '';
      if (da !== db) return db.localeCompare(da);
      return (b.created_at || '').localeCompare(a.created_at || '');
    });

  if (births.length) {
    const b = births[0];
    const birthDateIso = (b.data && b.data.birth_date) || b.date || '';
    const d = new Date(birthDateIso + 'T00:00:00');
    const ageDays = isNaN(d.getTime()) ? null : Math.max(0, Math.round((today - d) / 86400000));
    return { state: 'delivered', dateIso: birthDateIso, birthRecord: b, ageDays, label: 'Date of Birth' };
  }

  const candidates = [];
  (records || []).forEach(r => {
    if (r.type !== 'milestone') return;
    const text = [r.note || '', (r.data && r.data.category) || '', (r.data && r.data.description) || ''].join(' ').toLowerCase();
    const looksLikeDue = /delivery|due date|\bedd\b|expected/.test(text);
    if (!looksLikeDue) return;
    if (!r.date) return;
    const m = String(r.date).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return;
    const target = new Date(+m[1], +m[2] - 1, +m[3]);
    target.setHours(0, 0, 0, 0);
    if (target < today) return;
    candidates.push({ record: r, target });
  });

  if (candidates.length) {
    candidates.sort((a, b) => a.target - b.target);
    const nearest = candidates[0];
    const days = Math.round((nearest.target - today) / 86400000);
    return {
      state: 'expected',
      dateIso: nearest.record.date,
      days,
      label: (nearest.record.data && nearest.record.data.category) || 'Expected Delivery Date',
      record: nearest.record
    };
  }

  return { state: 'none' };
}

/* Upcoming appointment */

function parseAppointmentDateTime(r) {
  const iso = r && r.date;
  if (!iso) return null;
  const m = String(iso).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  const t = (r.data && r.data.appointment_time) || '';
  const tm = String(t).match(/^(\d{1,2}):(\d{2})/);
  const hh = tm ? parseInt(tm[1], 10) : 0;
  const mm = tm ? parseInt(tm[2], 10) : 0;
  const d = new Date(+m[1], +m[2] - 1, +m[3], hh, mm, 0, 0);
  return isNaN(d.getTime()) ? null : d;
}

function computeUpcomingAppointment(records) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const list = [];
  (records || []).forEach(r => {
    if (r.type !== 'appointment') return;
    const dt = parseAppointmentDateTime(r);
    if (!dt) return;
    if (dt < today) return;
    list.push({ record: r, dt });
  });
  if (!list.length) return null;
  list.sort((a, b) => a.dt - b.dt);
  const nearest = list[0];
  const daysUntil = Math.round((new Date(nearest.dt.getFullYear(), nearest.dt.getMonth(), nearest.dt.getDate()) - today) / 86400000);
  return {
    record: nearest.record,
    dateIso: nearest.record.date,
    timeStr: (nearest.record.data && nearest.record.data.appointment_time) || '',
    daysUntil
  };
}

function buildUpcomingAppointmentCard(appt) {
  if (!appt) return { label: 'Upcoming Appointment', value: '—', sub: 'No upcoming appointment' };
  const r = appt.record;
  const d = r.data || {};
  const dateStr = formatDate(appt.dateIso);
  const timeStr = appt.timeStr ? formatTime(appt.timeStr) : '';
  const valueParts = [dateStr];
  if (timeStr) valueParts.push(timeStr);

  const subParts = [];
  if (d.doctor) subParts.push(`Dr. ${d.doctor}`);
  if (d.hospital) subParts.push(d.hospital);
  const whenTxt = appt.daysUntil === 0 ? 'Today' : appt.daysUntil === 1 ? 'Tomorrow' : `in ${appt.daysUntil} days`;

  const line2Parts = [];
  if (d.patient) line2Parts.push(`For ${d.patient}`);
  if (d.purpose) line2Parts.push(d.purpose);
  const secondLine = line2Parts.length ? line2Parts.join(' · ') : '';

  let sub = whenTxt;
  if (subParts.length) sub = `${subParts.join(' · ')} · ${whenTxt}`;
  if (secondLine) sub = `${sub} · ${secondLine}`;

  return { label: 'Upcoming Appointment', value: valueParts.join(' · '), sub };
}

/* Smart Checklist */

function isBabyDelivered(records) {
  return (records || []).some(r => r.type === 'birth_details');
}

function computeChecklist(records) {
  const list = records || [];
  const delivered = isBabyDelivered(list);
  const mode = delivered ? 'todo' : 'hospital_bag';
  const recordType = delivered ? 'todo_checklist' : 'hospital_bag';
  const defaultItems = delivered ? DEFAULT_TODO_ITEMS : DEFAULT_BAG_ITEMS;
  const nextAppt = computeUpcomingAppointment(list);

  const rec = list.find(r => r.type === recordType);
  if (rec && rec.data && Array.isArray(rec.data.items)) {
    const items = rec.data.items.map(i => ({
      name: (i && i.name) ? String(i.name) : '',
      packed: !!(i && i.packed)
    })).filter(i => i.name);
    const packed = items.filter(i => i.packed).length;
    const total = items.length;
    return {
      mode, recordType, hasRecord: true, recordId: rec.id, items, packed, total,
      allPacked: total > 0 && packed === total,
      nextApptDate: nextAppt ? nextAppt.dateIso : '',
      word: delivered ? 'done' : 'packed'
    };
  }

  const items = defaultItems.map(name => ({ name, packed: false }));
  return {
    mode, recordType, hasRecord: false, recordId: '', items, packed: 0, total: items.length,
    allPacked: false,
    nextApptDate: nextAppt ? nextAppt.dateIso : '',
    word: delivered ? 'done' : 'packed'
  };
}

function buildChecklistCard(info) {
  if (!info) return { label: 'Hospital Bag', value: '—', sub: 'Tap to set up' };
  const isTodo = info.mode === 'todo';
  const label = isTodo ? 'To-Do / Shopping' : 'Hospital Bag';
  const { packed, total, allPacked, nextApptDate, hasRecord } = info;

  if (!hasRecord) return { label, value: `0 / ${total}`, sub: 'Tap to open checklist' };
  const left = total - packed;
  const nextStr = (!isTodo && nextApptDate) ? ` · Next visit ${formatDate(nextApptDate)}` : '';

  if (allPacked) {
    return { label, value: `${packed} / ${total}`, sub: isTodo ? `All done ✅${nextStr}` : `All packed ✅${nextStr}` };
  }
  return { label, value: `${packed} / ${total}`, sub: `${left} left${nextStr}` };
}

/* Activity strip — limited to 4, no scroll */

function buildActivityStrip(records) {
  const list = (records || [])
    .filter(r => r && r.type !== 'hospital_bag' && r.type !== 'todo_checklist' && r.created_at)
    .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))
    .slice(0, 4);

  if (!list.length) return '';

  const items = list.map(r => {
    const meta = humanTypeMeta(r.type);
    const who = roleAvatar(r.by);
    const ago = formatRelativeAgo(r.created_at);
    const hasImage = r.data && r.data.image_file_id;
    const fullTitle = `${who.label} — ${meta.title}`;
    return `
      <button type="button" class="activity-chip" data-activity-record-id="${escapeHtml(r.id)}" ${hasImage ? 'data-activity-has-image="1"' : ''} title="${escapeHtml(fullTitle)}">
        <span class="activity-icon">${meta.icon}</span>
        <span class="activity-text">
          <b style="color:${who.color}">${escapeHtml(who.label)}</b>
          ${escapeHtml(meta.title)}
        </span>
        <span class="activity-ago">${escapeHtml(ago)}</span>
      </button>
    `;
  }).join('');

  return `
    <div class="activity-strip" id="activityStrip">
      <div class="activity-title">Recent Activity</div>
      <div class="activity-chips">${items}</div>
    </div>
  `;
}

/* ============================================================
   Postpartum at-a-glance stats
   ============================================================ */

function recordTimeMs(r) {
  if (!r) return null;
  // Prefer created_at (accurate to the minute) then date + time fields
  if (r.created_at) {
    const d = new Date(r.created_at);
    if (!isNaN(d.getTime())) return d.getTime();
  }
  return null;
}

function computePostpartumStats(records) {
  const list = (records || []).filter(r => r && r.type !== 'hospital_bag' && r.type !== 'todo_checklist');
  const delivered = isBabyDelivered(list);
  const hasPostpartumMonth = list.some(r => r.month && r.month.startsWith('postpartum_month_'));
  const isPostpartum = delivered || hasPostpartumMonth;

  const today = todayISO();

  const feeds = list.filter(r => r.type === 'feeding');
  const sleeps = list.filter(r => r.type === 'sleep');
  const diapers = list.filter(r => r.type === 'diaper');

  const todayFeeds = feeds.filter(r => r.date === today);
  const todaySleeps = sleeps.filter(r => r.date === today);
  const todayDiapers = diapers.filter(r => r.date === today);

  const lastFeed = feeds
    .slice()
    .sort((a, b) => (recordTimeMs(b) || 0) - (recordTimeMs(a) || 0))[0] || null;

  const lastDiaper = diapers
    .slice()
    .sort((a, b) => (recordTimeMs(b) || 0) - (recordTimeMs(a) || 0))[0] || null;

  let sleepTodayMinutes = 0;
  todaySleeps.forEach(r => {
    const m = parseInt(r.data && r.data.duration_minutes, 10);
    if (!isNaN(m) && m > 0) sleepTodayMinutes += m;
  });

  return {
    isPostpartum,
    lastFeed,
    feedsTodayCount: todayFeeds.length,
    sleepTodayMinutes,
    diapersTodayCount: todayDiapers.length,
    lastDiaper
  };
}

function buildPostpartumFeedCard(info) {
  if (!info.lastFeed) {
    return { label: 'Last Feed', value: '—', sub: 'No feed logged yet' };
  }
  const r = info.lastFeed;
  const d = r.data || {};
  const parts = [];
  if (d.method) parts.push(String(d.method));
  if (d.side) parts.push(d.side === 'both' ? 'both sides' : d.side === 'L' ? 'Left' : d.side === 'R' ? 'Right' : d.side);
  if (d.amount_ml) parts.push(`${d.amount_ml} ml`);
  if (d.duration_minutes) parts.push(formatDurationShort(d.duration_minutes));
  const summary = parts.join(' · ') || 'Feeding';
  const ago = recordTimeMs(r) ? formatRelativeAgo(new Date(recordTimeMs(r)).toISOString()) : '';
  return { label: 'Last Feed', value: summary, sub: ago || formatDate(r.date) };
}

function buildPostpartumDiaperCard(info) {
  if (!info.lastDiaper) {
    return { label: 'Diapers Today', value: `${info.diapersTodayCount}`, sub: 'No diaper logged yet' };
  }
  const d = info.lastDiaper.data || {};
  const kind = d.kind ? capitalize(String(d.kind)) : 'Diaper';
  const ago = recordTimeMs(info.lastDiaper)
    ? formatRelativeAgo(new Date(recordTimeMs(info.lastDiaper)).toISOString())
    : '';
  const subParts = [`Last: ${kind}`];
  if (ago) subParts.push(ago);
  return {
    label: 'Diapers Today',
    value: `${info.diapersTodayCount}`,
    sub: subParts.join(' · ')
  };
}

function buildPostpartumDashboardCards(s, container) {
  const pp = s.postpartum;
  const feedCard = buildPostpartumFeedCard(pp);
  const diaperCard = buildPostpartumDiaperCard(pp);

  const sleepVal = pp.sleepTodayMinutes ? formatDurationShort(pp.sleepTodayMinutes) : '—';
  const sleepSub = pp.sleepTodayMinutes ? 'logged today' : 'no sleep logged';

  const feedsVal = `${pp.feedsTodayCount}`;
  const feedsSub = pp.feedsTodayCount ? 'feeds today' : 'no feeds yet today';

  const apptCard = buildUpcomingAppointmentCard(s.upcomingAppointment);
  const checklistCard = buildChecklistCard(s.checklist);
  const pct = s.checklist && s.checklist.total
    ? Math.round((s.checklist.packed / s.checklist.total) * 100)
    : 0;
  const mode = s.checklist ? s.checklist.mode : 'todo';

  return `
    <div class="dash-grid">
      <div class="dash-stat">
        <div class="dash-label">Current Stage</div>
        <div class="dash-value dash-value-sm">${escapeHtml(s.currentMonthLabel)}</div>
      </div>
      <div class="dash-stat dash-stat-appt">
        <div class="dash-label">${escapeHtml(apptCard.label)}</div>
        <div class="dash-value dash-value-sm">${escapeHtml(apptCard.value)}</div>
        <div class="dash-sub">${escapeHtml(apptCard.sub)}</div>
      </div>
      <div class="dash-stat">
        <div class="dash-label">${escapeHtml(feedCard.label)}</div>
        <div class="dash-value dash-value-sm">${escapeHtml(feedCard.value)}</div>
        <div class="dash-sub">${escapeHtml(feedCard.sub)}</div>
      </div>
      <div class="dash-stat">
        <div class="dash-label">Feeds Today</div>
        <div class="dash-value">${escapeHtml(feedsVal)}</div>
        <div class="dash-sub">${escapeHtml(feedsSub)}</div>
      </div>
      <div class="dash-stat">
        <div class="dash-label">Sleep Today</div>
        <div class="dash-value">${escapeHtml(sleepVal)}</div>
        <div class="dash-sub">${escapeHtml(sleepSub)}</div>
      </div>
      <div class="dash-stat dash-stat-bag" data-open-bag="1" data-checklist-mode="${escapeHtml(mode)}" role="button" tabindex="0" aria-label="Open ${escapeHtml(checklistCard.label)} checklist">
        <div class="dash-label">${escapeHtml(checklistCard.label)}</div>
        <div class="dash-value dash-value-sm">${escapeHtml(checklistCard.value)}</div>
        <div class="bag-mini-bar"><div class="bag-mini-fill" style="width:${pct}%"></div></div>
        <div class="dash-sub">${escapeHtml(checklistCard.sub)}</div>
      </div>
    </div>
    <div class="dash-breakdown">
      <div class="dash-breakdown-title">Today at a glance</div>
      <div class="dash-chips">
        <span class="dash-chip">${escapeHtml(diaperCard.label)} <b>${escapeHtml(diaperCard.value)}</b> · ${escapeHtml(diaperCard.sub)}</span>
      </div>
    </div>
  `;
}

/* Dashboard Computation */

function computeDashboard(records) {
  const stats = {
    total: records.length,
    currentMonth: '',
    currentMonthLabel: '',
    latestWeight: null,
    latestBP: null,
    fetalYesterday: 0,
    contractionToday: 0,
    lastUpdated: null,
    typeCounts: {},
    birthInfo: computeBirthInfo(records),
    upcomingAppointment: computeUpcomingAppointment(records),
    checklist: computeChecklist(records),
    postpartum: computePostpartumStats(records)
  };

  const yesterday = yesterdayISO();
  const today = todayISO();

  records.forEach(r => {
    if (r.type !== 'hospital_bag' && r.type !== 'todo_checklist') {
      stats.typeCounts[r.type] = (stats.typeCounts[r.type] || 0) + 1;
    }

    if (r.type === 'weight' && r.data && r.data.kg != null) {
      if (!stats.latestWeight ||
          r.date > stats.latestWeight.date ||
          (r.date === stats.latestWeight.date &&
           (r.created_at || '') > (stats.latestWeight.created_at || ''))) {
        stats.latestWeight = r;
      }
    }

    if (r.type === 'blood_pressure' && r.data &&
        (r.data.systolic != null || r.data.diastolic != null)) {
      if (!stats.latestBP ||
          r.date > stats.latestBP.date ||
          (r.date === stats.latestBP.date &&
           (r.created_at || '') > (stats.latestBP.created_at || ''))) {
        stats.latestBP = r;
      }
    }

    if (r.type === 'fetal_movement' && r.date === yesterday) {
      const c = parseInt(r.data && r.data.count, 10);
      if (!isNaN(c)) stats.fetalYesterday += c;
    }

    if (r.type === 'contraction' && r.date === today) stats.contractionToday += 1;

    if (r.created_at) {
      if (!stats.lastUpdated || r.created_at > stats.lastUpdated.created_at) stats.lastUpdated = r;
    }
  });

  if (records.length) {
    const latest = [...records]
      .filter(r => r.type !== 'hospital_bag' && r.type !== 'todo_checklist')
      .sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return (b.created_at || '').localeCompare(a.created_at || '');
      })[0];
    stats.currentMonth = (latest && latest.month) || '';
    stats.currentMonthLabel = monthLabel(stats.currentMonth);
  }

  return stats;
}

function monthLabel(monthKey) {
  if (!monthKey) return '—';
  if (monthKey.startsWith('pregnancy_month_')) return 'Pregnancy — Month ' + monthKey.split('_').pop();
  if (monthKey.startsWith('postpartum_month_')) return 'Postpartum — Month ' + monthKey.split('_').pop();
  return monthKey;
}

function renderDashboard(records, container) {
  const s = computeDashboard(records);
  const activityHtml = buildActivityStrip(records);

  // Postpartum dashboard branch
  if (s.postpartum && s.postpartum.isPostpartum) {
    container.innerHTML = `
      ${activityHtml}
      ${buildPostpartumDashboardCards(s, container)}
    `;
    return;
  }

  // Pre-birth dashboard (existing)
  const weightVal = s.latestWeight ? `${escapeHtml(String(s.latestWeight.data.kg))} kg` : '—';
  const weightSub = s.latestWeight ? formatDate(s.latestWeight.date) : 'No records yet';

  const bpVal = s.latestBP
    ? `${escapeHtml(String(s.latestBP.data.systolic || '?'))}/${escapeHtml(String(s.latestBP.data.diastolic || '?'))}`
    : '—';
  const bpSub = s.latestBP ? formatDate(s.latestBP.date) : 'No records yet';

  const apptCard = buildUpcomingAppointmentCard(s.upcomingAppointment);
  const checklistCard = buildChecklistCard(s.checklist);

  const topTypes = Object.entries(s.typeCounts).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const chipsHtml = topTypes.length
    ? topTypes.map(([k, v]) => {
        const label = RECORD_TYPES[k] ? RECORD_TYPES[k].label : k;
        return `<span class="dash-chip">${escapeHtml(label)} <b>${v}</b></span>`;
      }).join('')
    : '<span class="muted">No records yet.</span>';

  const pct = s.checklist && s.checklist.total
    ? Math.round((s.checklist.packed / s.checklist.total) * 100)
    : 0;
  const mode = s.checklist ? s.checklist.mode : 'hospital_bag';

  container.innerHTML = `
    ${activityHtml}
    <div class="dash-grid">
      <div class="dash-stat">
        <div class="dash-label">Current Stage</div>
        <div class="dash-value dash-value-sm">${escapeHtml(s.currentMonthLabel)}</div>
      </div>
      <div class="dash-stat dash-stat-appt">
        <div class="dash-label">${escapeHtml(apptCard.label)}</div>
        <div class="dash-value dash-value-sm">${escapeHtml(apptCard.value)}</div>
        <div class="dash-sub">${escapeHtml(apptCard.sub)}</div>
      </div>
      <div class="dash-stat">
        <div class="dash-label">Latest Weight</div>
        <div class="dash-value">${weightVal}</div>
        <div class="dash-sub">${weightSub}</div>
      </div>
      <div class="dash-stat">
        <div class="dash-label">Latest BP</div>
        <div class="dash-value">${bpVal}</div>
        <div class="dash-sub">${bpSub}</div>
      </div>
      <div class="dash-stat">
        <div class="dash-label">Fetal Movement Yesterday</div>
        <div class="dash-value">${s.fetalYesterday}</div>
        <div class="dash-sub">${formatDate(yesterdayISO())}</div>
      </div>
      <div class="dash-stat dash-stat-bag" data-open-bag="1" data-checklist-mode="${escapeHtml(mode)}" role="button" tabindex="0" aria-label="Open ${escapeHtml(checklistCard.label)} checklist">
        <div class="dash-label">${escapeHtml(checklistCard.label)}</div>
        <div class="dash-value dash-value-sm">${escapeHtml(checklistCard.value)}</div>
        <div class="bag-mini-bar"><div class="bag-mini-fill" style="width:${pct}%"></div></div>
        <div class="dash-sub">${escapeHtml(checklistCard.sub)}</div>
      </div>
    </div>
    <div class="dash-breakdown">
      <div class="dash-breakdown-title">Records by Type</div>
      <div class="dash-chips">${chipsHtml}</div>
    </div>
  `;
}

/* Memory Carousel */

const carouselState = {
  records: [],
  slides: [],
  index: 0,
  timer: null,
  autoplayMs: 4500,
  loadToken: 0,
  filterType: 'all'
};

function collectImageRecords(records, filterType) {
  let list = (records || []).filter(r => r.data && r.data.image_file_id);
  if (filterType && filterType !== 'all') list = list.filter(r => r.type === filterType);
  return list.sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return (b.created_at || '').localeCompare(a.created_at || '');
  });
}

function buildCarouselCaption(r) {
  const data = r.data || {};
  const pick = (v) => (v != null && String(v).trim()) ? String(v).trim() : '';

  let text = '';
  text = pick(r.note);
  if (!text) text = pick(data.description);
  if (!text) text = pick(data.category);
  if (!text) text = pick(data.doctor);
  if (!text) text = pick(data.name);
  if (!text && r.type === 'birth_details') text = pick(data.baby_name);
  if (!text && r.type === 'appointment') text = pick(data.purpose);
  if (!text && r.type === 'id_proof') {
    const holder = pick(data.holder);
    const docType = pick(data.proof_type);
    text = [holder, docType].filter(Boolean).join(' · ');
  }
  if (!text) {
    const def = RECORD_TYPES[r.type];
    text = def ? def.label : (r.type || '');
  }
  return { text };
}

function stopCarouselAutoplay() {
  if (carouselState.timer) { clearInterval(carouselState.timer); carouselState.timer = null; }
}

function startCarouselAutoplay(container) {
  stopCarouselAutoplay();
  if (carouselState.slides.length <= 1) return;
  carouselState.timer = setInterval(() => {
    if (!document.body.contains(container)) { stopCarouselAutoplay(); return; }
    carouselState.index = (carouselState.index + 1) % carouselState.slides.length;
    updateCarouselSlide(container);
  }, carouselState.autoplayMs);
}

async function fetchImageBlobUrl(fileId) {
  const token = getToken();
  if (!token) throw new Error('Not authorized');
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  if (!res.ok) throw new Error(`Drive fetch failed (${res.status})`);
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

function updateCarouselSlide(container) {
  const slides = carouselState.slides;
  if (!slides.length) return;
  const idx = carouselState.index;
  const slide = slides[idx];

  const imgEl = container.querySelector('.carousel-img');
  const capEl = container.querySelector('.carousel-caption-below');
  const counter = container.querySelector('.carousel-counter');
  const dots = container.querySelectorAll('.carousel-dot');

  const cap = buildCarouselCaption(slide.record);
  const dateStr = formatDate(slide.record.date);
  const byStr = slide.record.by ? ` · by ${slide.record.by}` : '';

  capEl.innerHTML = `
    <div class="carousel-caption-date">${escapeHtml(dateStr)}${escapeHtml(byStr)}</div>
    ${cap.text ? `<div class="carousel-caption-text">${escapeHtml(cap.text)}</div>` : ''}
  `;
  counter.textContent = `${idx + 1} / ${slides.length}`;
  dots.forEach((d, i) => d.classList.toggle('active', i === idx));
  imgEl.src = slide.blobUrl;
  imgEl.alt = cap.text;
  imgEl.onclick = () => openLightbox(slide.record, slide.blobUrl);
}

/* Lightbox with zoom + pan */

const lightboxState = {
  zoom: 1, panX: 0, panY: 0, dragging: false,
  dragStartX: 0, dragStartY: 0, startPanX: 0, startPanY: 0, lastTapMs: 0
};

const ZOOM_MIN = 1, ZOOM_MAX = 3, ZOOM_STEP = 0.25;

function applyLightboxZoom(lb) {
  const img = lb.querySelector('.lightbox-img');
  const pct = lb.querySelector('.lz-pct');
  if (!img) return;
  if (lightboxState.zoom <= 1.001) { lightboxState.panX = 0; lightboxState.panY = 0; }
  img.style.transform = `translate(${lightboxState.panX}px, ${lightboxState.panY}px) scale(${lightboxState.zoom})`;
  img.style.cursor = lightboxState.zoom > 1.001 ? 'grab' : 'zoom-in';
  if (pct) pct.textContent = Math.round(lightboxState.zoom * 100) + '%';
}

function lightboxZoomIn(lb) {
  lightboxState.zoom = Math.min(ZOOM_MAX, +(lightboxState.zoom + ZOOM_STEP).toFixed(2));
  applyLightboxZoom(lb);
}
function lightboxZoomOut(lb) {
  lightboxState.zoom = Math.max(ZOOM_MIN, +(lightboxState.zoom - ZOOM_STEP).toFixed(2));
  applyLightboxZoom(lb);
}
function lightboxZoomReset(lb) {
  lightboxState.zoom = 1; lightboxState.panX = 0; lightboxState.panY = 0;
  applyLightboxZoom(lb);
}

function ensureLightbox() {
  let lb = document.getElementById('lightbox');
  if (lb) return lb;

  lb = document.createElement('div');
  lb.id = 'lightbox';
  lb.className = 'lightbox';
  lb.setAttribute('role', 'dialog');
  lb.setAttribute('aria-modal', 'true');
  lb.setAttribute('aria-label', 'Image full view');
  lb.innerHTML = `
    <div class="lightbox-inner">
      <div class="lightbox-toolbar">
        <button type="button" class="lz-btn lz-out" aria-label="Zoom out">−</button>
        <button type="button" class="lz-btn lz-pct" aria-label="Reset zoom">100%</button>
        <button type="button" class="lz-btn lz-in" aria-label="Zoom in">+</button>
      </div>
      <button type="button" class="lightbox-close" aria-label="Close">✕</button>
      <div class="lightbox-stage">
        <img class="lightbox-img" alt="">
      </div>
      <div class="lightbox-caption"></div>
    </div>
  `;
  document.body.appendChild(lb);

  const stage = lb.querySelector('.lightbox-stage');
  const img = lb.querySelector('.lightbox-img');
  const btnOut = lb.querySelector('.lz-out');
  const btnIn = lb.querySelector('.lz-in');
  const btnPct = lb.querySelector('.lz-pct');

  btnOut.addEventListener('click', (e) => { e.stopPropagation(); lightboxZoomOut(lb); });
  btnIn.addEventListener('click', (e) => { e.stopPropagation(); lightboxZoomIn(lb); });
  btnPct.addEventListener('click', (e) => { e.stopPropagation(); lightboxZoomReset(lb); });

  lb.addEventListener('click', (e) => { if (e.target === lb) closeLightbox(); });
  lb.querySelector('.lightbox-close').addEventListener('click', closeLightbox);

  document.addEventListener('keydown', (e) => {
    if (lb.style.display !== 'flex') return;
    if (e.key === 'Escape') closeLightbox();
    else if (e.key === '+' || e.key === '=') lightboxZoomIn(lb);
    else if (e.key === '-' || e.key === '_') lightboxZoomOut(lb);
    else if (e.key === '0') lightboxZoomReset(lb);
  });

  stage.addEventListener('wheel', (e) => {
    if (lb.style.display !== 'flex') return;
    e.preventDefault();
    if (e.deltaY < 0) lightboxZoomIn(lb); else lightboxZoomOut(lb);
  }, { passive: false });

  stage.addEventListener('pointerdown', (e) => {
    if (lightboxState.zoom <= 1.001) return;
    lightboxState.dragging = true;
    lightboxState.dragStartX = e.clientX;
    lightboxState.dragStartY = e.clientY;
    lightboxState.startPanX = lightboxState.panX;
    lightboxState.startPanY = lightboxState.panY;
    img.style.cursor = 'grabbing';
    try { stage.setPointerCapture(e.pointerId); } catch (_) {}
  });

  stage.addEventListener('pointermove', (e) => {
    if (!lightboxState.dragging) return;
    const dx = e.clientX - lightboxState.dragStartX;
    const dy = e.clientY - lightboxState.dragStartY;
    const maxPan = Math.min(window.innerWidth, window.innerHeight) * 0.6 * (lightboxState.zoom - 1);
    lightboxState.panX = Math.max(-maxPan, Math.min(maxPan, lightboxState.startPanX + dx));
    lightboxState.panY = Math.max(-maxPan, Math.min(maxPan, lightboxState.startPanY + dy));
    applyLightboxZoom(lb);
  });

  stage.addEventListener('pointerup', () => {
    lightboxState.dragging = false;
    img.style.cursor = lightboxState.zoom > 1.001 ? 'grab' : 'zoom-in';
  });
  stage.addEventListener('pointercancel', () => {
    lightboxState.dragging = false;
    img.style.cursor = lightboxState.zoom > 1.001 ? 'grab' : 'zoom-in';
  });

  stage.addEventListener('click', (e) => {
    if (e.target !== img) return;
    const now = Date.now();
    if (now - lightboxState.lastTapMs < 320) {
      if (lightboxState.zoom > 1.001) lightboxZoomReset(lb);
      else { lightboxState.zoom = 2; lightboxState.panX = 0; lightboxState.panY = 0; applyLightboxZoom(lb); }
      lightboxState.lastTapMs = 0;
    } else lightboxState.lastTapMs = now;
  });

  return lb;
}

function openLightbox(record, blobUrl) {
  const lb = ensureLightbox();
  const img = lb.querySelector('.lightbox-img');
  const cap = lb.querySelector('.lightbox-caption');

  lightboxState.zoom = 1; lightboxState.panX = 0; lightboxState.panY = 0; lightboxState.dragging = false;
  img.src = blobUrl;
  applyLightboxZoom(lb);

  const text = buildCarouselCaption(record).text || '';
  const dateStr = formatDate(record.date);
  const byStr = record.by ? ` · by ${record.by}` : '';

  cap.innerHTML = `
    ${text ? `<div class="lightbox-caption-text">${escapeHtml(text)}</div>` : ''}
    <div class="lightbox-meta">${escapeHtml(dateStr)}${escapeHtml(byStr)}</div>
  `;

  lb.style.display = 'flex';
  document.body.style.overflow = 'hidden';
}

function closeLightbox() {
  const lb = document.getElementById('lightbox');
  if (!lb) return;
  lb.style.display = 'none';
  document.body.style.overflow = '';
  const img = lb.querySelector('.lightbox-img');
  if (img) { img.src = ''; img.style.transform = ''; }
  lightboxState.zoom = 1; lightboxState.panX = 0; lightboxState.panY = 0; lightboxState.dragging = false;
}

/* Carousel render */

async function renderCarousel(records, container, filterType) {
  const card = document.getElementById('carouselCard');
  if (filterType !== undefined) carouselState.filterType = filterType;
  const recs = collectImageRecords(records, carouselState.filterType);
  stopCarouselAutoplay();

  if (!recs.length) {
    carouselState.records = []; carouselState.slides = []; carouselState.index = 0;
    if (card) card.style.display = 'none';
    container.innerHTML = '';
    return;
  }

  if (card) card.style.display = '';
  carouselState.records = recs;
  carouselState.index = 0;

  container.innerHTML = `
    <div class="carousel">
      <div class="carousel-viewport">
        <img class="carousel-img" alt="" />
        <div class="carousel-loading">
          <span class="carousel-spinner"></span>
          <span>Loading memories…</span>
        </div>
        <button class="carousel-arrow carousel-prev" aria-label="Previous image">‹</button>
        <button class="carousel-arrow carousel-next" aria-label="Next image">›</button>
        <div class="carousel-counter"></div>
      </div>
      <div class="carousel-caption-below"></div>
      <div class="carousel-dots"></div>
    </div>
  `;

  const loadToken = ++carouselState.loadToken;

  const results = await Promise.all(
    recs.map(async r => {
      try {
        const url = await getRecordImageUrl(r.data.image_file_id);
        return { record: r, blobUrl: url };
      } catch (err) {
        console.error('Carousel image failed:', r.id, err);
        return null;
      }
    })
  );

  if (loadToken !== carouselState.loadToken) return;

  const slides = results.filter(Boolean);
  if (!slides.length) { if (card) card.style.display = 'none'; return; }

  carouselState.slides = slides;
  carouselState.index = 0;

  const dotsWrap = container.querySelector('.carousel-dots');
  dotsWrap.innerHTML = slides.map((_, i) =>
    `<button class="carousel-dot${i === carouselState.index ? ' active' : ''}" data-idx="${i}" aria-label="Go to slide ${i + 1}"></button>`
  ).join('');

  const loader = container.querySelector('.carousel-loading');
  loader.style.display = 'none';

  container.querySelector('.carousel-prev').addEventListener('click', (e) => {
    e.stopPropagation();
    carouselState.index = (carouselState.index - 1 + slides.length) % slides.length;
    updateCarouselSlide(container);
    startCarouselAutoplay(container);
  });

  container.querySelector('.carousel-next').addEventListener('click', (e) => {
    e.stopPropagation();
    carouselState.index = (carouselState.index + 1) % slides.length;
    updateCarouselSlide(container);
    startCarouselAutoplay(container);
  });

  dotsWrap.querySelectorAll('.carousel-dot').forEach(dot => {
    dot.addEventListener('click', () => {
      carouselState.index = parseInt(dot.dataset.idx, 10);
      updateCarouselSlide(container);
      startCarouselAutoplay(container);
    });
  });

  updateCarouselSlide(container);
  startCarouselAutoplay(container);
}