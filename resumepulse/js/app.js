(() => {
  'use strict';
  const {
    APP_CONFIG,
    detectLang,
    t,
    analyzeResumeAgainstJd,
    extractTextFromFile,
    getStoredLicense,
    clearStoredLicense,
    verifyLicenseKey,
    getSavedScans,
    saveScanEntry,
    deleteScanEntry,
    buildAiTailorPrompt,
    buildAuditMarkdownReport,
    downloadTextFile,
    DEMO_SAMPLES
  } = window.RP;

const state = {
  lang: localStorage.getItem('resumepulse_lang') || detectLang(),
  theme: localStorage.getItem('resumepulse_theme') || 'dark',
  license: getStoredLicense(),
  lastAnalysis: null
};

const el = {};

function cacheElements() {
  const ids = [
    'planPillBtn', 'historyBtn', 'langToggleBtn', 'themeToggleBtn', 'headerUpgradeBtn',
    'privacyPillText', 'heroTitle', 'heroSub', 'demoTechBtn', 'demoMarketingBtn',
    'resumeDropZone', 'resumeHeading', 'resumeWordCount', 'uploadPdfText', 'resumeFileInput', 'resumeInput',
    'jdHeading', 'jdWordCount', 'jdInput',
    'analyzeBtn', 'clearBtn',
    'resultsSection', 'scoreRingFill', 'scoreValue', 'scoreLabelText', 'scoreVerdict', 'scoreRolePreview',
    'saveScanBtn', 'printReportBtn', 'printReportText', 'exportMdBtn', 'exportMdText', 'dimensionsList',
    'keywordsTitle', 'copyMissingBtn', 'missingLabel', 'missingCountBadge', 'missingKeywordsList', 'unlockKeywordsBtn',
    'matchedLabel', 'matchedCountBadge', 'matchedKeywordsList',
    'bulletsTitle', 'metricsBadge', 'weakBulletsHeading', 'weakBulletsList', 'unlockBulletsBtn',
    'checksTitle', 'checksList',
    'aiTitle', 'aiDesc', 'aiPromptsGrid',
    'crossPromoTitle', 'crossPromoDesc', 'crossPromoLink', 'studioFooterText',
    'linkJobFill', 'linkPromptVault', 'linkScriptFlow',
    'historyDialog', 'historyTitle', 'historyFreeNote', 'historyList',
    'proDialog', 'proTitle', 'proSubtitle', 'proPerk1', 'proPerk2', 'proPerk3', 'proPerk4',
    'proBuyBox', 'buyProLink', 'haveKeyLabel', 'licenseInput', 'activateLicenseBtn',
    'proActiveBox', 'proActiveStatus', 'proActiveMeta', 'deactivateLicenseBtn',
    'toast'
  ];
  for (const id of ids) el[id] = document.getElementById(id);
}

function isPro() {
  return Boolean(state.license?.isPro);
}

let toastTimer = null;
function showToast(msg) {
  el.toast.textContent = msg;
  el.toast.classList.add('toast--visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.toast.classList.remove('toast--visible'), 2800);
}

function countWords(text) {
  return (String(text || '').trim().match(/\S+/g) || []).length;
}

function updateWordCounters() {
  const unit = t(state.lang, 'charsLabel');
  el.resumeWordCount.textContent = `${countWords(el.resumeInput.value)} ${unit}`;
  el.jdWordCount.textContent = `${countWords(el.jdInput.value)} ${unit}`;
}

function applyTheme() {
  document.documentElement.dataset.theme = state.theme;
}

function renderPlanUi() {
  const pro = isPro();
  const l = state.lang;
  el.planPillBtn.textContent = pro ? t(l, 'proBadge') : t(l, 'freeBadge');
  el.planPillBtn.className = `badge ${pro ? 'badge--pro' : 'badge--free'}`;
  el.headerUpgradeBtn.classList.toggle('hidden', pro);

  el.proBuyBox.classList.toggle('hidden', pro);
  el.proActiveBox.classList.toggle('hidden', !pro);
  if (pro) {
    el.proActiveMeta.textContent = state.license.email || state.license.key.slice(0, 10) + '••••';
  }

  for (const tag of document.querySelectorAll('.pro-tag')) {
    tag.classList.toggle('hidden', pro);
  }
}

function applyLocalization() {
  const l = state.lang;
  document.documentElement.lang = l;

  el.historyBtn.textContent = t(l, 'historyBtn');
  el.headerUpgradeBtn.textContent = t(l, 'upgradeBtn');
  el.langToggleBtn.textContent = l === 'tr' ? 'EN' : 'TR';
  el.privacyPillText.textContent = t(l, 'privacyPill');
  el.heroTitle.textContent = t(l, 'heroTitle');
  el.heroSub.textContent = t(l, 'heroSub');
  el.demoTechBtn.textContent = t(l, 'loadDemoTech');
  el.demoMarketingBtn.textContent = t(l, 'loadDemoMarketing');
  el.resumeHeading.textContent = t(l, 'resumeHeading');
  el.uploadPdfText.textContent = t(l, 'uploadPdfBtn');
  el.resumeInput.placeholder = t(l, 'resumePlaceholder');
  el.jdHeading.textContent = t(l, 'jdHeading');
  el.jdInput.placeholder = t(l, 'jdPlaceholder');
  el.analyzeBtn.textContent = t(l, 'analyzeBtn');
  el.clearBtn.textContent = t(l, 'clearBtn');

  el.scoreLabelText.textContent = t(l, 'scoreLabel');
  el.saveScanBtn.textContent = t(l, 'saveScanBtn');
  el.printReportText.textContent = t(l, 'exportReportBtn');
  el.exportMdText.textContent = t(l, 'exportMdBtn');

  el.keywordsTitle.textContent = t(l, 'keywordsTitle');
  el.copyMissingBtn.textContent = t(l, 'copyMissingBtn');
  el.missingLabel.textContent = t(l, 'missingLabel');
  el.matchedLabel.textContent = t(l, 'matchedLabel');

  el.bulletsTitle.textContent = t(l, 'bulletsTitle');
  el.weakBulletsHeading.textContent = t(l, 'weakBulletsHeading');
  el.checksTitle.textContent = t(l, 'checksTitle');

  el.aiTitle.textContent = t(l, 'aiTitle');
  el.aiDesc.textContent = t(l, 'aiDesc');

  el.crossPromoTitle.textContent = t(l, 'crossPromoTitle');
  el.crossPromoDesc.textContent = t(l, 'crossPromoDesc');
  el.crossPromoLink.textContent = t(l, 'crossPromoBtn');
  el.crossPromoLink.href = APP_CONFIG.alpovicTools.jobfillUrl;
  el.linkJobFill.href = APP_CONFIG.alpovicTools.jobfillUrl;
  el.linkPromptVault.href = APP_CONFIG.alpovicTools.promptvaultUrl;
  el.linkScriptFlow.href = APP_CONFIG.alpovicTools.scriptflowUrl;
  el.studioFooterText.textContent = t(l, 'studioFooter');

  el.historyTitle.textContent = t(l, 'historyTitle');
  el.historyFreeNote.textContent = t(l, 'historyFreeNote');

  el.proTitle.textContent = t(l, 'proTitle');
  el.proSubtitle.textContent = t(l, 'proSubtitle');
  el.proPerk1.textContent = t(l, 'proPerk1');
  el.proPerk2.textContent = t(l, 'proPerk2');
  el.proPerk3.textContent = t(l, 'proPerk3');
  el.proPerk4.textContent = t(l, 'proPerk4');
  el.buyProLink.textContent = t(l, 'buyProBtn');
  el.buyProLink.href = APP_CONFIG.gumroad.checkoutUrl;
  el.haveKeyLabel.textContent = t(l, 'haveKeyLabel');
  el.licenseInput.placeholder = t(l, 'licensePlaceholder');
  el.activateLicenseBtn.textContent = t(l, 'activateBtn');
  el.deactivateLicenseBtn.textContent = t(l, 'deactivateBtn');
  el.proActiveStatus.textContent = t(l, 'proActiveStatus');

  updateWordCounters();
  renderPlanUi();
  if (state.lastAnalysis) {
    renderAnalysisResults(state.lastAnalysis);
  }
}

function colorForScore(score) {
  if (score >= 80) return 'var(--ok)';
  if (score >= 60) return 'var(--accent)';
  if (score >= 45) return 'var(--warn)';
  return 'var(--danger)';
}

function renderAnalysisResults(analysis) {
  const l = state.lang;
  const pro = isPro();
  el.resultsSection.classList.remove('hidden');

  // Animated radial ring (circumference = 2 * pi * 58 ≈ 364.42)
  const circ = 364.42;
  const offset = circ * (1 - analysis.overallScore / 100);
  el.scoreRingFill.style.strokeDashoffset = String(offset);
  el.scoreRingFill.style.stroke = colorForScore(analysis.overallScore);
  el.scoreValue.textContent = String(analysis.overallScore);

  const verdictKey =
    analysis.overallScore >= 80
      ? 'verdictStrong'
      : analysis.overallScore >= 65
        ? 'verdictGood'
        : analysis.overallScore >= 45
          ? 'verdictFair'
          : 'verdictLow';
  el.scoreVerdict.textContent = t(l, verdictKey);
  el.scoreRolePreview.textContent = analysis.targetTitlePreview;

  // Dimensions bars
  el.dimensionsList.replaceChildren();
  const dims = [
    ['dimKeywords', analysis.dimensions.keywords],
    ['dimImpact', analysis.dimensions.impact],
    ['dimStructure', analysis.dimensions.structure],
    ['dimFormatting', analysis.dimensions.formatting],
    ['dimRole', analysis.dimensions.role]
  ];
  for (const [key, val] of dims) {
    const row = document.createElement('div');
    row.className = 'dim-row';
    const top = document.createElement('div');
    top.className = 'dim-row__top';
    const lbl = document.createElement('span');
    lbl.textContent = t(l, key);
    const num = document.createElement('span');
    num.textContent = `${val}/100`;
    top.append(lbl, num);

    const bar = document.createElement('div');
    bar.className = 'dim-bar';
    const fill = document.createElement('div');
    fill.className = 'dim-bar__fill';
    fill.style.width = `${val}%`;
    fill.style.background = colorForScore(val);
    bar.appendChild(fill);

    row.append(top, bar);
    el.dimensionsList.appendChild(row);
  }

  // Keywords
  el.missingCountBadge.textContent = String(analysis.missingKeywords.length);
  el.matchedCountBadge.textContent = String(analysis.matchedKeywords.length);

  el.missingKeywordsList.replaceChildren();
  const visibleMiss = pro
    ? analysis.missingKeywords
    : analysis.missingKeywords.slice(0, APP_CONFIG.limits.freeVisibleMissingKeywords);

  for (const kw of visibleMiss) {
    const pill = document.createElement('span');
    pill.className = 'kw-pill kw-pill--miss';
    const name = document.createElement('span');
    name.textContent = kw.term;
    const cnt = document.createElement('span');
    cnt.className = 'kw-pill__count';
    cnt.textContent = `${kw.jdCount}×`;
    pill.append(name, cnt);
    el.missingKeywordsList.appendChild(pill);
  }

  const hiddenMissCount = analysis.missingKeywords.length - visibleMiss.length;
  if (hiddenMissCount > 0) {
    el.unlockKeywordsBtn.classList.remove('hidden');
    el.unlockKeywordsBtn.textContent = `🔒 +${hiddenMissCount} ${t(l, 'unlockMoreKeywords')}`;
  } else {
    el.unlockKeywordsBtn.classList.add('hidden');
  }

  el.matchedKeywordsList.replaceChildren();
  for (const kw of analysis.matchedKeywords) {
    const pill = document.createElement('span');
    pill.className = 'kw-pill kw-pill--ok';
    pill.textContent = `✓ ${kw.term}`;
    el.matchedKeywordsList.appendChild(pill);
  }

  // Weak bullets
  el.metricsBadge.textContent = `${analysis.metricCount} ${t(l, 'metricsFound')}`;
  el.weakBulletsList.replaceChildren();
  if (analysis.weakBullets.length === 0) {
    const okMsg = document.createElement('p');
    okMsg.className = 'card__sub';
    okMsg.textContent = t(l, 'noWeakBullets');
    el.weakBulletsList.appendChild(okMsg);
    el.unlockBulletsBtn.classList.add('hidden');
  } else {
    const visibleBullets = pro
      ? analysis.weakBullets
      : analysis.weakBullets.slice(0, APP_CONFIG.limits.freeVisibleWeakBullets);
    for (const item of visibleBullets) {
      const box = document.createElement('div');
      box.className = 'bullet-item';
      const lineEl = document.createElement('div');
      lineEl.className = 'bullet-item__line';
      lineEl.textContent = `“${item.line}”`;
      const tipEl = document.createElement('div');
      tipEl.className = 'bullet-item__tip';
      tipEl.textContent = item.reason;
      box.append(lineEl, tipEl);
      el.weakBulletsList.appendChild(box);
    }
    const hiddenBullets = analysis.weakBullets.length - visibleBullets.length;
    if (hiddenBullets > 0) {
      el.unlockBulletsBtn.classList.remove('hidden');
      el.unlockBulletsBtn.textContent = `🔒 +${hiddenBullets} ${t(l, 'unlockMoreBullets')}`;
    } else {
      el.unlockBulletsBtn.classList.add('hidden');
    }
  }

  // Technical checks
  el.checksList.replaceChildren();
  for (const chk of analysis.checks) {
    const row = document.createElement('div');
    row.className = 'check-item';
    const icon = document.createElement('span');
    icon.className = `check-icon ${chk.pass ? 'check-icon--ok' : 'check-icon--warn'}`;
    icon.textContent = chk.pass ? '✓' : '!';
    const body = document.createElement('div');
    const lbl = document.createElement('div');
    lbl.className = 'check-item__label';
    lbl.textContent = chk.label;
    const det = document.createElement('div');
    det.className = 'check-item__detail';
    det.textContent = chk.detail;
    body.append(lbl, det);
    row.append(icon, body);
    el.checksList.appendChild(row);
  }

  // AI Tailor cards
  el.aiPromptsGrid.replaceChildren();
  const promptDefs = [
    { kind: 'tailor', titleKey: 'aiPrompt1Title', descKey: 'aiPrompt1Desc' },
    { kind: 'bullets', titleKey: 'aiPrompt2Title', descKey: 'aiPrompt2Desc' },
    { kind: 'cover', titleKey: 'aiPrompt3Title', descKey: 'aiPrompt3Desc' },
    { kind: 'interview', titleKey: 'aiPrompt4Title', descKey: 'aiPrompt4Desc' }
  ];

  const aiSites = [
    { name: 'ChatGPT', url: 'https://chatgpt.com/' },
    { name: 'Claude', url: 'https://claude.ai/new' },
    { name: 'Gemini', url: 'https://gemini.google.com/app' }
  ];

  for (const def of promptDefs) {
    const card = document.createElement('div');
    card.className = 'ai-card';
    const h = document.createElement('h4');
    h.className = 'ai-card__title';
    h.textContent = t(l, def.titleKey);
    const p = document.createElement('p');
    p.className = 'ai-card__desc';
    p.textContent = t(l, def.descKey);

    const actions = document.createElement('div');
    actions.className = 'ai-card__actions';

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'btn btn--primary btn--xs';
    copyBtn.textContent = pro ? t(l, 'aiCopyBtn') : `🔒 ${t(l, 'aiCopyBtn')}`;
    copyBtn.addEventListener('click', async () => {
      if (!isPro()) {
        el.proDialog.showModal();
        return;
      }
      const prompt = buildAiTailorPrompt(def.kind, {
        resume: el.resumeInput.value,
        jd: el.jdInput.value,
        analysis,
        lang: state.lang
      });
      await navigator.clipboard.writeText(prompt);
      showToast(t(state.lang, 'toastCopied'));
    });
    actions.appendChild(copyBtn);

    for (const site of aiSites) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn btn--secondary btn--xs';
      b.textContent = site.name;
      b.addEventListener('click', async () => {
        if (!isPro()) {
          el.proDialog.showModal();
          return;
        }
        const prompt = buildAiTailorPrompt(def.kind, {
          resume: el.resumeInput.value,
          jd: el.jdInput.value,
          analysis,
          lang: state.lang
        });
        await navigator.clipboard.writeText(prompt);
        window.open(site.url, '_blank', 'noopener,noreferrer');
        showToast(`${t(state.lang, 'toastOpenedAi')} ${site.name}`);
      });
      actions.appendChild(b);
    }

    card.append(h, p, actions);
    el.aiPromptsGrid.appendChild(card);
  }
}

function renderHistoryModal() {
  const scans = getSavedScans();
  el.historyFreeNote.classList.toggle('hidden', isPro());
  el.historyList.replaceChildren();

  if (scans.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'modal__sub';
    empty.textContent = t(state.lang, 'historyEmpty');
    el.historyList.appendChild(empty);
    return;
  }

  for (const scan of scans) {
    const row = document.createElement('div');
    row.className = 'history-row';

    const sc = document.createElement('span');
    sc.className = 'history-row__score';
    sc.textContent = `${scan.score}/100`;

    const meta = document.createElement('div');
    meta.className = 'history-row__meta';
    const title = document.createElement('div');
    title.className = 'history-row__title';
    title.textContent = scan.role;
    const dt = document.createElement('div');
    dt.className = 'history-row__date';
    dt.textContent = new Date(scan.savedAt).toLocaleString();
    meta.append(title, dt);

    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'btn btn--ghost btn--xs';
    del.textContent = t(state.lang, 'deleteBtn');
    del.addEventListener('click', () => {
      deleteScanEntry(scan.id);
      renderHistoryModal();
    });

    row.append(sc, meta, del);
    el.historyList.appendChild(row);
  }
}

function runAnalysis() {
  const resume = el.resumeInput.value.trim();
  const jd = el.jdInput.value.trim();
  if (!resume || !jd) {
    showToast(t(state.lang, 'needBothToast'));
    return;
  }
  state.lastAnalysis = analyzeResumeAgainstJd(resume, jd, state.lang);
  renderAnalysisResults(state.lastAnalysis);
  el.resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function handleFileUpload(file) {
  if (!file) return;
  try {
    const text = await extractTextFromFile(file);
    el.resumeInput.value = text;
    updateWordCounters();
    showToast(t(state.lang, 'pdfLoadedToast'));
  } catch (err) {
    console.warn('PDF read error:', err);
    showToast(t(state.lang, 'pdfErrorToast'));
  }
}

function setupDialogDismiss(dialog) {
  dialog.addEventListener('click', (ev) => {
    if (ev.target === dialog) dialog.close();
  });
  for (const btn of dialog.querySelectorAll('[data-close-dialog]')) {
    btn.addEventListener('click', () => dialog.close());
  }
}

function bindEvents() {
  el.resumeInput.addEventListener('input', updateWordCounters);
  el.jdInput.addEventListener('input', updateWordCounters);

  el.resumeFileInput.addEventListener('change', async (ev) => {
    await handleFileUpload(ev.target.files?.[0]);
    ev.target.value = '';
  });

  // Drag & drop PDF/TXT support
  el.resumeDropZone.addEventListener('dragover', (ev) => {
    ev.preventDefault();
    el.resumeDropZone.classList.add('input-card--drag');
  });
  el.resumeDropZone.addEventListener('dragleave', () => {
    el.resumeDropZone.classList.remove('input-card--drag');
  });
  el.resumeDropZone.addEventListener('drop', async (ev) => {
    ev.preventDefault();
    el.resumeDropZone.classList.remove('input-card--drag');
    await handleFileUpload(ev.dataTransfer?.files?.[0]);
  });

  el.demoTechBtn.addEventListener('click', () => {
    el.resumeInput.value = DEMO_SAMPLES.tech.resume;
    el.jdInput.value = DEMO_SAMPLES.tech.jd;
    updateWordCounters();
    runAnalysis();
  });

  el.demoMarketingBtn.addEventListener('click', () => {
    el.resumeInput.value = DEMO_SAMPLES.marketing.resume;
    el.jdInput.value = DEMO_SAMPLES.marketing.jd;
    updateWordCounters();
    runAnalysis();
  });

  el.analyzeBtn.addEventListener('click', runAnalysis);
  el.clearBtn.addEventListener('click', () => {
    el.resumeInput.value = '';
    el.jdInput.value = '';
    state.lastAnalysis = null;
    el.resultsSection.classList.add('hidden');
    updateWordCounters();
  });

  el.copyMissingBtn.addEventListener('click', async () => {
    if (!state.lastAnalysis) return;
    const list = isPro()
      ? state.lastAnalysis.missingKeywords
      : state.lastAnalysis.missingKeywords.slice(0, APP_CONFIG.limits.freeVisibleMissingKeywords);
    await navigator.clipboard.writeText(list.map((k) => k.term).join(', '));
    showToast(t(state.lang, 'toastCopied'));
  });

  el.unlockKeywordsBtn.addEventListener('click', () => el.proDialog.showModal());
  el.unlockBulletsBtn.addEventListener('click', () => el.proDialog.showModal());

  el.saveScanBtn.addEventListener('click', () => {
    if (!state.lastAnalysis) return;
    const existing = getSavedScans();
    if (!isPro() && existing.length >= APP_CONFIG.limits.freeMaxSavedScans) {
      showToast(t(state.lang, 'toastScanLimit'));
      el.proDialog.showModal();
      return;
    }
    saveScanEntry({
      score: state.lastAnalysis.overallScore,
      role: state.lastAnalysis.targetTitlePreview
    });
    showToast(t(state.lang, 'toastSavedScan'));
  });

  el.printReportBtn.addEventListener('click', () => {
    if (!isPro()) {
      el.proDialog.showModal();
      return;
    }
    window.print();
  });

  el.exportMdBtn.addEventListener('click', () => {
    if (!isPro()) {
      el.proDialog.showModal();
      return;
    }
    if (!state.lastAnalysis) return;
    const md = buildAuditMarkdownReport(state.lastAnalysis);
    downloadTextFile('resumepulse-ats-audit.md', md);
    showToast(t(state.lang, 'toastExportMd'));
  });

  // Nav actions
  el.langToggleBtn.addEventListener('click', () => {
    state.lang = state.lang === 'tr' ? 'en' : 'tr';
    localStorage.setItem('resumepulse_lang', state.lang);
    applyLocalization();
  });

  el.themeToggleBtn.addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('resumepulse_theme', state.theme);
    applyTheme();
  });

  el.historyBtn.addEventListener('click', () => {
    renderHistoryModal();
    el.historyDialog.showModal();
  });

  el.planPillBtn.addEventListener('click', () => el.proDialog.showModal());
  el.headerUpgradeBtn.addEventListener('click', () => el.proDialog.showModal());

  el.activateLicenseBtn.addEventListener('click', async () => {
    const key = el.licenseInput.value.trim();
    if (!key) return;
    el.activateLicenseBtn.disabled = true;
    try {
      const res = await verifyLicenseKey(key);
      if (res.ok) {
        state.license = res.license;
        el.licenseInput.value = '';
        renderPlanUi();
        if (state.lastAnalysis) renderAnalysisResults(state.lastAnalysis);
        showToast(t(state.lang, 'toastLicenseOk'));
      } else if (res.code === 'NOT_CONFIGURED') {
        showToast(t(state.lang, 'toastLicenseNotCfg'));
      } else {
        showToast(t(state.lang, 'toastLicenseErr'));
      }
    } finally {
      el.activateLicenseBtn.disabled = false;
    }
  });

  el.deactivateLicenseBtn.addEventListener('click', () => {
    state.license = clearStoredLicense();
    renderPlanUi();
    if (state.lastAnalysis) renderAnalysisResults(state.lastAnalysis);
  });

  setupDialogDismiss(el.historyDialog);
  setupDialogDismiss(el.proDialog);
}

cacheElements();
applyTheme();
applyLocalization();
bindEvents();
})();
