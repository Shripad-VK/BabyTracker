// js/app.js — v7
(function() {
  const role = sessionStorage.getItem('role');
  if (!role) {
    window.location.href = 'index.html';
    return;
  }

  let allRecords = [];
  let selectedImageFile = null;
  let cameraStream = null;

  const els = {
    whoami: document.getElementById('whoami'),
    refreshBtn: document.getElementById('refreshBtn'),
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
    recImageCapture: document.getElementById('recImageCapture'),
    pickFromDeviceBtn: document.getElementById('pickFromDeviceBtn'),
    takePhotoBtn: document.getElementById('takePhotoBtn'),
    imagePreviewWrap: document.getElementById('imagePreviewWrap'),
    imagePreview: document.getElementById('imagePreview'),
    imageName: document.getElementById('imageName'),
    clearImageBtn: document.getElementById('clearImageBtn'),
    cameraModal: document.getElementById('cameraModal'),
    cameraVideo: document.getElementById('cameraVideo'),
    cameraError: document.getElementById('cameraError'),
    cameraCloseBtn: document.getElementById('cameraCloseBtn'),
    cameraCaptureBtn: document.getElementById('cameraCaptureBtn'),
    saveBtn: document.getElementById('saveBtn'),
    formMsg: document.getElementById('formMsg'),
    recordsList: document.getElementById('recordsList'),
    recordsPager: document.getElementById('recordsPager'),
    recordsTypeFilter: document.getElementById('recordsTypeFilter'),
    carouselTypeFilter: document.getElementById('carouselTypeFilter'),
    dashboard: document.getElementById('dashboard'),
    carousel: document.getElementById('carousel')
  };

  els.whoami.textContent = 'Logged in as ' + role;
  els.recDate.value = todayISO();
  buildMonthOptions(els.recMonth);
  buildTypeOptions(els.recType);
  buildDynamicFields(els.recType.value, els.dynamicFields);

  // Wire quick features
  if (window.quickFeatures) {
    window.quickFeatures.setRole(role);
    window.quickFeatures.initQuickOnce();
    window.quickFeatures.setOnDataChanged((records) => {
      allRecords = records || [];
      refreshAllUi();
    });
  }

  els.recType.addEventListener('change', () => {
    buildDynamicFields(els.recType.value, els.dynamicFields);
  });

  els.logoutBtn.addEventListener('click', () => {
    sessionStorage.removeItem('role');
    sessionStorage.removeItem('gtoken');
    window.location.href = 'index.html';
  });

  els.refreshBtn.addEventListener('click', async () => {
    if (!isAuthorized()) {
      alert('Connect Google Drive first.');
      return;
    }
    const orig = els.refreshBtn.textContent;
    els.refreshBtn.disabled = true;
    els.refreshBtn.textContent = '🔄 Loading…';
    try {
      await loadRecords();
    } finally {
      els.refreshBtn.disabled = false;
      els.refreshBtn.textContent = orig;
    }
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
      els.authBtn.classList.add('connected');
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

  /* ============================================================
     Image selection (device + camera)
     ============================================================ */

  function setSelectedImage(file) {
    if (!file) {
      clearSelectedImage();
      return;
    }
    selectedImageFile = file;
    const url = URL.createObjectURL(file);
    if (els.imagePreview.dataset.url) {
      URL.revokeObjectURL(els.imagePreview.dataset.url);
    }
    els.imagePreview.src = url;
    els.imagePreview.dataset.url = url;
    els.imagePreviewWrap.style.display = '';
    els.imageName.textContent = file.name || 'camera-photo.jpg';
  }

  function clearSelectedImage() {
    selectedImageFile = null;
    if (els.imagePreview.dataset.url) {
      URL.revokeObjectURL(els.imagePreview.dataset.url);
      delete els.imagePreview.dataset.url;
    }
    els.imagePreview.src = '';
    els.imagePreviewWrap.style.display = 'none';
    els.imageName.textContent = '';
    els.recImage.value = '';
    if (els.recImageCapture) els.recImageCapture.value = '';
  }

  els.pickFromDeviceBtn.addEventListener('click', () => {
    els.recImage.click();
  });

  els.recImage.addEventListener('change', () => {
    if (els.recImage.files && els.recImage.files[0]) {
      setSelectedImage(els.recImage.files[0]);
    }
  });

  els.takePhotoBtn.addEventListener('click', async () => {
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      openCameraModal();
    } else {
      els.recImageCapture.click();
    }
  });

  els.recImageCapture.addEventListener('change', () => {
    if (els.recImageCapture.files && els.recImageCapture.files[0]) {
      setSelectedImage(els.recImageCapture.files[0]);
    }
  });

  els.clearImageBtn.addEventListener('click', clearSelectedImage);

  async function openCameraModal() {
    els.cameraError.textContent = '';
    els.cameraModal.style.display = 'flex';
    try {
      cameraStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false
      });
      els.cameraVideo.srcObject = cameraStream;
      await els.cameraVideo.play();
    } catch (err) {
      console.error('Camera error:', err);
      els.cameraError.textContent = 'Could not open camera: ' + (err.message || 'permission denied');
    }
  }

  function closeCameraModal() {
    if (cameraStream) {
      cameraStream.getTracks().forEach(t => t.stop());
      cameraStream = null;
    }
    els.cameraVideo.srcObject = null;
    els.cameraModal.style.display = 'none';
  }

  els.cameraCloseBtn.addEventListener('click', closeCameraModal);

  els.cameraModal.addEventListener('click', (e) => {
    if (e.target === els.cameraModal) closeCameraModal();
  });

  els.cameraCaptureBtn.addEventListener('click', () => {
    const video = els.cameraVideo;
    if (!video.videoWidth || !video.videoHeight) {
      els.cameraError.textContent = 'Camera not ready yet.';
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      if (!blob) {
        els.cameraError.textContent = 'Could not capture image.';
        return;
      }
      const ts = new Date();
      const name = `camera_${ts.getFullYear()}${pad2(ts.getMonth() + 1)}${pad2(ts.getDate())}_${pad2(ts.getHours())}${pad2(ts.getMinutes())}${pad2(ts.getSeconds())}.jpg`;
      const file = new File([blob], name, { type: 'image/jpeg' });
      setSelectedImage(file);
      closeCameraModal();
    }, 'image/jpeg', 0.9);
  });

  /* ============================================================
     Filter dropdowns
     ============================================================ */

  els.recordsTypeFilter.addEventListener('change', () => {
    recordsState.filterType = els.recordsTypeFilter.value;
    recordsState.page = 1;
    renderRecordsPaged(allRecords, els.recordsList, els.recordsPager);
  });

  els.carouselTypeFilter.addEventListener('change', () => {
    renderCarousel(allRecords, els.carousel, els.carouselTypeFilter.value);
  });

  /* ============================================================
     Refresh all UI after any data change
     ============================================================ */

  function refreshAllUi() {
    renderDashboard(allRecords, els.dashboard);

    buildTypeFilterOptions(els.recordsTypeFilter, allRecords, false);
    buildTypeFilterOptions(els.carouselTypeFilter, allRecords, true);

    renderCarousel(allRecords, els.carousel, els.carouselTypeFilter.value);

    recordsState.filterType = els.recordsTypeFilter.value || 'all';
    renderRecordsPaged(allRecords, els.recordsList, els.recordsPager);

    if (window.quickFeatures) {
      window.quickFeatures.renderAllQuickFeatures(allRecords, els.dashboard);
    }
  }

  /* ============================================================
     Load records
     ============================================================ */

  async function loadRecords() {
    try {
      const data = await readData();
      allRecords = data.records || [];
      refreshAllUi();
    } catch (e) {
      console.error(e);
      els.recordsList.innerHTML = '<p class="muted">Failed to load: ' + escapeHtml(e.message) + '</p>';
      els.recordsPager.innerHTML = '';
    }
  }

  /* ============================================================
     Save record
     ============================================================ */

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

      if (selectedImageFile) {
        els.formMsg.textContent = 'Uploading image...';
        const uploaded = await uploadImage(selectedImageFile);
        data.image_file_id = uploaded.id;
        data.image_name = selectedImageFile.name;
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
      refreshAllUi();

      els.form.reset();
      els.recDate.value = todayISO();
      buildDynamicFields(els.recType.value, els.dynamicFields);
      clearSelectedImage();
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