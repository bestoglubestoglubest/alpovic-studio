/* BrandQR — Bilingual EN / TR Internationalization (100% Key Parity, Pure DOM APIs) */
'use strict';

(function initBrandQRI18n(globalScope) {
  const TRANSLATIONS = {
    en: {
      appTagline: 'Forever Static Logo QR Studio',
      localBadge: '100% Local • Never Expires',
      tabDesigner: 'QR Designer',
      tabBulk: 'Bulk CSV Generator',
      proTag: 'PRO',
      btnSettings: 'Settings',
      btnUpgrade: 'Upgrade Pro ($11.99)',
      btnProActive: 'Pro Active',
      sectionPayload: '1. QR Content & Template',
      btnLoadDemo: 'Load Demo QR',
      tplUrl: 'URL / Link',
      tplWifi: 'Wi-Fi',
      tplVcard: 'vCard',
      tplWhatsapp: 'WhatsApp',
      tplEmail: 'Email',
      tplText: 'Plain Text',
      lblUrl: 'Destination URL',
      phUrl: 'https://yourbrand.com/menu',
      lblWifiSsid: 'Network Name (SSID)',
      phWifiSsid: 'Studio_Guest_5G',
      lblWifiPass: 'Password',
      phWifiPass: 'Leave empty if open',
      lblWifiEnc: 'Security Type',
      wifiWpa: 'WPA / WPA2 / WPA3',
      wifiWep: 'WEP',
      wifiNone: 'No Password (Open)',
      lblWifiHidden: 'Hidden network',
      lblVcardFirst: 'First Name',
      phVcardFirst: 'Alex',
      lblVcardLast: 'Last Name',
      phVcardLast: 'Morgan',
      lblVcardOrg: 'Company / Brand',
      phVcardOrg: 'Northstar Studio',
      lblVcardTitle: 'Role / Title',
      phVcardTitle: 'Creative Director',
      lblVcardPhone: 'Phone',
      phVcardPhone: '+1 555 014 2890',
      lblVcardEmail: 'Email',
      phVcardEmail: 'alex@northstar.studio',
      lblVcardUrl: 'Website',
      phVcardUrl: 'https://northstar.studio',
      lblWaPhone: 'WhatsApp Number (with country code)',
      phWaPhone: '+1 555 014 2890',
      lblWaText: 'Pre-filled Message (optional)',
      phWaText: 'Hello! I scanned your QR code.',
      lblEmailTo: 'Recipient Email',
      phEmailTo: 'hello@yourbrand.com',
      lblEmailSubj: 'Subject (optional)',
      phEmailSubj: 'Inquiry via QR Code',
      lblEmailBody: 'Message (optional)',
      phEmailBody: 'Hi team,',
      lblPlainText: 'Text Content',
      phPlainText: 'Enter any static text, coupon code, or note...',
      sectionDesign: '2. Brand Design & Safety',
      lblFgColor: 'QR Foreground',
      lblBgColor: 'Background',
      btnSwapColors: 'Swap',
      btnResetColors: 'Reset',
      contrastLabel: 'Scannability Contrast',
      contrastSafe: 'SCAN SAFE',
      contrastWarn: 'LOW CONTRAST WARNING',
      contrastHintSafe: 'Excellent contrast for phone cameras and print.',
      contrastHintWarn: 'Increase contrast (>= 4.5:1) or cameras may fail to scan.',
      lblEcc: 'Error Correction',
      eccM: 'M — Standard (15%)',
      eccQ: 'Q — Quartile (25%)',
      eccH: 'H — High / Logo Ready (30%)',
      lblMargin: 'Quiet Zone Margin',
      lblStyle: 'Module Style',
      styleSquare: 'Square (Free)',
      styleRounded: 'Rounded Dots (PRO)',
      styleDots: 'Classic Dots (PRO)',
      lblFrameCta: 'Bottom CTA Banner (PRO)',
      phFrameCta: 'e.g. SCAN ME',
      lblLogoUpload: 'Center Brand Logo (PRO)',
      btnChooseLogo: 'Upload Logo (PNG / SVG)',
      btnRemoveLogo: 'Remove',
      lblLogoScale: 'Logo Safe-Zone Size',
      logoEccNotice: 'Logo active — Error Correction locked to H (30%) with white safe-zone.',
      previewTitle: 'Live Forever-Static Preview',
      metaVersion: 'Version',
      metaEcc: 'ECC',
      metaBytes: 'Payload',
      metaStatic: 'Direct Static Matrix',
      btnDownloadPng: 'Download PNG (1024px)',
      btnDownloadPngFree: 'Download PNG 512px',
      freeQuotaWord: 'Free',
      btnCopyPng: 'Copy PNG',
      btnDownloadSvg: 'Vector SVG (PRO)',
      btnDownloadPng2k: 'Print PNG 2048px (PRO)',
      previewNote: 'Encoded directly into the matrix — zero tracking redirects, never expires.',
      bulkTitle: 'Bulk CSV-to-QR Batch Studio',
      bulkSubtitle: 'Drop a CSV (Label,URL) to generate a print-ready QR sheet or export all SVG/PNG files locally.',
      btnLoadSampleCsv: 'Load Sample CSV (6 Items)',
      btnUploadCsv: 'Upload CSV File',
      btnClearCsv: 'Clear',
      lblCsvInput: 'CSV Data (Label, Content per line)',
      phCsvInput: 'Table 01,https://bistro.example/menu?t=1\nTable 02,https://bistro.example/menu?t=2',
      bulkCountLabel: 'QR Codes Ready',
      btnPrintSheet: 'Print QR Sheet / Save PDF',
      btnExportAllSvg: 'Download All SVGs',
      btnExportAllPng: 'Download All PNGs',
      bulkProBannerTitle: 'Unlock Bulk CSV Generator with BrandQR Pro',
      bulkProBannerDesc: 'Generate up to 200 forever-static QR codes in one click, print clean multi-card PDF sheets, and download all vector SVGs.',
      btnUnlockBulk: 'Unlock Pro — $11.99 Lifetime',
      bulkEmptyState: 'Paste CSV rows above or click "Load Sample CSV (6 Items)" to preview your batch QR grid.',
      settingsTitle: 'Studio Settings',
      lblTheme: 'Appearance Theme',
      themeSystem: 'System',
      themeDark: 'Dark',
      themeLight: 'Light',
      lblLanguage: 'Language',
      langEn: 'English',
      langTr: 'Türkçe',
      lblLicenseStatus: 'License Status',
      statusFree: 'Free Edition — URL & Text, 2 free 512px PNG exports',
      statusPro: 'Pro Edition (Lifetime Activated)',
      btnOpenProFromSettings: 'Activate / Upgrade Pro',
      btnDeactivatePro: 'Deactivate License',
      btnClose: 'Close',
      proModalTitle: 'BrandQR Pro — $11.99 Lifetime',
      proModalSubtitle: 'One-time payment. No subscriptions. No expiring QR links. Works 100% locally forever.',
      proFeatTemplates: 'Business Templates (Wi-Fi, vCard, WhatsApp, Email) + Unlimited Exports',
      proFeatLogo: 'Center Brand Logo with automatic ECC-H & white safe-zone badge',
      proFeatStyles: 'Rounded Dots, Classic Dots & custom Bottom CTA Banner frames',
      proFeatVector: 'Infinite-resolution Vector Print SVG + 1024px & 2048px High-Res Print PNG',
      proFeatBulk: 'Bulk CSV-to-QR Batch Generator + Print Sheet / Save PDF + Batch Downloads',
      btnBuyGumroad: 'Get Lifetime License ($11.99)',
      lblLicenseKey: 'Already have a Gumroad license key?',
      phLicenseKey: 'XXXXXXXX-XXXXXXXX-XXXXXXXX-XXXXXXXX',
      btnActivateKey: 'Activate License',
      toastCopied: 'QR PNG copied to clipboard!',
      toastCopyFailed: 'Clipboard copy unavailable — use Download PNG.',
      toastDownloaded: 'Exported successfully!',
      toastDemoLoaded: 'Demo QR template loaded.',
      toastSampleCsvLoaded: 'Sample CSV (6 items) loaded.',
      toastProRequired: 'This feature is part of BrandQR Pro ($11.99 Lifetime).',
      toastProTemplateRequired: 'Wi-Fi, vCard, WhatsApp & Email templates require BrandQR Pro ($11.99 Lifetime).',
      toastFreeExportLimit: 'Free PNG export limit reached (2/2). Unlock BrandQR Pro for unlimited High-Res PNG & Vector SVG exports!',
      toastLicenseEmpty: 'Please enter your Gumroad license key.',
      toastLicenseChecking: 'Verifying license key...',
      toastLicenseActivated: 'BrandQR Pro activated! Thank you for supporting local software.',
      toastLicenseInvalid: 'Invalid or refunded license key. Please double-check and try again.',
      toastLicenseNetwork: 'Could not reach Gumroad verification server. Check your connection.',
      toastLicenseRemoved: 'Pro license removed from this device.',
      toastPayloadTooLarge: 'Content exceeds maximum QR capacity (Version 14). Shorten the text slightly.',
      toastCsvEmpty: 'Add at least one valid CSV row first.',
      toastBatchDone: 'Batch export started for {count} QR files!',
      toastLogoLoaded: 'Brand logo applied (ECC-H enabled).',
      toastLogoRemoved: 'Brand logo removed.',
      footerPrivacy: '100% Local Processing • Zero Analytics',
      footerPrivacyLink: 'Privacy Policy'
    },
    tr: {
      appTagline: 'Süresiz Statik Logolu QR Stüdyosu',
      localBadge: '%100 Yerel • Asla Süresi Dolmaz',
      tabDesigner: 'QR Tasarımcı',
      tabBulk: 'Toplu CSV Üretici',
      proTag: 'PRO',
      btnSettings: 'Ayarlar',
      btnUpgrade: 'Pro’ya Geç ($11.99)',
      btnProActive: 'Pro Aktif',
      sectionPayload: '1. QR İçeriği ve Şablon',
      btnLoadDemo: 'Demo QR Yükle',
      tplUrl: 'URL / Bağlantı',
      tplWifi: 'Wi-Fi',
      tplVcard: 'vCard',
      tplWhatsapp: 'WhatsApp',
      tplEmail: 'E-posta',
      tplText: 'Düz Metin',
      lblUrl: 'Hedef URL',
      phUrl: 'https://markaniz.com/menu',
      lblWifiSsid: 'Ağ Adı (SSID)',
      phWifiSsid: 'Stüdyo_Misafir_5G',
      lblWifiPass: 'Parola',
      phWifiPass: 'Açık ağ için boş bırakın',
      lblWifiEnc: 'Güvenlik Türü',
      wifiWpa: 'WPA / WPA2 / WPA3',
      wifiWep: 'WEP',
      wifiNone: 'Parolasız (Açık)',
      lblWifiHidden: 'Gizli ağ',
      lblVcardFirst: 'Ad',
      phVcardFirst: 'Deniz',
      lblVcardLast: 'Kaya',
      phVcardLast: 'Yılmaz',
      lblVcardOrg: 'Şirket / Marka',
      phVcardOrg: 'Kuzey Stüdyo',
      lblVcardTitle: 'Unvan / Görev',
      phVcardTitle: 'Kreatif Direktör',
      lblVcardPhone: 'Telefon',
      phVcardPhone: '+90 555 014 2890',
      lblVcardEmail: 'E-posta',
      phVcardEmail: 'deniz@kuzey.studio',
      lblVcardUrl: 'Web Sitesi',
      phVcardUrl: 'https://kuzey.studio',
      lblWaPhone: 'WhatsApp Numarası (ülke kodu ile)',
      phWaPhone: '+90 555 014 2890',
      lblWaText: 'Hazır Mesaj (isteğe bağlı)',
      phWaText: 'Merhaba! QR kodunuzu taradım.',
      lblEmailTo: 'Alıcı E-posta',
      phEmailTo: 'merhaba@markaniz.com',
      lblEmailSubj: 'Konu (isteğe bağlı)',
      phEmailSubj: 'QR Kod Üzerinden İletişim',
      lblEmailBody: 'Mesaj (isteğe bağlı)',
      phEmailBody: 'Merhaba,',
      lblPlainText: 'Metin İçeriği',
      phPlainText: 'Statik metin, kupon kodu veya not girin...',
      sectionDesign: '2. Marka Tasarımı ve Güvenlik',
      lblFgColor: 'QR Ön Plan',
      lblBgColor: 'Arka Plan',
      btnSwapColors: 'Değiştir',
      btnResetColors: 'Sıfırla',
      contrastLabel: 'Taranabilirlik Kontrastı',
      contrastSafe: 'TARAMA GÜVENLİ',
      contrastWarn: 'DÜŞÜK KONTRAST UYARISI',
      contrastHintSafe: 'Telefon kameraları ve baskı için ideal kontrast.',
      contrastHintWarn: 'Kontrastı artırın (>= 4.5:1), aksi halde kameralar okuyamayabilir.',
      lblEcc: 'Hata Düzeltme',
      eccM: 'M — Standart (%15)',
      eccQ: 'Q — Yüksek (%25)',
      eccH: 'H — Maksimum / Logo Uyumlu (%30)',
      lblMargin: 'Sessiz Alan Boşluğu',
      lblStyle: 'Modül Stili',
      styleSquare: 'Kare (Ücretsiz)',
      styleRounded: 'Yuvarlatılmış Nokta (PRO)',
      styleDots: 'Klasik Nokta (PRO)',
      lblFrameCta: 'Alt Çağrı Bandı (PRO)',
      phFrameCta: 'örn. BENİ TARA',
      lblLogoUpload: 'Merkez Marka Logosu (PRO)',
      btnChooseLogo: 'Logo Yükle (PNG / SVG)',
      btnRemoveLogo: 'Kaldır',
      lblLogoScale: 'Logo Güvenli Alan Boyutu',
      logoEccNotice: 'Logo aktif — Hata Düzeltme beyaz güvenli alanla H (%30) seviyesine kilitlendi.',
      previewTitle: 'Canlı Süresiz Statik Önizleme',
      metaVersion: 'Sürüm',
      metaEcc: 'ECC',
      metaBytes: 'Veri',
      metaStatic: 'Doğrudan Statik Matris',
      btnDownloadPng: 'PNG İndir (1024px)',
      btnDownloadPngFree: 'PNG İndir 512px',
      freeQuotaWord: 'Ücretsiz',
      btnCopyPng: 'PNG Kopyala',
      btnDownloadSvg: 'Vektör SVG (PRO)',
      btnDownloadPng2k: 'Baskı PNG 2048px (PRO)',
      previewNote: 'Doğrudan matrise kodlanır — takip yönlendirmesi yoktur, asla süresi dolmaz.',
      bulkTitle: 'Toplu CSV’den QR Üretim Stüdyosu',
      bulkSubtitle: 'Baskıya hazır QR sayfası oluşturmak veya tüm SVG/PNG dosyalarını yerel indirmek için CSV (Etiket,URL) ekleyin.',
      btnLoadSampleCsv: 'Örnek CSV Yükle (6 Öğe)',
      btnUploadCsv: 'CSV Dosyası Yükle',
      btnClearCsv: 'Temizle',
      lblCsvInput: 'CSV Verisi (Her satırda Etiket, İçerik)',
      phCsvInput: 'Masa 01,https://bistro.example/menu?t=1\nMasa 02,https://bistro.example/menu?t=2',
      bulkCountLabel: 'Hazır QR Kodu',
      btnPrintSheet: 'QR Sayfasını Yazdır / PDF Kaydet',
      btnExportAllSvg: 'Tüm SVG’leri İndir',
      btnExportAllPng: 'Tüm PNG’leri İndir',
      bulkProBannerTitle: 'BrandQR Pro ile Toplu CSV Üreticiyi Açın',
      bulkProBannerDesc: 'Tek tıkla 200’e kadar süresiz statik QR üretin, baskıya hazır PDF sayfaları alın ve tüm vektör SVG’leri indirin.',
      btnUnlockBulk: 'Pro’yu Aç — $11.99 Ömür Boyu',
      bulkEmptyState: 'Toplu QR ızgaranızı önizlemek için yukarıya CSV satırları yapıştırın veya "Örnek CSV Yükle (6 Öğe)" butonuna tıklayın.',
      settingsTitle: 'Stüdyo Ayarları',
      lblTheme: 'Görünüm Teması',
      themeSystem: 'Sistem',
      themeDark: 'Koyu',
      themeLight: 'Açık',
      lblLanguage: 'Dil',
      langEn: 'English',
      langTr: 'Türkçe',
      lblLicenseStatus: 'Lisans Durumu',
      statusFree: 'Ücretsiz Sürüm — URL & Metin, 2 ücretsiz 512px PNG dışa aktarma',
      statusPro: 'Pro Sürüm (Ömür Boyu Aktif)',
      btnOpenProFromSettings: 'Pro Etkinleştir / Yükselt',
      btnDeactivatePro: 'Lisansı Kaldır',
      btnClose: 'Kapat',
      proModalTitle: 'BrandQR Pro — $11.99 Ömür Boyu',
      proModalSubtitle: 'Tek seferlik ödeme. Abonelik yok. Süresi dolan link yok. Sonsuza dek %100 yerel çalışır.',
      proFeatTemplates: 'İşletme Şablonları (Wi-Fi, vCard, WhatsApp, E-posta) + Sınırsız Dışa Aktarma',
      proFeatLogo: 'Otomatik ECC-H ve beyaz güvenli alanlı Merkez Marka Logosu',
      proFeatStyles: 'Yuvarlatılmış Nokta, Klasik Nokta ve özel Alt Çağrı Bandı çerçeveleri',
      proFeatVector: 'Sonsuz çözünürlüklü Vektör Baskı SVG + 1024px ve 2048px Yüksek Çözünürlüklü PNG',
      proFeatBulk: 'Toplu CSV’den QR Üretici + Yazdır / PDF Kaydet + Toplu İndirme',
      btnBuyGumroad: 'Ömür Boyu Lisans Al ($11.99)',
      lblLicenseKey: 'Gumroad lisans anahtarınız var mı?',
      phLicenseKey: 'XXXXXXXX-XXXXXXXX-XXXXXXXX-XXXXXXXX',
      btnActivateKey: 'Lisansı Etkinleştir',
      toastCopied: 'QR PNG panoya kopyalandı!',
      toastCopyFailed: 'Panoya kopyalama desteklenmiyor — PNG İndir kullanın.',
      toastDownloaded: 'Başarıyla dışa aktarıldı!',
      toastDemoLoaded: 'Demo QR şablonu yüklendi.',
      toastSampleCsvLoaded: 'Örnek CSV (6 öğe) yüklendi.',
      toastProRequired: 'Bu özellik BrandQR Pro ($11.99 Ömür Boyu) kapsamındadır.',
      toastProTemplateRequired: 'Wi-Fi, vCard, WhatsApp ve E-posta şablonları BrandQR Pro ($11.99 Ömür Boyu) kapsamındadır.',
      toastFreeExportLimit: 'Ücretsiz PNG dışa aktarma sınırına ulaşıldı (2/2). Sınırsız yüksek çözünürlüklü PNG ve Vektör SVG için BrandQR Pro\'yu açın!',
      toastLicenseEmpty: 'Lütfen Gumroad lisans anahtarınızı girin.',
      toastLicenseChecking: 'Lisans anahtarı doğrulanıyor...',
      toastLicenseActivated: 'BrandQR Pro etkinleştirildi! Yerel yazılımı desteklediğiniz için teşekkürler.',
      toastLicenseInvalid: 'Geçersiz veya iade edilmiş lisans anahtarı. Lütfen kontrol edip tekrar deneyin.',
      toastLicenseNetwork: 'Gumroad doğrulama sunucusuna ulaşılamadı. Bağlantınızı kontrol edin.',
      toastLicenseRemoved: 'Pro lisansı bu cihazdan kaldırıldı.',
      toastPayloadTooLarge: 'İçerik maksimum QR kapasitesini (Sürüm 14) aşıyor. Metni biraz kısaltın.',
      toastCsvEmpty: 'Önce en az bir geçerli CSV satırı ekleyin.',
      toastBatchDone: '{count} QR dosyası için toplu indirme başlatıldı!',
      toastLogoLoaded: 'Marka logosu uygulandı (ECC-H aktif).',
      toastLogoRemoved: 'Marka logosu kaldırıldı.',
      footerPrivacy: '%100 Yerel İşleme • Sıfır Analitik',
      footerPrivacyLink: 'Gizlilik Politikası'
    }
  };

  let currentLang = 'en';

  function detectInitialLang() {
    try {
      const stored = localStorage.getItem('brandqr_lang_v1');
      if (stored === 'en' || stored === 'tr') return stored;
    } catch (_err) {}
    if (typeof navigator !== 'undefined' && navigator.language) {
      return navigator.language.toLowerCase().startsWith('tr') ? 'tr' : 'en';
    }
    return 'en';
  }

  function setLang(lang) {
    currentLang = lang === 'tr' ? 'tr' : 'en';
    try {
      localStorage.setItem('brandqr_lang_v1', currentLang);
    } catch (_err) {}
    if (typeof document !== 'undefined') {
      document.documentElement.lang = currentLang;
      applyTranslations(document);
    }
    return currentLang;
  }

  function getLang() {
    return currentLang;
  }

  function t(key, vars) {
    const dict = TRANSLATIONS[currentLang] || TRANSLATIONS.en;
    let text = Object.prototype.hasOwnProperty.call(dict, key)
      ? dict[key]
      : (TRANSLATIONS.en[key] || key);
    if (vars && typeof vars === 'object') {
      Object.keys(vars).forEach((k) => {
        text = text.replace(new RegExp('\\{' + k + '\\}', 'g'), String(vars[k]));
      });
    }
    return text;
  }

  function applyTranslations(root) {
    if (!root || typeof root.querySelectorAll !== 'function') return;
    const textNodes = root.querySelectorAll('[data-i18n]');
    textNodes.forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (key) el.textContent = t(key);
    });
    const phNodes = root.querySelectorAll('[data-i18n-placeholder]');
    phNodes.forEach((el) => {
      const key = el.getAttribute('data-i18n-placeholder');
      if (key) el.setAttribute('placeholder', t(key));
    });
    const ariaNodes = root.querySelectorAll('[data-i18n-aria]');
    ariaNodes.forEach((el) => {
      const key = el.getAttribute('data-i18n-aria');
      if (key) el.setAttribute('aria-label', t(key));
    });
  }

  currentLang = detectInitialLang();

  const api = {
    TRANSLATIONS,
    t,
    setLang,
    getLang,
    applyTranslations
  };

  globalScope.BrandQRI18n = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
