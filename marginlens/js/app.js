(function (global) {
  'use strict';

  const PREFS_KEY = 'marginlens_prefs_v1';
  const SKUS_KEY = 'marginlens_saved_skus_v1';

  const cfg = global.MARGINLENS_CONFIG;
  const i18n = global.MARGINLENS_I18N;
  const licApi = global.MARGINLENS_LICENSE;
  const engine = global.MARGINLENS_ENGINE;

  const state = {
    lang: i18n.detectDefaultLang(),
    theme: 'dark',
    activeTab: 'calc',
    license: licApi.getStoredLicense(),
    input: {
      regionId: 'US',
      itemPrice: 28.00,
      shippingCharged: 4.99,
      itemCost: 11.50,
      actualShipping: 5.40,
      packaging: 0.85,
      etsyAdsPerOrder: 1.20,
      offsiteRatePct: 15,
      offsiteSharePct: 25,
      includeVat: true
    },
    targetMarginPct: 30,
    lastSolvedRecommended: null,
    savedSkus: [],
    rawCsvText: '',
    csvAudit: null,
    csvFilter: 'all'
  };

  const PRESETS = {
    mug: {
      itemPrice: 16.99,
      shippingCharged: 4.99,
      itemCost: 10.90,
      actualShipping: 6.40,
      packaging: 0.80,
      etsyAdsPerOrder: 0.00,
      offsiteRatePct: 15,
      offsiteSharePct: 30
    },
    pod: {
      itemPrice: 29.90,
      shippingCharged: 0.00,
      itemCost: 15.80,
      actualShipping: 4.75,
      packaging: 0.00,
      etsyAdsPerOrder: 1.50,
      offsiteRatePct: 15,
      offsiteSharePct: 25
    },
    digital: {
      itemPrice: 14.00,
      shippingCharged: 0.00,
      itemCost: 0.00,
      actualShipping: 0.00,
      packaging: 0.00,
      etsyAdsPerOrder: 0.50,
      offsiteRatePct: 15,
      offsiteSharePct: 15
    }
  };

  let toastTimer = null;

  function $(id) {
    return document.getElementById(id);
  }

  function loadPrefs() {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.lang === 'en' || parsed.lang === 'tr') state.lang = parsed.lang;
        if (parsed.theme === 'dark' || parsed.theme === 'light' || parsed.theme === 'system') {
          state.theme = parsed.theme;
        }
        if (parsed.regionId) state.input.regionId = parsed.regionId;
      }
    } catch {
      // ignore
    }

    try {
      const rawSkus = localStorage.getItem(SKUS_KEY);
      if (rawSkus) {
        const parsedSkus = JSON.parse(rawSkus);
        if (Array.isArray(parsedSkus)) state.savedSkus = parsedSkus;
      }
    } catch {
      // ignore
    }
  }

  function savePrefs() {
    try {
      localStorage.setItem(
        PREFS_KEY,
        JSON.stringify({
          lang: state.lang,
          theme: state.theme,
          regionId: state.input.regionId
        })
      );
      localStorage.setItem('marginlens_color_scheme', state.theme);
    } catch {
      // ignore
    }
  }

  function saveSkus() {
    try {
      localStorage.setItem(SKUS_KEY, JSON.stringify(state.savedSkus));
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
    ['themeDarkBtn', 'themeLightBtn', 'themeSystemBtn'].forEach((btnId) => {
      const btn = $(btnId);
      if (btn) btn.classList.toggle('is-active', btn.dataset.theme === theme);
    });
    savePrefs();
  }

  function showToast(msg) {
    const bar = $('toastBar');
    if (!bar) return;
    bar.textContent = msg;
    bar.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      bar.hidden = true;
    }, 3200);
  }

  function formatMoney(val, currency, signed) {
    const n = Number(val) || 0;
    const absStr = `${currency}${Math.abs(n).toFixed(2)}`;
    if (n < 0) return `-${absStr}`;
    if (signed && n > 0) return `+${absStr}`;
    return absStr;
  }

  function populateRegions() {
    const sel = $('regionSelect');
    if (!sel) return;
    const current = state.input.regionId;
    sel.textContent = '';
    for (const reg of cfg.REGIONS) {
      const opt = document.createElement('option');
      opt.value = reg.id;
      opt.textContent = reg.label[state.lang] || reg.label.en;
      sel.appendChild(opt);
    }
    sel.value = current;
  }

  function applyTranslations() {
    document.documentElement.lang = state.lang;
    const nodes = document.querySelectorAll('[data-i18n]');
    for (const el of nodes) {
      const key = el.getAttribute('data-i18n');
      el.textContent = i18n.t(state.lang, key);
    }
    $('quickLangBtn').textContent = state.lang.toUpperCase();
    $('settingsLicenseInput').placeholder = i18n.t(state.lang, 'licensePlaceholder');
    $('proLicenseInput').placeholder = i18n.t(state.lang, 'licensePlaceholder');

    $('langEnBtn').classList.toggle('is-active', state.lang === 'en');
    $('langTrBtn').classList.toggle('is-active', state.lang === 'tr');

    populateRegions();
    syncLicenseUi();
    renderAll();
  }

  function syncLicenseUi() {
    const isPro = Boolean(state.license?.isPro);
    document.body.classList.toggle('is-pro', isPro);

    const badgeText = i18n.t(state.lang, isPro ? 'proBadge' : 'freeBadge');
    const planBadge = $('planBadgeBtn');
    planBadge.textContent = badgeText;
    planBadge.classList.toggle('is-pro', isPro);
    planBadge.classList.toggle('is-free', !isPro);

    const settingsPill = $('settingsPlanPill');
    settingsPill.textContent = badgeText;
    settingsPill.classList.toggle('is-pro', isPro);
    settingsPill.classList.toggle('is-free', !isPro);

    $('settingsLicenseDesc').textContent = i18n.t(state.lang, isPro ? 'licenseDescPro' : 'licenseDescFree');
    $('settingsLicenseForm').hidden = isPro;
    $('settingsActiveRow').hidden = !isPro;
    $('settingsCheckoutLink').hidden = isPro;
    if (isPro) {
      $('settingsMaskedKey').textContent = licApi.maskKey(state.license.licenseKey);
    }

    $('solverGateWrap').classList.toggle('is-locked', !isPro);
    $('compareGateWrap').classList.toggle('is-locked', !isPro);
    $('csvGateWrap').classList.toggle('is-locked', !isPro);
  }

  function switchTab(tabId) {
    state.activeTab = tabId;
    const map = [
      { id: 'calc', btn: 'tabBtnCalc', panel: 'panelCalc' },
      { id: 'compare', btn: 'tabBtnCompare', panel: 'panelCompare' },
      { id: 'csv', btn: 'tabBtnCsv', panel: 'panelCsv' }
    ];
    for (const item of map) {
      const active = item.id === tabId;
      const btn = $(item.btn);
      const panel = $(item.panel);
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
      panel.hidden = !active;
      panel.classList.toggle('is-active', active);
    }
  }

  function readInputsFromDom() {
    state.input.regionId = $('regionSelect').value || 'US';
    state.input.itemPrice = Number($('itemPriceInput').value) || 0;
    state.input.shippingCharged = Number($('shippingChargedInput').value) || 0;
    state.input.itemCost = Number($('itemCostInput').value) || 0;
    state.input.actualShipping = Number($('actualShippingInput').value) || 0;
    state.input.packaging = Number($('packagingInput').value) || 0;
    state.input.etsyAdsPerOrder = Number($('etsyAdsInput').value) || 0;
    state.input.offsiteSharePct = Number($('offsiteShareRange').value) || 0;
    state.input.includeVat = Boolean($('includeVatCheck').checked);
    state.targetMarginPct = Number($('targetMarginRange').value) || 30;
  }

  function writeInputsToDom() {
    $('regionSelect').value = state.input.regionId;
    $('itemPriceInput').value = Number(state.input.itemPrice).toFixed(2);
    $('shippingChargedInput').value = Number(state.input.shippingCharged).toFixed(2);
    $('itemCostInput').value = Number(state.input.itemCost).toFixed(2);
    $('actualShippingInput').value = Number(state.input.actualShipping).toFixed(2);
    $('packagingInput').value = Number(state.input.packaging).toFixed(2);
    $('etsyAdsInput').value = Number(state.input.etsyAdsPerOrder).toFixed(2);
    $('offsiteShareRange').value = String(state.input.offsiteSharePct);
    $('includeVatCheck').checked = Boolean(state.input.includeVat);
    $('offsite15Btn').classList.toggle('is-active', state.input.offsiteRatePct === 15);
    $('offsite12Btn').classList.toggle('is-active', state.input.offsiteRatePct === 12);
    $('targetMarginRange').value = String(state.targetMarginPct);
  }

  function renderCalculator() {
    const region = engine.getRegionById(state.input.regionId);
    const cur = region.currency;

    document.querySelectorAll('[data-currency]').forEach((el) => {
      el.textContent = cur;
    });
    $('offsiteShareVal').textContent = `${state.input.offsiteSharePct}%`;
    $('vatRateBadge').textContent = `${region.vatOnFeesPct}%`;
    $('targetMarginVal').textContent = `${state.targetMarginPct}%`;

    const bd = engine.calculateEtsyBreakdown(state.input, region);

    // 2x2 KPIs
    const setKpi = (valId, cardId, numVal, text) => {
      const valEl = $(valId);
      const cardEl = $(cardId);
      valEl.textContent = text;
      valEl.classList.toggle('is-pos', numVal > 0);
      valEl.classList.toggle('is-neg', numVal < 0);
      cardEl.classList.toggle('is-loss', numVal < 0);
      cardEl.classList.toggle('is-ok', numVal > 0);
    };

    setKpi('kpiOrganicVal', 'kpiOrganicCard', bd.organicProfit, formatMoney(bd.organicProfit, cur, false));
    setKpi('kpiOffsiteVal', 'kpiOffsiteCard', bd.offsiteProfit, formatMoney(bd.offsiteProfit, cur, false));
    setKpi('kpiBlendedVal', 'kpiBlendedCard', bd.blendedProfit, formatMoney(bd.blendedProfit, cur, false));
    setKpi('kpiMarginVal', 'kpiMarginCard', bd.blendedMarginPct, `${bd.blendedMarginPct.toFixed(1)}%`);

    // Alert Banner
    const banner = $('profitAlertBanner');
    banner.classList.remove('is-healthy', 'is-thin', 'is-loss');
    if (bd.alertLevel === 'loss') {
      banner.classList.add('is-loss');
      $('profitAlertText').textContent = i18n.t(state.lang, 'alertLoss');
    } else if (bd.alertLevel === 'thin') {
      banner.classList.add('is-thin');
      $('profitAlertText').textContent = i18n.t(state.lang, 'alertThin');
    } else {
      banner.classList.add('is-healthy');
      $('profitAlertText').textContent = i18n.t(state.lang, 'alertHealthy');
    }

    // Fee Breakdown Rows
    $('rowRevenueVal').textContent = formatMoney(bd.buyerTotal, cur, false);
    $('rowCogsVal').textContent = `-${formatMoney(bd.cogsTotal, cur, false)}`;
    $('rowListingVal').textContent = `-${formatMoney(bd.listingFee, cur, false)}`;
    $('rowTransactionVal').textContent = `-${formatMoney(bd.transactionFee, cur, false)}`;
    $('rowPaymentVal').textContent = `-${formatMoney(bd.paymentAndRegFee, cur, false)}`;
    $('rowOffsiteVal').textContent = `-${formatMoney(bd.offsiteBlendedFee, cur, false)}`;
    $('rowVatVal').textContent = `-${formatMoney(bd.vatBlended, cur, false)}`;
    $('rowTotalFeesVal').textContent = `-${formatMoney(bd.totalFeesBlended, cur, false)}`;

    const netEl = $('rowNetProfitVal');
    netEl.textContent = formatMoney(bd.blendedProfit, cur, false);
    netEl.classList.toggle('is-pos', bd.blendedProfit >= 0);
    netEl.classList.toggle('is-neg', bd.blendedProfit < 0);

    // Visual Revenue Split Bar
    const rev = bd.buyerTotal;
    const cogsPct = rev > 0 ? Math.max(0, (bd.cogsTotal / rev) * 100) : 0;
    const feesPct = rev > 0 ? Math.max(0, (bd.totalFeesBlended / rev) * 100) : 0;
    const keepPct = rev > 0 ? (bd.blendedProfit / rev) * 100 : 0;
    const totalVis = cogsPct + feesPct + Math.max(0, keepPct);
    const norm = totalVis > 0 ? 100 / totalVis : 0;

    $('splitBarCogs').style.width = `${(cogsPct * norm).toFixed(1)}%`;
    $('splitBarFees').style.width = `${(feesPct * norm).toFixed(1)}%`;
    $('splitBarKeep').style.width = `${(Math.max(0, keepPct) * norm).toFixed(1)}%`;

    $('splitCogsPct').textContent = `${cogsPct.toFixed(1)}%`;
    $('splitFeesPct').textContent = `${feesPct.toFixed(1)}%`;
    $('splitKeepPct').textContent = `${keepPct.toFixed(1)}%`;
    $('splitKeepLabel').textContent = i18n.t(state.lang, keepPct < 0 ? 'splitLoss' : 'splitKeep');
    $('splitKeepDot').classList.toggle('is-loss', keepPct < 0);
    $('splitKeepDot').classList.toggle('is-keep', keepPct >= 0);

    // Price Solver
    const solved = engine.solvePrices(state.input, region, state.targetMarginPct);
    state.lastSolvedRecommended = solved.recommendedPrice;
    $('solverBreakevenVal').textContent =
      solved.breakEvenPrice !== null ? formatMoney(solved.breakEvenPrice, cur, false) : '—';
    $('solverRecommendedVal').textContent =
      solved.feasible && solved.recommendedPrice !== null ? formatMoney(solved.recommendedPrice, cur, false) : '—';
    $('applyPriceBtn').disabled = !solved.feasible || solved.recommendedPrice === null;
  }

  function renderCompare() {
    const region = engine.getRegionById(state.input.regionId);
    const cur = region.currency;
    const rows = engine.comparePlatforms(state.input, region);

    const grid = $('compareCardsGrid');
    const tbody = $('compareTableBody');
    grid.textContent = '';
    tbody.textContent = '';

    for (const row of rows) {
      // Card
      const card = document.createElement('div');
      card.className = `platform-card${row.isBest ? ' is-best' : ''}`;

      const top = document.createElement('div');
      top.className = 'platform-card-top';
      const nameSpan = document.createElement('span');
      nameSpan.className = 'platform-name';
      nameSpan.textContent = row.name;
      top.appendChild(nameSpan);

      if (row.isBest) {
        const best = document.createElement('span');
        best.className = 'best-pill';
        best.textContent = i18n.t(state.lang, 'bestTag');
        top.appendChild(best);
      }
      card.appendChild(top);

      const note = document.createElement('span');
      note.className = 'platform-note';
      note.textContent = row.feeNote;
      card.appendChild(note);

      const net = document.createElement('strong');
      net.className = `platform-net ${row.netProfit >= 0 ? 'is-pos' : 'is-neg'}`;
      net.textContent = formatMoney(row.netProfit, cur, false);
      card.appendChild(net);

      const m = document.createElement('span');
      m.className = 'platform-note';
      m.textContent = `${i18n.t(state.lang, 'colMargin')}: ${row.marginPct.toFixed(1)}%`;
      card.appendChild(m);
      grid.appendChild(card);

      // Table Row
      const tr = document.createElement('tr');
      const tdName = document.createElement('td');
      tdName.textContent = row.name;
      const tdFees = document.createElement('td');
      tdFees.className = 'num-cell is-neg';
      tdFees.textContent = `-${formatMoney(row.totalFees, cur, false)}`;
      const tdNet = document.createElement('td');
      tdNet.className = `num-cell ${row.netProfit >= 0 ? 'is-pos' : 'is-neg'}`;
      tdNet.textContent = formatMoney(row.netProfit, cur, false);
      const tdMargin = document.createElement('td');
      tdMargin.className = 'num-cell';
      tdMargin.textContent = `${row.marginPct.toFixed(1)}%`;

      tr.append(tdName, tdFees, tdNet, tdMargin);
      tbody.appendChild(tr);
    }
  }

  function renderSavedSkus() {
    const wrap = $('savedSkusWrap');
    const list = $('savedSkusList');
    if (!state.license.isPro || state.savedSkus.length === 0) {
      wrap.hidden = true;
      return;
    }
    wrap.hidden = false;
    list.textContent = '';

    for (const item of state.savedSkus) {
      const chip = document.createElement('span');
      chip.className = 'sku-chip';

      const loadBtn = document.createElement('button');
      loadBtn.type = 'button';
      loadBtn.className = 'sku-chip-load';
      loadBtn.textContent = item.label;
      loadBtn.addEventListener('click', () => {
        Object.assign(state.input, item.input);
        writeInputsToDom();
        renderAll();
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'sku-chip-del';
      delBtn.textContent = '×';
      delBtn.setAttribute('aria-label', 'Delete');
      delBtn.addEventListener('click', () => {
        state.savedSkus = state.savedSkus.filter((s) => s.id !== item.id);
        saveSkus();
        renderSavedSkus();
      });

      chip.append(loadBtn, delBtn);
      list.appendChild(chip);
    }
  }

  function renderCsvAudit() {
    const region = engine.getRegionById(state.input.regionId);
    const cur = region.currency;
    const tbody = $('csvTableBody');
    tbody.textContent = '';

    const audit = state.csvAudit;
    const hasRows = Boolean(audit && audit.ok && audit.rows.length > 0);
    $('csvExportBtn').disabled = !hasRows;
    $('csvPrintBtn').disabled = !hasRows;

    if (!hasRows) {
      $('csvStatRevVal').textContent = formatMoney(0, cur, false);
      $('csvStatFeesVal').textContent = formatMoney(0, cur, false);
      $('csvStatNetVal').textContent = formatMoney(0, cur, false);
      $('csvStatLosersVal').textContent = '0';
      $('csvLosersCard').classList.remove('is-loss');
      return;
    }

    const s = audit.summary;
    $('csvStatRevVal').textContent = formatMoney(s.totalRevenue, cur, false);
    $('csvStatFeesVal').textContent = `-${formatMoney(s.totalFees, cur, false)}`;
    const netEl = $('csvStatNetVal');
    netEl.textContent = formatMoney(s.totalNetProfit, cur, false);
    netEl.classList.toggle('is-pos', s.totalNetProfit >= 0);
    netEl.classList.toggle('is-neg', s.totalNetProfit < 0);

    $('csvStatLosersVal').textContent = String(s.lossSkuCount);
    $('csvLosersCard').classList.toggle('is-loss', s.lossSkuCount > 0);

    const filteredRows = audit.rows.filter((r) => state.csvFilter === 'all' || r.status === state.csvFilter);

    for (const row of filteredRows) {
      const tr = document.createElement('tr');
      tr.className = row.status === 'loss' ? 'is-row-loss is-clickable' : 'is-clickable';
      tr.addEventListener('click', () => {
        state.input.itemPrice = row.itemPrice;
        state.input.shippingCharged = row.shippingCharged;
        state.input.itemCost = row.itemCost;
        state.input.actualShipping = row.actualShipping;
        state.input.packaging = 0;
        state.input.etsyAdsPerOrder = 0;
        state.input.offsiteSharePct = row.isOffsite ? 100 : 0;
        writeInputsToDom();
        renderAll();
        switchTab('calc');
        showToast(i18n.t(state.lang, 'toastLoadedRow'));
      });

      const tdSku = document.createElement('td');
      const titleDiv = document.createElement('div');
      titleDiv.className = 'sku-cell-main';
      titleDiv.textContent = row.name;
      const subDiv = document.createElement('div');
      subDiv.className = 'sku-cell-sub';
      subDiv.textContent = `${row.sku}${row.isOffsite ? ' • Offsite Ad' : ''}`;
      tdSku.append(titleDiv, subDiv);

      const tdQty = document.createElement('td');
      tdQty.className = 'num-cell';
      tdQty.textContent = String(row.qty);

      const tdRev = document.createElement('td');
      tdRev.className = 'num-cell';
      tdRev.textContent = formatMoney(row.rowRevenue, cur, false);

      const tdFees = document.createElement('td');
      tdFees.className = 'num-cell is-neg';
      tdFees.textContent = `-${formatMoney(row.rowFees, cur, false)}`;

      const tdUnit = document.createElement('td');
      tdUnit.className = `num-cell ${row.unitNet >= 0 ? 'is-pos' : 'is-neg'}`;
      tdUnit.textContent = formatMoney(row.unitNet, cur, false);

      const tdStatus = document.createElement('td');
      tdStatus.className = 'center-col';
      const pill = document.createElement('span');
      pill.className = `status-pill is-${row.status}`;
      const statusKey = row.status === 'loss' ? 'statusLoss' : row.status === 'thin' ? 'statusThin' : 'statusOk';
      pill.textContent = i18n.t(state.lang, statusKey);
      tdStatus.appendChild(pill);

      tr.append(tdSku, tdQty, tdRev, tdFees, tdUnit, tdStatus);
      tbody.appendChild(tr);
    }
  }

  function processCsvText(text, silent) {
    state.rawCsvText = text;
    const region = engine.getRegionById(state.input.regionId);
    state.csvAudit = engine.auditOrdersCsv(
      text,
      region,
      state.input.offsiteRatePct,
      state.input.includeVat
    );
    renderCsvAudit();
    if (!silent && state.csvAudit.ok) {
      showToast(i18n.t(state.lang, 'toastCsvLoaded'));
    }
  }

  function renderAll() {
    renderCalculator();
    renderCompare();
    renderSavedSkus();
    if (state.rawCsvText) {
      const region = engine.getRegionById(state.input.regionId);
      state.csvAudit = engine.auditOrdersCsv(
        state.rawCsvText,
        region,
        state.input.offsiteRatePct,
        state.input.includeVat
      );
    }
    renderCsvAudit();
  }

  function openDialog(id) {
    const dlg = $(id);
    if (dlg && typeof dlg.showModal === 'function' && !dlg.open) {
      dlg.showModal();
    }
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
      renderSavedSkus();
      closeDialog('proDialog');
      showToast(i18n.t(state.lang, 'toastLicenseOk'));
    } else if (res.errorCode === 'NOT_CONFIGURED') {
      showToast(i18n.t(state.lang, 'toastLicenseNotCfg'));
    } else {
      showToast(i18n.t(state.lang, 'toastLicenseErr'));
    }
  }

  function bindEvents() {
    // Tabs
    ['tabBtnCalc', 'tabBtnCompare', 'tabBtnCsv'].forEach((id) => {
      $(id).addEventListener('click', () => {
        switchTab($(id).dataset.tab);
      });
    });

    // Calculator live inputs
    const liveIds = [
      'regionSelect',
      'itemPriceInput',
      'shippingChargedInput',
      'itemCostInput',
      'actualShippingInput',
      'packagingInput',
      'etsyAdsInput',
      'offsiteShareRange',
      'includeVatCheck',
      'targetMarginRange'
    ];
    for (const id of liveIds) {
      const evName = id === 'regionSelect' || id === 'includeVatCheck' ? 'change' : 'input';
      $(id).addEventListener(evName, () => {
        readInputsFromDom();
        if (id !== 'regionSelect' && id !== 'targetMarginRange') {
          ['presetMugBtn', 'presetPodBtn', 'presetDigitalBtn'].forEach((bid) => {
            $(bid).classList.remove('is-active');
          });
        }
        if (id === 'regionSelect') savePrefs();
        renderAll();
      });
    }

    // Quick Presets
    ['presetMugBtn', 'presetPodBtn', 'presetDigitalBtn'].forEach((id) => {
      $(id).addEventListener('click', () => {
        const key = $(id).dataset.preset;
        const preset = PRESETS[key];
        if (!preset) return;
        Object.assign(state.input, preset);
        ['presetMugBtn', 'presetPodBtn', 'presetDigitalBtn'].forEach((bid) => {
          $(bid).classList.toggle('is-active', bid === id);
        });
        writeInputsToDom();
        renderAll();
      });
    });

    // CSV Filter Pills
    ['filterAllBtn', 'filterLossBtn', 'filterThinBtn', 'filterOkBtn'].forEach((id) => {
      $(id).addEventListener('click', () => {
        state.csvFilter = $(id).dataset.filter || 'all';
        ['filterAllBtn', 'filterLossBtn', 'filterThinBtn', 'filterOkBtn'].forEach((bid) => {
          $(bid).classList.toggle('is-active', bid === id);
        });
        renderCsvAudit();
      });
    });

    // Offsite Ads Tier buttons
    ['offsite15Btn', 'offsite12Btn'].forEach((id) => {
      $(id).addEventListener('click', () => {
        state.input.offsiteRatePct = Number($(id).dataset.rate) === 12 ? 12 : 15;
        $('offsite15Btn').classList.toggle('is-active', state.input.offsiteRatePct === 15);
        $('offsite12Btn').classList.toggle('is-active', state.input.offsiteRatePct === 12);
        renderAll();
      });
    });

    // Apply Recommended Price
    $('applyPriceBtn').addEventListener('click', () => {
      if (!state.license.isPro) {
        openDialog('proDialog');
        return;
      }
      if (state.lastSolvedRecommended !== null) {
        state.input.itemPrice = state.lastSolvedRecommended;
        writeInputsToDom();
        renderAll();
      }
    });

    // Save SKU (Pro)
    $('saveSkuBtn').addEventListener('click', () => {
      if (!state.license.isPro) {
        openDialog('proDialog');
        return;
      }
      const rawName = $('skuNameInput').value.trim();
      const label = rawName || `SKU #${state.savedSkus.length + 1} (${state.input.itemPrice.toFixed(2)})`;
      state.savedSkus.unshift({
        id: String(Date.now()),
        label,
        input: { ...state.input }
      });
      state.savedSkus = state.savedSkus.slice(0, 20);
      $('skuNameInput').value = '';
      saveSkus();
      renderSavedSkus();
      showToast(i18n.t(state.lang, 'toastSavedSku'));
    });

    // CSV Dropzone & Buttons
    const dropzone = $('csvDropzone');
    const fileInput = $('csvFileInput');
    dropzone.addEventListener('click', () => {
      if (!state.license.isPro) {
        openDialog('proDialog');
        return;
      }
      fileInput.click();
    });
    dropzone.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        dropzone.click();
      }
    });
    dropzone.addEventListener('dragover', (ev) => {
      ev.preventDefault();
      dropzone.classList.add('is-dragover');
    });
    dropzone.addEventListener('dragleave', () => {
      dropzone.classList.remove('is-dragover');
    });
    dropzone.addEventListener('drop', (ev) => {
      ev.preventDefault();
      dropzone.classList.remove('is-dragover');
      if (!state.license.isPro) {
        openDialog('proDialog');
        return;
      }
      const file = ev.dataTransfer?.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => processCsvText(String(reader.result || ''));
      reader.readAsText(file);
    });
    fileInput.addEventListener('change', () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => processCsvText(String(reader.result || ''));
      reader.readAsText(file);
      fileInput.value = '';
    });

    $('csvSampleBtn').addEventListener('click', () => {
      if (!state.license.isPro) {
        openDialog('proDialog');
        return;
      }
      processCsvText(cfg.SAMPLE_CSV);
    });

    $('csvExportBtn').addEventListener('click', () => {
      if (!state.csvAudit?.ok) return;
      const csvOut = engine.buildAuditCsv(state.csvAudit.rows);
      const blob = new Blob([csvOut], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'marginlens-profit-audit.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast(i18n.t(state.lang, 'toastCsvExported'));
    });

    $('csvPrintBtn').addEventListener('click', () => {
      if (!state.csvAudit?.ok) return;
      global.print();
    });

    // Header & Modal Controls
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

    // Language & Theme buttons inside Settings
    ['langEnBtn', 'langTrBtn'].forEach((id) => {
      $(id).addEventListener('click', () => {
        state.lang = $(id).dataset.lang;
        savePrefs();
        applyTranslations();
      });
    });

    ['themeDarkBtn', 'themeLightBtn', 'themeSystemBtn'].forEach((id) => {
      $(id).addEventListener('click', () => {
        applyTheme($(id).dataset.theme);
      });
    });

    // License Activation & Deactivation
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
      syncLicenseUi();
      renderSavedSkus();
      showToast(i18n.t(state.lang, 'toastLicenseDeactivated'));
    });
  }

  function init() {
    loadPrefs();
    $('settingsCheckoutLink').href = cfg.gumroad.checkoutUrl;
    $('proCheckoutLink').href = cfg.gumroad.checkoutUrl;

    applyTheme(state.theme);
    populateRegions();
    writeInputsToDom();
    bindEvents();
    processCsvText(cfg.SAMPLE_CSV, true);
    applyTranslations();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
