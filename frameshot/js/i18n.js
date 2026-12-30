(function (global) {
  'use strict';

  const TRANSLATIONS = {
    en: {
      subtitle: 'Screenshot Mockup, Blur & Annotation Studio',
      freeBadge: 'FREE',
      proBadge: 'PRO',
      captureScreen: 'Capture Screen',
      pasteBtn: 'Paste (Ctrl+V)',
      uploadBtn: 'Open Image',
      sampleBtn: 'Sample',
      settings: 'Settings',

      // Left toolbar
      toolsHeading: 'Privacy & Annotate',
      toolSelect: 'Select / Resize',
      toolEraser: 'Eraser',
      toolSelectHint: 'Drag to move · Corners to resize · Del to remove',
      toolBlur: 'Light Blur',
      toolBlurPro: 'Deep Blur',
      toolPixel: 'Pixelate',
      toolArrow: 'Arrow',
      toolRect: 'Highlight Box',
      toolStep: 'Step Badge ①',
      toolText: 'Text Label',
      toolSpotlight: 'Spotlight Dim',
      colorLabel: 'Accent Color',
      strokeLabel: 'Stroke Width',
      textPrompt: 'Enter callout text:',
      undoBtn: 'Undo',
      redoBtn: 'Redo',
      clearAnnBtn: 'Clear Markup',

      // Empty state & canvas bar
      emptyTitle: 'Paste (Ctrl+V), drop an image, or capture your screen',
      emptySub: '100% local in your browser — screenshots never leave your device.',
      copyClipboardBtn: 'Copy PNG',
      downloadBtn: 'Download',
      exportsLeftLabel: 'free left',
      scaleLabel: 'Scale',
      formatLabel: 'Format',

      // Right inspector
      styleHeading: 'Frame & Canvas',
      aspectLabel: 'Canvas Size',
      bgLabel: 'Background',
      solidColorLabel: 'Custom Color',
      frameLabel: 'Window Frame',
      urlBarLabel: 'Browser URL Text',
      paddingLabel: 'Padding',
      radiusLabel: 'Corner Radius',
      shadowLabel: 'Shadow',
      insetLabel: 'Inner Frame',
      tiltLabel: '3D Subtle Tilt',
      watermarkLabel: 'Custom Brand Tag',
      watermarkPlaceholder: 'e.g. made with @yourhandle',
      savePresetBtn: 'Save Style Preset',
      savedPresetsLabel: 'Saved Presets',

      // Settings & Pro Modal
      settingsTitle: 'Settings & Pro License',
      langLabel: 'Language',
      themeLabel: 'Theme',
      themeDark: 'Dark',
      themeLight: 'Light',
      themeSystem: 'System',
      licenseHeading: 'FrameShot Pro License',
      licenseDescFree: 'Free Plan — 2 free exports, 1× PNG, 4 gradients, Light Blur (max 3), Arrows (max 2) & Boxes (max 2).',
      licenseDescPro: 'Pro Active — Unlimited exports, 3× Stronger Deep Blur & Pixelate, No-Frame Raw SS, 2×/3× Retina HD & all tools unlocked.',
      licensePlaceholder: 'Enter Gumroad license key…',
      activateBtn: 'Activate',
      verifyingBtn: 'Verifying…',
      deactivateBtn: 'Deactivate',
      getProBtn: 'Get Lifetime Pro ($11.99) on Gumroad',
      proModalTitle: 'Unlock FrameShot Pro',
      proModalSub: 'One-time $11.99 payment via Gumroad — unlocks Pro on both Web App & Browser Extension.',
      proPerk1: 'Unlimited exports (no 2-download limit) + 2× Retina & 3× Ultra HD + WebP / JPEG',
      proPerk2: 'Frameless Raw Screenshot mode, 12+ Mesh Gradients, Browser URL Bar & 3D Tilt',
      proPerk3: '3× Stronger Deep Blur (full privacy vs free light blur) + Irreversible Pixelate Mosaic, Unlimited Blurs, Arrows & Boxes',
      proPerk4: 'Step Badges (①②③), Spotlight Focus, Text Labels, Store Presets (1280×800 / Gumroad) & Custom Brand Tag',
      alreadyHaveKey: 'Already have a license key?',

      // Toasts
      toastPasted: 'Screenshot pasted onto canvas!',
      toastCaptured: 'Screen frame captured cleanly!',
      toastCaptureDenied: 'Screen capture cancelled or not permitted.',
      toastCopied: 'Copied HD image to clipboard — paste anywhere!',
      toastCopyFallback: 'Clipboard write blocked here — downloaded PNG instead.',
      toastDownloaded: 'Image exported cleanly!',
      toastExportLimit: 'Free limit reached (2/2 exports). Unlock FrameShot Pro for unlimited exports!',
      toastBlurLimit: 'Free limit reached (3/3 light blurs). Unlock Pro for unlimited 3× stronger deep blur & pixelate!',
      toastArrowLimit: 'Free limit reached (2/2 arrows). Unlock FrameShot Pro for unlimited arrows!',
      toastRectLimit: 'Free limit reached (2/2 highlight boxes). Unlock FrameShot Pro for unlimited boxes!',
      toastPresetSaved: 'Style preset saved locally!',
      toastLicenseOk: 'FrameShot Pro unlocked! Enjoy.',
      toastLicenseErr: 'Invalid license key.',
      toastLicenseNotCfg: 'Gumroad Product ID is not configured yet in config.js.',
      toastLicenseDeactivated: 'License removed from this browser.'
    },

    tr: {
      subtitle: 'Ekran Görüntüsü Mockup, Sansür & Not Stüdyosu',
      freeBadge: 'ÜCRETSİZ',
      proBadge: 'PRO',
      captureScreen: 'Ekran Yakala',
      pasteBtn: 'Yapıştır (Ctrl+V)',
      uploadBtn: 'Görsel Aç',
      sampleBtn: 'Örnek',
      settings: 'Ayarlar',

      // Left toolbar
      toolsHeading: 'Sansür & Çizim',
      toolSelect: 'Seç / Boyutlandır',
      toolEraser: 'Silgi (Tıkla Sil)',
      toolSelectHint: 'Sürükle taşı · Köşelerden boyutlandır · Del sil',
      toolBlur: 'Hafif Blur',
      toolBlurPro: 'Derin Blur',
      toolPixel: 'Piksel Sansür',
      toolArrow: 'Ok Çiz',
      toolRect: 'Vurgu Kutusu',
      toolStep: 'Adım Rozeti ①',
      toolText: 'Metin Ekle',
      toolSpotlight: 'Spot Odaklama',
      colorLabel: 'Çizim Rengi',
      strokeLabel: 'Çizgi Kalınlığı',
      textPrompt: 'Not metnini girin:',
      undoBtn: 'Geri Al',
      redoBtn: 'İleri Al',
      clearAnnBtn: 'Çizimleri Temizle',

      // Empty state & canvas bar
      emptyTitle: 'Ctrl+V ile yapıştır, görsel sürükle veya Ekran Yakala’ya bas',
      emptySub: 'Tarayıcında %100 yerel çalışır — ekran görüntülerin hiçbir sunucuya gitmez.',
      copyClipboardBtn: 'Panoya Kopyala',
      downloadBtn: 'İndir',
      exportsLeftLabel: 'ücretsiz hak',
      scaleLabel: 'Çözünürlük',
      formatLabel: 'Format',

      // Right inspector
      styleHeading: 'Çerçeve & Arka Plan',
      aspectLabel: 'Tuval Boyutu',
      bgLabel: 'Arka Plan',
      solidColorLabel: 'Özel Renk',
      frameLabel: 'Pencere Çerçevesi',
      urlBarLabel: 'Tarayıcı Adres Yazısı',
      paddingLabel: 'Dış Boşluk',
      radiusLabel: 'Köşe Yuvarlama',
      shadowLabel: 'Gölge Derinliği',
      insetLabel: 'İç Çerçeve',
      tiltLabel: 'Hafif 3D Eğim',
      watermarkLabel: 'Özel Marka İmzası',
      watermarkPlaceholder: 'örn. @kullaniciadin',
      savePresetBtn: 'Stil Şablonu Kaydet',
      savedPresetsLabel: 'Kayıtlı Stiller',

      // Settings & Pro Modal
      settingsTitle: 'Ayarlar & Pro Lisans',
      langLabel: 'Dil',
      themeLabel: 'Tema',
      themeDark: 'Koyu',
      themeLight: 'Açık',
      themeSystem: 'Sistem',
      licenseHeading: 'FrameShot Pro Lisansı',
      licenseDescFree: 'Ücretsiz Plan — 2 ücretsiz indirme hakkı, 1× PNG, 4 arka plan, Hafif Blur (en fazla 3), Ok (en fazla 2) ve Vurgu Kutusu (en fazla 2).',
      licenseDescPro: 'Pro Aktif — Sınırsız indirme, 3× Daha Güçlü Derin Blur & Piksel Sansür, Çerçevesiz Ham SS, 2×/3× Retina HD ve tüm araçlar açık.',
      licensePlaceholder: 'Gumroad lisans anahtarınızı girin…',
      activateBtn: 'Etkinleştir',
      verifyingBtn: 'Doğrulanıyor…',
      deactivateBtn: 'Lisansı Kaldır',
      getProBtn: 'Gumroad’dan Tek Seferlik Pro Al ($11.99)',
      proModalTitle: 'FrameShot Pro’yu Açın',
      proModalSub: 'Gumroad üzerinden tek seferlik $11.99 ödeme — hem Web Uygulaması hem Tarayıcı Eklentisinde Pro açılır.',
      proPerk1: 'Sınırsız indirme (2 indirme limiti kalkar) + 2× Retina & 3× Ultra HD + WebP / JPEG',
      proPerk2: 'Çerçevesiz (Ham SS) modu, 12+ Pro Mesh Gradient, Tarayıcı URL Çubuğu ve 3D Eğim',
      proPerk3: '3× Daha Güçlü Tam Gizleyen Blur (ücretsiz hafif blur yerine) + Geri Döndürülemez Piksel Sansür, Sınırsız Sansür, Ok & Kutu',
      proPerk4: 'Adım Rozeti (①②③), Spot Odaklama, Metin, Hazır Mağaza Boyutları (1280×800 / Gumroad) ve Özel Marka İmzası',
      alreadyHaveKey: 'Zaten lisans anahtarınız var mı?',

      // Toasts
      toastPasted: 'Ekran görüntüsü tuvale yapıştırıldı!',
      toastCaptured: 'Ekran görüntüsü yakalandı!',
      toastCaptureDenied: 'Ekran yakalama iptal edildi.',
      toastCopied: 'Görsel panoya kopyalandı — istediğin yere yapıştır!',
      toastCopyFallback: 'Pano izni yok — bunun yerine PNG indirildi.',
      toastDownloaded: 'Görsel başarıyla indirildi!',
      toastExportLimit: 'Ücretsiz 2 indirme hakkınız doldu! Sınırsız indirme için FrameShot Pro’yu açın.',
      toastBlurLimit: 'Ücretsiz hafif sansür hakkınız doldu (3/3)! Sınırsız 3× daha güçlü blur ve piksel sansür için FrameShot Pro’yu açın.',
      toastArrowLimit: 'Ücretsiz ok hakkınız doldu (2/2)! Sınırsız ok için FrameShot Pro’yu açın.',
      toastRectLimit: 'Ücretsiz vurgu kutusu hakkınız doldu (2/2)! Sınırsız vurgu kutusu için FrameShot Pro’yu açın.',
      toastPresetSaved: 'Stil şablonu kaydedildi!',
      toastLicenseOk: 'FrameShot Pro etkinleştirildi! İyi kullanımlar.',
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

  global.FRAMESHOT_I18N = { TRANSLATIONS, detectDefaultLang, t };
})(window);
