(function (global) {
  'use strict';

  const TRANSLATIONS = {
    en: {
      subtitle: 'True Uncopyable Local PDF Redactor, Auto-PII Scanner & Signer',
      freeBadge: 'FREE',
      proBadge: 'PRO',
      settings: 'Settings',

      // Upload & Sample
      dropTitle: 'Drop PDF or image files here (PDF, PNG, JPG, WEBP) or click to browse',
      dropSub: '100% local in your browser — documents never touch any server. Redactions flatten permanently (uncopyable) & strip hidden metadata. Free: 1 page, 2 solid black redactions & 2 exports.',
      sampleBtn: 'Load Sample Bank Statement',
      addMoreBtn: 'Merge Another PDF / Image',

      // Toolbar
      toolRedact: 'Redact Box',
      toolSign: 'Place Signature',
      toolSelect: 'Select / Delete',
      styleLabel: 'Redaction Style',
      styleBlack: 'Solid Black',
      styleWhite: 'Whiteout',
      styleBlur: 'Heavy Blur',
      undoBtn: 'Undo',
      redoBtn: 'Redo',
      clearPageBtn: 'Clear Page',

      // Pages Sidebar
      pagesTitle: 'Pages',
      deletePageBtn: 'Remove Page',
      moveUpBtn: 'Move Up',
      moveDownBtn: 'Move Down',

      // Right Inspector: Auto-PII + Signature + Export
      piiTitle: 'Auto-PII Sensitive Data Finder',
      piiSub: 'Scan document text locally for IBAN, Email, Phone, Credit Cards & National IDs.',
      piiScanBtn: 'Scan & Redact All PII',
      piiEmpty: 'No scan run yet — click Scan to find sensitive data on this document.',
      piiFoundPrefix: 'Detected sensitive items:',

      signTitle: 'Quick Signature Pad',
      signClearBtn: 'Clear',
      signSaveBtn: 'Use Signature',
      signHint: 'Draw your signature above, click Use Signature, then click anywhere on the document to place it.',

      exportTitle: 'Export Flattened Clean PDF',
      dpiLabel: 'Export Resolution',
      dpiStandard: '150 DPI (Standard)',
      dpiPrint: '300 DPI (Print Pro)',
      stripMetaLabel: 'Strip all hidden PDF metadata (Author, App, History)',
      exportPdfBtn: 'Download Flattened PDF',
      exportPngBtn: 'Download Page PNG',
      exportingBtn: 'Flattening & Stripping…',
      freeQuotaWord: 'Free',
      lockedPageTag: 'PRO',

      // Status Strip
      statPages: 'Pages',
      statRedactions: 'Redactions',
      statPrivacy: 'Text Layer & Metadata',
      statPrivacyVal: '100% Destroyed on Export',

      // Settings & Pro Modal
      settingsTitle: 'Settings & Pro License',
      langLabel: 'Language',
      themeLabel: 'Theme',
      themeDark: 'Dark',
      themeLight: 'Light',
      themeSystem: 'System',
      licenseHeading: 'RedactVault Pro License',
      licenseDescFree: 'Free Plan — True flattened redaction & metadata scrub on 1 page (2 solid black redactions, 2 free exports).',
      licenseDescPro: 'Pro Active — Unlimited pages & exports, Auto-PII Finder, Quick Signature Placement, Multi-PDF Merge, 300 DPI Print & Blur/Whiteout styles unlocked.',
      licensePlaceholder: 'Enter Gumroad license key…',
      activateBtn: 'Activate',
      verifyingBtn: 'Verifying…',
      deactivateBtn: 'Deactivate',
      getProBtn: 'Get Lifetime Pro on Gumroad',
      proModalTitle: 'Unlock RedactVault Pro',
      proModalSub: 'One-time $14.99 payment via Gumroad — replace $20/mo Adobe Acrobat forever, 100% offline.',
      proPerk1: 'Unlimited Redactions, PDF Pages, Exports & Multi-PDF Merge / Page Delete / Reorder (Free limit: 1 page, 2 solid black redactions & 2 exports)',
      proPerk2: 'Auto-PII Sensitive Data Finder — automatically detect & redact IBAN, Email, Phone, Cards & SSN/TCKN',
      proPerk3: 'Quick Signature Placement + 300 DPI Print-Quality Flattened PDF Export + Heavy Blur & Whiteout Styles',
      proPerk4: 'Permanent Metadata Scrubbing — zero cloud uploads, 100% local in your browser',
      alreadyHaveKey: 'Already have a license key?',

      // Toasts
      toastSampleLoaded: 'Sample 2-page bank statement loaded — redact Page 1 freely, or unlock Pro for Page 2, Signatures & Auto-PII!',
      toastDocLoaded: 'Document loaded locally — zero bytes sent to any server.',
      toastFreeCap: 'Free plan supports 1 page. Unlock RedactVault Pro for multi-page PDFs & merge!',
      toastPageLocked: 'Page 2+ requires RedactVault Pro. Unlock Pro to view, redact & export multi-page PDFs!',
      toastRedactionLimit: 'Free limit reached (2/2 solid black redactions). Unlock RedactVault Pro for unlimited redactions!',
      toastExportLimit: 'Free export limit reached (2/2). Unlock RedactVault Pro for unlimited PDF & PNG exports!',
      toastExportFreePage1: 'Flattened Page 1 exported! Unlock RedactVault Pro to export all pages of multi-page PDFs.',
      toastSignPro: 'Quick Signature Placement is a Pro feature. Unlock RedactVault Pro to stamp signatures!',
      toastPiiApplied: 'Sensitive PII fields redacted permanently!',
      toastPiiNone: 'No standard IBAN, Email, Phone, Card, or ID patterns found in text layer.',
      toastSigReady: 'Signature captured — click anywhere on the document page to stamp it!',
      toastSigEmpty: 'Draw your signature on the pad first.',
      toastExportPdf: 'Flattened, uncopyable clean PDF downloaded (all metadata stripped)!',
      toastExportPng: 'Flattened page PNG downloaded!',
      toastLoadErr: 'Could not read this file. Please try a valid PDF, PNG, JPG, or WEBP.',
      toastLicenseOk: 'RedactVault Pro unlocked! Unlimited pages & Auto-PII active.',
      toastLicenseErr: 'Invalid license key.',
      toastLicenseNotCfg: 'Gumroad Product ID is not configured yet in config.js.',
      toastLicenseDeactivated: 'License removed from this browser.'
    },

    tr: {
      subtitle: 'Gerçek (Kopyalanamaz) Yerel PDF Sansürleme, Otomatik PII Bulucu & İmza',
      freeBadge: 'ÜCRETSİZ',
      proBadge: 'PRO',
      settings: 'Ayarlar',

      // Upload & Sample
      dropTitle: 'PDF veya görsel dosyasını buraya sürükle (PDF, PNG, JPG, WEBP) veya tıkla',
      dropSub: '%100 tarayıcında yerel çalışır — belgelerin hiçbir sunucuya gitmez. Sansürler kalıcı düzleştirilir (kopyalanamaz) ve gizli metadata silinir. Ücretsiz: 1 sayfa, 2 tam siyah sansür ve 2 indirme.',
      sampleBtn: 'Örnek Banka Ekstresi Yükle',
      addMoreBtn: 'Başka PDF / Görsel Birleştir',

      // Toolbar
      toolRedact: 'Sansür Kutusu',
      toolSign: 'İmza Yerleştir',
      toolSelect: 'Seç / Sil',
      styleLabel: 'Sansür Stili',
      styleBlack: 'Tam Siyah',
      styleWhite: 'Beyaz Silgi',
      styleBlur: 'Güçlü Bulanık',
      undoBtn: 'Geri Al',
      redoBtn: 'Yinele',
      clearPageBtn: 'Sayfayı Temizle',

      // Pages Sidebar
      pagesTitle: 'Sayfalar',
      deletePageBtn: 'Sayfayı Sil',
      moveUpBtn: 'Yukarı Taşı',
      moveDownBtn: 'Aşağı Taşı',

      // Right Inspector
      piiTitle: 'Otomatik Gizli Veri (PII) Bulucu',
      piiSub: 'Belgedeki IBAN, E-posta, Telefon, Kart ve Kimlik No alanlarını yerel olarak tarar.',
      piiScanBtn: 'Tüm Gizli Verileri Tara & Sansürle',
      piiEmpty: 'Henüz tarama yapılmadı — gizli verileri otomatik bulmak için Tara butonuna bas.',
      piiFoundPrefix: 'Tespit edilen hassas alanlar:',

      signTitle: 'Hızlı İmza Alanı',
      signClearBtn: 'Temizle',
      signSaveBtn: 'İmzayı Kullan',
      signHint: 'Yukarıya imzanı çiz, İmzayı Kullan’a bas, ardından belgede istediğin yere tıklayıp yerleştir.',

      exportTitle: 'Düzleştirilmiş Temiz PDF İndir',
      dpiLabel: 'Çıktı Çözünürlüğü',
      dpiStandard: '150 DPI (Standart)',
      dpiPrint: '300 DPI (Baskı Pro)',
      stripMetaLabel: 'Tüm gizli PDF bilgisini sil (Yazar, Uygulama, Geçmiş)',
      exportPdfBtn: 'Kopyalanamaz PDF İndir',
      exportPngBtn: 'Sayfayı PNG İndir',
      exportingBtn: 'Düzleştiriliyor & Temizleniyor…',
      freeQuotaWord: 'Ücretsiz',
      lockedPageTag: 'PRO',

      // Status Strip
      statPages: 'Sayfa',
      statRedactions: 'Sansür / İmza',
      statPrivacy: 'Metin Katmanı & Metadata',
      statPrivacyVal: 'Çıktıda %100 Yok Edilir',

      // Settings & Pro Modal
      settingsTitle: 'Ayarlar & Pro Lisans',
      langLabel: 'Dil',
      themeLabel: 'Tema',
      themeDark: 'Koyu',
      themeLight: 'Açık',
      themeSystem: 'Sistem',
      licenseHeading: 'RedactVault Pro Lisansı',
      licenseDescFree: 'Ücretsiz Plan — 1 sayfada gerçek düzleştirilmiş sansür ve metadata temizleme (2 tam siyah sansür, 2 ücretsiz indirme).',
      licenseDescPro: 'Pro Aktif — Sınırsız sayfa & indirme, Otomatik PII Bulucu, Hızlı İmza Yerleştirme, Çoklu PDF Birleştirme, 300 DPI Baskı ve Bulanık/Beyaz stiller açık.',
      licensePlaceholder: 'Gumroad lisans anahtarınızı girin…',
      activateBtn: 'Etkinleştir',
      verifyingBtn: 'Doğrulanıyor…',
      deactivateBtn: 'Lisansı Kaldır',
      getProBtn: 'Gumroad’dan Tek Seferlik Pro Al',
      proModalTitle: 'RedactVault Pro’yu Açın',
      proModalSub: 'Gumroad üzerinden tek seferlik $14.99 ödeme — aylık $20 Adobe Acrobat aboneliğine son, %100 yerel.',
      proPerk1: 'Sınırsız Sansür, PDF Sayfası, İndirme & Çoklu PDF Birleştirme / Sayfa Silme / Sıralama (Ücretsiz sınır: 1 sayfa, 2 tam siyah sansür & 2 indirme)',
      proPerk2: 'Otomatik Gizli Veri (PII) Bulucu — IBAN, E-posta, Telefon, Kredi Kartı ve TCKN/SSN’yi tek tıkla sansürle',
      proPerk3: 'Hızlı İmza Yerleştirme + 300 DPI Baskı Kalitesi Düzleştirilmiş PDF + Güçlü Bulanıklaştırma & Beyaz Silgi Stilleri',
      proPerk4: 'Kalıcı Metadata Temizleme — buluta yükleme yok, %100 tarayıcında gizli',
      alreadyHaveKey: 'Zaten lisans anahtarınız var mı?',

      // Toasts
      toastSampleLoaded: '2 sayfalık örnek banka ekstresi yüklendi — 1. sayfayı ücretsiz sansürle; 2. sayfa, İmza ve Otomatik PII için Pro’yu aç!',
      toastDocLoaded: 'Belge tarayıcıda yerel açıldı — sunucuya sıfır veri gönderildi.',
      toastFreeCap: 'Ücretsiz plan 1 sayfa destekler. Çok sayfalı PDF ve birleştirme için RedactVault Pro’yu açın!',
      toastPageLocked: '2. sayfa ve sonrası RedactVault Pro gerektirir. Çok sayfalı PDF’leri düzenlemek ve indirmek için Pro’yu açın!',
      toastRedactionLimit: 'Ücretsiz tam siyah sansür sınırına ulaşıldı (2/2). Sınırsız sansür için RedactVault Pro’yu açın!',
      toastExportLimit: 'Ücretsiz indirme sınırına ulaşıldı (2/2). Sınırsız PDF & PNG çıktısı için RedactVault Pro’yu açın!',
      toastExportFreePage1: '1. sayfa düzleştirilerek indirildi! Çok sayfalı PDF’lerin tüm sayfaları için RedactVault Pro’yu açın.',
      toastSignPro: 'Hızlı İmza Yerleştirme bir Pro özelliğidir. Belgelere imza basmak için RedactVault Pro’yu açın!',
      toastPiiApplied: 'Tespit edilen gizli veriler kalıcı olarak sansürlendi!',
      toastPiiNone: 'Metin katmanında standart IBAN, E-posta, Telefon, Kart veya Kimlik No bulunamadı.',
      toastSigReady: 'İmza hazır — belge üzerinde yerleştirmek istediğin noktaya tıkla!',
      toastSigEmpty: 'Önce imza kutusuna imzanı çiz.',
      toastExportPdf: 'Düzleştirilmiş, kopyalanamaz temiz PDF indirildi (tüm metadata silindi)!',
      toastExportPng: 'Düzleştirilmiş sayfa PNG olarak indirildi!',
      toastLoadErr: 'Bu dosya okunamadı. Geçerli bir PDF, PNG, JPG veya WEBP deneyin.',
      toastLicenseOk: 'RedactVault Pro etkinleştirildi! Sınırsız sayfa ve Otomatik PII açık.',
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

  global.REDACTVAULT_I18N = { TRANSLATIONS, detectDefaultLang, t };
})(window);
