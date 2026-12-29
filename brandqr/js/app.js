/* BrandQR — Main Studio UI Controller (Pure DOM APIs & Event Listeners) */
'use strict';

(function initBrandQRApp() {
  const Config = window.BRANDQR_CONFIG;
  const I18n = window.BrandQRI18n;
  const Gumroad = window.BrandQRGumroad;
  const Engine = window.BrandQREngine;

  const FREE_MAX_EXPORTS = (Config && Config.limits && Config.limits.freeMaxExports) || 2;
  const FREE_EXPORTS_KEY = (Config && Config.storageKeys && Config.storageKeys.freeExports) || 'brandqr_free_exports_v1';
  const PRO_TEMPLATES = ['wifi', 'vcard', 'whatsapp', 'email'];

  const state = {
    activeTab: 'designer',
    activeTemplate: 'url',
    isPro: false,
    fgColor: '#0f172a',
    bgColor: '#ffffff',
    ecc: 'M',
    margin: 4,
    style: 'square',
    frameText: '',
    logoDataUrl: '',
    logoImage: null,
    logoScale: 20,
    lastQr: null,
    lastPayload: '',
    bulkRows: []
  };

  const els = {};

  function byId(id) {
    return document.getElementById(id);
  }

  function cacheElements() {
    const ids = [
      'tabBtnDesigner', 'tabBtnBulk', 'panelDesigner', 'panelBulk',
      'btnOpenSettings', 'btnOpenPro', 'proStatusPill',
      'btnLoadDemo',
      'fieldsUrl', 'fieldsWifi', 'fieldsVcard', 'fieldsWhatsapp', 'fieldsEmail', 'fieldsText',
      'inputUrl',
      'inputWifiSsid', 'inputWifiPass', 'inputWifiEnc', 'inputWifiHidden',
      'inputVcardFirst', 'inputVcardLast', 'inputVcardOrg', 'inputVcardTitle', 'inputVcardPhone', 'inputVcardEmail', 'inputVcardUrl',
      'inputWaPhone', 'inputWaText',
      'inputEmailTo', 'inputEmailSubj', 'inputEmailBody',
      'inputPlainText',
      'inputFgColor', 'inputFgHex', 'inputBgColor', 'inputBgHex', 'btnSwapColors', 'btnResetColors',
      'contrastBox', 'contrastRatioText', 'contrastBadge', 'contrastHint',
      'selectEcc', 'inputMargin', 'marginValueText',
      'selectStyle', 'inputFrameCta',
      'inputLogoFile', 'btnChooseLogo', 'btnRemoveLogo', 'logoScaleWrap', 'inputLogoScale', 'logoScaleValue', 'logoEccNotice',
      'previewCanvas', 'previewError', 'metaVersionVal', 'metaEccVal', 'metaBytesVal',
      'btnDownloadPng', 'btnCopyPng', 'btnDownloadSvg', 'btnDownloadPng2k',
      'bulkProBanner', 'btnUnlockBulk',
      'btnLoadSampleCsv', 'btnUploadCsv', 'inputCsvFile', 'btnClearCsv', 'inputCsvText',
      'bulkCountVal', 'btnPrintSheet', 'btnExportAllSvg', 'btnExportAllPng',
      'bulkGrid', 'bulkEmptyState',
      'settingsDialog', 'btnCloseSettings', 'btnDoneSettings',
      'selectTheme', 'selectLang', 'settingsLicenseText', 'btnOpenProFromSettings', 'btnDeactivatePro',
      'proDialog', 'btnClosePro', 'linkBuyGumroad', 'inputLicenseKey', 'btnActivateKey', 'licenseFeedback',
      'toastContainer'
    ];
    ids.forEach((id) => {
      els[id] = byId(id);
    });
    els.templateBtns = Array.from(document.querySelectorAll('.tpl-btn'));
    els.tplProChips = Array.from(document.querySelectorAll('.tpl-pro-chip'));
  }

  function getFreeExportsUsed() {
    try {
      const raw = localStorage.getItem(FREE_EXPORTS_KEY);
      const parsed = parseInt(raw, 10);
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    } catch (_err) {
      return 0;
    }
  }

  function getFreeExportsRemaining() {
    return Math.max(0, FREE_MAX_EXPORTS - getFreeExportsUsed());
  }

  function incrementFreeExportsUsed() {
    const next = getFreeExportsUsed() + 1;
    try {
      localStorage.setItem(FREE_EXPORTS_KEY, String(next));
    } catch (_err) {}
    return next;
  }

  function syncFreeQuotaUi() {
    if (!els.btnDownloadPng) return;
    if (state.isPro) {
      els.btnDownloadPng.textContent = I18n.t('btnDownloadPng');
    } else {
      const remaining = getFreeExportsRemaining();
      els.btnDownloadPng.textContent =
        I18n.t('btnDownloadPngFree') + ' (' + remaining + '/' + FREE_MAX_EXPORTS + ' ' + I18n.t('freeQuotaWord') + ')';
    }
  }

  // =========================================================================
  // TOASTS & DIALOG BACKDROP COORDINATE FALLBACK
  // =========================================================================
  function showToast(message, variant) {
    if (!els.toastContainer) return;
    const item = document.createElement('div');
    item.className = 'toast-item' + (variant ? ' is-' + variant : '');
    item.textContent = message;
    els.toastContainer.appendChild(item);
    window.setTimeout(() => {
      item.remove();
    }, 3400);
  }

  function wireDialogBackdropDismiss(dialogEl) {
    if (!dialogEl) return;
    dialogEl.addEventListener('click', (ev) => {
      if (ev.target !== dialogEl) return;
      const rect = dialogEl.getBoundingClientRect();
      const clickedOutside =
        ev.clientX < rect.left ||
        ev.clientX > rect.right ||
        ev.clientY < rect.top ||
        ev.clientY > rect.bottom;
      if (clickedOutside) {
        dialogEl.close();
      }
    });
  }

  function openProModal(reasonToast) {
    if (reasonToast) {
      showToast(reasonToast, 'warn');
    }
    if (els.licenseFeedback) {
      els.licenseFeedback.classList.add('is-hidden');
      els.licenseFeedback.textContent = '';
    }
    if (els.proDialog && typeof els.proDialog.showModal === 'function') {
      els.proDialog.showModal();
      if (els.inputLicenseKey) els.inputLicenseKey.focus();
    }
  }

  // =========================================================================
  // THEME & LANGUAGE
  // =========================================================================
  function applyTheme(pref) {
    const mode = ['system', 'dark', 'light'].includes(pref) ? pref : 'system';
    try {
      localStorage.setItem(Config.storageKeys.theme, mode);
    } catch (_err) {}
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const resolved = mode === 'system' ? (prefersDark ? 'dark' : 'light') : mode;
    document.documentElement.dataset.theme = resolved;
    document.documentElement.dataset.themePref = mode;
    if (els.selectTheme) els.selectTheme.value = mode;
  }

  function refreshProUi() {
    state.isPro = Gumroad.isProActive();
    els.btnOpenPro.classList.toggle('is-hidden', state.isPro);
    els.proStatusPill.classList.toggle('is-hidden', !state.isPro);
    els.bulkProBanner.classList.toggle('is-hidden', state.isPro);

    els.settingsLicenseText.textContent = I18n.t(state.isPro ? 'statusPro' : 'statusFree');
    els.btnOpenProFromSettings.classList.toggle('is-hidden', state.isPro);
    els.btnDeactivatePro.classList.toggle('is-hidden', !state.isPro);

    if (els.tplProChips) {
      els.tplProChips.forEach((chip) => {
        chip.classList.toggle('is-hidden', state.isPro);
      });
    }
    syncFreeQuotaUi();
  }

  // =========================================================================
  // TAB SWITCHING & TEMPLATE SELECTION
  // =========================================================================
  function switchTab(tabName) {
    state.activeTab = tabName === 'bulk' ? 'bulk' : 'designer';
    const isDesigner = state.activeTab === 'designer';

    els.tabBtnDesigner.classList.toggle('is-active', isDesigner);
    els.tabBtnDesigner.setAttribute('aria-selected', String(isDesigner));
    els.tabBtnBulk.classList.toggle('is-active', !isDesigner);
    els.tabBtnBulk.setAttribute('aria-selected', String(!isDesigner));

    els.panelDesigner.classList.toggle('is-hidden', !isDesigner);
    els.panelBulk.classList.toggle('is-hidden', isDesigner);
  }

  function switchTemplate(tpl) {
    if (!state.isPro && PRO_TEMPLATES.includes(tpl)) {
      openProModal(I18n.t('toastProTemplateRequired'));
      return;
    }
    state.activeTemplate = tpl;
    els.templateBtns.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.template === tpl);
    });
    const map = {
      url: els.fieldsUrl,
      wifi: els.fieldsWifi,
      vcard: els.fieldsVcard,
      whatsapp: els.fieldsWhatsapp,
      email: els.fieldsEmail,
      text: els.fieldsText
    };
    Object.keys(map).forEach((key) => {
      if (map[key]) map[key].classList.toggle('is-hidden', key !== tpl);
    });
    renderDesignerPreview();
  }

  function loadDemoForCurrentTemplate() {
    if (state.activeTemplate === 'url') {
      els.inputUrl.value = 'https://brandqr.studio/menu-2026';
    } else if (state.activeTemplate === 'wifi') {
      els.inputWifiSsid.value = 'Roastery_Guest_5G';
      els.inputWifiEnc.value = 'WPA';
      els.inputWifiPass.value = 'FreshCoffee2026!';
      els.inputWifiHidden.checked = false;
    } else if (state.activeTemplate === 'vcard') {
      els.inputVcardFirst.value = 'Alex';
      els.inputVcardLast.value = 'Morgan';
      els.inputVcardOrg.value = 'Northstar Design Co.';
      els.inputVcardTitle.value = 'Brand Director';
      els.inputVcardPhone.value = '+1 555 019 4820';
      els.inputVcardEmail.value = 'alex@northstar.design';
      els.inputVcardUrl.value = 'https://northstar.design';
    } else if (state.activeTemplate === 'whatsapp') {
      els.inputWaPhone.value = '+1 555 019 4820';
      els.inputWaText.value = 'Hi! I would like to reserve a table for two tonight.';
    } else if (state.activeTemplate === 'email') {
      els.inputEmailTo.value = 'hello@northstar.design';
      els.inputEmailSubj.value = 'Project Inquiry via BrandQR';
      els.inputEmailBody.value = 'Hello team, I scanned your studio QR card.';
    } else {
      els.inputPlainText.value = 'WELCOME15 — Enjoy 15% off your next order at Northstar Studio!';
    }
    showToast(I18n.t('toastDemoLoaded'), 'ok');
    renderDesignerPreview();
  }

  // =========================================================================
  // PAYLOAD ASSEMBLY, CONTRAST CHECKER & LIVE PREVIEW RENDER
  // =========================================================================
  function getActivePayload() {
    switch (state.activeTemplate) {
      case 'url':
        return Engine.buildUrlPayload(els.inputUrl.value);
      case 'wifi':
        return Engine.buildWifiPayload({
          ssid: els.inputWifiSsid.value,
          password: els.inputWifiPass.value,
          encryption: els.inputWifiEnc.value,
          hidden: els.inputWifiHidden.checked
        });
      case 'vcard':
        return Engine.buildVcardPayload({
          firstName: els.inputVcardFirst.value,
          lastName: els.inputVcardLast.value,
          org: els.inputVcardOrg.value,
          title: els.inputVcardTitle.value,
          phone: els.inputVcardPhone.value,
          email: els.inputVcardEmail.value,
          url: els.inputVcardUrl.value
        });
      case 'whatsapp':
        return Engine.buildWhatsappPayload({
          phone: els.inputWaPhone.value,
          text: els.inputWaText.value
        });
      case 'email':
        return Engine.buildEmailPayload({
          to: els.inputEmailTo.value,
          subject: els.inputEmailSubj.value,
          body: els.inputEmailBody.value
        });
      case 'text':
        return Engine.buildTextPayload(els.inputPlainText.value);
      default:
        return '';
    }
  }

  function updateContrastMeter() {
    const check = Engine.evaluateScannability(state.fgColor, state.bgColor);
    els.contrastRatioText.textContent = check.ratio.toFixed(2) + ':1';
    els.contrastBox.classList.toggle('is-safe', check.safe);
    els.contrastBox.classList.toggle('is-warn', !check.safe);
    els.contrastBadge.classList.toggle('is-safe', check.safe);
    els.contrastBadge.classList.toggle('is-warn', !check.safe);
    els.contrastBadge.textContent = I18n.t(check.safe ? 'contrastSafe' : 'contrastWarn');
    els.contrastHint.textContent = I18n.t(check.safe ? 'contrastHintSafe' : 'contrastHintWarn');
  }

  function getRenderOptions(pixelWidth) {
    const effectiveStyle = state.isPro ? state.style : 'square';
    const effectiveFrame = state.isPro ? state.frameText : '';
    const effectiveLogoUrl = state.isPro ? state.logoDataUrl : '';
    const effectiveLogoImg = state.isPro ? state.logoImage : null;
    return {
      fgColor: state.fgColor,
      bgColor: state.bgColor,
      quietZone: state.margin,
      style: effectiveStyle,
      frameText: effectiveFrame,
      logoDataUrl: effectiveLogoUrl,
      logoImage: effectiveLogoImg,
      logoScale: state.logoScale,
      width: pixelWidth || 512
    };
  }

  function renderDesignerPreview() {
    updateContrastMeter();

    const payload = getActivePayload() || 'https://alpovic.gumroad.com/l/brandqr';
    const effectiveEcc = (state.isPro && state.logoImage) ? 'H' : state.ecc;

    try {
      const qr = Engine.encodeQR(payload, { ecLevel: effectiveEcc });
      state.lastQr = qr;
      state.lastPayload = payload;

      Engine.renderToCanvas(els.previewCanvas, qr, getRenderOptions(540));
      els.previewError.classList.add('is-hidden');
      els.previewError.textContent = '';

      const eccPct = { L: '7%', M: '15%', Q: '25%', H: '30%' }[qr.ecLevel] || '15%';
      els.metaVersionVal.textContent = 'V' + qr.version + ' (' + qr.size + '×' + qr.size + ')';
      els.metaEccVal.textContent = qr.ecLevel + ' (' + eccPct + ')';
      els.metaBytesVal.textContent = qr.byteLength + ' B';
    } catch (err) {
      state.lastQr = null;
      els.previewError.textContent = I18n.t('toastPayloadTooLarge');
      els.previewError.classList.remove('is-hidden');
    }
  }

  // =========================================================================
  // EXPORTS (PNG 1024px, CLIPBOARD, PRO VECTOR SVG, PRO PNG 2048px)
  // =========================================================================
  function triggerBlobDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function sanitizeFilename(base) {
    const clean = String(base || 'brandqr')
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40);
    return clean || 'brandqr';
  }

  function renderOffscreenPngBlob(qr, opts) {
    return new Promise((resolve, reject) => {
      const offscreen = document.createElement('canvas');
      Engine.renderToCanvas(offscreen, qr, opts);
      offscreen.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('PNG_EXPORT_FAILED'));
      }, 'image/png');
    });
  }

  async function handleDownloadPng(sizePx, requirePro) {
    if (requirePro && !state.isPro) {
      openProModal(I18n.t('toastProRequired'));
      return;
    }
    if (!requirePro && !state.isPro && getFreeExportsRemaining() <= 0) {
      openProModal(I18n.t('toastFreeExportLimit'));
      return;
    }
    if (!state.lastQr) {
      showToast(I18n.t('toastPayloadTooLarge'), 'warn');
      return;
    }
    const exportSize = state.isPro ? sizePx : Config.limits.freePngSize;
    try {
      const blob = await renderOffscreenPngBlob(state.lastQr, getRenderOptions(exportSize));
      const fname = 'brandqr-' + state.activeTemplate + '-' + exportSize + 'px.png';
      triggerBlobDownload(blob, fname);
      if (!state.isPro) {
        incrementFreeExportsUsed();
        syncFreeQuotaUi();
      }
      showToast(I18n.t('toastDownloaded'), 'ok');
    } catch (_err) {
      showToast(I18n.t('toastCopyFailed'), 'warn');
    }
  }

  async function handleCopyPng() {
    if (!state.isPro && getFreeExportsRemaining() <= 0) {
      openProModal(I18n.t('toastFreeExportLimit'));
      return;
    }
    if (!state.lastQr) return;
    if (!navigator.clipboard || typeof window.ClipboardItem === 'undefined') {
      showToast(I18n.t('toastCopyFailed'), 'warn');
      return;
    }
    const copySize = state.isPro ? (Config.limits.proStandardPngSize || 1024) : Config.limits.freePngSize;
    try {
      const blob = await renderOffscreenPngBlob(state.lastQr, getRenderOptions(copySize));
      await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blob })]);
      if (!state.isPro) {
        incrementFreeExportsUsed();
        syncFreeQuotaUi();
      }
      showToast(I18n.t('toastCopied'), 'ok');
    } catch (_err) {
      showToast(I18n.t('toastCopyFailed'), 'warn');
    }
  }

  function handleDownloadSvg() {
    if (!state.isPro) {
      openProModal(I18n.t('toastProRequired'));
      return;
    }
    if (!state.lastQr) {
      showToast(I18n.t('toastPayloadTooLarge'), 'warn');
      return;
    }
    const svgStr = Engine.renderToSvgString(state.lastQr, getRenderOptions());
    const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    triggerBlobDownload(blob, 'brandqr-' + state.activeTemplate + '.svg');
    showToast(I18n.t('toastDownloaded'), 'ok');
  }

  // =========================================================================
  // LOGO UPLOAD (PRO)
  // =========================================================================
  function clearLogo() {
    state.logoDataUrl = '';
    state.logoImage = null;
    els.inputLogoFile.value = '';
    els.btnRemoveLogo.classList.add('is-hidden');
    els.logoScaleWrap.classList.add('is-hidden');
    els.selectEcc.disabled = false;
    renderDesignerPreview();
  }

  function handleLogoSelected(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const img = new Image();
      img.onload = () => {
        state.logoDataUrl = dataUrl;
        state.logoImage = img;
        state.ecc = 'H';
        els.selectEcc.value = 'H';
        els.selectEcc.disabled = true;
        els.btnRemoveLogo.classList.remove('is-hidden');
        els.logoScaleWrap.classList.remove('is-hidden');
        showToast(I18n.t('toastLogoLoaded'), 'ok');
        renderDesignerPreview();
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  }

  // =========================================================================
  // BULK CSV-TO-QR BATCH GENERATOR (PRO)
  // =========================================================================
  const SAMPLE_CSV = [
    'Label,URL',
    'Table 01 — Espresso Bar,https://northstar.coffee/menu?table=01',
    'Table 02 — Window Booth,https://northstar.coffee/menu?table=02',
    'Table 03 — Patio Lounge,https://northstar.coffee/menu?table=03',
    'Guest Wi-Fi Access,WIFI:T:WPA;S:Northstar_Guest;P:Roast2026;;',
    'Leave a Review,https://northstar.coffee/review',
    'Instagram Follow,https://instagram.com/northstar.coffee'
  ].join('\n');

  function renderBulkGrid() {
    const rows = Engine.parseCsvRows(els.inputCsvText.value, Config.limits.maxBatchRows);
    state.bulkRows = rows;
    els.bulkCountVal.textContent = String(rows.length);

    while (els.bulkGrid.firstChild) {
      els.bulkGrid.removeChild(els.bulkGrid.firstChild);
    }

    els.bulkEmptyState.classList.toggle('is-hidden', rows.length > 0);
    if (rows.length === 0) return;

    const fragment = document.createDocumentFragment();
    const renderOpts = getRenderOptions(360);
    const effectiveEcc = (state.isPro && state.logoImage) ? 'H' : state.ecc;

    rows.forEach((row) => {
      const card = document.createElement('article');
      card.className = 'bulk-card';

      const canvas = document.createElement('canvas');
      canvas.className = 'bulk-card-canvas';
      canvas.width = 360;
      canvas.height = 360;

      try {
        const qr = Engine.encodeQR(row.content, { ecLevel: effectiveEcc });
        Engine.renderToCanvas(canvas, qr, renderOpts);
        card.appendChild(canvas);
      } catch (_err) {
        const errNote = document.createElement('p');
        errNote.className = 'preview-error';
        errNote.textContent = I18n.t('toastPayloadTooLarge');
        card.appendChild(errNote);
      }

      const labelEl = document.createElement('div');
      labelEl.className = 'bulk-card-label';
      labelEl.textContent = row.label;
      card.appendChild(labelEl);

      const contentEl = document.createElement('div');
      contentEl.className = 'bulk-card-content';
      contentEl.textContent = row.content;
      card.appendChild(contentEl);

      fragment.appendChild(card);
    });

    els.bulkGrid.appendChild(fragment);
  }

  async function handleBulkExport(format) {
    if (!state.isPro) {
      openProModal(I18n.t('toastProRequired'));
      return;
    }
    if (state.bulkRows.length === 0) {
      showToast(I18n.t('toastCsvEmpty'), 'warn');
      return;
    }

    if (format === 'print') {
      window.print();
      return;
    }

    const effectiveEcc = (state.isPro && state.logoImage) ? 'H' : state.ecc;
    const opts = getRenderOptions(Config.limits.proStandardPngSize || 1024);
    let exportedCount = 0;

    for (let i = 0; i < state.bulkRows.length; i++) {
      const row = state.bulkRows[i];
      let qr;
      try {
        qr = Engine.encodeQR(row.content, { ecLevel: effectiveEcc });
      } catch (_err) {
        continue;
      }
      const prefix = String(row.index).padStart(2, '0') + '-' + sanitizeFilename(row.label);
      if (format === 'svg') {
        const svgStr = Engine.renderToSvgString(qr, opts);
        const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
        triggerBlobDownload(blob, prefix + '.svg');
      } else {
        const blob = await renderOffscreenPngBlob(qr, opts);
        triggerBlobDownload(blob, prefix + '.png');
      }
      exportedCount++;
      await new Promise((r) => window.setTimeout(r, 120));
    }

    showToast(I18n.t('toastBatchDone', { count: exportedCount }), 'ok');
  }

  // =========================================================================
  // LICENSE ACTIVATION (INLINE INSIDE PRO MODAL)
  // =========================================================================
  async function handleLicenseActivate() {
    const key = els.inputLicenseKey.value.trim();
    if (!key) {
      els.licenseFeedback.textContent = I18n.t('toastLicenseEmpty');
      els.licenseFeedback.className = 'license-feedback is-err';
      return;
    }

    els.btnActivateKey.disabled = true;
    els.licenseFeedback.textContent = I18n.t('toastLicenseChecking');
    els.licenseFeedback.className = 'license-feedback';

    const result = await Gumroad.verifyLicenseKey(key);
    els.btnActivateKey.disabled = false;

    if (result.ok) {
      els.licenseFeedback.textContent = I18n.t('toastLicenseActivated');
      els.licenseFeedback.className = 'license-feedback is-ok';
      els.inputLicenseKey.value = '';
      refreshProUi();
      renderDesignerPreview();
      if (state.bulkRows.length > 0) renderBulkGrid();
      showToast(I18n.t('toastLicenseActivated'), 'ok');
      window.setTimeout(() => {
        if (els.proDialog.open) els.proDialog.close();
      }, 900);
    } else if (result.reason === 'network') {
      els.licenseFeedback.textContent = I18n.t('toastLicenseNetwork');
      els.licenseFeedback.className = 'license-feedback is-err';
    } else {
      els.licenseFeedback.textContent = I18n.t('toastLicenseInvalid');
      els.licenseFeedback.className = 'license-feedback is-err';
    }
  }

  // =========================================================================
  // EVENT WIRING
  // =========================================================================
  function bindEvents() {
    // Tabs
    els.tabBtnDesigner.addEventListener('click', () => switchTab('designer'));
    els.tabBtnBulk.addEventListener('click', () => {
      switchTab('bulk');
      if (state.bulkRows.length > 0) renderBulkGrid();
    });

    // Header actions & Modals
    els.btnOpenSettings.addEventListener('click', () => els.settingsDialog.showModal());
    els.btnCloseSettings.addEventListener('click', () => els.settingsDialog.close());
    els.btnDoneSettings.addEventListener('click', () => els.settingsDialog.close());
    els.btnOpenPro.addEventListener('click', () => openProModal());
    els.btnClosePro.addEventListener('click', () => els.proDialog.close());
    els.btnUnlockBulk.addEventListener('click', () => openProModal());
    els.btnOpenProFromSettings.addEventListener('click', () => {
      els.settingsDialog.close();
      openProModal();
    });
    els.btnDeactivatePro.addEventListener('click', () => {
      Gumroad.clearLicense();
      clearLogo();
      state.style = 'square';
      state.frameText = '';
      els.selectStyle.value = 'square';
      els.inputFrameCta.value = '';
      refreshProUi();
      if (PRO_TEMPLATES.includes(state.activeTemplate)) {
        switchTemplate('url');
      } else {
        renderDesignerPreview();
      }
      showToast(I18n.t('toastLicenseRemoved'), 'warn');
    });

    wireDialogBackdropDismiss(els.settingsDialog);
    wireDialogBackdropDismiss(els.proDialog);

    // Inline Gumroad Activation + Enter key submit
    els.btnActivateKey.addEventListener('click', handleLicenseActivate);
    els.inputLicenseKey.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        handleLicenseActivate();
      }
    });

    // Settings Controls
    els.selectTheme.addEventListener('change', () => applyTheme(els.selectTheme.value));
    els.selectLang.addEventListener('change', () => {
      I18n.setLang(els.selectLang.value);
      refreshProUi();
      renderDesignerPreview();
    });

    if (window.matchMedia) {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
        if (document.documentElement.dataset.themePref === 'system') {
          applyTheme('system');
        }
      });
    }

    // Templates & Payload inputs
    els.templateBtns.forEach((btn) => {
      btn.addEventListener('click', () => switchTemplate(btn.dataset.template));
    });
    els.btnLoadDemo.addEventListener('click', loadDemoForCurrentTemplate);

    const payloadInputs = [
      els.inputUrl,
      els.inputWifiSsid, els.inputWifiPass, els.inputWifiEnc, els.inputWifiHidden,
      els.inputVcardFirst, els.inputVcardLast, els.inputVcardOrg, els.inputVcardTitle,
      els.inputVcardPhone, els.inputVcardEmail, els.inputVcardUrl,
      els.inputWaPhone, els.inputWaText,
      els.inputEmailTo, els.inputEmailSubj, els.inputEmailBody,
      els.inputPlainText
    ];
    payloadInputs.forEach((input) => {
      if (!input) return;
      input.addEventListener('input', renderDesignerPreview);
      input.addEventListener('change', renderDesignerPreview);
    });

    // Colors
    function setColors(fg, bg) {
      state.fgColor = Engine.normalizeHex(fg);
      state.bgColor = Engine.normalizeHex(bg);
      els.inputFgColor.value = state.fgColor;
      els.inputFgHex.value = state.fgColor;
      els.inputBgColor.value = state.bgColor;
      els.inputBgHex.value = state.bgColor;
      renderDesignerPreview();
      if (state.bulkRows.length > 0) renderBulkGrid();
    }

    els.inputFgColor.addEventListener('input', () => setColors(els.inputFgColor.value, state.bgColor));
    els.inputBgColor.addEventListener('input', () => setColors(state.fgColor, els.inputBgColor.value));
    els.inputFgHex.addEventListener('change', () => setColors(els.inputFgHex.value, state.bgColor));
    els.inputBgHex.addEventListener('change', () => setColors(state.fgColor, els.inputBgHex.value));
    els.btnSwapColors.addEventListener('click', () => setColors(state.bgColor, state.fgColor));
    els.btnResetColors.addEventListener('click', () => setColors('#0f172a', '#ffffff'));

    // ECC & Quiet Zone
    els.selectEcc.addEventListener('change', () => {
      state.ecc = els.selectEcc.value;
      renderDesignerPreview();
    });
    els.inputMargin.addEventListener('input', () => {
      state.margin = Number(els.inputMargin.value);
      els.marginValueText.textContent = state.margin + ' mod';
      renderDesignerPreview();
    });

    // Pro Style & CTA Banner
    els.selectStyle.addEventListener('change', () => {
      const chosen = els.selectStyle.value;
      if (chosen !== 'square' && !state.isPro) {
        els.selectStyle.value = 'square';
        state.style = 'square';
        openProModal(I18n.t('toastProRequired'));
        return;
      }
      state.style = chosen;
      renderDesignerPreview();
      if (state.bulkRows.length > 0) renderBulkGrid();
    });

    els.inputFrameCta.addEventListener('input', () => {
      const val = els.inputFrameCta.value;
      if (val.trim().length > 0 && !state.isPro) {
        els.inputFrameCta.value = '';
        state.frameText = '';
        openProModal(I18n.t('toastProRequired'));
        return;
      }
      state.frameText = val;
      renderDesignerPreview();
    });

    // Pro Logo Upload
    els.btnChooseLogo.addEventListener('click', () => {
      if (!state.isPro) {
        openProModal(I18n.t('toastProRequired'));
        return;
      }
      els.inputLogoFile.click();
    });
    els.inputLogoFile.addEventListener('change', () => {
      const file = els.inputLogoFile.files && els.inputLogoFile.files[0];
      handleLogoSelected(file);
    });
    els.btnRemoveLogo.addEventListener('click', () => {
      clearLogo();
      showToast(I18n.t('toastLogoRemoved'));
    });
    els.inputLogoScale.addEventListener('input', () => {
      state.logoScale = Number(els.inputLogoScale.value);
      els.logoScaleValue.textContent = state.logoScale + '%';
      renderDesignerPreview();
    });

    // Export Buttons
    els.btnDownloadPng.addEventListener('click', () => handleDownloadPng(state.isPro ? (Config.limits.proStandardPngSize || 1024) : Config.limits.freePngSize, false));
    els.btnCopyPng.addEventListener('click', () => { handleCopyPng(); });
    els.btnDownloadSvg.addEventListener('click', () => { handleDownloadSvg(); });
    els.btnDownloadPng2k.addEventListener('click', () => handleDownloadPng(Config.limits.proPngSize, true));

    // Bulk CSV Controls
    els.btnLoadSampleCsv.addEventListener('click', () => {
      els.inputCsvText.value = SAMPLE_CSV;
      renderBulkGrid();
      showToast(I18n.t('toastSampleCsvLoaded'), 'ok');
    });
    els.btnUploadCsv.addEventListener('click', () => els.inputCsvFile.click());
    els.inputCsvFile.addEventListener('change', () => {
      const file = els.inputCsvFile.files && els.inputCsvFile.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        els.inputCsvText.value = String(reader.result || '');
        renderBulkGrid();
      };
      reader.readAsText(file);
    });
    els.btnClearCsv.addEventListener('click', () => {
      els.inputCsvText.value = '';
      els.inputCsvFile.value = '';
      renderBulkGrid();
    });
    els.inputCsvText.addEventListener('input', renderBulkGrid);

    els.btnPrintSheet.addEventListener('click', () => handleBulkExport('print'));
    els.btnExportAllSvg.addEventListener('click', () => handleBulkExport('svg'));
    els.btnExportAllPng.addEventListener('click', () => handleBulkExport('png'));
  }

  function boot() {
    cacheElements();

    // Checkout URL from Config
    if (els.linkBuyGumroad) {
      els.linkBuyGumroad.href = Config.gumroad.checkoutUrl;
    }

    // Apply saved theme & language
    const savedTheme = document.documentElement.dataset.themePref || 'system';
    applyTheme(savedTheme);
    I18n.setLang(I18n.getLang());
    if (els.selectLang) els.selectLang.value = I18n.getLang();

    refreshProUi();
    bindEvents();
    renderDesignerPreview();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
