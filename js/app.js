// js/app.js — v14 (image upload/capture in Edit Record modal)
(function() {
  const role = sessionStorage.getItem('role');
  if (!role) {
    window.location.href = 'index.html';
    return;
  }

  let allRecords = [];
  let selectedImageFile = null;
  let editSelectedImageFile = null;
  let editImageCleared = false;
  let editExistingImageId = '';
  let editExistingImageName = '';
  let imageTarget = 'add'; // 'add' | 'edit'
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
    recordsAuthorFilter: document.getElementById('recordsAuthorFilter'),
    recordsRangeFilter: document.getElementById('recordsRangeFilter'),
    recordsSearch: document.getElementById('recordsSearch'),
    carouselTypeFilter: document.getElementById('carouselTypeFilter'),
    dashboard: document.getElementById('dashboard'),
    carousel: document.getElementById('carousel'),

    editModal: document.getElementById('editModal'),
    editForm: document.getElementById('editForm'),
    editRecordId: document.getElementById('editRecordId'),
    editDate: document.getElementById('editDate'),
    editMonth: document.getElementById('editMonth'),
    editType: document.getElementById('editType'),
    editDynamicFields: document.getElementById('editDynamicFields'),
    editNote: document.getElementById('editNote'),
    editCloseBtn: document.getElementById('editCloseBtn'),
    editCancelBtn: document.getElementById('editCancelBtn'),
    editSaveBtn: document.getElementById('editSaveBtn'),
    editMsg: document.getElementById('editMsg'),
    // NEW: Edit image controls
    editImage: document.getElementById('editImage'),
    editImageCapture: document.getElementById('editImageCapture'),
    editPickFromDeviceBtn: document.getElementById('editPickFromDeviceBtn'),
    editTakePhotoBtn: document.getElementById('editTakePhotoBtn'),
    editImagePreviewWrap: document.getElementById('editImagePreviewWrap'),
    editImagePreview: document.getElementById('editImagePreview'),
    editImageName: document.getElementById('editImageName'),
    editClearImageBtn: document.getElementById('editClearImageBtn'),

    exportModal: document.getElementById('exportModal'),
    exportCloseBtn: document.getElementById('exportCloseBtn'),
    exportCancelBtn: document.getElementById('exportCancelBtn'),
    exportGoBtn: document.getElementById('exportGoBtn'),
    exportScope: document.getElementById('exportScope'),
    exportIncludeLinks: document.getElementById('exportIncludeLinks'),
    exportPdfToo: document.getElementById('exportPdfToo'),
    exportMsg: document.getElementById('exportMsg'),

    bagModal: document.getElementById('bagModal'),
    bagModalTitle: document.getElementById('bagModalTitle'),
    bagCloseBtn: document.getElementById('bagCloseBtn'),
    bagDoneBtn: document.getElementById('bagDoneBtn'),
    bagResetBtn: document.getElementById('bagResetBtn'),
    bagProgressLine: document.getElementById('bagProgressLine'),
    bagProgressFill: document.getElementById('bagProgressFill'),
    bagItemsList: document.getElementById('bagItemsList'),
    bagAddForm: document.getElementById('bagAddForm'),
    bagAddInput: document.getElementById('bagAddInput'),
    bagMsg: document.getElementById('bagMsg'),

    commentsModal: document.getElementById('commentsModal'),
    commentsCloseBtn: document.getElementById('commentsCloseBtn'),
    commentsRecordSummary: document.getElementById('commentsRecordSummary'),
    commentsThread: document.getElementById('commentsThread'),
    commentsForm: document.getElementById('commentsForm'),
    commentsInput: document.getElementById('commentsInput'),
    commentsSubmitBtn: document.getElementById('commentsSubmitBtn'),
    commentsMsg: document.getElementById('commentsMsg')
  };

  els.whoami.textContent = 'Logged in as ' + role;
  els.recDate.value = todayISO();
  buildMonthOptions(els.recMonth);
  buildTypeOptions(els.recType);
  buildDynamicFields(els.recType.value, els.dynamicFields);
  buildMonthOptions(els.editMonth);
  buildTypeOptions(els.editType);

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
    if (!isAuthorized()) { alert('Connect Google Drive first.'); return; }
    const orig = els.refreshBtn.textContent;
    els.refreshBtn.disabled = true;
    els.refreshBtn.textContent = '🔄 Loading…';
    try { await loadRecords(); }
    finally { els.refreshBtn.disabled = false; els.refreshBtn.textContent = orig; }
  });

  function waitForGoogle(callback) {
    if (typeof google !== 'undefined' && google.accounts) callback();
    else setTimeout(() => waitForGoogle(callback), 100);
  }

  waitForGoogle(() => {
    initGoogleAuth(async () => {
      els.authBtn.textContent = 'Connected';
      els.authBtn.classList.add('connected');
      els.exportBtn.disabled = false;
      await loadRecords();
    });
  });

  els.authBtn.addEventListener('click', () => requestToken());
  els.exportBtn.addEventListener('click', () => {
    if (!allRecords.length) { alert('No records to export.'); return; }
    openExportModal();
  });

  /* ============================================================
     Image selection — Add Record form
     ============================================================ */

  function setSelectedImage(file) {
    if (!file) { clearSelectedImage(); return; }
    selectedImageFile = file;
    const url = URL.createObjectURL(file);
    if (els.imagePreview.dataset.url) URL.revokeObjectURL(els.imagePreview.dataset.url);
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
    imageTarget = 'add';
    els.recImage.click();
  });

  els.recImage.addEventListener('change', () => {
    if (els.recImage.files && els.recImage.files[0]) setSelectedImage(els.recImage.files[0]);
  });

  els.takePhotoBtn.addEventListener('click', async () => {
    imageTarget = 'add';
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) openCameraModal();
    else els.recImageCapture.click();
  });

  els.recImageCapture.addEventListener('change', () => {
    if (els.recImageCapture.files && els.recImageCapture.files[0]) setSelectedImage(els.recImageCapture.files[0]);
  });

  els.clearImageBtn.addEventListener('click', clearSelectedImage);

  /* ============================================================
     Image selection — Edit Record form
     ============================================================ */

  function setEditImage(file) {
    if (!file) { clearEditImage(); return; }
    editSelectedImageFile = file;
    editImageCleared = false;
    const url = URL.createObjectURL(file);
    if (els.editImagePreview.dataset.url) URL.revokeObjectURL(els.editImagePreview.dataset.url);
    els.editImagePreview.src = url;
    els.editImagePreview.dataset.url = url;
    els.editImagePreviewWrap.style.display = '';
    els.editImageName.textContent = file.name || 'camera-photo.jpg';
  }

  function clearEditImage() {
    editSelectedImageFile = null;
    editImageCleared = true;    // user explicitly removed the image
    if (els.editImagePreview.dataset.url) {
      URL.revokeObjectURL(els.editImagePreview.dataset.url);
      delete els.editImagePreview.dataset.url;
    }
    els.editImagePreview.src = '';
    els.editImagePreviewWrap.style.display = 'none';
    els.editImageName.textContent = '';
    els.editImage.value = '';
    if (els.editImageCapture) els.editImageCapture.value = '';
  }

  els.editPickFromDeviceBtn.addEventListener('click', () => {
    imageTarget = 'edit';
    els.editImage.click();
  });

  els.editImage.addEventListener('change', () => {
    if (els.editImage.files && els.editImage.files[0]) setEditImage(els.editImage.files[0]);
  });

  els.editTakePhotoBtn.addEventListener('click', async () => {
    imageTarget = 'edit';
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) openCameraModal();
    else els.editImageCapture.click();
  });

  els.editImageCapture.addEventListener('change', () => {
    if (els.editImageCapture.files && els.editImageCapture.files[0]) setEditImage(els.editImageCapture.files[0]);
  });

  els.editClearImageBtn.addEventListener('click', clearEditImage);

  /* ============================================================
     Camera modal — routes capture to add or edit form
     ============================================================ */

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
    if (cameraStream) { cameraStream.getTracks().forEach(t => t.stop()); cameraStream = null; }
    els.cameraVideo.srcObject = null;
    els.cameraModal.style.display = 'none';
  }

  els.cameraCloseBtn.addEventListener('click', closeCameraModal);
  els.cameraModal.addEventListener('click', (e) => { if (e.target === els.cameraModal) closeCameraModal(); });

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
      if (!blob) { els.cameraError.textContent = 'Could not capture image.'; return; }
      const ts = new Date();
      const name = `camera_${ts.getFullYear()}${pad2(ts.getMonth() + 1)}${pad2(ts.getDate())}_${pad2(ts.getHours())}${pad2(ts.getMinutes())}${pad2(ts.getSeconds())}.jpg`;
      const file = new File([blob], name, { type: 'image/jpeg' });
      if (imageTarget === 'edit') {
        setEditImage(file);
      } else {
        setSelectedImage(file);
      }
      closeCameraModal();
    }, 'image/jpeg', 0.9);
  });

  /* ============================================================
     Filters
     ============================================================ */

  els.recordsTypeFilter.addEventListener('change', () => {
    setRecordsFilter({ filterType: els.recordsTypeFilter.value });
    renderRecordsPaged(allRecords, els.recordsList, els.recordsPager, null, buildActionHandlers(), role);
  });

  els.recordsAuthorFilter.addEventListener('change', () => {
    setRecordsFilter({ authorFilter: els.recordsAuthorFilter.value });
    renderRecordsPaged(allRecords, els.recordsList, els.recordsPager, null, buildActionHandlers(), role);
  });

  els.recordsRangeFilter.addEventListener('change', () => {
    setRecordsFilter({ rangeFilter: els.recordsRangeFilter.value });
    renderRecordsPaged(allRecords, els.recordsList, els.recordsPager, null, buildActionHandlers(), role);
  });

  let searchDebounceTimer = null;
  els.recordsSearch.addEventListener('input', () => {
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = setTimeout(() => {
      setRecordsFilter({ search: els.recordsSearch.value });
      renderRecordsPaged(allRecords, els.recordsList, els.recordsPager, null, buildActionHandlers(), role);
    }, 180);
  });

  els.carouselTypeFilter.addEventListener('change', () => {
    renderCarousel(allRecords, els.carousel, els.carouselTypeFilter.value);
  });

  /* ============================================================
     Edit / Delete / Comments
     ============================================================ */

  function buildActionHandlers() {
    return {
      onEdit: (rec) => openEditModal(rec),
      onDelete: (rec) => handleDeleteRecord(rec),
      onComments: (rec) => openCommentsModal(rec)
    };
  }

  async function openEditModal(rec) {
    if (!canEditRecords(role)) { alert('Only Mother or Father can edit records.'); return; }

    els.editRecordId.value = rec.id;
    els.editDate.value = rec.date || todayISO();
    els.editMonth.value = rec.month || '';
    if (!els.editMonth.value) els.editMonth.value = els.editMonth.options[0] ? els.editMonth.options[0].value : '';
    els.editType.value = rec.type || '';
    els.editNote.value = rec.note || '';
    els.editMsg.textContent = '';
    els.editMsg.classList.remove('error');

    buildDynamicFields(rec.type, els.editDynamicFields);
    els.editDynamicFields.querySelectorAll('input[data-field-name]').forEach(inp => {
      const key = inp.dataset.fieldName;
      const v = rec.data && rec.data[key] != null ? String(rec.data[key]) : '';
      inp.value = v;
    });

    // Reset edit-image state
    editSelectedImageFile = null;
    editImageCleared = false;
    editExistingImageId = (rec.data && rec.data.image_file_id) ? rec.data.image_file_id : '';
    editExistingImageName = (rec.data && rec.data.image_name) ? rec.data.image_name : '';
    if (els.editImagePreview.dataset.url) {
      URL.revokeObjectURL(els.editImagePreview.dataset.url);
      delete els.editImagePreview.dataset.url;
    }
    els.editImagePreview.src = '';
    els.editImage.value = '';
    if (els.editImageCapture) els.editImageCapture.value = '';

    if (editExistingImageId) {
      // Show existing image — load cached blob URL if available, else fetch from Drive
      els.editImagePreviewWrap.style.display = '';
      els.editImageName.textContent = editExistingImageName || 'attached photo';
      try {
        if (typeof getRecordImageUrl === 'function') {
          const url = await getRecordImageUrl(editExistingImageId);
          els.editImagePreview.src = url;
        }
      } catch (err) {
        console.warn('Could not load existing edit image preview:', err);
        // Don't block modal — just show filename without preview
        els.editImagePreviewWrap.style.display = 'none';
      }
    } else {
      els.editImagePreviewWrap.style.display = 'none';
      els.editImageName.textContent = '';
    }

    els.editModal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
  }

  function closeEditModal() {
    els.editModal.style.display = 'none';
    document.body.style.overflow = '';
    editSelectedImageFile = null;
    editImageCleared = false;
    editExistingImageId = '';
    editExistingImageName = '';
    if (els.editImagePreview.dataset.url) {
      URL.revokeObjectURL(els.editImagePreview.dataset.url);
      delete els.editImagePreview.dataset.url;
    }
    els.editImagePreview.src = '';
    els.editImagePreviewWrap.style.display = 'none';
    els.editImageName.textContent = '';
  }

  els.editCloseBtn.addEventListener('click', closeEditModal);
  els.editCancelBtn.addEventListener('click', closeEditModal);
  els.editModal.addEventListener('click', (e) => { if (e.target === els.editModal) closeEditModal(); });

  els.editForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!canEditRecords(role)) {
      els.editMsg.textContent = 'Only Mother or Father can edit records.';
      els.editMsg.classList.add('error');
      return;
    }
    const id = els.editRecordId.value;
    if (!id) return;
    els.editSaveBtn.disabled = true;
    els.editMsg.textContent = '';
    els.editMsg.classList.remove('error');

    try {
      const updatedData = collectDynamicFields(els.editDynamicFields);

      // Image handling:
      //  - if a new file was selected in edit → upload it
      //  - else if user cleared → remove image fields
      //  - else → keep existing (will be copied below from existing.data)
      if (editSelectedImageFile) {
        els.editMsg.textContent = 'Uploading image…';
        const uploaded = await uploadImage(editSelectedImageFile);
        updatedData.image_file_id = uploaded.id;
        updatedData.image_name = editSelectedImageFile.name;
      } else if (editImageCleared) {
        delete updatedData.image_file_id;
        delete updatedData.image_name;
      }

      const existing = allRecords.find(r => r.id === id);
      if (existing && existing.data) {
        // Preserve image if user didn't change/clear it
        if (!editSelectedImageFile && !editImageCleared &&
            existing.data.image_file_id && updatedData.image_file_id === undefined) {
          updatedData.image_file_id = existing.data.image_file_id;
          updatedData.image_name = existing.data.image_name;
        }
      }

      const updatedRecord = {
        ...(existing || {}),
        id,
        date: els.editDate.value,
        month: els.editMonth.value,
        type: els.editType.value || (existing && existing.type) || '',
        data: updatedData,
        note: els.editNote.value.trim(),
        comments: (existing && Array.isArray(existing.comments)) ? existing.comments : [],
        by: (existing && existing.by) || role,
        created_at: (existing && existing.created_at) || new Date().toISOString()
      };

      const current = await readData();
      current.records = current.records || [];
      const idx = current.records.findIndex(r => r.id === id);
      if (idx === -1) throw new Error('Record not found in Drive — try Refresh first.');
      current.records[idx] = updatedRecord;
      await writeData(current);

      allRecords = current.records;
      refreshAllUi();
      closeEditModal();
    } catch (err) {
      console.error(err);
      els.editMsg.textContent = 'Error: ' + err.message;
      els.editMsg.classList.add('error');
    } finally {
      els.editSaveBtn.disabled = false;
    }
  });

  async function handleDeleteRecord(rec) {
    if (!canDeleteRecords(role)) { alert('Only Mother or Father can delete records.'); return; }
    if (!isAuthorized()) { alert('Connect Google Drive first.'); return; }
    const meta = humanTypeMeta(rec.type);
    const summary = buildHumanSummary(rec).summary || meta.title;
    const ok = confirm(`Delete this record?\n\n${meta.title} — ${formatDate(rec.date)}\n${summary}\n\nThis cannot be undone.`);
    if (!ok) return;

    try {
      const current = await readData();
      current.records = current.records || [];
      const before = current.records.length;
      current.records = current.records.filter(r => r.id !== rec.id);
      if (current.records.length === before) { alert('Record not found in Drive — try Refresh first.'); return; }
      await writeData(current);
      allRecords = current.records;
      refreshAllUi();
    } catch (err) {
      console.error(err);
      alert('Delete failed: ' + err.message);
    }
  }

  let commentsRecordId = '';

  function openCommentsModal(rec) {
    if (!rec) return;
    commentsRecordId = rec.id;
    els.commentsMsg.textContent = '';
    els.commentsMsg.classList.remove('error');
    els.commentsInput.value = '';

    const meta = humanTypeMeta(rec.type);
    const human = buildHumanSummary(rec);
    const who = roleAvatar(rec.by);

    els.commentsRecordSummary.innerHTML = `
      <div class="cr-summary-top">
        <span class="cr-icon">${meta.icon}</span>
        <div class="cr-text">
          <div class="cr-title">${escapeHtml(meta.title)} · ${escapeHtml(formatDate(rec.date))}</div>
          <div class="cr-sub">${escapeHtml(human.summary || '')}${human.details ? ' · ' + escapeHtml(human.details) : ''}</div>
          <div class="cr-author">by ${escapeHtml(who.label)}</div>
        </div>
      </div>
    `;
    renderCommentsThread(rec);
    els.commentsModal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
    setTimeout(() => { try { els.commentsInput.focus(); } catch (e) {} }, 80);
  }

  function closeCommentsModal() {
    els.commentsModal.style.display = 'none';
    document.body.style.overflow = '';
    commentsRecordId = '';
  }

  function renderCommentsThread(rec) {
    const list = Array.isArray(rec.comments) ? rec.comments : [];
    if (!list.length) {
      els.commentsThread.innerHTML = '<p class="muted">No comments yet. Be the first to add one.</p>';
      return;
    }
    els.commentsThread.innerHTML = '';
    list.slice().sort((a, b) => (a.created_at || '').localeCompare(b.created_at || '')).forEach(c => {
      const who = roleAvatar(c.by);
      const div = document.createElement('div');
      div.className = 'comment-item';
      div.innerHTML = `
        <div class="comment-avatar" style="background:${who.color}">${escapeHtml(who.short)}</div>
        <div class="comment-body">
          <div class="comment-meta">
            <b>${escapeHtml(who.label)}</b>
            <span>${escapeHtml(formatDateTime(c.created_at))}</span>
          </div>
          <div class="comment-text">${escapeHtml(c.text || '')}</div>
        </div>
      `;
      els.commentsThread.appendChild(div);
    });
  }

  els.commentsCloseBtn.addEventListener('click', closeCommentsModal);
  els.commentsModal.addEventListener('click', (e) => { if (e.target === els.commentsModal) closeCommentsModal(); });

  els.commentsForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = els.commentsInput.value.trim();
    if (!text || !commentsRecordId) return;
    if (!isAuthorized()) {
      els.commentsMsg.textContent = 'Connect Google Drive first.';
      els.commentsMsg.classList.add('error');
      return;
    }
    els.commentsSubmitBtn.disabled = true;
    els.commentsMsg.textContent = '';
    els.commentsMsg.classList.remove('error');

    try {
      const current = await readData();
      current.records = current.records || [];
      const idx = current.records.findIndex(r => r.id === commentsRecordId);
      if (idx === -1) throw new Error('Record not found — try Refresh.');
      const rec = current.records[idx];
      if (!Array.isArray(rec.comments)) rec.comments = [];
      rec.comments.push({
        id: generateId(),
        by: role,
        text,
        created_at: new Date().toISOString()
      });
      await writeData(current);
      allRecords = current.records;
      els.commentsInput.value = '';
      els.commentsMsg.textContent = 'Comment added.';
      renderCommentsThread(rec);
      refreshAllUi();
    } catch (err) {
      console.error(err);
      els.commentsMsg.textContent = 'Error: ' + err.message;
      els.commentsMsg.classList.add('error');
    } finally {
      els.commentsSubmitBtn.disabled = false;
    }
  });

  /* ============================================================
     Export modal
     ============================================================ */

  function openExportModal() {
    els.exportMsg.textContent = '';
    els.exportMsg.classList.remove('error');
    els.exportModal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
  }
  function closeExportModal() {
    els.exportModal.style.display = 'none';
    document.body.style.overflow = '';
  }
  els.exportCloseBtn.addEventListener('click', closeExportModal);
  els.exportCancelBtn.addEventListener('click', closeExportModal);
  els.exportModal.addEventListener('click', (e) => { if (e.target === els.exportModal) closeExportModal(); });

  els.exportGoBtn.addEventListener('click', () => {
    els.exportMsg.textContent = '';
    els.exportMsg.classList.remove('error');
    try {
      const scope = els.exportScope.value;
      const includeLinks = els.exportIncludeLinks.checked;
      const pdfToo = els.exportPdfToo.checked;

      let recordsToExport;
      if (scope === 'filtered') {
        recordsToExport = getFilteredRecords(allRecords);
        if (!recordsToExport.length) {
          els.exportMsg.textContent = 'No records match the current filter.';
          els.exportMsg.classList.add('error');
          return;
        }
      } else {
        recordsToExport = allRecords;
      }
      exportToExcel(recordsToExport, { includeLinks });
      if (pdfToo) printPdfSummary(allRecords);
      closeExportModal();
    } catch (err) {
      console.error(err);
      els.exportMsg.textContent = 'Export error: ' + err.message;
      els.exportMsg.classList.add('error');
    }
  });

  /* ============================================================
     Smart Checklist modal
     ============================================================ */

  let bagModalItems = [];
  let bagModalRecordId = '';
  let bagModalMode = 'hospital_bag';

  function openBagModal() {
    const info = computeChecklist(allRecords);
    bagModalMode = info.mode;
    bagModalItems = info.items.map(i => ({ name: i.name, packed: !!i.packed }));
    bagModalRecordId = info.recordId || '';

    if (els.bagModalTitle) {
      els.bagModalTitle.textContent = bagModalMode === 'todo'
        ? '✅ To-Do / Shopping Checklist'
        : '🧳 Hospital Bag Checklist';
    }
    if (els.bagAddInput) {
      els.bagAddInput.placeholder = bagModalMode === 'todo'
        ? 'Add another item to buy / do…'
        : 'Add another item…';
    }
    els.bagMsg.textContent = '';
    els.bagMsg.classList.remove('error');
    renderBagModalItems();
    els.bagModal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
  }

  function closeBagModal() {
    els.bagModal.style.display = 'none';
    document.body.style.overflow = '';
  }

  function renderBagModalItems() {
    const total = bagModalItems.length;
    const packed = bagModalItems.filter(i => i.packed).length;
    const word = bagModalMode === 'todo' ? 'done' : 'packed';
    els.bagProgressLine.textContent = `${packed} / ${total} ${word}`;
    els.bagProgressFill.style.width = total ? `${Math.round((packed / total) * 100)}%` : '0%';

    if (!total) {
      els.bagItemsList.innerHTML = '<p class="muted">No items yet — add one below.</p>';
      return;
    }
    els.bagItemsList.innerHTML = '';
    bagModalItems.forEach((item, idx) => {
      const row = document.createElement('label');
      row.className = 'bag-item' + (item.packed ? ' packed' : '');
      row.innerHTML = `
        <input type="checkbox" data-bag-idx="${idx}" ${item.packed ? 'checked' : ''}>
        <span class="bag-item-name">${escapeHtml(item.name)}</span>
        <button type="button" class="bag-item-del" data-bag-del="${idx}" aria-label="Remove item">✕</button>
      `;
      els.bagItemsList.appendChild(row);
    });

    els.bagItemsList.querySelectorAll('input[type="checkbox"]').forEach(cb => {
      cb.addEventListener('change', () => {
        const i = parseInt(cb.dataset.bagIdx, 10);
        if (bagModalItems[i]) {
          bagModalItems[i].packed = cb.checked;
          renderBagModalItems();
          saveBagToDrive();
        }
      });
    });
    els.bagItemsList.querySelectorAll('.bag-item-del').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const i = parseInt(btn.dataset.bagDel, 10);
        if (isNaN(i)) return;
        bagModalItems.splice(i, 1);
        renderBagModalItems();
        saveBagToDrive();
      });
    });
  }

  async function saveBagToDrive() {
    if (!isAuthorized()) {
      els.bagMsg.textContent = 'Connect Google Drive first to save.';
      els.bagMsg.classList.add('error');
      return;
    }
    try {
      const current = await readData();
      current.records = current.records || [];
      const recordType = bagModalMode === 'todo' ? 'todo_checklist' : 'hospital_bag';
      const existingIdx = current.records.findIndex(r => r.type === recordType);
      const record = {
        id: bagModalRecordId || (existingIdx !== -1 ? current.records[existingIdx].id : generateId()),
        date: todayISO(),
        month: quickMonthForBag(current.records),
        type: recordType,
        data: { items: bagModalItems.map(i => ({ name: i.name, packed: !!i.packed })) },
        note: '',
        by: role,
        created_at: new Date().toISOString()
      };
      if (existingIdx !== -1) {
        record.id = current.records[existingIdx].id;
        record.created_at = current.records[existingIdx].created_at || record.created_at;
        current.records[existingIdx] = record;
      } else {
        current.records.push(record);
      }
      bagModalRecordId = record.id;
      await writeData(current);
      allRecords = current.records;
      refreshAllUi();
      els.bagMsg.textContent = 'Saved';
      els.bagMsg.classList.remove('error');
    } catch (err) {
      console.error('Checklist save failed:', err);
      els.bagMsg.textContent = 'Save failed: ' + err.message;
      els.bagMsg.classList.add('error');
    }
  }

  function quickMonthForBag(records) {
    if (!records || !records.length) return 'pregnancy_month_9';
    const sorted = [...records]
      .filter(r => r.type !== 'hospital_bag' && r.type !== 'todo_checklist')
      .sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return (b.created_at || '').localeCompare(a.created_at || '');
      });
    return (sorted[0] && sorted[0].month) || 'pregnancy_month_9';
  }

  els.bagAddForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const val = els.bagAddInput.value.trim();
    if (!val) return;
    bagModalItems.push({ name: val, packed: false });
    els.bagAddInput.value = '';
    renderBagModalItems();
    await saveBagToDrive();
  });

  els.bagResetBtn.addEventListener('click', async () => {
    const word = bagModalMode === 'todo' ? 'not done' : 'unpacked';
    const ok = confirm(`Reset all items to ${word}?`);
    if (!ok) return;
    bagModalItems = bagModalItems.map(i => ({ name: i.name, packed: false }));
    renderBagModalItems();
    await saveBagToDrive();
  });

  els.bagCloseBtn.addEventListener('click', closeBagModal);
  els.bagDoneBtn.addEventListener('click', closeBagModal);
  els.bagModal.addEventListener('click', (e) => { if (e.target === els.bagModal) closeBagModal(); });

  /* ============================================================
     Dashboard click handlers
     ============================================================ */

  els.dashboard.addEventListener('click', (e) => {
    const bagCard = e.target.closest('[data-open-bag="1"]');
    if (bagCard) { openBagModal(); return; }

    const actChip = e.target.closest('[data-activity-record-id]');
    if (actChip) {
      const id = actChip.dataset.activityRecordId;
      const rec = findRecordById(id);
      if (!rec) return;
      if (actChip.dataset.activityHasImage === '1') {
        openRecordImageLightbox(id, null);
      } else {
        const card = els.recordsList.querySelector(`.rec-row[data-record-id="${CSS.escape(id)}"]`);
        if (card) {
          card.scrollIntoView({ behavior: 'smooth', block: 'center' });
          card.classList.add('rec-highlight');
          setTimeout(() => card.classList.remove('rec-highlight'), 1400);
        } else {
          setRecordsFilter({ search: formatDate(rec.date), page: 1 });
          els.recordsSearch.value = formatDate(rec.date);
          renderRecordsPaged(allRecords, els.recordsList, els.recordsPager, null, buildActionHandlers(), role);
        }
      }
    }
  });

  els.dashboard.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const bagCard = e.target.closest('[data-open-bag="1"]');
    if (bagCard) { e.preventDefault(); openBagModal(); }
  });

  /* ============================================================
     Refresh all UI
     ============================================================ */

  function refreshAllUi() {
    renderDashboard(allRecords, els.dashboard);
    buildTypeFilterOptions(els.recordsTypeFilter, allRecords, false);
    buildAuthorFilterOptions(els.recordsAuthorFilter, allRecords);
    buildTypeFilterOptions(els.carouselTypeFilter, allRecords, true);
    renderCarousel(allRecords, els.carousel, els.carouselTypeFilter.value);

    if (els.recordsTypeFilter.value !== recordsState.filterType) els.recordsTypeFilter.value = recordsState.filterType;
    if (els.recordsAuthorFilter.value !== recordsState.authorFilter) els.recordsAuthorFilter.value = recordsState.authorFilter;
    if (els.recordsRangeFilter.value !== recordsState.rangeFilter) els.recordsRangeFilter.value = recordsState.rangeFilter;
    if (els.recordsSearch.value !== recordsState.search) els.recordsSearch.value = recordsState.search;

    renderRecordsPaged(allRecords, els.recordsList, els.recordsPager, null, buildActionHandlers(), role);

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
     Save new record
     ============================================================ */

  els.form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!isAuthorized()) { alert('Connect Google Drive first.'); return; }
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
        comments: [],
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