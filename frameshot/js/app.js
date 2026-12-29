(function (global) {
  'use strict';

  const CFG = global.FRAMESHOT_CONFIG;
  const I18N = global.FRAMESHOT_I18N;
  const LIC = global.FRAMESHOT_LICENSE;
  const ENGINE = global.FRAMESHOT_ENGINE;

  const PREFS_KEY = 'frameshot_prefs_v1';
  const PRESETS_KEY = 'frameshot_presets_v1';
  const EXPORTS_KEY = 'frameshot_exports_used_v1';
  const FREE_EXPORT_LIMIT = 2;
  const FREE_BLUR_LIMIT = 5;
  const FREE_ARROW_LIMIT = 2;
  const FREE_RECT_LIMIT = 2;
  const FREE_BLUR_STRENGTH = 6.0;
  const PRO_BLUR_STRENGTH = 15;
  const PRO_PIXEL_STRENGTH = 14;

  const PRO_TOOLS = new Set(['eraser', 'pixel', 'step', 'spotlight', 'text']);

  const state = {
    lang: I18N.detectDefaultLang(),
    theme: 'system', // 'system' | 'dark' | 'light'
    license: LIC.getStoredLicense(),
    exportsUsed: 0,
    sourceImage: null,
    lastLayout: null,

    tool: 'blur',
    accentColor: '#ef4444',
    strokeWidth: 5,

    annotations: [],
    redoStack: [],
    draftAnnotation: null,
    isDrawing: false,
    selectedIndex: -1,
    draggingIndex: -1,
    dragMode: null, // 'move' | 'nw' | 'ne' | 'sw' | 'se' | 'start' | 'end'
    dragLastPt: null,

    exportScale: 1,
    exportFormat: 'image/png',

    style: {
      aspect: 'auto',
      background: 'indigo-pulse',
      solidColor: '#1e1b4b',
      frame: 'macos-dark',
      urlText: 'app.frameshot.studio',
      padding: 72,
      radius: 14,
      shadow: 42,
      insetBorder: true,
      tilt: 0,
      watermarkText: ''
    },

    savedPresets: []
  };

  const el = {};

  function cacheElements() {
    const ids = [
      'planBadgeBtn', 'subtitleText', 'captureBtn', 'captureBtnText',
      'pasteBtn', 'pasteBtnText', 'uploadBtn', 'uploadBtnText',
      'sampleBtn', 'sampleBtnText', 'fileInput', 'settingsBtn',
      'toolsHeading', 'toolList',
      'lblToolSelect', 'lblToolEraser', 'lblToolBlur', 'lblToolPixel', 'lblToolArrow',
      'lblToolRect', 'lblToolStep', 'lblToolSpotlight', 'lblToolText',
      'blurQuotaTag', 'arrowQuotaTag', 'rectQuotaTag',
      'colorLabel', 'colorSwatches', 'strokeField', 'strokeLabel', 'strokeValue', 'strokeSlider',
      'undoBtn', 'undoBtnText', 'redoBtn', 'redoBtnText', 'clearAnnBtn', 'clearAnnBtnText',
      'dropZone', 'canvasHolder', 'studioCanvas', 'dropOverlay', 'emptyTitle', 'emptySub',
      'scaleLabel', 'scaleGroup', 'formatLabel', 'formatGroup',
      'exportsLeftBadge', 'dimBadge', 'copyBtn', 'copyBtnText', 'downloadBtn', 'downloadBtnText',
      'styleHeading', 'aspectLabel', 'aspectSelect', 'bgLabel', 'bgGrid',
      'solidColorRow', 'solidColorLabel', 'solidColorInput',
      'frameLabel', 'frameSelect', 'urlBarRow', 'urlBarLabel', 'urlBarInput',
      'paddingLabel', 'paddingValue', 'paddingSlider',
      'radiusLabel', 'radiusValue', 'radiusSlider',
      'shadowLabel', 'shadowValue', 'shadowSlider',
      'tiltLabel', 'tiltValue', 'tiltSlider',
      'watermarkLabel', 'watermarkInput',
      'savePresetBtn', 'savePresetBtnText', 'savedPresetsList',
      'settingsDialog', 'settingsTitle', 'langLabel', 'languageSelect',
      'themeLabel', 'themeSelect', 'optThemeSystem', 'optThemeDark', 'optThemeLight',
      'licenseHeading', 'licensePill', 'licenseDesc', 'licenseForm', 'licenseInput',
      'activateBtn', 'buyFromSettingsBtn', 'licenseActiveBox', 'maskedKeyLabel', 'deactivateBtn',
      'proDialog', 'proModalTitle', 'proModalSub',
      'proPerk1', 'proPerk2', 'proPerk3', 'proPerk4',
      'proCheckoutBtn', 'alreadyHaveKeyText', 'proLicenseInput', 'proActivateBtn',
      'toast'
    ];
    for (const id of ids) el[id] = document.getElementById(id);
  }

  function t(key) {
    return I18N.t(state.lang, key);
  }

  function isPro() {
    return Boolean(state.license?.isPro);
  }

  let toastTimer = null;
  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add('toast--visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove('toast--visible'), 2500);
  }

  function applyTheme(theme) {
    state.theme = theme || 'system';
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) {
      meta.content = state.theme === 'dark' ? 'dark' : (state.theme === 'light' ? 'light' : 'light dark');
    }
    try {
      if (state.theme === 'system') localStorage.removeItem('frameshot_color_scheme');
      else localStorage.setItem('frameshot_color_scheme', state.theme);
    } catch {
      // ignore
    }
  }

  function savePrefs() {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify({ lang: state.lang, theme: state.theme }));
    } catch {
      // ignore
    }
  }

  function loadPrefs() {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.lang === 'en' || parsed.lang === 'tr') state.lang = parsed.lang;
        if (parsed.theme === 'dark' || parsed.theme === 'light' || parsed.theme === 'system') state.theme = parsed.theme;
      }
      const pRaw = localStorage.getItem(PRESETS_KEY);
      if (pRaw) {
        const arr = JSON.parse(pRaw);
        if (Array.isArray(arr)) state.savedPresets = arr;
      }
      const expRaw = localStorage.getItem(EXPORTS_KEY);
      if (expRaw !== null) {
        state.exportsUsed = Math.max(0, Number(expRaw) || 0);
      }
    } catch {
      // ignore
    }
  }

  function countAnnotations(type) {
    return state.annotations.filter((a) => a.type === type).length;
  }

  function updateToolQuotaUi() {
    const pro = isPro();
    if (el.blurQuotaTag) {
      el.blurQuotaTag.classList.toggle('hidden', pro);
      if (!pro) {
        const blurs = countAnnotations('blur');
        el.blurQuotaTag.textContent = `${blurs}/${FREE_BLUR_LIMIT}`;
        el.blurQuotaTag.classList.toggle('is-full', blurs >= FREE_BLUR_LIMIT);
      }
    }
    if (el.arrowQuotaTag) {
      el.arrowQuotaTag.classList.toggle('hidden', pro);
      if (!pro) {
        const arrows = countAnnotations('arrow');
        el.arrowQuotaTag.textContent = `${arrows}/${FREE_ARROW_LIMIT}`;
        el.arrowQuotaTag.classList.toggle('is-full', arrows >= FREE_ARROW_LIMIT);
      }
    }
    if (el.rectQuotaTag) {
      el.rectQuotaTag.classList.toggle('hidden', pro);
      if (!pro) {
        const rects = countAnnotations('rect');
        el.rectQuotaTag.textContent = `${rects}/${FREE_RECT_LIMIT}`;
        el.rectQuotaTag.classList.toggle('is-full', rects >= FREE_RECT_LIMIT);
      }
    }
  }

  function syncStrokeControlUi() {
    if (!el.strokeField) return;
    const sel = state.tool === 'select' && state.selectedIndex >= 0
      ? state.annotations[state.selectedIndex]
      : null;
    const hideForTool = state.tool === 'blur' || state.tool === 'pixel' || state.tool === 'eraser';
    const hideForSelect = state.tool === 'select' && (!sel || sel.type === 'blur' || sel.type === 'pixel');
    el.strokeField.classList.toggle('hidden', hideForTool || hideForSelect);
  }

  function updateExportQuotaUi() {
    if (!el.exportsLeftBadge) return;
    if (isPro()) {
      el.exportsLeftBadge.classList.add('hidden');
      return;
    }
    const left = Math.max(0, FREE_EXPORT_LIMIT - state.exportsUsed);
    el.exportsLeftBadge.classList.remove('hidden');
    el.exportsLeftBadge.classList.toggle('is-empty', left === 0);
    el.exportsLeftBadge.textContent = `${left}/${FREE_EXPORT_LIMIT} ${t('exportsLeftLabel')}`;
  }

  function consumeFreeExportSlot() {
    if (isPro()) return true;
    if (state.exportsUsed >= FREE_EXPORT_LIMIT) {
      showToast(t('toastExportLimit'));
      el.proDialog.showModal();
      return false;
    }
    state.exportsUsed += 1;
    try { localStorage.setItem(EXPORTS_KEY, String(state.exportsUsed)); } catch { /* ignore */ }
    updateExportQuotaUi();
    return true;
  }

  /* ==================== RENDERING ==================== */

  function renderCanvas() {
    updateToolQuotaUi();
    syncStrokeControlUi();
    if (!state.sourceImage) return;
    const layout = ENGINE.renderComposition(
      el.studioCanvas,
      state.sourceImage,
      state.style,
      state.annotations,
      state.draftAnnotation,
      1,
      state.tool === 'select' ? state.selectedIndex : -1
    );
    state.lastLayout = layout;
    if (layout) {
      const outW = Math.round(layout.canvasW * state.exportScale);
      const outH = Math.round(layout.canvasH * state.exportScale);
      el.dimBadge.textContent = `${outW} × ${outH}`;
    }
    el.studioCanvas.classList.toggle('cursor-crosshair', state.tool !== 'select' && state.tool !== 'eraser');
    if (state.tool === 'eraser') {
      el.studioCanvas.style.cursor = 'not-allowed';
    } else if (state.tool !== 'select') {
      el.studioCanvas.style.cursor = '';
    }
    el.undoBtn.disabled = state.annotations.length === 0;
    el.redoBtn.disabled = state.redoStack.length === 0;
  }

  function setSourceImage(img) {
    state.sourceImage = img;
    state.annotations = [];
    state.redoStack = [];
    state.draftAnnotation = null;
    state.selectedIndex = -1;
    el.dropOverlay.classList.add('hidden');
    renderCanvas();
  }

  function loadImageFromBlobOrUrl(src, onLoadedMsg) {
    const img = new Image();
    img.onload = () => {
      setSourceImage(img);
      if (onLoadedMsg) showToast(onLoadedMsg);
    };
    img.src = src;
  }

  function loadImageFromFile(file, msg) {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => loadImageFromBlobOrUrl(String(reader.result), msg);
    reader.readAsDataURL(file);
  }

  /* ==================== UI BUILDERS ==================== */

  function bgCssPreview(bg) {
    if (bg.type === 'transparent') return '';
    if (bg.type === 'solid') return state.style.solidColor;
    if (bg.type === 'mesh') {
      const c1 = bg.blobs?.[0]?.color || '#6366f1';
      const c2 = bg.blobs?.[1]?.color || '#ec4899';
      const c3 = bg.blobs?.[2]?.color || '#06b6d4';
      return `radial-gradient(circle at 20% 20%, ${c1}, transparent 65%), radial-gradient(circle at 80% 30%, ${c2}, transparent 65%), radial-gradient(circle at 50% 85%, ${c3}, ${bg.base || '#0f172a'})`;
    }
    return `linear-gradient(${bg.angle || 135}deg, ${(bg.stops || []).join(', ')})`;
  }

  function renderBackgroundGrid() {
    el.bgGrid.replaceChildren();
    const pro = isPro();
    for (const bg of CFG.BACKGROUNDS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `bg-tile${bg.id === state.style.background ? ' is-active' : ''}${bg.type === 'transparent' ? ' bg-tile--transparent' : ''}`;
      btn.title = bg.name[state.lang] || bg.name.en;
      if (bg.type !== 'transparent') {
        btn.style.background = bgCssPreview(bg);
      }
      if (bg.isPro && !pro) {
        const lock = document.createElement('span');
        lock.className = 'bg-tile__lock';
        lock.textContent = 'PRO';
        btn.appendChild(lock);
      }
      btn.addEventListener('click', () => {
        if (bg.isPro && !isPro()) {
          el.proDialog.showModal();
          return;
        }
        state.style.background = bg.id;
        el.solidColorRow.classList.toggle('hidden', bg.type !== 'solid');
        renderBackgroundGrid();
        renderCanvas();
      });
      el.bgGrid.appendChild(btn);
    }
    el.solidColorRow.classList.toggle('hidden', state.style.background !== 'solid-custom');
  }

  function renderSelects() {
    const pro = isPro();

    el.aspectSelect.replaceChildren();
    for (const a of CFG.ASPECT_RATIOS) {
      const opt = document.createElement('option');
      opt.value = a.id;
      opt.textContent = `${a.label[state.lang] || a.label.en}${a.isPro && !pro ? ' 🔒 PRO' : ''}`;
      el.aspectSelect.appendChild(opt);
    }
    el.aspectSelect.value = state.style.aspect;

    el.frameSelect.replaceChildren();
    for (const f of CFG.FRAMES) {
      const opt = document.createElement('option');
      opt.value = f.id;
      opt.textContent = `${f.label[state.lang] || f.label.en}${f.isPro && !pro ? ' 🔒 PRO' : ''}`;
      el.frameSelect.appendChild(opt);
    }
    el.frameSelect.value = state.style.frame;
    el.urlBarRow.classList.toggle('hidden', !state.style.frame.startsWith('browser-'));
    syncFrameDependentControls();
  }

  function syncFrameDependentControls() {
    const raw = state.style.frame === 'none';
    el.aspectSelect.disabled = raw;
    el.paddingSlider.disabled = raw;
    el.radiusSlider.disabled = raw;
    el.shadowSlider.disabled = raw;
    el.tiltSlider.disabled = raw;
  }

  function renderColorSwatches() {
    el.colorSwatches.replaceChildren();
    for (const col of CFG.ANNOTATION_COLORS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `swatch-btn${col === state.accentColor ? ' is-active' : ''}`;
      btn.style.background = col;
      btn.setAttribute('aria-label', col);
      btn.addEventListener('click', () => {
        state.accentColor = col;
        renderColorSwatches();
        if (state.tool === 'select' && state.selectedIndex >= 0 && state.annotations[state.selectedIndex]) {
          state.annotations[state.selectedIndex].color = col;
          renderCanvas();
        }
      });
      el.colorSwatches.appendChild(btn);
    }
  }

  function renderSavedPresets() {
    el.savedPresetsList.replaceChildren();
    for (const p of state.savedPresets) {
      const row = document.createElement('div');
      row.className = 'mini-item';

      const nameBtn = document.createElement('button');
      nameBtn.type = 'button';
      nameBtn.className = 'btn btn--ghost btn--xs';
      nameBtn.textContent = p.name;
      nameBtn.addEventListener('click', () => {
        if (!isPro()) {
          el.proDialog.showModal();
          return;
        }
        state.style = { ...state.style, ...p.style };
        syncInspectorInputs();
        renderBackgroundGrid();
        renderSelects();
        renderCanvas();
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn--ghost btn--xs';
      delBtn.textContent = '✕';
      delBtn.addEventListener('click', () => {
        state.savedPresets = state.savedPresets.filter((x) => x.id !== p.id);
        try { localStorage.setItem(PRESETS_KEY, JSON.stringify(state.savedPresets)); } catch { /* ignore */ }
        renderSavedPresets();
      });

      row.append(nameBtn, delBtn);
      el.savedPresetsList.appendChild(row);
    }
  }

  function syncInspectorInputs() {
    el.paddingSlider.value = String(state.style.padding);
    el.paddingValue.textContent = `${state.style.padding}px`;
    el.radiusSlider.value = String(state.style.radius);
    el.radiusValue.textContent = `${state.style.radius}px`;
    el.shadowSlider.value = String(state.style.shadow);
    el.shadowValue.textContent = String(state.style.shadow);
    el.tiltSlider.value = String(state.style.tilt);
    el.tiltValue.textContent = String(state.style.tilt);
    el.solidColorInput.value = state.style.solidColor;
    el.urlBarInput.value = state.style.urlText;
    el.watermarkInput.value = state.style.watermarkText;
  }

  function renderPlanUi() {
    const pro = isPro();
    el.planBadgeBtn.textContent = pro ? t('proBadge') : t('freeBadge');
    el.planBadgeBtn.className = `badge ${pro ? 'badge--pro' : 'badge--free'}`;

    el.licensePill.textContent = pro ? t('proBadge') : t('freeBadge');
    el.licensePill.className = `badge ${pro ? 'badge--pro' : 'badge--free'}`;
    el.licenseDesc.textContent = pro ? t('licenseDescPro') : t('licenseDescFree');
    el.licenseForm.classList.toggle('hidden', pro);
    el.licenseActiveBox.classList.toggle('hidden', !pro);
    if (pro) el.maskedKeyLabel.textContent = LIC.maskKey(state.license.licenseKey);

    for (const tag of document.querySelectorAll('.pro-tag')) {
      tag.classList.toggle('hidden', pro);
    }
    el.lblToolBlur.textContent = pro ? t('toolBlurPro') : t('toolBlur');
    updateExportQuotaUi();
    updateToolQuotaUi();
    syncStrokeControlUi();
  }

  function applyLocalization() {
    el.subtitleText.textContent = t('subtitle');
    el.captureBtnText.textContent = t('captureScreen');
    el.pasteBtnText.textContent = t('pasteBtn');
    el.uploadBtnText.textContent = t('uploadBtn');
    el.sampleBtnText.textContent = t('sampleBtn');
    el.settingsBtn.title = t('settings');

    el.toolsHeading.textContent = t('toolsHeading');
    el.lblToolSelect.textContent = t('toolSelect');
    el.lblToolEraser.textContent = t('toolEraser');
    el.lblToolBlur.textContent = t('toolBlur');
    el.lblToolPixel.textContent = t('toolPixel');
    el.lblToolArrow.textContent = t('toolArrow');
    el.lblToolRect.textContent = t('toolRect');
    el.lblToolStep.textContent = t('toolStep');
    el.lblToolSpotlight.textContent = t('toolSpotlight');
    el.lblToolText.textContent = t('toolText');

    el.colorLabel.textContent = t('colorLabel');
    el.strokeLabel.textContent = t('strokeLabel');
    el.undoBtnText.textContent = t('undoBtn');
    el.redoBtnText.textContent = t('redoBtn');
    el.clearAnnBtnText.textContent = t('clearAnnBtn');

    el.emptyTitle.textContent = t('emptyTitle');
    el.emptySub.textContent = t('emptySub');
    el.scaleLabel.textContent = t('scaleLabel');
    el.formatLabel.textContent = t('formatLabel');
    el.copyBtnText.textContent = t('copyClipboardBtn');
    el.downloadBtnText.textContent = t('downloadBtn');

    el.styleHeading.textContent = t('styleHeading');
    el.aspectLabel.textContent = t('aspectLabel');
    el.bgLabel.textContent = t('bgLabel');
    el.solidColorLabel.textContent = t('solidColorLabel');
    el.frameLabel.textContent = t('frameLabel');
    el.urlBarLabel.textContent = t('urlBarLabel');
    el.paddingLabel.textContent = t('paddingLabel');
    el.radiusLabel.textContent = t('radiusLabel');
    el.shadowLabel.textContent = t('shadowLabel');
    el.tiltLabel.textContent = t('tiltLabel');
    el.watermarkLabel.textContent = t('watermarkLabel');
    el.watermarkInput.placeholder = t('watermarkPlaceholder');
    el.savePresetBtnText.textContent = t('savePresetBtn');

    el.settingsTitle.textContent = t('settingsTitle');
    el.langLabel.textContent = t('langLabel');
    el.themeLabel.textContent = t('themeLabel');
    el.optThemeSystem.textContent = t('themeSystem');
    el.optThemeDark.textContent = t('themeDark');
    el.optThemeLight.textContent = t('themeLight');
    el.languageSelect.value = state.lang;
    el.themeSelect.value = state.theme;

    el.licenseHeading.textContent = t('licenseHeading');
    el.licenseInput.placeholder = t('licensePlaceholder');
    el.activateBtn.textContent = t('activateBtn');
    el.deactivateBtn.textContent = t('deactivateBtn');
    el.buyFromSettingsBtn.textContent = t('proBadge');

    el.proModalTitle.textContent = t('proModalTitle');
    el.proModalSub.textContent = t('proModalSub');
    el.proPerk1.textContent = t('proPerk1');
    el.proPerk2.textContent = t('proPerk2');
    el.proPerk3.textContent = t('proPerk3');
    el.proPerk4.textContent = t('proPerk4');
    el.proCheckoutBtn.textContent = t('getProBtn');
    el.alreadyHaveKeyText.textContent = t('alreadyHaveKey');
    el.proLicenseInput.placeholder = t('licensePlaceholder');
    el.proActivateBtn.textContent = t('activateBtn');

    renderPlanUi();
    renderBackgroundGrid();
    renderSelects();
    renderSavedPresets();
  }

  /* ==================== CANVAS POINTER ANNOTATIONS ==================== */

  function clientPointToImageRel(clientX, clientY) {
    if (!state.lastLayout) return null;
    const rect = el.studioCanvas.getBoundingClientRect();
    const scaleX = el.studioCanvas.width / Math.max(1, rect.width);
    const scaleY = el.studioCanvas.height / Math.max(1, rect.height);
    const cx = (clientX - rect.left) * scaleX;
    const cy = (clientY - rect.top) * scaleY;

    const { imgX, imgY, imgW, imgH } = state.lastLayout;
    const rx = (cx - imgX) / Math.max(1, imgW);
    const ry = (cy - imgY) / Math.max(1, imgH);
    return {
      x: Math.max(0, Math.min(1, rx)),
      y: Math.max(0, Math.min(1, ry))
    };
  }

  function nextStepNumber() {
    return state.annotations.filter((a) => a.type === 'step').length + 1;
  }

  function distToSegment(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(px - x1, py - y1);
    const tProj = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
    return Math.hypot(px - (x1 + tProj * dx), py - (y1 + tProj * dy));
  }

  function hitTestHandle(pt, item) {
    if (!item || !state.lastLayout) return null;
    const tolX = 14 / Math.max(1, state.lastLayout.imgW);
    const tolY = 14 / Math.max(1, state.lastLayout.imgH);
    const near = (hx, hy) => Math.abs(pt.x - hx) <= tolX && Math.abs(pt.y - hy) <= tolY;

    if (item.type === 'arrow') {
      if (near(item.x1, item.y1)) return 'start';
      if (near(item.x2, item.y2)) return 'end';
      return null;
    }
    if (item.type === 'blur' || item.type === 'pixel' || item.type === 'rect' || item.type === 'spotlight') {
      const minX = Math.min(item.x1, item.x2);
      const maxX = Math.max(item.x1, item.x2);
      const minY = Math.min(item.y1, item.y2);
      const maxY = Math.max(item.y1, item.y2);
      if (near(minX, minY)) return 'nw';
      if (near(maxX, minY)) return 'ne';
      if (near(minX, maxY)) return 'sw';
      if (near(maxX, maxY)) return 'se';
    }
    return null;
  }

  function hitTestAnnotation(pt) {
    for (let i = state.annotations.length - 1; i >= 0; i -= 1) {
      const a = state.annotations[i];
      if (a.type === 'step') {
        if (Math.hypot(pt.x - a.x1, pt.y - a.y1) <= 0.045) return i;
      } else if (a.type === 'text') {
        if (pt.x >= a.x1 - 0.02 && pt.x <= a.x1 + 0.22 && Math.abs(pt.y - a.y1) <= 0.045) return i;
      } else if (a.type === 'arrow') {
        if (distToSegment(pt.x, pt.y, a.x1, a.y1, a.x2, a.y2) <= 0.028) return i;
      } else {
        const minX = Math.min(a.x1, a.x2) - 0.012;
        const maxX = Math.max(a.x1, a.x2) + 0.012;
        const minY = Math.min(a.y1, a.y2) - 0.012;
        const maxY = Math.max(a.y1, a.y2) + 0.012;
        if (pt.x >= minX && pt.x <= maxX && pt.y >= minY && pt.y <= maxY) return i;
      }
    }
    return -1;
  }

  function normalizeBox(item) {
    if (!item || item.type === 'arrow' || item.type === 'step' || item.type === 'text') return;
    const minX = Math.min(item.x1, item.x2);
    const maxX = Math.max(item.x1, item.x2);
    const minY = Math.min(item.y1, item.y2);
    const maxY = Math.max(item.y1, item.y2);
    item.x1 = minX;
    item.x2 = maxX;
    item.y1 = minY;
    item.y2 = maxY;
  }

  function bindCanvasInteractions() {
    el.studioCanvas.addEventListener('pointerdown', (ev) => {
      if (!state.sourceImage) return;
      const pt = clientPointToImageRel(ev.clientX, ev.clientY);
      if (!pt) return;

      // Eraser tool: click any drawn object to remove it cleanly
      if (state.tool === 'eraser') {
        const hitIdx = hitTestAnnotation(pt);
        if (hitIdx >= 0) {
          const [removed] = state.annotations.splice(hitIdx, 1);
          if (removed) state.redoStack.push(removed);
          state.selectedIndex = -1;
          renderCanvas();
        }
        return;
      }

      // Select / Move / Resize tool
      if (state.tool === 'select') {
        if (state.selectedIndex >= 0 && state.annotations[state.selectedIndex]) {
          const handle = hitTestHandle(pt, state.annotations[state.selectedIndex]);
          if (handle) {
            normalizeBox(state.annotations[state.selectedIndex]);
            state.draggingIndex = state.selectedIndex;
            state.dragMode = handle;
            state.dragLastPt = pt;
            el.studioCanvas.setPointerCapture(ev.pointerId);
            renderCanvas();
            return;
          }
        }

        const hitIdx = hitTestAnnotation(pt);
        state.selectedIndex = hitIdx;
        if (hitIdx >= 0) {
          normalizeBox(state.annotations[hitIdx]);
          const handle = hitTestHandle(pt, state.annotations[hitIdx]);
          state.draggingIndex = hitIdx;
          state.dragMode = handle || 'move';
          state.dragLastPt = pt;
          el.studioCanvas.setPointerCapture(ev.pointerId);
        }
        renderCanvas();
        return;
      }

      state.selectedIndex = -1;

      if (state.tool === 'step') {
        state.annotations.push({
          type: 'step',
          x1: pt.x,
          y1: pt.y,
          stepNum: nextStepNumber(),
          color: state.accentColor,
          strokeWidth: state.strokeWidth
        });
        state.redoStack = [];
        renderCanvas();
        return;
      }

      if (state.tool === 'text') {
        const text = window.prompt(t('textPrompt'), 'Key highlight');
        if (text && text.trim()) {
          state.annotations.push({
            type: 'text',
            x1: pt.x,
            y1: pt.y,
            text: text.trim(),
            color: state.accentColor,
            strokeWidth: state.strokeWidth
          });
          state.redoStack = [];
          renderCanvas();
        }
        return;
      }

      if (!isPro() && state.tool === 'blur' && countAnnotations('blur') >= FREE_BLUR_LIMIT) {
        showToast(t('toastBlurLimit'));
        el.proDialog.showModal();
        return;
      }
      if (!isPro() && state.tool === 'arrow' && countAnnotations('arrow') >= FREE_ARROW_LIMIT) {
        showToast(t('toastArrowLimit'));
        el.proDialog.showModal();
        return;
      }
      if (!isPro() && state.tool === 'rect' && countAnnotations('rect') >= FREE_RECT_LIMIT) {
        showToast(t('toastRectLimit'));
        el.proDialog.showModal();
        return;
      }

      state.isDrawing = true;
      el.studioCanvas.setPointerCapture(ev.pointerId);
      state.draftAnnotation = {
        type: state.tool,
        x1: pt.x,
        y1: pt.y,
        x2: pt.x,
        y2: pt.y,
        color: state.accentColor,
        strokeWidth: state.strokeWidth,
        strength: state.tool === 'blur'
          ? (isPro() ? PRO_BLUR_STRENGTH : FREE_BLUR_STRENGTH)
          : PRO_PIXEL_STRENGTH
      };
      renderCanvas();
    });

    el.studioCanvas.addEventListener('pointermove', (ev) => {
      const pt = clientPointToImageRel(ev.clientX, ev.clientY);
      if (!pt) return;

      // Live move or corner/endpoint resize
      if (state.draggingIndex >= 0 && state.dragLastPt) {
        const item = state.annotations[state.draggingIndex];
        if (item) {
          if (state.dragMode === 'move') {
            let dx = pt.x - state.dragLastPt.x;
            let dy = pt.y - state.dragLastPt.y;
            if (typeof item.x2 === 'number' && typeof item.y2 === 'number') {
              const minX = Math.min(item.x1, item.x2);
              const maxX = Math.max(item.x1, item.x2);
              const minY = Math.min(item.y1, item.y2);
              const maxY = Math.max(item.y1, item.y2);
              dx = Math.max(-minX, Math.min(1 - maxX, dx));
              dy = Math.max(-minY, Math.min(1 - maxY, dy));
              item.x1 += dx;
              item.x2 += dx;
              item.y1 += dy;
              item.y2 += dy;
            } else {
              item.x1 = Math.max(0, Math.min(1, item.x1 + dx));
              item.y1 = Math.max(0, Math.min(1, item.y1 + dy));
            }
          } else if (state.dragMode === 'start') {
            item.x1 = pt.x;
            item.y1 = pt.y;
          } else if (state.dragMode === 'end') {
            item.x2 = pt.x;
            item.y2 = pt.y;
          } else if (state.dragMode === 'nw') {
            item.x1 = pt.x;
            item.y1 = pt.y;
          } else if (state.dragMode === 'ne') {
            item.x2 = pt.x;
            item.y1 = pt.y;
          } else if (state.dragMode === 'sw') {
            item.x1 = pt.x;
            item.y2 = pt.y;
          } else if (state.dragMode === 'se') {
            item.x2 = pt.x;
            item.y2 = pt.y;
          }
        }
        state.dragLastPt = pt;
        renderCanvas();
        return;
      }

      // Live cursor feedback in Select mode
      if (state.tool === 'select' && !state.isDrawing) {
        let cur = 'default';
        if (state.selectedIndex >= 0 && state.annotations[state.selectedIndex]) {
          const h = hitTestHandle(pt, state.annotations[state.selectedIndex]);
          if (h === 'nw' || h === 'se') cur = 'nwse-resize';
          else if (h === 'ne' || h === 'sw') cur = 'nesw-resize';
          else if (h === 'start' || h === 'end') cur = 'grab';
          else if (hitTestAnnotation(pt) >= 0) cur = 'move';
        } else if (hitTestAnnotation(pt) >= 0) {
          cur = 'move';
        }
        el.studioCanvas.style.cursor = cur;
        return;
      }

      if (!state.isDrawing || !state.draftAnnotation) return;
      state.draftAnnotation.x2 = pt.x;
      state.draftAnnotation.y2 = pt.y;
      renderCanvas();
    });

    const finishDraw = () => {
      if (state.draggingIndex >= 0) {
        normalizeBox(state.annotations[state.draggingIndex]);
        state.draggingIndex = -1;
        state.dragMode = null;
        state.dragLastPt = null;
        renderCanvas();
        return;
      }
      if (!state.isDrawing || !state.draftAnnotation) return;
      const d = state.draftAnnotation;
      const dist = Math.hypot(d.x2 - d.x1, d.y2 - d.y1);
      if (dist > 0.008) {
        if (!isPro() && d.type === 'blur' && countAnnotations('blur') >= FREE_BLUR_LIMIT) {
          showToast(t('toastBlurLimit'));
          el.proDialog.showModal();
        } else if (!isPro() && d.type === 'arrow' && countAnnotations('arrow') >= FREE_ARROW_LIMIT) {
          showToast(t('toastArrowLimit'));
          el.proDialog.showModal();
        } else if (!isPro() && d.type === 'rect' && countAnnotations('rect') >= FREE_RECT_LIMIT) {
          showToast(t('toastRectLimit'));
          el.proDialog.showModal();
        } else {
          normalizeBox(d);
          state.annotations.push(d);
          state.redoStack = [];
        }
      }
      state.draftAnnotation = null;
      state.isDrawing = false;
      renderCanvas();
    };

    el.studioCanvas.addEventListener('pointerup', finishDraw);
    el.studioCanvas.addEventListener('pointercancel', finishDraw);

    // Double-click a Text Label in Select mode to edit its wording in place
    el.studioCanvas.addEventListener('dblclick', (ev) => {
      if (state.tool !== 'select' || !state.sourceImage) return;
      const pt = clientPointToImageRel(ev.clientX, ev.clientY);
      if (!pt) return;
      const hitIdx = hitTestAnnotation(pt);
      if (hitIdx >= 0 && state.annotations[hitIdx]?.type === 'text') {
        const current = state.annotations[hitIdx].text || '';
        const updated = window.prompt(t('textPrompt'), current);
        if (updated !== null && updated.trim()) {
          state.annotations[hitIdx].text = updated.trim();
          renderCanvas();
        }
      }
    });
  }

  /* ==================== CAPTURE & EXPORT ==================== */

  async function captureScreenFrame() {
    if (!navigator.mediaDevices?.getDisplayMedia) {
      showToast(t('toastCaptureDenied'));
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { cursor: 'never' },
        audio: false
      });
      const video = document.createElement('video');
      video.srcObject = stream;
      await video.play();
      // Give browser 1 frame to decode crisp pixels
      await new Promise((r) => setTimeout(r, 140));

      const cap = document.createElement('canvas');
      cap.width = video.videoWidth || 1280;
      cap.height = video.videoHeight || 720;
      cap.getContext('2d').drawImage(video, 0, 0, cap.width, cap.height);

      for (const track of stream.getTracks()) track.stop();
      setSourceImage(cap);
      showToast(t('toastCaptured'));
    } catch {
      showToast(t('toastCaptureDenied'));
    }
  }

  function renderExportCanvas() {
    const outCanvas = document.createElement('canvas');
    const exportStyle = {
      ...state.style,
      forceOpaqueBg: state.exportFormat === 'image/jpeg'
    };
    ENGINE.renderComposition(
      outCanvas,
      state.sourceImage,
      exportStyle,
      state.annotations,
      null,
      state.exportScale,
      -1
    );
    return outCanvas;
  }

  function downloadRenderedImage(skipQuota = false) {
    if (!state.sourceImage) return;
    if (!skipQuota && !consumeFreeExportSlot()) return;
    const outCanvas = renderExportCanvas();
    const mime = state.exportFormat;
    const ext = mime === 'image/webp' ? 'webp' : (mime === 'image/jpeg' ? 'jpg' : 'png');
    outCanvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `frameshot-${state.exportScale}x.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1200);
      showToast(t('toastDownloaded'));
    }, mime, 0.94);
  }

  async function copyRenderedToClipboard() {
    if (!state.sourceImage) return;
    if (!consumeFreeExportSlot()) return;
    const outCanvas = renderExportCanvas();
    outCanvas.toBlob(async (blob) => {
      if (!blob) return;
      try {
        if (navigator.clipboard && window.ClipboardItem) {
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
          showToast(t('toastCopied'));
          return;
        }
      } catch {
        // fallback below
      }
      downloadRenderedImage(true);
      showToast(t('toastCopyFallback'));
    }, 'image/png');
  }

  /* ==================== DIALOG LIGHT-DISMISS FALLBACK ==================== */

  function setupDialog(dialog) {
    for (const btn of dialog.querySelectorAll('[data-close-dialog]')) {
      btn.addEventListener('click', () => dialog.close());
    }
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      dialog.addEventListener('click', (ev) => {
        if (ev.target !== dialog) return;
        const rect = dialog.getBoundingClientRect();
        const inside = (
          rect.top <= ev.clientY &&
          ev.clientY <= rect.top + rect.height &&
          rect.left <= ev.clientX &&
          ev.clientX <= rect.left + rect.width
        );
        if (!inside) dialog.close();
      });
    }
  }

  /* ==================== EVENTS ==================== */

  function bindEvents() {
    el.planBadgeBtn.addEventListener('click', () => {
      if (isPro()) el.settingsDialog.showModal();
      else el.proDialog.showModal();
    });
    el.settingsBtn.addEventListener('click', () => el.settingsDialog.showModal());

    el.captureBtn.addEventListener('click', captureScreenFrame);

    el.pasteBtn.addEventListener('click', async () => {
      try {
        const items = await navigator.clipboard.read();
        for (const item of items) {
          const imgType = item.types.find((tp) => tp.startsWith('image/'));
          if (imgType) {
            const blob = await item.getType(imgType);
            loadImageFromFile(new File([blob], 'paste.png', { type: imgType }), t('toastPasted'));
            return;
          }
        }
      } catch {
        showToast(t('emptyTitle'));
      }
    });

    el.uploadBtn.addEventListener('click', () => el.fileInput.click());
    el.fileInput.addEventListener('change', () => {
      if (el.fileInput.files?.[0]) {
        loadImageFromFile(el.fileInput.files[0], t('toastPasted'));
        el.fileInput.value = '';
      }
    });

    el.sampleBtn.addEventListener('click', () => {
      setSourceImage(ENGINE.createBuiltInSampleImage());
    });

    // Global Ctrl+V Paste
    window.addEventListener('paste', (ev) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const items = ev.clipboardData?.items || [];
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          ev.preventDefault();
          loadImageFromFile(item.getAsFile(), t('toastPasted'));
          return;
        }
      }
    });

    // Drag & Drop
    el.dropZone.addEventListener('dragover', (ev) => {
      ev.preventDefault();
      el.dropZone.classList.add('is-dragover');
    });
    el.dropZone.addEventListener('dragleave', () => el.dropZone.classList.remove('is-dragover'));
    el.dropZone.addEventListener('drop', (ev) => {
      ev.preventDefault();
      el.dropZone.classList.remove('is-dragover');
      const file = ev.dataTransfer?.files?.[0];
      if (file) loadImageFromFile(file, t('toastPasted'));
    });

    // Left Tool Buttons
    for (const btn of el.toolList.querySelectorAll('[data-tool]')) {
      btn.addEventListener('click', () => {
        const chosen = btn.dataset.tool;
        if (PRO_TOOLS.has(chosen) && !isPro()) {
          el.proDialog.showModal();
          return;
        }
        state.tool = chosen;
        if (chosen !== 'select') state.selectedIndex = -1;
        for (const b of el.toolList.querySelectorAll('[data-tool]')) {
          b.classList.toggle('is-active', b.dataset.tool === chosen);
        }
        renderCanvas();
      });
    }

    el.strokeSlider.addEventListener('input', () => {
      state.strokeWidth = Number(el.strokeSlider.value);
      el.strokeValue.textContent = String(state.strokeWidth);
      if (state.tool === 'select' && state.selectedIndex >= 0 && state.annotations[state.selectedIndex]) {
        const sel = state.annotations[state.selectedIndex];
        if (sel.type !== 'blur' && sel.type !== 'pixel') {
          sel.strokeWidth = state.strokeWidth;
          renderCanvas();
        }
      }
    });

    el.undoBtn.addEventListener('click', () => {
      if (state.annotations.length === 0) return;
      state.redoStack.push(state.annotations.pop());
      state.selectedIndex = -1;
      renderCanvas();
    });
    el.redoBtn.addEventListener('click', () => {
      if (state.redoStack.length === 0) return;
      const next = state.redoStack[state.redoStack.length - 1];
      if (!isPro() && next?.type === 'blur' && countAnnotations('blur') >= FREE_BLUR_LIMIT) {
        showToast(t('toastBlurLimit'));
        el.proDialog.showModal();
        return;
      }
      if (!isPro() && next?.type === 'arrow' && countAnnotations('arrow') >= FREE_ARROW_LIMIT) {
        showToast(t('toastArrowLimit'));
        el.proDialog.showModal();
        return;
      }
      if (!isPro() && next?.type === 'rect' && countAnnotations('rect') >= FREE_RECT_LIMIT) {
        showToast(t('toastRectLimit'));
        el.proDialog.showModal();
        return;
      }
      state.annotations.push(state.redoStack.pop());
      state.selectedIndex = -1;
      renderCanvas();
    });
    el.clearAnnBtn.addEventListener('click', () => {
      state.annotations = [];
      state.redoStack = [];
      state.selectedIndex = -1;
      renderCanvas();
    });

    // Keyboard Undo/Redo + Ctrl+C Copy + Delete/Esc selected annotation
    window.addEventListener('keydown', (ev) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (ev.key === 'Escape' && state.selectedIndex >= 0) {
        state.selectedIndex = -1;
        renderCanvas();
        return;
      }
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'z') {
        ev.preventDefault();
        if (ev.shiftKey) el.redoBtn.click();
        else el.undoBtn.click();
        return;
      }
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'c') {
        const selText = window.getSelection?.()?.toString?.() || '';
        if (!selText && !el.settingsDialog.open && !el.proDialog.open) {
          ev.preventDefault();
          copyRenderedToClipboard();
        }
        return;
      }
      if ((ev.key === 'Delete' || ev.key === 'Backspace') && state.tool === 'select' && state.selectedIndex >= 0) {
        ev.preventDefault();
        if (!isPro()) {
          el.proDialog.showModal();
          return;
        }
        const [removed] = state.annotations.splice(state.selectedIndex, 1);
        if (removed) state.redoStack.push(removed);
        state.selectedIndex = -1;
        renderCanvas();
      }
    });

    // Export Controls
    for (const btn of el.scaleGroup.querySelectorAll('[data-scale]')) {
      btn.addEventListener('click', () => {
        const sc = Number(btn.dataset.scale);
        if (sc > 1 && !isPro()) {
          el.proDialog.showModal();
          return;
        }
        state.exportScale = sc;
        for (const b of el.scaleGroup.querySelectorAll('[data-scale]')) {
          b.classList.toggle('is-active', Number(b.dataset.scale) === sc);
        }
        renderCanvas();
      });
    }

    for (const btn of el.formatGroup.querySelectorAll('[data-format]')) {
      btn.addEventListener('click', () => {
        const fmt = btn.dataset.format;
        if (fmt !== 'image/png' && !isPro()) {
          el.proDialog.showModal();
          return;
        }
        state.exportFormat = fmt;
        for (const b of el.formatGroup.querySelectorAll('[data-format]')) {
          b.classList.toggle('is-active', b.dataset.format === fmt);
        }
      });
    }

    el.copyBtn.addEventListener('click', () => copyRenderedToClipboard());
    el.downloadBtn.addEventListener('click', () => downloadRenderedImage(false));

    // Right Inspector Controls
    el.aspectSelect.addEventListener('change', () => {
      const def = CFG.ASPECT_RATIOS.find((a) => a.id === el.aspectSelect.value);
      if (def?.isPro && !isPro()) {
        el.aspectSelect.value = state.style.aspect;
        el.proDialog.showModal();
        return;
      }
      state.style.aspect = el.aspectSelect.value;
      renderCanvas();
    });

    el.solidColorInput.addEventListener('input', () => {
      state.style.solidColor = el.solidColorInput.value;
      renderBackgroundGrid();
      renderCanvas();
    });

    el.frameSelect.addEventListener('change', () => {
      const def = CFG.FRAMES.find((f) => f.id === el.frameSelect.value);
      if (def?.isPro && !isPro()) {
        el.frameSelect.value = state.style.frame;
        el.proDialog.showModal();
        return;
      }
      state.style.frame = el.frameSelect.value;
      el.urlBarRow.classList.toggle('hidden', !state.style.frame.startsWith('browser-'));
      syncFrameDependentControls();
      renderCanvas();
    });

    el.urlBarInput.addEventListener('input', () => {
      state.style.urlText = el.urlBarInput.value;
      renderCanvas();
    });

    el.paddingSlider.addEventListener('input', () => {
      state.style.padding = Number(el.paddingSlider.value);
      el.paddingValue.textContent = `${state.style.padding}px`;
      renderCanvas();
    });
    el.radiusSlider.addEventListener('input', () => {
      state.style.radius = Number(el.radiusSlider.value);
      el.radiusValue.textContent = `${state.style.radius}px`;
      renderCanvas();
    });
    el.shadowSlider.addEventListener('input', () => {
      state.style.shadow = Number(el.shadowSlider.value);
      el.shadowValue.textContent = String(state.style.shadow);
      renderCanvas();
    });
    el.tiltSlider.addEventListener('input', () => {
      if (!isPro()) {
        el.tiltSlider.value = '0';
        el.tiltValue.textContent = '0';
        el.proDialog.showModal();
        return;
      }
      state.style.tilt = Number(el.tiltSlider.value);
      el.tiltValue.textContent = String(state.style.tilt);
      renderCanvas();
    });
    el.watermarkInput.addEventListener('input', () => {
      if (!isPro() && el.watermarkInput.value.trim().length > 0) {
        el.watermarkInput.value = '';
        el.proDialog.showModal();
        return;
      }
      state.style.watermarkText = el.watermarkInput.value;
      renderCanvas();
    });

    el.savePresetBtn.addEventListener('click', () => {
      if (!isPro()) {
        el.proDialog.showModal();
        return;
      }
      const preset = {
        id: String(Date.now()),
        name: `${state.style.frame} · ${state.style.aspect}`,
        style: { ...state.style }
      };
      state.savedPresets = [preset, ...state.savedPresets].slice(0, 8);
      try { localStorage.setItem(PRESETS_KEY, JSON.stringify(state.savedPresets)); } catch { /* ignore */ }
      renderSavedPresets();
      showToast(t('toastPresetSaved'));
    });

    // Settings & License Activation
    el.languageSelect.addEventListener('change', () => {
      state.lang = el.languageSelect.value;
      savePrefs();
      applyLocalization();
    });
    el.themeSelect.addEventListener('change', () => {
      applyTheme(el.themeSelect.value);
      savePrefs();
    });

    const handleActivate = async (inputEl, btnEl, closePro) => {
      const key = inputEl.value.trim();
      if (!key) return;
      btnEl.disabled = true;
      btnEl.textContent = t('verifyingBtn');
      try {
        const res = await LIC.verifyLicenseKey(key);
        if (res.ok) {
          state.license = res.license;
          inputEl.value = '';
          applyLocalization();
          if (closePro && el.proDialog.open) el.proDialog.close();
          showToast(t('toastLicenseOk'));
        } else if (res.errorCode === 'NOT_CONFIGURED') {
          showToast(t('toastLicenseNotCfg'));
        } else {
          showToast(t('toastLicenseErr'));
        }
      } finally {
        btnEl.disabled = false;
        btnEl.textContent = t('activateBtn');
      }
    };

    el.activateBtn.addEventListener('click', () => handleActivate(el.licenseInput, el.activateBtn, false));
    el.proActivateBtn.addEventListener('click', () => handleActivate(el.proLicenseInput, el.proActivateBtn, true));

    el.deactivateBtn.addEventListener('click', () => {
      state.license = LIC.clearStoredLicense();
      state.exportScale = 1;
      state.exportFormat = 'image/png';
      state.style.tilt = 0;
      state.style.watermarkText = '';
      const activeBg = CFG.BACKGROUNDS.find((b) => b.id === state.style.background);
      if (activeBg?.isPro) state.style.background = 'indigo-pulse';
      const activeAspect = CFG.ASPECT_RATIOS.find((a) => a.id === state.style.aspect);
      if (activeAspect?.isPro) state.style.aspect = 'auto';
      const activeFrame = CFG.FRAMES.find((f) => f.id === state.style.frame);
      if (activeFrame?.isPro) state.style.frame = 'macos-dark';
      if (PRO_TOOLS.has(state.tool)) state.tool = 'blur';
      for (const b of el.scaleGroup.querySelectorAll('[data-scale]')) {
        b.classList.toggle('is-active', Number(b.dataset.scale) === 1);
      }
      for (const b of el.formatGroup.querySelectorAll('[data-format]')) {
        b.classList.toggle('is-active', b.dataset.format === 'image/png');
      }
      syncInspectorInputs();
      applyLocalization();
      renderCanvas();
      showToast(t('toastLicenseDeactivated'));
    });

    const openCheckout = () => window.open(CFG.gumroad.checkoutUrl, '_blank', 'noopener');
    el.buyFromSettingsBtn.addEventListener('click', openCheckout);
    el.proCheckoutBtn.addEventListener('click', openCheckout);

    setupDialog(el.settingsDialog);
    setupDialog(el.proDialog);

    bindCanvasInteractions();
  }

  /* ==================== EXTENSION ONE-CLICK CAPTURE HOOK ==================== */

  async function maybeLoadExtensionCapture() {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('captured') === '1' && typeof chrome !== 'undefined' && chrome.storage?.local) {
        const res = await chrome.storage.local.get('frameshot_pending_capture');
        const dataUrl = res?.frameshot_pending_capture;
        if (dataUrl) {
          await chrome.storage.local.remove('frameshot_pending_capture');
          loadImageFromBlobOrUrl(dataUrl, t('toastCaptured'));
          return true;
        }
      }
    } catch {
      // web mode fallback
    }
    return false;
  }

  async function init() {
    cacheElements();
    loadPrefs();
    applyTheme(state.theme);
    renderColorSwatches();
    syncInspectorInputs();
    applyLocalization();
    bindEvents();

    // Sync active tool visual
    for (const b of el.toolList.querySelectorAll('[data-tool]')) {
      b.classList.toggle('is-active', b.dataset.tool === state.tool);
    }

    const loadedFromExt = await maybeLoadExtensionCapture();
    if (!loadedFromExt) {
      setSourceImage(ENGINE.createBuiltInSampleImage());
    }
  }

  init();
})(window);
