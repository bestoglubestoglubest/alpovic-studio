(function (global) {
  'use strict';

  const PREFS_KEY = 'pausecut_prefs_v1';
  const FREE_EXPORTS_KEY = 'pausecut_free_exports_v1';

  const cfg = global.PAUSECUT_CONFIG;
  const i18n = global.PAUSECUT_I18N;
  const licApi = global.PAUSECUT_LICENSE;
  const engine = global.PAUSECUT_AUDIO;

  const state = {
    lang: i18n.detectDefaultLang(),
    theme: 'dark',
    license: licApi.getStoredLicense(),
    fileName: '',
    audioCtx: null,
    sourceBuffer: null,
    monoSamples: null,
    waveformPeaks: null,
    processedBuffer: null,
    processedDirty: true,
    restoredCutIds: new Set(),
    analysis: {
      cuts: [],
      kept: [],
      stats: { origSec: 0, finalSec: 0, savedSec: 0, savedPct: 0, cutCount: 0 }
    },
    settings: {
      thresholdDb: -32,
      minSilenceMs: 400,
      paddingMs: 80,
      crossfadeMs: 10,
      presetId: 'podcast',
      useEq: true,
      useComp: true,
      useNorm: true
    },
    playback: {
      mode: 'idle', // 'idle' | 'orig' | 'proc'
      lastMode: 'proc',
      pausedAtSec: 0,
      sourceNode: null,
      startedAtCtx: 0,
      offsetSec: 0,
      durationSec: 0,
      rafId: null
    },
    hoverSec: null,
    batchFiles: []
  };

  let toastTimer = null;

  function $(id) {
    return document.getElementById(id);
  }

  function ensureAudioCtx() {
    if (!state.audioCtx) {
      const Ctx = global.AudioContext || global.webkitAudioContext;
      state.audioCtx = new Ctx();
    }
    if (state.audioCtx.state === 'suspended') {
      state.audioCtx.resume();
    }
    return state.audioCtx;
  }

  function formatTime(sec) {
    const s = Math.max(0, Number(sec) || 0);
    const mm = Math.floor(s / 60);
    const rem = s - mm * 60;
    const ss = Math.floor(rem);
    const tenths = Math.floor((rem - ss) * 10);
    return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}.${tenths}`;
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
      localStorage.setItem('pausecut_color_scheme', state.theme);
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
    drawWaveform();
  }

  function syncPlayPauseButton() {
    const btn = $('playPauseBtn');
    if (!btn) return;
    const isPlaying = state.playback.mode !== 'idle';
    btn.textContent = i18n.t(state.lang, isPlaying ? 'pauseBtn' : 'startBtn');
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
    syncPlayPauseButton();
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

    $('masterGateWrap').classList.toggle('is-locked', !isPro);
    syncExportQuotaUi();
  }

  function stopPlayback(keepPausePos) {
    const savedPos = keepPausePos ? getCurrentPlayheadSec() : 0;
    if (state.playback.rafId) {
      cancelAnimationFrame(state.playback.rafId);
      state.playback.rafId = null;
    }
    if (state.playback.sourceNode) {
      try {
        state.playback.sourceNode.onended = null;
        state.playback.sourceNode.stop();
        state.playback.sourceNode.disconnect();
      } catch {
        // ignore
      }
      state.playback.sourceNode = null;
    }
    state.playback.mode = 'idle';
    state.playback.pausedAtSec = keepPausePos ? savedPos : 0;
    $('playModePill').textContent = keepPausePos ? 'PAUSED' : 'IDLE';
    syncPlayPauseButton();
    updateTimecode(state.playback.pausedAtSec, keepPausePos ? state.playback.durationSec : state.analysis.stats.origSec);
    drawWaveform();
  }

  function pausePlayback() {
    if (state.playback.mode === 'idle') return;
    stopPlayback(true);
  }

  function togglePlayPause() {
    if (!state.sourceBuffer) return;
    if (state.playback.mode !== 'idle') {
      pausePlayback();
    } else {
      const mode = state.playback.lastMode || 'proc';
      startPlayback(mode, state.playback.pausedAtSec || 0);
    }
  }

  function updateTimecode(curSec, totalSec) {
    $('timecodeText').textContent = `${formatTime(curSec)} / ${formatTime(totalSec)}`;
  }

  function getCurrentPlayheadSec() {
    if (state.playback.mode === 'idle' || !state.audioCtx) return 0;
    const elapsed = state.audioCtx.currentTime - state.playback.startedAtCtx;
    return Math.min(state.playback.durationSec, Math.max(0, state.playback.offsetSec + elapsed));
  }

  // Map processed playback time back to original timeline so playhead jumps cleanly across red cuts!
  function mapProcessedTimeToOriginalSec(procSec) {
    let acc = 0;
    for (const seg of state.analysis.kept) {
      const len = seg.endSec - seg.startSec;
      if (procSec <= acc + len) {
        return seg.startSec + (procSec - acc);
      }
      acc += len;
    }
    return state.analysis.stats.origSec;
  }

  function drawWaveform() {
    const canvas = $('waveformCanvas');
    if (!canvas) return;
    const dpr = Math.max(1, Math.min(2, global.devicePixelRatio || 1));
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(300, Math.round(rect.width || 1040));
    const cssH = Math.max(180, Math.round(rect.height || 210));
    if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
    }

    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.scale(dpr, dpr);

    const isLight =
      document.documentElement.dataset.theme === 'light' ||
      (!document.documentElement.dataset.theme && global.matchMedia('(prefers-color-scheme: light)').matches);

    ctx.fillStyle = isLight ? '#edf1f8' : '#151e2c';
    ctx.fillRect(0, 0, cssW, cssH);

    const midY = cssH / 2;
    ctx.strokeStyle = isLight ? 'rgba(15, 23, 42, 0.12)' : 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, midY);
    ctx.lineTo(cssW, midY);
    ctx.stroke();

    const peaks = state.waveformPeaks;
    const totalSec = state.analysis.stats.origSec;
    if (!peaks || totalSec <= 0) {
      ctx.fillStyle = isLight ? '#53647d' : '#93a4be';
      ctx.font = '600 14px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        state.lang === 'tr' ? 'Ses yükle veya "18 sn Demo Ses Yükle" butonuna tıkla' : 'Drop an audio file or click "Load 18s Demo Speech"',
        cssW / 2,
        midY - 8
      );
      ctx.restore();
      return;
    }

    // 1. Draw Silence Cut Regions (red for active cut, amber dashed for restored)
    for (const c of state.analysis.cuts) {
      const x1 = (c.startSec / totalSec) * cssW;
      const x2 = (c.endSec / totalSec) * cssW;
      const w = Math.max(2, x2 - x1);
      if (c.restored) {
        ctx.fillStyle = 'rgba(245, 158, 11, 0.18)';
        ctx.fillRect(x1, 0, w, cssH);
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.65)';
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(x1 + 0.5, 1, w - 1, cssH - 2);
        ctx.setLineDash([]);
      } else {
        ctx.fillStyle = 'rgba(239, 68, 68, 0.22)';
        ctx.fillRect(x1, 0, w, cssH);
        ctx.fillStyle = 'rgba(239, 68, 68, 0.85)';
        ctx.fillRect(x1, 0, w, 3);
      }
    }

    // 2. Draw Threshold Guide Lines
    const threshAmp = Math.min(0.95, engine.dbToLinear(state.settings.thresholdDb));
    const threshPx = threshAmp * (cssH * 0.44);
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.45)';
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(0, midY - threshPx);
    ctx.lineTo(cssW, midY - threshPx);
    ctx.moveTo(0, midY + threshPx);
    ctx.lineTo(cssW, midY + threshPx);
    ctx.stroke();
    ctx.setLineDash([]);

    // 3. Draw Waveform Bars
    const n = peaks.length;
    const barW = cssW / n;
    for (let i = 0; i < n; i += 1) {
      const tSec = ((i + 0.5) / n) * totalSec;
      const inCut = state.analysis.cuts.some((c) => !c.restored && tSec >= c.startSec && tSec <= c.endSec);
      const amp = Math.min(1, peaks[i]);
      const h = Math.max(2, amp * (cssH * 0.86));
      ctx.fillStyle = inCut ? 'rgba(239, 68, 68, 0.55)' : isLight ? '#0d9488' : '#14b8a6';
      ctx.fillRect(i * barW, midY - h / 2, Math.max(1, barW - 0.5), h);
    }

    // 4. Draw Playhead Needle
    if (state.playback.mode !== 'idle') {
      const curPlay = getCurrentPlayheadSec();
      const origPos = state.playback.mode === 'proc' ? mapProcessedTimeToOriginalSec(curPlay) : curPlay;
      const px = (origPos / totalSec) * cssW;
      ctx.strokeStyle = isLight ? '#0f172a' : '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, cssH);
      ctx.stroke();
    }

    // 5. Hover Scrub Line & Context Tooltip Pill
    if (state.hoverSec !== null && totalSec > 0) {
      const hx = (state.hoverSec / totalSec) * cssW;
      ctx.strokeStyle = isLight ? 'rgba(15, 23, 42, 0.35)' : 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(hx, 0);
      ctx.lineTo(hx, cssH);
      ctx.stroke();

      const hit = state.analysis.cuts.find((c) => state.hoverSec >= c.startSec && state.hoverSec <= c.endSec);
      const label = hit
        ? `${i18n.t(state.lang, hit.restored ? 'hoverRecut' : 'hoverRestore')} (${(hit.endSec - hit.startSec).toFixed(2)}s)`
        : formatTime(state.hoverSec);
      ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
      const tw = ctx.measureText(label).width + 16;
      const boxX = Math.max(8, Math.min(cssW - tw - 8, hx - tw / 2));
      ctx.fillStyle = isLight ? 'rgba(15, 23, 42, 0.88)' : 'rgba(12, 16, 24, 0.9)';
      ctx.fillRect(boxX, 8, tw, 24);
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'left';
      ctx.fillText(label, boxX + 8, 24);
    }

    ctx.restore();
  }

  function runAnalysisAndRender() {
    if (!state.monoSamples || !state.sourceBuffer) return;
    state.analysis = engine.detectSilenceRegions(
      state.monoSamples,
      state.sourceBuffer.sampleRate,
      state.settings,
      state.restoredCutIds
    );
    state.processedDirty = true;

    const s = state.analysis.stats;
    $('statOrigVal').textContent = formatTime(s.origSec);
    $('statFinalVal').textContent = formatTime(s.finalSec);
    $('statSavedVal').textContent = `${s.savedSec.toFixed(1)}s (${s.savedPct.toFixed(0)}%)`;
    $('statCutsVal').textContent = String(s.cutCount);

    if (state.playback.mode === 'idle') {
      updateTimecode(0, s.origSec);
    }
    drawWaveform();
  }

  function setAudioLoadedState(hasAudio) {
    ['playOrigBtn', 'playProcBtn', 'playPauseBtn', 'stopBtn', 'autoTuneBtn', 'exportWavBtn', 'exportEdlBtn', 'exportLabelsBtn'].forEach((id) => {
      $(id).disabled = !hasAudio;
    });
  }

  function loadAudioBuffer(buffer, displayName) {
    stopPlayback();
    state.sourceBuffer = buffer;
    state.fileName = displayName;
    state.restoredCutIds.clear();
    state.monoSamples = engine.extractMonoSamples(buffer);
    state.waveformPeaks = engine.computeWaveformPeaks(state.monoSamples, 720);
    state.processedBuffer = null;
    state.processedDirty = true;

    $('activeFileBadge').textContent = `${displayName} (${formatTime(buffer.duration)})`;
    const meter = engine.measureLoudnessDb(state.monoSamples);
    const lBadge = $('loudnessBadge');
    lBadge.textContent = `RMS ${meter.rmsDb.toFixed(1)} dB · Peak ${meter.peakDb.toFixed(1)} dB`;
    lBadge.hidden = false;
    setAudioLoadedState(true);
    runAnalysisAndRender();

    if (!state.license.isPro && buffer.duration > cfg.FREE_MAX_SECONDS) {
      showToast(i18n.t(state.lang, 'toastFreeCap'));
    }
  }

  async function ensureProcessedBuffer() {
    if (!state.processedDirty && state.processedBuffer) {
      return state.processedBuffer;
    }
    const ctx = ensureAudioCtx();
    const isPro = Boolean(state.license?.isPro);
    const preset = cfg.MASTER_PRESETS[state.settings.presetId] || cfg.MASTER_PRESETS.podcast;
    state.processedBuffer = await engine.renderProcessedAudioBuffer(ctx, state.sourceBuffer, state.analysis.kept, {
      crossfadeMs: state.settings.crossfadeMs,
      enableMastering: isPro,
      preset,
      useEq: state.settings.useEq,
      useComp: state.settings.useComp,
      useNorm: state.settings.useNorm
    });
    state.processedDirty = false;
    return state.processedBuffer;
  }

  async function startPlayback(mode, startOffsetSec) {
    if (!state.sourceBuffer) return;
    stopPlayback(false);
    const ctx = ensureAudioCtx();

    let buf = state.sourceBuffer;
    if (mode === 'proc') {
      $('playProcBtn').disabled = true;
      $('playPauseBtn').disabled = true;
      buf = await ensureProcessedBuffer();
      $('playProcBtn').disabled = false;
      $('playPauseBtn').disabled = false;
    }

    const offset = Math.max(0, Math.min(Math.max(0, buf.duration - 0.05), Number(startOffsetSec) || 0));
    const node = ctx.createBufferSource();
    node.buffer = buf;
    node.connect(ctx.destination);
    node.onended = () => {
      if (state.playback.sourceNode === node) {
        stopPlayback(false);
      }
    };

    state.playback.mode = mode;
    state.playback.lastMode = mode;
    state.playback.pausedAtSec = 0;
    state.playback.sourceNode = node;
    state.playback.startedAtCtx = ctx.currentTime;
    state.playback.offsetSec = offset;
    state.playback.durationSec = buf.duration;

    $('playModePill').textContent = mode === 'proc' ? 'CUT + MASTER' : 'ORIGINAL';
    syncPlayPauseButton();
    node.start(0, offset);

    function tick() {
      if (state.playback.mode === 'idle') return;
      const cur = getCurrentPlayheadSec();
      updateTimecode(cur, state.playback.durationSec);
      drawWaveform();
      state.playback.rafId = requestAnimationFrame(tick);
    }
    state.playback.rafId = requestAnimationFrame(tick);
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

  function baseFileName(name) {
    return String(name || 'pausecut-audio').replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_\-]/g, '_');
  }

  async function handleExportWav() {
    if (!state.sourceBuffer) return;
    if (!state.license.isPro && state.sourceBuffer.duration > cfg.FREE_MAX_SECONDS) {
      showToast(i18n.t(state.lang, 'toastFreeCap'));
      openDialog('proDialog');
      return;
    }
    if (!state.license.isPro && getFreeExportsRemaining() <= 0) {
      showToast(i18n.t(state.lang, 'toastExportLimit'));
      openDialog('proDialog');
      return;
    }

    const btn = $('exportWavBtn');
    const lbl = $('exportWavLabel');
    btn.disabled = true;
    if (lbl) lbl.textContent = i18n.t(state.lang, 'renderingBtn');

    try {
      const proc = await ensureProcessedBuffer();
      const channels = [];
      for (let c = 0; c < proc.numberOfChannels; c += 1) {
        channels.push(proc.getChannelData(c));
      }
      const wavBuf = engine.encodeWav16(channels, proc.sampleRate);
      downloadBlob(new Blob([wavBuf], { type: 'audio/wav' }), `${baseFileName(state.fileName)}_pausecut.wav`);
      if (!state.license.isPro) {
        incrementFreeExportsUsed();
        syncExportQuotaUi();
      }
      showToast(i18n.t(state.lang, 'toastExportedWav'));
    } finally {
      btn.disabled = false;
      if (lbl) lbl.textContent = i18n.t(state.lang, 'exportWavBtn');
    }
  }

  function handleExportEdl() {
    if (!state.sourceBuffer) return;
    if (!state.license.isPro) {
      openDialog('proDialog');
      return;
    }
    const edl = engine.buildEdl(baseFileName(state.fileName), state.analysis.kept, 30);
    downloadBlob(new Blob([edl], { type: 'text/plain;charset=utf-8' }), `${baseFileName(state.fileName)}_pausecut.edl`);
    showToast(i18n.t(state.lang, 'toastExportedEdl'));
  }

  function handleExportLabels() {
    if (!state.sourceBuffer) return;
    if (!state.license.isPro) {
      openDialog('proDialog');
      return;
    }
    const txt = engine.buildAudacityLabels(state.analysis.kept, state.analysis.cuts);
    downloadBlob(new Blob([txt], { type: 'text/plain;charset=utf-8' }), `${baseFileName(state.fileName)}_markers.txt`);
    showToast(i18n.t(state.lang, 'toastExportedLabels'));
  }

  async function decodeFile(file) {
    const ctx = ensureAudioCtx();
    const arr = await file.arrayBuffer();
    return ctx.decodeAudioData(arr);
  }

  function renderBatchQueue() {
    const card = $('batchQueueCard');
    const list = $('batchFileList');
    if (state.batchFiles.length < 2) {
      card.hidden = true;
      return;
    }
    card.hidden = false;
    $('batchCountBadge').textContent = String(state.batchFiles.length);
    list.textContent = '';
    for (const item of state.batchFiles) {
      const chip = document.createElement('span');
      chip.className = `batch-chip${item.done ? ' is-done' : ''}`;
      chip.textContent = item.done ? `✓ ${item.file.name}` : item.file.name;
      list.appendChild(chip);
    }
  }

  async function handleIncomingFiles(fileList) {
    const files = Array.from(fileList || []).filter((f) => f && f.size > 0);
    if (files.length === 0) return;

    if (files.length > 1) {
      if (!state.license.isPro) {
        openDialog('proDialog');
      } else {
        state.batchFiles = files.map((f) => ({ file: f, done: false }));
        renderBatchQueue();
      }
    } else {
      state.batchFiles = [];
      renderBatchQueue();
    }

    try {
      const decoded = await decodeFile(files[0]);
      loadAudioBuffer(decoded, files[0].name);
      showToast(i18n.t(state.lang, 'toastFileLoaded'));
    } catch {
      showToast(i18n.t(state.lang, 'toastDecodeErr'));
    }
  }

  async function handleBatchProcess() {
    if (!state.license.isPro) {
      openDialog('proDialog');
      return;
    }
    const btn = $('batchProcessBtn');
    btn.disabled = true;
    const ctx = ensureAudioCtx();
    const preset = cfg.MASTER_PRESETS[state.settings.presetId] || cfg.MASTER_PRESETS.podcast;

    try {
      for (const item of state.batchFiles) {
        const buf = await decodeFile(item.file);
        const mono = engine.extractMonoSamples(buf);
        const analysis = engine.detectSilenceRegions(mono, buf.sampleRate, state.settings, null);
        const proc = await engine.renderProcessedAudioBuffer(ctx, buf, analysis.kept, {
          crossfadeMs: state.settings.crossfadeMs,
          enableMastering: true,
          preset,
          useEq: state.settings.useEq,
          useComp: state.settings.useComp,
          useNorm: state.settings.useNorm
        });
        const channels = [];
        for (let c = 0; c < proc.numberOfChannels; c += 1) {
          channels.push(proc.getChannelData(c));
        }
        const wavBuf = engine.encodeWav16(channels, proc.sampleRate);
        downloadBlob(new Blob([wavBuf], { type: 'audio/wav' }), `${baseFileName(item.file.name)}_pausecut.wav`);
        item.done = true;
        renderBatchQueue();
      }
      showToast(i18n.t(state.lang, 'toastExportedWav'));
    } catch {
      showToast(i18n.t(state.lang, 'toastDecodeErr'));
    } finally {
      btn.disabled = false;
    }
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
      state.processedDirty = true;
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
    // Dropzone & Demo
    const dropzone = $('audioDropzone');
    const fileInput = $('audioFileInput');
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
      handleIncomingFiles(ev.dataTransfer?.files);
    });
    fileInput.addEventListener('change', () => {
      handleIncomingFiles(fileInput.files);
      fileInput.value = '';
    });

    $('loadDemoBtn').addEventListener('click', () => {
      const ctx = ensureAudioCtx();
      const demoBuf = engine.generateDemoSpeechBuffer(ctx);
      state.batchFiles = [];
      renderBatchQueue();
      loadAudioBuffer(demoBuf, 'demo-podcast-18s.wav');
      showToast(i18n.t(state.lang, 'toastDemoLoaded'));
    });

    $('batchProcessBtn').addEventListener('click', () => handleBatchProcess());
    $('batchClearBtn').addEventListener('click', () => {
      state.batchFiles = [];
      renderBatchQueue();
    });

    // Interactive Waveform Hover & Click: Toggle red cut OR seek playback
    const wfCanvas = $('waveformCanvas');
    wfCanvas.addEventListener('mousemove', (ev) => {
      const totalSec = state.analysis.stats.origSec;
      if (!state.sourceBuffer || totalSec <= 0) return;
      const rect = wfCanvas.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width));
      state.hoverSec = ratio * totalSec;
      drawWaveform();
    });
    wfCanvas.addEventListener('mouseleave', () => {
      if (state.hoverSec !== null) {
        state.hoverSec = null;
        drawWaveform();
      }
    });
    wfCanvas.addEventListener('click', (ev) => {
      const totalSec = state.analysis.stats.origSec;
      if (!state.sourceBuffer || totalSec <= 0) return;
      const rect = wfCanvas.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width));
      const clickedSec = ratio * totalSec;

      const hitCut = state.analysis.cuts.find((c) => clickedSec >= c.startSec && clickedSec <= c.endSec);
      if (hitCut) {
        if (state.restoredCutIds.has(hitCut.id)) {
          state.restoredCutIds.delete(hitCut.id);
        } else {
          state.restoredCutIds.add(hitCut.id);
        }
        if (state.playback.mode === 'proc') stopPlayback();
        runAnalysisAndRender();
      } else {
        startPlayback('orig', clickedSec);
      }
    });

    // Keyboard shortcuts (Space = toggle Play Cut / Stop, O = Play Original)
    document.addEventListener('keydown', (ev) => {
      const tag = (ev.target && ev.target.tagName) ? ev.target.tagName.toUpperCase() : '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if ($('settingsDialog').open || $('proDialog').open) return;
      if (!state.sourceBuffer) return;

      if (ev.code === 'Space') {
        ev.preventDefault();
        togglePlayPause();
      } else if (ev.key === 'o' || ev.key === 'O') {
        startPlayback('orig', 0);
      }
    });
    document.addEventListener('keyup', (ev) => {
      const tag = (ev.target && ev.target.tagName) ? ev.target.tagName.toUpperCase() : '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (ev.code === 'Space' && state.sourceBuffer && !$('settingsDialog').open && !$('proDialog').open) {
        ev.preventDefault();
      }
    });

    // Transport buttons
    $('playOrigBtn').addEventListener('click', () => startPlayback('orig', 0));
    $('playProcBtn').addEventListener('click', () => startPlayback('proc', 0));
    $('playPauseBtn').addEventListener('click', () => togglePlayPause());
    $('stopBtn').addEventListener('click', () => stopPlayback(false));

    // Silence detection sliders
    const syncSliders = () => {
      state.settings.thresholdDb = Number($('thresholdRange').value);
      state.settings.minSilenceMs = Number($('minSilenceRange').value);
      state.settings.paddingMs = Number($('paddingRange').value);
      state.settings.crossfadeMs = Number($('crossfadeRange').value);
      $('thresholdVal').textContent = `${state.settings.thresholdDb} dB`;
      $('minSilenceVal').textContent = `${state.settings.minSilenceMs} ms`;
      $('paddingVal').textContent = `${state.settings.paddingMs} ms`;
      $('crossfadeVal').textContent = `${state.settings.crossfadeMs} ms`;
      state.restoredCutIds.clear();
      if (state.playback.mode === 'proc') stopPlayback();
      runAnalysisAndRender();
    };
    ['thresholdRange', 'minSilenceRange', 'paddingRange', 'crossfadeRange'].forEach((id) => {
      $(id).addEventListener('input', () => syncSliders());
    });

    $('autoTuneBtn').addEventListener('click', () => {
      if (!state.monoSamples || !state.sourceBuffer) return;
      const autoDb = engine.estimateAutoThresholdDb(state.monoSamples, state.sourceBuffer.sampleRate);
      $('thresholdRange').value = String(autoDb);
      syncSliders();
      showToast(i18n.t(state.lang, 'toastAutoTuned'));
    });

    $('resetSlidersBtn').addEventListener('click', () => {
      $('thresholdRange').value = '-32';
      $('minSilenceRange').value = '400';
      $('paddingRange').value = '80';
      $('crossfadeRange').value = '10';
      syncSliders();
    });

    // Mastering presets & toggles (live A/B resume if playing processed track)
    const refreshLiveMastering = () => {
      state.processedDirty = true;
      if (state.playback.mode === 'proc') {
        const resumeAt = getCurrentPlayheadSec();
        startPlayback('proc', resumeAt);
      }
    };

    ['presetPodcastBtn', 'presetYoutubeBtn', 'presetVoiceoverBtn'].forEach((id) => {
      $(id).addEventListener('click', () => {
        state.settings.presetId = $(id).dataset.preset || 'podcast';
        ['presetPodcastBtn', 'presetYoutubeBtn', 'presetVoiceoverBtn'].forEach((bid) => {
          $(bid).classList.toggle('is-active', bid === id);
        });
        refreshLiveMastering();
      });
    });

    ['toggleEqCheck', 'toggleCompCheck', 'toggleNormCheck'].forEach((id) => {
      $(id).addEventListener('change', () => {
        state.settings.useEq = Boolean($('toggleEqCheck').checked);
        state.settings.useComp = Boolean($('toggleCompCheck').checked);
        state.settings.useNorm = Boolean($('toggleNormCheck').checked);
        refreshLiveMastering();
      });
    });

    // Exports
    $('exportWavBtn').addEventListener('click', () => handleExportWav());
    $('exportEdlBtn').addEventListener('click', () => handleExportEdl());
    $('exportLabelsBtn').addEventListener('click', () => handleExportLabels());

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
      state.processedDirty = true;
      syncLicenseUi();
      showToast(i18n.t(state.lang, 'toastLicenseDeactivated'));
    });

    global.addEventListener('resize', () => drawWaveform());
  }

  function init() {
    loadPrefs();
    $('settingsCheckoutLink').href = cfg.gumroad.checkoutUrl;
    $('proCheckoutLink').href = cfg.gumroad.checkoutUrl;
    applyTheme(state.theme);
    bindEvents();
    applyTranslations();
    drawWaveform();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
