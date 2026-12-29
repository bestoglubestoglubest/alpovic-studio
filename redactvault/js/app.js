(function (global) {
  'use strict';

  const PREFS_KEY = 'redactvault_prefs_v1';
  const FREE_EXPORTS_KEY = 'redactvault_free_exports_v1';

  const cfg = global.REDACTVAULT_CONFIG;
  const i18n = global.REDACTVAULT_I18N;
  const licApi = global.REDACTVAULT_LICENSE;
  const pdfEng = global.REDACTVAULT_PDF;

  const state = {
    lang: i18n.detectDefaultLang(),
    theme: 'dark',
    license: licApi.getStoredLicense(),
    docName: 'document',
    pages: [], // { id, canvas, width, height, ptWidth, ptHeight, textItems, redactions: [], signatures: [] }
    activePageIdx: 0,
    tool: 'redact', // 'redact' | 'sign' | 'select'
    redactStyle: 'black', // 'black' | 'white' | 'blur'
    exportDpi: 150,
    signatureImg: null,
    dragBox: null, // { sx, sy, cx, cy } in normalized 0..1
    hoverTargetId: null,
    undoStack: [],
    redoStack: []
  };

  let toastTimer = null;
  let sigDrawing = false;
  let sigHasInk = false;

  function $(id) {
    return document.getElementById(id);
  }

  function showToast(msg) {
    const bar = $('toastBar');
    if (!bar) return;
    bar.textContent = msg;
    bar.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      bar.hidden = true;
    }, 3400);
  }

  function loadPrefs() {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed.lang === 'en' || parsed.lang === 'tr') state.lang = parsed.lang;
      if (parsed.theme === 'dark' || parsed.theme === 'light' || parsed.theme === 'system') {
        state.theme = parsed.theme;
      }
    } catch {
      // ignore
    }
  }

  function savePrefs() {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify({ lang: state.lang, theme: state.theme }));
      localStorage.setItem('redactvault_color_scheme', state.theme);
    } catch {
      // ignore
    }
  }

  function applyTheme(theme) {
    state.theme = theme;
    const root = document.documentElement;
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (theme === 'dark' || theme === 'light') {
      root.dataset.theme = theme;
      if (meta) meta.content = theme;
    } else {
      delete root.dataset.theme;
      if (meta) meta.content = 'dark light';
    }
    ['themeDarkBtn', 'themeLightBtn', 'themeSystemBtn'].forEach((id) => {
      const btn = $(id);
      if (btn) btn.classList.toggle('is-active', btn.dataset.theme === theme);
    });
    savePrefs();
  }

  function applyTranslations() {
    document.documentElement.lang = state.lang;
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      el.textContent = i18n.t(state.lang, key);
    });
    $('quickLangBtn').textContent = state.lang.toUpperCase();
    $('settingsLicenseInput').placeholder = i18n.t(state.lang, 'licensePlaceholder');
    $('proLicenseInput').placeholder = i18n.t(state.lang, 'licensePlaceholder');
    $('langEnBtn').classList.toggle('is-active', state.lang === 'en');
    $('langTrBtn').classList.toggle('is-active', state.lang === 'tr');
    syncLicenseUi();
  }

  function getFreeExportsUsed() {
    try {
      const raw = localStorage.getItem(FREE_EXPORTS_KEY);
      const n = parseInt(raw || '0', 10);
      return Number.isFinite(n) && n > 0 ? n : 0;
    } catch {
      return 0;
    }
  }

  function getFreeExportsRemaining() {
    return Math.max(0, cfg.FREE_MAX_EXPORTS - getFreeExportsUsed());
  }

  function incrementFreeExportsUsed() {
    try {
      localStorage.setItem(FREE_EXPORTS_KEY, String(getFreeExportsUsed() + 1));
    } catch {
      // ignore
    }
  }

  function syncExportQuotaUi() {
    const badge = $('freeExportQuotaBadge');
    if (!badge) return;
    const isPro = Boolean(state.license?.isPro);
    badge.hidden = isPro;
    if (!isPro) {
      const rem = getFreeExportsRemaining();
      badge.textContent = `(${rem}/${cfg.FREE_MAX_EXPORTS} ${i18n.t(state.lang, 'freeQuotaWord')})`;
    }
  }

  function syncLicenseUi() {
    const isPro = Boolean(state.license?.isPro);
    document.body.classList.toggle('is-pro', isPro);
    const badgeText = i18n.t(state.lang, isPro ? 'proBadge' : 'freeBadge');

    const planBtn = $('planBadgeBtn');
    planBtn.textContent = badgeText;
    planBtn.classList.toggle('is-pro', isPro);
    planBtn.classList.toggle('is-free', !isPro);

    const pill = $('settingsPlanPill');
    pill.textContent = badgeText;
    pill.classList.toggle('is-pro', isPro);
    pill.classList.toggle('is-free', !isPro);

    $('settingsLicenseDesc').textContent = i18n.t(state.lang, isPro ? 'licenseDescPro' : 'licenseDescFree');
    $('settingsLicenseForm').hidden = isPro;
    $('settingsActiveRow').hidden = !isPro;
    $('settingsCheckoutLink').hidden = isPro;
    if (isPro) {
      $('settingsMaskedKey').textContent = licApi.maskKey(state.license.licenseKey);
    }

    $('piiGateWrap').classList.toggle('is-locked', !isPro);
    syncExportQuotaUi();
    syncActionButtons();
    if (state.pages.length > 0) {
      renderThumbnails();
    }
  }

  function activePage() {
    return state.pages[state.activePageIdx] || null;
  }

  function snapshotPageAnnotations() {
    const p = activePage();
    if (!p) return null;
    return {
      pageId: p.id,
      redactions: p.redactions.map((r) => ({ ...r })),
      signatures: p.signatures.map((s) => ({ ...s }))
    };
  }

  function pushUndo() {
    const snap = snapshotPageAnnotations();
    if (!snap) return;
    state.undoStack.push(snap);
    if (state.undoStack.length > 40) state.undoStack.shift();
    state.redoStack = [];
    syncActionButtons();
  }

  function restoreSnapshot(snap) {
    const p = state.pages.find((pg) => pg.id === snap.pageId);
    if (!p) return;
    p.redactions = snap.redactions.map((r) => ({ ...r }));
    p.signatures = snap.signatures.map((s) => ({ ...s }));
  }

  function getTotalRedactionsCount() {
    return state.pages.reduce((sum, pg) => sum + pg.redactions.length, 0);
  }

  function syncActionButtons() {
    const hasPages = state.pages.length > 0;
    const p = activePage();
    $('mergeFileBtn').disabled = !hasPages;
    $('piiScanBtn').disabled = !hasPages;
    $('exportPdfBtn').disabled = !hasPages;
    $('exportPngBtn').disabled = !hasPages;
    $('clearPageBtn').disabled = !p || (p.redactions.length === 0 && p.signatures.length === 0);
    $('undoBtn').disabled = state.undoStack.length === 0;
    $('redoBtn').disabled = state.redoStack.length === 0;
    $('moveUpBtn').disabled = !hasPages || state.activePageIdx <= 0;
    $('moveDownBtn').disabled = !hasPages || state.activePageIdx >= state.pages.length - 1;
    $('deletePageBtn').disabled = state.pages.length <= 1;

    const totalRedactions = getTotalRedactionsCount();
    const totalAnnotations = state.pages.reduce(
      (sum, pg) => sum + pg.redactions.length + pg.signatures.length,
      0
    );
    $('statPagesVal').textContent = String(state.pages.length);
    $('statRedactionsVal').textContent = state.license?.isPro
      ? String(totalAnnotations)
      : `${totalRedactions} / ${cfg.FREE_MAX_REDACTIONS}`;
    $('activeFileBadge').textContent = hasPages ? `${state.activePageIdx + 1} / ${state.pages.length}` : '0 / 0';
  }

  /**
   * Draw a page + all its permanent redactions (black/white/destructive pixel mosaic blur) + signatures
   * onto a target canvas context at arbitrary output size (preview OR 150/300 DPI flattened export!).
   */
  function paintFlattenedPage(targetCanvas, page, outW, outH) {
    targetCanvas.width = outW;
    targetCanvas.height = outH;
    const ctx = targetCanvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, outW, outH);
    ctx.drawImage(page.canvas, 0, 0, outW, outH);

    // Paint Redactions permanently
    for (const r of page.redactions) {
      const rx = Math.round(r.nx * outW);
      const ry = Math.round(r.ny * outH);
      const rw = Math.max(4, Math.round(r.nw * outW));
      const rh = Math.max(4, Math.round(r.nh * outH));

      if (r.style === 'white') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(rx, ry, rw, rh);
      } else if (r.style === 'blur') {
        // True destructive heavy pixelation mosaic (irreversible pixel destruction!)
        const blockW = Math.max(2, Math.round(rw / 12));
        const blockH = Math.max(2, Math.round(rh / 8));
        const tmp = document.createElement('canvas');
        tmp.width = blockW;
        tmp.height = blockH;
        const tctx = tmp.getContext('2d');
        tctx.drawImage(targetCanvas, rx, ry, rw, rh, 0, 0, blockW, blockH);
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(tmp, 0, 0, blockW, blockH, rx, ry, rw, rh);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
        ctx.fillRect(rx, ry, rw, rh);
        ctx.restore();
      } else {
        ctx.fillStyle = '#000000';
        ctx.fillRect(rx, ry, rw, rh);
      }
    }

    // Paint Signatures
    for (const s of page.signatures) {
      if (!s.img) continue;
      const sx = Math.round(s.nx * outW);
      const sy = Math.round(s.ny * outH);
      const sw = Math.round(s.nw * outW);
      const sh = Math.round(s.nh * outH);
      ctx.drawImage(s.img, sx, sy, sw, sh);
    }
  }

  function renderActiveCanvas() {
    const p = activePage();
    const canvas = $('docCanvas');
    const empty = $('emptyStateBox');
    if (!p) {
      canvas.hidden = true;
      empty.hidden = false;
      syncActionButtons();
      return;
    }

    empty.hidden = true;
    canvas.hidden = false;
    canvas.classList.toggle('mode-select', state.tool === 'select');

    const maxPreviewW = 860;
    const scale = Math.min(1, maxPreviewW / p.width);
    const viewW = Math.round(p.width * scale);
    const viewH = Math.round(p.height * scale);

    paintFlattenedPage(canvas, p, viewW, viewH);
    const ctx = canvas.getContext('2d');

    // Subtle selection outline when in Select / Delete mode (+ bright hover highlight)
    if (state.tool === 'select') {
      ctx.save();
      for (const r of p.redactions) {
        const isHot = state.hoverTargetId === r.id;
        ctx.strokeStyle = isHot ? '#f59e0b' : '#ef4444';
        ctx.lineWidth = isHot ? 3 : 2;
        ctx.setLineDash(isHot ? [] : [5, 4]);
        ctx.strokeRect(r.nx * viewW, r.ny * viewH, r.nw * viewW, r.nh * viewH);
      }
      for (const s of p.signatures) {
        const isHot = state.hoverTargetId === s.id;
        ctx.strokeStyle = isHot ? '#f59e0b' : '#10b981';
        ctx.lineWidth = isHot ? 3 : 2;
        ctx.setLineDash(isHot ? [] : [5, 4]);
        ctx.strokeRect(s.nx * viewW, s.ny * viewH, s.nw * viewW, s.nh * viewH);
      }
      ctx.restore();
    }

    // Active drag preview rectangle
    if (state.dragBox) {
      const x = Math.min(state.dragBox.sx, state.dragBox.cx) * viewW;
      const y = Math.min(state.dragBox.sy, state.dragBox.cy) * viewH;
      const w = Math.abs(state.dragBox.cx - state.dragBox.sx) * viewW;
      const h = Math.abs(state.dragBox.cy - state.dragBox.sy) * viewH;
      ctx.save();
      ctx.fillStyle = state.redactStyle === 'white' ? 'rgba(255, 255, 255, 0.85)' : 'rgba(239, 68, 68, 0.35)';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, w, h);
      ctx.restore();
    }

    syncActionButtons();
  }

  function renderThumbnails() {
    const list = $('pageThumbList');
    list.textContent = '';
    const isPro = Boolean(state.license?.isPro);
    state.pages.forEach((pg, idx) => {
      const isLocked = !isPro && idx >= cfg.FREE_MAX_PAGES;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `page-thumb-btn${idx === state.activePageIdx ? ' is-active' : ''}${isLocked ? ' is-locked-page' : ''}`;
      btn.addEventListener('click', () => {
        if (!state.license.isPro && idx >= cfg.FREE_MAX_PAGES) {
          showToast(i18n.t(state.lang, 'toastPageLocked'));
          openDialog('proDialog');
          return;
        }
        state.activePageIdx = idx;
        renderThumbnails();
        renderActiveCanvas();
      });

      const thumbCanvas = document.createElement('canvas');
      const tw = 150;
      const th = Math.max(80, Math.round((pg.height / pg.width) * tw));
      paintFlattenedPage(thumbCanvas, pg, tw, th);

      const img = document.createElement('img');
      img.className = 'page-thumb-img';
      img.alt = `Page ${idx + 1}`;
      img.src = thumbCanvas.toDataURL('image/jpeg', 0.72);

      const meta = document.createElement('div');
      meta.className = 'page-thumb-meta';
      const lbl = document.createElement('span');
      lbl.textContent = `#${idx + 1}`;
      const cnt = document.createElement('span');
      if (isLocked) {
        cnt.className = 'mini-pro-pill';
        cnt.textContent = i18n.t(state.lang, 'lockedPageTag');
      } else {
        const count = pg.redactions.length + pg.signatures.length;
        cnt.textContent = count > 0 ? `${count}×` : '';
      }
      meta.append(lbl, cnt);

      btn.append(img, meta);
      list.appendChild(btn);
    });
  }

  async function loadPdfFileIntoPages(file) {
    if (!global.pdfjsLib) {
      throw new Error('PDF engine not loaded');
    }
    const isFileProto = location.protocol === 'file:';
    if (!isFileProto) {
      global.pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js';
    }
    const data = await file.arrayBuffer();
    const loadingTask = global.pdfjsLib.getDocument({ data, disableWorker: isFileProto });
    const pdfDoc = await loadingTask.promise;

    const total = pdfDoc.numPages;
    const maxPages = state.license.isPro ? total : Math.min(total, cfg.FREE_MAX_PAGES);
    if (!state.license.isPro && total > cfg.FREE_MAX_PAGES) {
      showToast(i18n.t(state.lang, 'toastFreeCap'));
    }

    const renderedPages = [];
    for (let num = 1; num <= maxPages; num += 1) {
      const page = await pdfDoc.getPage(num);
      const baseVp = page.getViewport({ scale: 1.0 });
      // Render at high crisp internal resolution (~2.0x => ~144-150 DPI baseline)
      const renderScale = Math.min(2.2, Math.max(1.5, 1300 / Math.max(1, baseVp.width)));
      const vp = page.getViewport({ scale: renderScale });

      const canvas = document.createElement('canvas');
      canvas.width = Math.round(vp.width);
      canvas.height = Math.round(vp.height);
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport: vp }).promise;

      // Extract normalized text item coordinates for local Auto-PII scanning
      const textItems = [];
      try {
        const tc = await page.getTextContent();
        for (const it of tc.items || []) {
          if (!it.str || !it.str.trim()) continue;
          const tx = global.pdfjsLib.Util.transform(vp.transform, it.transform);
          const fontH = Math.hypot(tx[2], tx[3]) || (it.height * renderScale) || 14;
          const wPx = (it.width || 0) * renderScale;
          const xPx = tx[4];
          const yPx = tx[5] - fontH;
          textItems.push({
            str: it.str,
            nx: Math.max(0, xPx / canvas.width),
            ny: Math.max(0, yPx / canvas.height),
            nw: Math.max(0.02, wPx / canvas.width),
            nh: Math.max(0.014, (fontH * 1.2) / canvas.height)
          });
        }
      } catch {
        // Scanned image-only PDFs have no text layer — manual redaction still works cleanly
      }

      renderedPages.push({
        id: `pdf-${Date.now()}-${num}-${Math.random().toString(36).slice(2, 6)}`,
        canvas,
        width: canvas.width,
        height: canvas.height,
        ptWidth: baseVp.width,
        ptHeight: baseVp.height,
        textItems,
        redactions: [],
        signatures: []
      });
    }
    return renderedPages;
  }

  async function loadImageFileIntoPage(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = reject;
        el.src = url;
      });
      const maxDim = 2200;
      const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.round(img.naturalWidth * scale);
      const h = Math.round(img.naturalHeight * scale);
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);

      const ptWidth = 595.28;
      const ptHeight = (h / w) * ptWidth;
      return [{
        id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        canvas,
        width: w,
        height: h,
        ptWidth,
        ptHeight,
        textItems: [],
        redactions: [],
        signatures: []
      }];
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  async function handleIncomingFiles(fileList, appendMode) {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    if (appendMode && !state.license.isPro) {
      openDialog('proDialog');
      return;
    }

    try {
      const collected = [];
      for (const file of files) {
        const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
        const pgs = isPdf ? await loadPdfFileIntoPages(file) : await loadImageFileIntoPage(file);
        collected.push(...pgs);
      }

      if (appendMode) {
        state.pages.push(...collected);
      } else {
        state.pages = collected;
        state.activePageIdx = 0;
        state.docName = files[0].name.replace(/\.[^/.]+$/, '');
        state.undoStack = [];
        state.redoStack = [];
      }

      if (!state.license.isPro && state.pages.length > cfg.FREE_MAX_PAGES) {
        state.pages = state.pages.slice(0, cfg.FREE_MAX_PAGES);
        showToast(i18n.t(state.lang, 'toastFreeCap'));
      } else {
        showToast(i18n.t(state.lang, 'toastDocLoaded'));
      }

      renderThumbnails();
      renderActiveCanvas();
    } catch {
      showToast(i18n.t(state.lang, 'toastLoadErr'));
    }
  }

  function handleAutoPiiScan() {
    if (!state.license.isPro) {
      openDialog('proDialog');
      return;
    }
    if (state.pages.length === 0) return;

    pushUndo();
    const counts = {};
    let totalFound = 0;

    for (const pg of state.pages) {
      const boxes = pdfEng.detectPiiBoxes(pg.textItems);
      for (const b of boxes) {
        const dup = pg.redactions.some(
          (r) => Math.abs(r.nx - b.nx) < 0.01 && Math.abs(r.ny - b.ny) < 0.01
        );
        if (!dup) {
          pg.redactions.push({
            id: `pii-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            nx: b.nx,
            ny: b.ny,
            nw: b.nw,
            nh: b.nh,
            style: state.redactStyle
          });
        }
        counts[b.type] = (counts[b.type] || 0) + 1;
        totalFound += 1;
      }
    }

    const box = $('piiResultBox');
    box.textContent = '';
    if (totalFound === 0) {
      box.textContent = i18n.t(state.lang, 'toastPiiNone');
      showToast(i18n.t(state.lang, 'toastPiiNone'));
      return;
    }

    const prefix = document.createElement('span');
    prefix.textContent = i18n.t(state.lang, 'piiFoundPrefix');
    box.appendChild(prefix);
    for (const [type, count] of Object.entries(counts)) {
      const chip = document.createElement('span');
      chip.className = 'pii-chip';
      chip.textContent = `${type.toUpperCase()} ×${count}`;
      box.appendChild(chip);
    }

    renderThumbnails();
    renderActiveCanvas();
    showToast(i18n.t(state.lang, 'toastPiiApplied'));
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function handleExportFlattenedPdf() {
    if (state.pages.length === 0) return;
    if (!state.license.isPro && getFreeExportsRemaining() <= 0) {
      showToast(i18n.t(state.lang, 'toastExportLimit'));
      openDialog('proDialog');
      return;
    }

    const isMultiPageFree = !state.license.isPro && state.pages.length > cfg.FREE_MAX_PAGES;
    const pagesToExport = isMultiPageFree ? state.pages.slice(0, cfg.FREE_MAX_PAGES) : state.pages;

    const btn = $('exportPdfBtn');
    const lbl = $('exportPdfLabel');
    btn.disabled = true;
    if (lbl) lbl.textContent = i18n.t(state.lang, 'exportingBtn');

    try {
      const dpiMult = state.license.isPro && state.exportDpi === 300 ? 1.5 : 1.0;
      const stripMeta = Boolean($('stripMetaCheck').checked);
      const exportPages = [];

      for (const pg of pagesToExport) {
        const outW = Math.min(2600, Math.round(pg.width * dpiMult));
        const outH = Math.round((pg.height / pg.width) * outW);
        const flatCanvas = document.createElement('canvas');
        paintFlattenedPage(flatCanvas, pg, outW, outH);
        const jpegUrl = flatCanvas.toDataURL('image/jpeg', 0.93);
        exportPages.push({
          jpegBytes: pdfEng.dataUrlToUint8Array(jpegUrl),
          pixelWidth: outW,
          pixelHeight: outH,
          ptWidth: pg.ptWidth,
          ptHeight: pg.ptHeight
        });
      }

      const pdfBytes = pdfEng.buildFlattenedPdf(exportPages, stripMeta);
      const cleanName = String(state.docName || 'document').replace(/[^a-zA-Z0-9_\-]/g, '_');
      downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), `${cleanName}_redacted_clean.pdf`);
      if (!state.license.isPro) {
        incrementFreeExportsUsed();
        syncExportQuotaUi();
      }
      if (isMultiPageFree) {
        showToast(i18n.t(state.lang, 'toastExportFreePage1'));
        openDialog('proDialog');
      } else {
        showToast(i18n.t(state.lang, 'toastExportPdf'));
      }
    } finally {
      btn.disabled = false;
      if (lbl) lbl.textContent = i18n.t(state.lang, 'exportPdfBtn');
    }
  }

  function handleExportPagePng() {
    const pg = activePage();
    if (!pg) return;
    if (!state.license.isPro && getFreeExportsRemaining() <= 0) {
      showToast(i18n.t(state.lang, 'toastExportLimit'));
      openDialog('proDialog');
      return;
    }
    if (!state.license.isPro && state.activePageIdx >= cfg.FREE_MAX_PAGES) {
      showToast(i18n.t(state.lang, 'toastPageLocked'));
      openDialog('proDialog');
      return;
    }
    const flatCanvas = document.createElement('canvas');
    paintFlattenedPage(flatCanvas, pg, pg.width, pg.height);
    flatCanvas.toBlob((blob) => {
      if (!blob) return;
      const cleanName = String(state.docName || 'document').replace(/[^a-zA-Z0-9_\-]/g, '_');
      downloadBlob(blob, `${cleanName}_page${state.activePageIdx + 1}_redacted.png`);
      if (!state.license.isPro) {
        incrementFreeExportsUsed();
        syncExportQuotaUi();
      }
      showToast(i18n.t(state.lang, 'toastExportPng'));
    }, 'image/png');
  }

  function setupSignaturePad() {
    const pad = $('sigPadCanvas');
    const ctx = pad.getContext('2d');
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    function getPos(ev) {
      const rect = pad.getBoundingClientRect();
      return {
        x: ((ev.clientX - rect.left) / rect.width) * pad.width,
        y: ((ev.clientY - rect.top) / rect.height) * pad.height
      };
    }

    pad.addEventListener('pointerdown', (ev) => {
      sigDrawing = true;
      sigHasInk = true;
      pad.setPointerCapture(ev.pointerId);
      const pos = getPos(ev);
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
    });
    pad.addEventListener('pointermove', (ev) => {
      if (!sigDrawing) return;
      const pos = getPos(ev);
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
    });
    const endDraw = () => {
      sigDrawing = false;
    };
    pad.addEventListener('pointerup', endDraw);
    pad.addEventListener('pointercancel', endDraw);

    $('sigClearBtn').addEventListener('click', () => {
      ctx.clearRect(0, 0, pad.width, pad.height);
      sigHasInk = false;
      state.signatureImg = null;
    });

    $('sigSaveBtn').addEventListener('click', () => {
      if (!state.license.isPro) {
        showToast(i18n.t(state.lang, 'toastSignPro'));
        openDialog('proDialog');
        return;
      }
      if (!sigHasInk) {
        showToast(i18n.t(state.lang, 'toastSigEmpty'));
        return;
      }
      const img = new Image();
      img.onload = () => {
        state.signatureImg = img;
        setActiveTool('sign');
        showToast(i18n.t(state.lang, 'toastSigReady'));
      };
      img.src = pad.toDataURL('image/png');
    });
  }

  function setActiveTool(tool) {
    state.tool = tool;
    ['toolRedactBtn', 'toolSignBtn', 'toolSelectBtn'].forEach((id) => {
      $(id).classList.toggle('is-active', $(id).dataset.tool === tool);
    });
    renderActiveCanvas();
  }

  function openDialog(id) {
    const dlg = $(id);
    if (dlg && typeof dlg.showModal === 'function' && !dlg.open) dlg.showModal();
  }

  function closeDialog(id) {
    const dlg = $(id);
    if (dlg && dlg.open) dlg.close();
  }

  function wireDialogLightDismiss(dlg) {
    if (!dlg) return;
    dlg.addEventListener('click', (ev) => {
      if (ev.target !== dlg) return;
      const rect = dlg.getBoundingClientRect();
      const inside =
        ev.clientX >= rect.left &&
        ev.clientX <= rect.right &&
        ev.clientY >= rect.top &&
        ev.clientY <= rect.bottom;
      if (!inside) dlg.close();
    });
  }

  async function handleLicenseActivate(inputEl, btnEl) {
    const key = inputEl.value.trim();
    if (!key) return;
    btnEl.disabled = true;
    btnEl.textContent = i18n.t(state.lang, 'verifyingBtn');

    const res = await licApi.verifyLicenseKey(key);
    btnEl.disabled = false;
    btnEl.textContent = i18n.t(state.lang, 'activateBtn');

    if (res.ok) {
      state.license = res.license;
      inputEl.value = '';
      syncLicenseUi();
      closeDialog('proDialog');
      showToast(i18n.t(state.lang, 'toastLicenseOk'));
    } else if (res.errorCode === 'NOT_CONFIGURED') {
      showToast(i18n.t(state.lang, 'toastLicenseNotCfg'));
    } else {
      showToast(i18n.t(state.lang, 'toastLicenseErr'));
    }
  }

  function bindEvents() {
    // Dropzone & Sample
    const dropzone = $('docDropzone');
    const fileInput = $('docFileInput');
    dropzone.addEventListener('click', () => fileInput.click());
    dropzone.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        fileInput.click();
      }
    });
    dropzone.addEventListener('dragover', (ev) => {
      ev.preventDefault();
      dropzone.classList.add('is-dragover');
    });
    dropzone.addEventListener('dragleave', () => dropzone.classList.remove('is-dragover'));
    dropzone.addEventListener('drop', (ev) => {
      ev.preventDefault();
      dropzone.classList.remove('is-dragover');
      handleIncomingFiles(ev.dataTransfer?.files, false);
    });
    fileInput.addEventListener('change', () => {
      handleIncomingFiles(fileInput.files, false);
      fileInput.value = '';
    });

    $('loadSampleBtn').addEventListener('click', () => {
      state.pages = pdfEng.generateSamplePages();
      state.activePageIdx = 0;
      state.docName = 'sample-bank-statement';
      state.undoStack = [];
      state.redoStack = [];
      renderThumbnails();
      renderActiveCanvas();
      showToast(i18n.t(state.lang, 'toastSampleLoaded'));
    });

    const mergeInput = $('mergeFileInput');
    $('mergeFileBtn').addEventListener('click', () => {
      if (!state.license.isPro) {
        openDialog('proDialog');
        return;
      }
      mergeInput.click();
    });
    mergeInput.addEventListener('change', () => {
      handleIncomingFiles(mergeInput.files, true);
      mergeInput.value = '';
    });

    // Page Rail Reorder / Delete
    $('moveUpBtn').addEventListener('click', () => {
      if (!state.license.isPro) { openDialog('proDialog'); return; }
      const i = state.activePageIdx;
      if (i <= 0) return;
      [state.pages[i - 1], state.pages[i]] = [state.pages[i], state.pages[i - 1]];
      state.activePageIdx = i - 1;
      renderThumbnails();
      renderActiveCanvas();
    });
    $('moveDownBtn').addEventListener('click', () => {
      if (!state.license.isPro) { openDialog('proDialog'); return; }
      const i = state.activePageIdx;
      if (i >= state.pages.length - 1) return;
      [state.pages[i + 1], state.pages[i]] = [state.pages[i], state.pages[i + 1]];
      state.activePageIdx = i + 1;
      renderThumbnails();
      renderActiveCanvas();
    });
    $('deletePageBtn').addEventListener('click', () => {
      if (!state.license.isPro) { openDialog('proDialog'); return; }
      if (state.pages.length <= 1) return;
      state.pages.splice(state.activePageIdx, 1);
      state.activePageIdx = Math.min(state.activePageIdx, state.pages.length - 1);
      renderThumbnails();
      renderActiveCanvas();
    });

    // Tools & Styles
    ['toolRedactBtn', 'toolSignBtn', 'toolSelectBtn'].forEach((id) => {
      $(id).addEventListener('click', () => {
        const tool = $(id).dataset.tool;
        if (tool === 'sign' && !state.license.isPro) {
          showToast(i18n.t(state.lang, 'toastSignPro'));
          openDialog('proDialog');
          return;
        }
        setActiveTool(tool);
      });
    });

    ['styleBlackBtn', 'styleWhiteBtn', 'styleBlurBtn'].forEach((id) => {
      $(id).addEventListener('click', () => {
        const st = $(id).dataset.style;
        if (st !== 'black' && !state.license.isPro) {
          openDialog('proDialog');
          return;
        }
        state.redactStyle = st;
        ['styleBlackBtn', 'styleWhiteBtn', 'styleBlurBtn'].forEach((bid) => {
          $(bid).classList.toggle('is-active', $(bid).dataset.style === st);
        });
      });
    });

    // Undo / Redo / Clear
    $('undoBtn').addEventListener('click', () => {
      const prev = state.undoStack.pop();
      if (!prev) return;
      const cur = snapshotPageAnnotations();
      if (cur) state.redoStack.push(cur);
      restoreSnapshot(prev);
      renderThumbnails();
      renderActiveCanvas();
    });
    $('redoBtn').addEventListener('click', () => {
      const next = state.redoStack.pop();
      if (!next) return;
      const cur = snapshotPageAnnotations();
      if (cur) state.undoStack.push(cur);
      restoreSnapshot(next);
      renderThumbnails();
      renderActiveCanvas();
    });
    $('clearPageBtn').addEventListener('click', () => {
      const p = activePage();
      if (!p) return;
      pushUndo();
      p.redactions = [];
      p.signatures = [];
      renderThumbnails();
      renderActiveCanvas();
    });

    // Document Canvas Pointer Interactions (Draw Redact Box, Place Signature, or Click-Delete in Select mode)
    const docCanvas = $('docCanvas');
    function getNormPos(ev) {
      const rect = docCanvas.getBoundingClientRect();
      return {
        nx: Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width)),
        ny: Math.max(0, Math.min(1, (ev.clientY - rect.top) / rect.height))
      };
    }

    docCanvas.addEventListener('pointerdown', (ev) => {
      const p = activePage();
      if (!p) return;
      const { nx, ny } = getNormPos(ev);

      if (state.tool === 'select') {
        // Click any existing redaction or signature to delete it cleanly
        const sigIdx = p.signatures.findIndex(
          (s) => nx >= s.nx && nx <= s.nx + s.nw && ny >= s.ny && ny <= s.ny + s.nh
        );
        if (sigIdx >= 0) {
          pushUndo();
          p.signatures.splice(sigIdx, 1);
          renderThumbnails();
          renderActiveCanvas();
          return;
        }
        const redIdx = p.redactions.findIndex(
          (r) => nx >= r.nx && nx <= r.nx + r.nw && ny >= r.ny && ny <= r.ny + r.nh
        );
        if (redIdx >= 0) {
          pushUndo();
          p.redactions.splice(redIdx, 1);
          renderThumbnails();
          renderActiveCanvas();
        }
        return;
      }

      if (state.tool === 'sign') {
        if (!state.license.isPro) {
          showToast(i18n.t(state.lang, 'toastSignPro'));
          openDialog('proDialog');
          return;
        }
        if (!state.signatureImg) {
          showToast(i18n.t(state.lang, 'toastSigEmpty'));
          return;
        }
        pushUndo();
        const nw = 0.24;
        const nh = nw * (state.signatureImg.height / state.signatureImg.width) * (p.width / p.height);
        p.signatures.push({
          id: `sig-${Date.now()}`,
          img: state.signatureImg,
          nx: Math.max(0, Math.min(1 - nw, nx - nw / 2)),
          ny: Math.max(0, Math.min(1 - nh, ny - nh / 2)),
          nw,
          nh
        });
        renderThumbnails();
        renderActiveCanvas();
        return;
      }

      // Redact Box drag start — enforce Free solid black redaction limit (max 2)
      if (!state.license.isPro && getTotalRedactionsCount() >= cfg.FREE_MAX_REDACTIONS) {
        showToast(i18n.t(state.lang, 'toastRedactionLimit'));
        openDialog('proDialog');
        return;
      }
      docCanvas.setPointerCapture(ev.pointerId);
      state.dragBox = { sx: nx, sy: ny, cx: nx, cy: ny };
    });

    docCanvas.addEventListener('pointermove', (ev) => {
      const p = activePage();
      if (!p) return;
      const { nx, ny } = getNormPos(ev);

      if (state.dragBox) {
        state.dragBox.cx = nx;
        state.dragBox.cy = ny;
        renderActiveCanvas();
        return;
      }

      if (state.tool === 'select') {
        const hitSig = p.signatures.find(
          (s) => nx >= s.nx && nx <= s.nx + s.nw && ny >= s.ny && ny <= s.ny + s.nh
        );
        const hitRed = hitSig
          ? null
          : p.redactions.find(
              (r) => nx >= r.nx && nx <= r.nx + r.nw && ny >= r.ny && ny <= r.ny + r.nh
            );
        const nextId = hitSig ? hitSig.id : hitRed ? hitRed.id : null;
        if (nextId !== state.hoverTargetId) {
          state.hoverTargetId = nextId;
          renderActiveCanvas();
        }
      }
    });
    docCanvas.addEventListener('pointerleave', () => {
      if (state.hoverTargetId !== null) {
        state.hoverTargetId = null;
        renderActiveCanvas();
      }
    });

    const finishDrag = () => {
      if (!state.dragBox) return;
      const p = activePage();
      const x = Math.min(state.dragBox.sx, state.dragBox.cx);
      const y = Math.min(state.dragBox.sy, state.dragBox.cy);
      const w = Math.abs(state.dragBox.cx - state.dragBox.sx);
      const h = Math.abs(state.dragBox.cy - state.dragBox.sy);
      state.dragBox = null;

      if (p && w >= 0.012 && h >= 0.008) {
        if (!state.license.isPro && getTotalRedactionsCount() >= cfg.FREE_MAX_REDACTIONS) {
          showToast(i18n.t(state.lang, 'toastRedactionLimit'));
          openDialog('proDialog');
          renderActiveCanvas();
          return;
        }
        pushUndo();
        p.redactions.push({
          id: `red-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          nx: x,
          ny: y,
          nw: w,
          nh: h,
          style: state.redactStyle
        });
        renderThumbnails();
      }
      renderActiveCanvas();
    };
    docCanvas.addEventListener('pointerup', finishDrag);
    docCanvas.addEventListener('pointercancel', finishDrag);

    // Keyboard shortcuts (Ctrl+Z Undo, Ctrl+Y Redo) & Ctrl+V clipboard image paste
    document.addEventListener('keydown', (ev) => {
      const tag = ev.target?.tagName ? ev.target.tagName.toUpperCase() : '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if ($('settingsDialog').open || $('proDialog').open) return;

      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'z') {
        ev.preventDefault();
        if (ev.shiftKey) {
          $('redoBtn').click();
        } else {
          $('undoBtn').click();
        }
      } else if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'y') {
        ev.preventDefault();
        $('redoBtn').click();
      }
    });

    document.addEventListener('paste', (ev) => {
      const tag = ev.target?.tagName ? ev.target.tagName.toUpperCase() : '';
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const items = ev.clipboardData?.items;
      if (!items) return;
      const imgFiles = [];
      for (const it of items) {
        if (it.kind === 'file' && it.type.startsWith('image/')) {
          const f = it.getAsFile();
          if (f) imgFiles.push(f);
        }
      }
      if (imgFiles.length > 0) {
        ev.preventDefault();
        handleIncomingFiles(imgFiles, false);
      }
    });

    // DPI Toggle
    $('dpi150Btn').addEventListener('click', () => {
      state.exportDpi = 150;
      $('dpi150Btn').classList.add('is-active');
      $('dpi300Btn').classList.remove('is-active');
    });
    $('dpi300Btn').addEventListener('click', () => {
      if (!state.license.isPro) { openDialog('proDialog'); return; }
      state.exportDpi = 300;
      $('dpi300Btn').classList.add('is-active');
      $('dpi150Btn').classList.remove('is-active');
    });

    // Auto-PII & Exports
    $('piiScanBtn').addEventListener('click', () => handleAutoPiiScan());
    $('exportPdfBtn').addEventListener('click', () => handleExportFlattenedPdf());
    $('exportPngBtn').addEventListener('click', () => handleExportPagePng());

    // Header & Modals
    $('quickLangBtn').addEventListener('click', () => {
      state.lang = state.lang === 'en' ? 'tr' : 'en';
      savePrefs();
      applyTranslations();
    });
    $('openSettingsBtn').addEventListener('click', () => openDialog('settingsDialog'));
    $('planBadgeBtn').addEventListener('click', () => {
      openDialog(state.license.isPro ? 'settingsDialog' : 'proDialog');
    });
    $('closeSettingsBtn').addEventListener('click', () => closeDialog('settingsDialog'));
    $('closeProBtn').addEventListener('click', () => closeDialog('proDialog'));
    document.querySelectorAll('.open-pro-trigger').forEach((btn) => {
      btn.addEventListener('click', () => openDialog('proDialog'));
    });
    wireDialogLightDismiss($('settingsDialog'));
    wireDialogLightDismiss($('proDialog'));

    ['langEnBtn', 'langTrBtn'].forEach((id) => {
      $(id).addEventListener('click', () => {
        state.lang = $(id).dataset.lang;
        savePrefs();
        applyTranslations();
      });
    });
    ['themeDarkBtn', 'themeLightBtn', 'themeSystemBtn'].forEach((id) => {
      $(id).addEventListener('click', () => applyTheme($(id).dataset.theme));
    });

    $('settingsActivateBtn').addEventListener('click', () => {
      handleLicenseActivate($('settingsLicenseInput'), $('settingsActivateBtn'));
    });
    $('proActivateBtn').addEventListener('click', () => {
      handleLicenseActivate($('proLicenseInput'), $('proActivateBtn'));
    });
    $('settingsLicenseInput').addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') handleLicenseActivate($('settingsLicenseInput'), $('settingsActivateBtn'));
    });
    $('proLicenseInput').addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') handleLicenseActivate($('proLicenseInput'), $('proActivateBtn'));
    });
    $('deactivateBtn').addEventListener('click', () => {
      state.license = licApi.clearStoredLicense();
      if (state.redactStyle !== 'black') {
        state.redactStyle = 'black';
        ['styleBlackBtn', 'styleWhiteBtn', 'styleBlurBtn'].forEach((bid) => {
          $(bid).classList.toggle('is-active', $(bid).dataset.style === 'black');
        });
      }
      if (state.tool === 'sign') {
        state.signatureImg = null;
        setActiveTool('redact');
      }
      state.exportDpi = 150;
      $('dpi150Btn').classList.add('is-active');
      $('dpi300Btn').classList.remove('is-active');
      if (state.activePageIdx >= cfg.FREE_MAX_PAGES) {
        state.activePageIdx = 0;
      }
      syncLicenseUi();
      renderActiveCanvas();
      showToast(i18n.t(state.lang, 'toastLicenseDeactivated'));
    });
  }

  function init() {
    loadPrefs();
    $('settingsCheckoutLink').href = cfg.gumroad.checkoutUrl;
    $('proCheckoutLink').href = cfg.gumroad.checkoutUrl;
    applyTheme(state.theme);
    setupSignaturePad();
    bindEvents();
    applyTranslations();
    syncActionButtons();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
