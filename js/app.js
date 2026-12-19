// js/app.js
(function() {
  const role = sessionStorage.getItem('role');
  if (!role) {
    window.location.href = 'index.html';
    return;
  }

  let allRecords = [];

  const els = {
    whoami: document.getElementById('whoami'),
    authBtn: document.getElementById('authBtn'),
    exportBtn: document.getElementById('exportBtn'),
    logoutBtn: document.getElementById('logoutBtn'),
    form: document.getElementById('recordForm'),
    recDate: document.getElementById('recDate'),
    recMonth: document.getElementById('recMonth'),
    recType: document.getElementById('recType'),
    dynamicFields: document.getElementById('dynamicFields'),
    recNote: document.getElementById('recNote'),
    recImage: document.getElementById('recImage'),
    saveBtn: document.getElementById('saveBtn'),
    formMsg: document.getElementById('formMsg'),
    recordsList: document.getElementById('recordsList')
  };

  els.whoami.textContent = 'Logged in as ' + role;
  els.recDate.value = new Date().toISOString().slice(0, 10);
  buildMonthOptions(els.recMonth);
  buildTypeOptions(els.recType);
  buildDynamicFields(els.recType.value, els.dynamicFields);

  els.recType.addEventListener('change', () => {
    buildDynamicFields(els.recType.value, els.dynamicFields);
  });

  els.logoutBtn.addEventListener('click', () => {
    sessionStorage.removeItem('role');
    sessionStorage.removeItem('gtoken');
    window.location.href = 'index.html';
  });

function waitForGoogle(callback) {
  if (typeof google !== 'undefined' && google.accounts) {
    callback();
  } else {
    setTimeout(() => waitForGoogle(callback), 100);
  }
}

waitForGoogle(() => {
  initGoogleAuth(async () => {
    els.authBtn.textContent = 'Connected';
    els.exportBtn.disabled = false;
    await loadRecords();
  });
});

  els.authBtn.addEventListener('click', () => {
    requestToken();
  });

  els.exportBtn.addEventListener('click', () => {
    exportToExcel(allRecords);
  });

function initGoogleAuth(onReady) {
  if (typeof google === 'undefined' || !google.accounts) {
    console.error('Google Identity Services script not loaded yet');
    return;
  }
  tokenClient = google.accounts.oauth2.initTokenClient({
    client_id: CLIENT_ID,
    scope: SCOPES,
    callback: (resp) => {
      if (resp.error) {
        console.error('Auth error:', resp);
        return;
      }
      accessToken = resp.access_token;
      sessionStorage.setItem('gtoken', accessToken);
      if (onReady) onReady();
    }
  });
}

  async function loadRecords() {
    try {
      const data = await readData();
      allRecords = data.records || [];
      renderRecords(allRecords, els.recordsList);
    } catch (e) {
      console.error(e);
      els.recordsList.innerHTML = '<p class="muted">Failed to load: ' + e.message + '</p>';
    }
  }

  els.form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!isAuthorized()) {
      alert('Connect Google Drive first.');
      return;
    }
    els.saveBtn.disabled = true;
    els.formMsg.textContent = '';
    els.formMsg.classList.remove('error');

    try {
      const type = els.recType.value;
      const data = collectDynamicFields(els.dynamicFields);

      if (els.recImage.files.length) {
        els.formMsg.textContent = 'Uploading image...';
        const file = els.recImage.files[0];
        const uploaded = await uploadImage(file);
        data.image_file_id = uploaded.id;
        data.image_name = file.name;
      }

      const record = {
        id: generateId(),
        date: els.recDate.value,
        month: els.recMonth.value,
        type,
        data,
        note: els.recNote.value.trim(),
        by: role,
        created_at: new Date().toISOString()
      };

      const current = await readData();
      current.records = current.records || [];
      current.records.push(record);
      await writeData(current);

      allRecords = current.records;
      renderRecords(allRecords, els.recordsList);

      els.form.reset();
      els.recDate.value = new Date().toISOString().slice(0, 10);
      buildDynamicFields(els.recType.value, els.dynamicFields);
      els.formMsg.textContent = 'Saved.';
    } catch (err) {
      console.error(err);
      els.formMsg.textContent = 'Error: ' + err.message;
      els.formMsg.classList.add('error');
    } finally {
      els.saveBtn.disabled = false;
    }
  });
})();