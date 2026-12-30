(function (global) {
  'use strict';

  const TRANSLATIONS = {
    en: {
      subtitle: '1-Click Silence Remover & Studio Voice Polisher (100% Local)',
      freeBadge: 'FREE',
      proBadge: 'PRO',
      settings: 'Settings',

      // Upload & Demo
      dropTitle: 'Drop audio file here (MP3, WAV, M4A, OGG, WebM) or click to browse',
      dropSub: '100% local in your browser — your recordings never leave your device. Free up to 60s (2 free WAV exports); Pro unlocks unlimited length, exports & batch.',
      demoBtn: 'Load 18s Demo Speech',
      batchQueueTitle: 'Batch Queue',
      batchProcessBtn: 'Export All in Queue',
      batchClearBtn: 'Clear Queue',

      // Waveform & Transport
      waveformTitle: 'Interactive Waveform & Cut Map',
      waveformHint: 'Red regions will be cleanly removed with smooth crossfades. Click any red cut to keep/restore it.',
      playOrigBtn: 'Play Original',
      playProcBtn: 'Play Cut & Polished',
      startBtn: 'Start',
      pauseBtn: 'Pause',
      stopBtn: 'Stop',
      legendSpeech: 'Kept Speech',
      legendCut: 'Silence Cut',
      legendRestored: 'Restored',

      // 4 KPI Stats
      statOrig: 'Original Length',
      statFinal: 'After Silence Cut',
      statSaved: 'Time Saved',
      statCuts: 'Pauses Removed',

      // Silence Controls
      silenceTitle: 'Silence Detection & Splicing',
      thresholdLabel: 'Silence Threshold',
      minSilenceLabel: 'Minimum Pause Length',
      paddingLabel: 'Keep Breath Padding',
      crossfadeLabel: 'Splice Crossfade (Anti-Click)',
      autoTuneBtn: 'Auto-Detect Room Floor',
      resetSlidersBtn: 'Reset',
      hoverRestore: 'Click to keep this pause',
      hoverRecut: 'Click to cut this pause again',

      // Studio Mastering (Pro)
      masterTitle: 'Studio Voice Mastering',
      presetLabel: 'Voice Preset',
      presetPodcast: 'Podcast Warm',
      presetYoutube: 'YouTube Crisp',
      presetVoiceover: 'Voiceover Clean',
      toggleEq: '80 Hz Rumble Filter + Clarity EQ',
      toggleComp: 'Broadcast Dynamics Compressor',
      toggleNorm: 'Loudness Normalize (-14 LUFS / -1 dB)',

      // Exports
      exportTitle: 'Export Studio Output',
      exportWavBtn: 'Export Clean WAV',
      freeQuotaWord: 'Free',
      exportEdlBtn: 'Export EDL (Premiere / Resolve)',
      exportLabelsBtn: 'Export Markers (.txt)',
      renderingBtn: 'Rendering Audio…',

      // Settings & Pro Modal
      settingsTitle: 'Settings & Pro License',
      langLabel: 'Language',
      themeLabel: 'Theme',
      themeDark: 'Dark',
      themeLight: 'Light',
      themeSystem: 'System',
      licenseHeading: 'PauseCut Pro License',
      licenseDescFree: 'Free Plan — Silence removal up to 60s per file with 2 free WAV exports.',
      licenseDescPro: 'Pro Active — Unlimited length, unlimited WAV exports, Studio Voice Mastering, Batch Export & EDL/Marker timelines unlocked.',
      licensePlaceholder: 'Enter Gumroad license key…',
      activateBtn: 'Activate',
      verifyingBtn: 'Verifying…',
      deactivateBtn: 'Deactivate',
      getProBtn: 'Get Lifetime Pro on Gumroad',
      proModalTitle: 'Unlock PauseCut Pro',
      proModalSub: 'One-time $13.99 payment via Gumroad — zero subscriptions, 100% offline audio studio.',
      proPerk1: 'Unlimited Audio Length & WAV Exports — clean full 60-minute podcasts & lectures (Free limit: 60s & 2 free WAV exports)',
      proPerk2: 'Studio Voice Mastering — 80 Hz Rumble EQ, Broadcast Compressor & -14 LUFS Loudness',
      proPerk3: 'Batch Multi-File Queue — drop multiple clips and clean them all in one click',
      proPerk4: 'Premiere / DaVinci Resolve EDL & Audacity Marker Exports for non-destructive video edits',
      alreadyHaveKey: 'Already have a license key?',

      // Toasts & Alerts
      toastDemoLoaded: 'Demo speech track loaded — notice the 5 red silence gaps ready to cut!',
      toastFileLoaded: 'Audio decoded locally — silence cuts mapped cleanly.',
      toastFreeCap: 'This file is over 60 seconds. Unlock PauseCut Pro for unlimited audio length!',
      toastExportLimit: 'Free export limit reached (2/2). Unlock PauseCut Pro for unlimited WAV exports!',
      toastExportedWav: 'Clean WAV downloaded!',
      toastExportedEdl: 'Premiere / Resolve EDL cut list downloaded!',
      toastExportedLabels: 'Audacity / Chapter marker file downloaded!',
      toastAutoTuned: 'Threshold auto-tuned to your recording noise floor.',
      toastDecodeErr: 'Could not decode this audio file. Try WAV, MP3, M4A, or OGG.',
      toastLicenseOk: 'PauseCut Pro unlocked! Studio Mastering & unlimited exports active.',
      toastLicenseErr: 'Invalid license key.',
      toastLicenseNotCfg: 'Gumroad Product ID is not configured yet in config.js.',
      toastLicenseDeactivated: 'License removed from this browser.'
    },

    tr: {
      subtitle: '1-Tık Sessizlik Temizleyici & Stüdyo Ses Parlatıcı (%100 Yerel)',
      freeBadge: 'ÜCRETSİZ',
      proBadge: 'PRO',
      settings: 'Ayarlar',

      // Upload & Demo
      dropTitle: 'Ses dosyasını buraya sürükle (MP3, WAV, M4A, OGG, WebM) veya tıkla',
      dropSub: '%100 tarayıcında yerel çalışır — kayıtların sunucuya gitmez. Ücretsiz 60 sn’ye kadar (2 ücretsiz WAV indirme); Pro ile sınırsız süre, çıktı ve toplu işlem.',
      demoBtn: '18 sn Demo Ses Yükle',
      batchQueueTitle: 'Toplu İşlem Kuyruğu',
      batchProcessBtn: 'Kuyruktaki Tümünü Dışa Aktar',
      batchClearBtn: 'Kuyruğu Temizle',

      // Waveform & Transport
      waveformTitle: 'İnteraktif Dalga Formu & Kesim Haritası',
      waveformHint: 'Kırmızı bölgeler pürüzsüz geçişle kesilir. İstediğin kırmızı bölgeye tıklayıp kesimden çıkarabilirsin.',
      playOrigBtn: 'Orijinali Dinle',
      playProcBtn: 'Kesilmiş & Parlatılmış Dinle',
      startBtn: 'Başlat',
      pauseBtn: 'Duraklat',
      stopBtn: 'Durdur',
      legendSpeech: 'Konuşma',
      legendCut: 'Kesilen Sessizlik',
      legendRestored: 'Korunan',

      // 4 KPI Stats
      statOrig: 'Orijinal Süre',
      statFinal: 'Kesim Sonrası',
      statSaved: 'Kazanılan Süre',
      statCuts: 'Kesilen Boşluk',

      // Silence Controls
      silenceTitle: 'Sessizlik Algılama & Birleştirme',
      thresholdLabel: 'Sessizlik Eşiği',
      minSilenceLabel: 'Minimum Sessizlik Süresi',
      paddingLabel: 'Doğal Nefes Payı',
      crossfadeLabel: 'Geçiş Yumuşatma (Çıtırtısız)',
      autoTuneBtn: 'Dip Gürültüsüne Göre Otomatik Ayarla',
      resetSlidersBtn: 'Sıfırla',
      hoverRestore: 'Bu boşluğu korumak için tıkla',
      hoverRecut: 'Bu boşluğu tekrar kesmek için tıkla',

      // Studio Mastering (Pro)
      masterTitle: 'Stüdyo Ses Parlatma (Mastering)',
      presetLabel: 'Ses Profili',
      presetPodcast: 'Podcast Sıcak',
      presetYoutube: 'YouTube Net',
      presetVoiceover: 'Dış Ses Temiz',
      toggleEq: '80 Hz Dip Filtresi + Netlik EQ',
      toggleComp: 'Yayın Dinamik Kompresör',
      toggleNorm: 'Ses Seviyesi Eşitleme (-14 LUFS / -1 dB)',

      // Exports
      exportTitle: 'Stüdyo Çıktısı Al',
      exportWavBtn: 'Temiz WAV İndir',
      freeQuotaWord: 'Ücretsiz',
      exportEdlBtn: 'EDL İndir (Premiere / Resolve)',
      exportLabelsBtn: 'Zaman Damgası (.txt)',
      renderingBtn: 'Ses İşleniyor…',

      // Settings & Pro Modal
      settingsTitle: 'Ayarlar & Pro Lisans',
      langLabel: 'Dil',
      themeLabel: 'Tema',
      themeDark: 'Koyu',
      themeLight: 'Açık',
      themeSystem: 'Sistem',
      licenseHeading: 'PauseCut Pro Lisansı',
      licenseDescFree: 'Ücretsiz Plan — 60 saniyeye kadar sessizlik kesme ve 2 ücretsiz WAV indirme.',
      licenseDescPro: 'Pro Aktif — Sınırsız süre, sınırsız WAV çıktısı, Stüdyo Ses Parlatma, Toplu İşlem ve EDL/Marker çıktıları açık.',
      licensePlaceholder: 'Gumroad lisans anahtarınızı girin…',
      activateBtn: 'Etkinleştir',
      verifyingBtn: 'Doğrulanıyor…',
      deactivateBtn: 'Lisansı Kaldır',
      getProBtn: 'Gumroad’dan Tek Seferlik Pro Al',
      proModalTitle: 'PauseCut Pro’yu Açın',
      proModalSub: 'Gumroad üzerinden tek seferlik $13.99 ödeme — abonelik yok, %100 çevrimdışı ses stüdyosu.',
      proPerk1: 'Sınırsız Ses Süresi & WAV Çıktısı — 1 saatlik podcast ve ders kayıtlarını tek tıkla temizle (Ücretsiz sınır: 60 sn & 2 ücretsiz WAV)',
      proPerk2: 'Stüdyo Ses Parlatma — 80 Hz Dip EQ, Yayın Kompresörü ve -14 LUFS Loudness',
      proPerk3: 'Toplu Dosya Kuyruğu — birden fazla ses dosyasını bırak, tek seferde temizle',
      proPerk4: 'Premiere / DaVinci Resolve EDL & Audacity Zaman Damgası dışa aktarma',
      alreadyHaveKey: 'Zaten lisans anahtarınız var mı?',

      // Toasts & Alerts
      toastDemoLoaded: 'Demo konuşma kaydı yüklendi — 5 kırmızı sessizlik boşluğu kesilmeye hazır!',
      toastFileLoaded: 'Ses tarayıcıda yerel çözüldü — sessizlik bölgeleri işaretlendi.',
      toastFreeCap: 'Bu dosya 60 saniyeden uzun. Sınırsız süre için PauseCut Pro’yu açın!',
      toastExportLimit: 'Ücretsiz dışa aktarma sınırına ulaşıldı (2/2). Sınırsız WAV için PauseCut Pro’yu açın!',
      toastExportedWav: 'Temiz WAV indirildi!',
      toastExportedEdl: 'Premiere / Resolve EDL kesim listesi indirildi!',
      toastExportedLabels: 'Audacity / Bölüm zaman damgası dosyası indirildi!',
      toastAutoTuned: 'Sessizlik eşiği kaydın dip gürültüsüne göre otomatik ayarlandı.',
      toastDecodeErr: 'Bu ses dosyası çözülemedi. WAV, MP3, M4A veya OGG deneyin.',
      toastLicenseOk: 'PauseCut Pro etkinleştirildi! Stüdyo Parlatma ve sınırsız çıktı açık.',
      toastLicenseErr: 'Geçersiz lisans anahtarı.',
      toastLicenseNotCfg: 'Gumroad Product ID henüz config.js içinde ayarlanmamış.',
      toastLicenseDeactivated: 'Lisans bu tarayıcıdan kaldırıldı.'
    }
  };

  function detectDefaultLang() {
    const raw = (navigator.language || 'en').toLowerCase();
    return raw.startsWith('tr') ? 'tr' : 'en';
  }

  function t(lang, key) {
    return TRANSLATIONS[lang]?.[key] ?? TRANSLATIONS.en[key] ?? key;
  }

  global.PAUSECUT_I18N = { TRANSLATIONS, detectDefaultLang, t };
})(window);
