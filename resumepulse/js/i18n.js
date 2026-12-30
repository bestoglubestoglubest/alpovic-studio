/**
 * Bilingual UI dictionary (English default + Turkish) for ResumePulse.
 */
window.RP = window.RP || {};

const TRANSLATIONS = {
  en: {
    tagline: 'Free ATS Resume Checker & Job Match Scorer',
    privacyPill: '100% Private — Runs locally in your browser',
    proBadge: 'PRO',
    freeBadge: 'FREE',
    upgradeBtn: 'Unlock Pro',
    historyBtn: 'History',
    heroTitle: 'Beat ATS filters before you hit Apply.',
    heroSub: 'Upload your PDF resume and paste any job description to get an instant 0–100 ATS match score, missing keywords, weak bullet warnings, and tailored AI rewrite prompts.',
    loadDemoTech: 'Try Tech Demo',
    loadDemoMarketing: 'Try Marketing Demo',
    resumeHeading: '1. Your Resume / CV',
    uploadPdfBtn: 'Upload PDF / TXT',
    resumePlaceholder: 'Paste your resume text here, or drop a PDF / TXT file above…',
    jdHeading: '2. Target Job Description',
    jdPlaceholder: 'Paste the full job posting (requirements, responsibilities, skills)…',
    analyzeBtn: 'Analyze ATS Match',
    analyzingBtn: 'Analyzing…',
    clearBtn: 'Clear',
    charsLabel: 'words',
    pdfLoadedToast: 'PDF extracted locally in your browser',
    pdfErrorToast: 'Could not read PDF. Try copying and pasting the text directly.',
    needBothToast: 'Please provide both your resume and a job description.',

    // Results
    scoreLabel: 'ATS Match Score',
    verdictStrong: 'Strong Match — Ready to Apply',
    verdictGood: 'Good Match — A Few Keyword Tweaks Needed',
    verdictFair: 'Moderate Match — Optimize Before Applying',
    verdictLow: 'Low Match — Significant Tailoring Required',
    saveScanBtn: 'Save Score',
    exportReportBtn: 'Print / PDF Report',
    exportMdBtn: 'Export (.md)',

    // Dimensions
    dimKeywords: 'Keyword & Skill Match',
    dimImpact: 'Quantified Impact & Verbs',
    dimStructure: 'Sections & Contact Info',
    dimFormatting: 'ATS Formatting & Length',
    dimRole: 'Role & Experience Fit',

    // Keyword section
    keywordsTitle: 'Keyword Gap Analysis',
    matchedLabel: 'Matched in Resume',
    missingLabel: 'Missing from Resume',
    unlockMoreKeywords: 'missing keywords hidden — Unlock all with Pro',
    copyMissingBtn: 'Copy Missing Keywords',

    // Bullets section
    bulletsTitle: 'Bullet Point & Impact Audit',
    metricsFound: 'Quantified metrics detected',
    weakBulletsHeading: 'Weak / Passive Lines to Strengthen',
    noWeakBullets: 'Great job! No obvious weak passive phrases detected.',
    unlockMoreBullets: 'more bullet insights locked — Unlock with Pro',

    // Checks section
    checksTitle: 'ATS Technical & Structure Checks',

    // AI Tailor section
    aiTitle: 'AI Resume Tailor Prompts (Pro)',
    aiDesc: 'Automatically embeds your resume, the job description, and your exact missing keywords into proven prompts for ChatGPT, Claude, or Gemini.',
    aiCopyBtn: 'Copy Prompt',
    aiOpenIn: 'Copy & Open:',
    aiPrompt1Title: 'Tailor Resume to JD',
    aiPrompt1Desc: 'Naturally weave missing keywords into your real experience without fabricating skills.',
    aiPrompt2Title: 'Rewrite Weak Bullets (STAR + Metrics)',
    aiPrompt2Desc: 'Transform passive responsibilities into high-impact, results-driven bullet points.',
    aiPrompt3Title: 'Write Matching Cover Letter',
    aiPrompt3Desc: 'Generate a concise, non-generic 3-paragraph cover letter mapped to this role.',
    aiPrompt4Title: '10 Interview Questions & Answers',
    aiPrompt4Desc: 'Predict the toughest screening questions based on your skill gaps.',

    // Cross-promo
    crossPromoTitle: 'Ready to submit your optimized resume?',
    crossPromoDesc: 'Stop retyping your CV on Workday, Greenhouse, and Lever. Autofill job applications in 1 click with JobFill.',
    crossPromoBtn: 'Get JobFill Extension',
    studioFooter: 'Built by Alpovic — Privacy-first productivity tools:',

    // History modal
    historyTitle: 'Saved ATS Scans',
    historyEmpty: 'No saved scans yet. Run an analysis and click "Save Score" to track improvements.',
    historyFreeNote: 'Free plan saves 1 scan. Upgrade to Pro for unlimited before/after score history.',
    deleteBtn: 'Delete',

    // Pro / License modal
    proTitle: 'Unlock ResumePulse Pro',
    proSubtitle: 'One-time $8.99 payment via Gumroad. No monthly subscription.',
    proPerk1: 'See 100% of missing keywords ranked by priority & JD frequency',
    proPerk2: 'Full line-by-line weak bullet audit & rewrite hints',
    proPerk3: 'All 4 AI Tailor Prompts (Resume Rewrite, STAR Bullets, Cover Letter, Interview Prep)',
    proPerk4: 'Export printable PDF Audit Reports, Markdown checklists & unlimited scan history',
    buyProBtn: 'Get Lifetime Pro ($8.99) on Gumroad',
    haveKeyLabel: 'Already have a Gumroad license key?',
    licensePlaceholder: 'Paste your license key…',
    activateBtn: 'Activate',
    deactivateBtn: 'Deactivate License',
    proActiveStatus: 'Pro Active — All features unlocked',

    // Toasts
    toastCopied: 'Copied to clipboard!',
    toastOpenedAi: 'Prompt copied! Paste (Ctrl+V) in',
    toastSavedScan: 'Scan saved to local history',
    toastScanLimit: 'Free limit (1 scan) reached. Unlock Pro for unlimited history.',
    toastExportMd: 'Markdown audit report downloaded',
    toastLicenseOk: 'ResumePulse Pro activated!',
    toastLicenseErr: 'Invalid license key. Check your key and try again.',
    toastLicenseNotCfg: 'Gumroad Product ID is not configured yet in js/config.js.',
    toastProOnly: 'This feature is included in ResumePulse Pro.'
  },

  tr: {
    tagline: 'Ücretsiz ATS CV Analizörü & İş İlanı Uyum Skorlayıcı',
    privacyPill: '%100 Gizli — Tarayıcınızda yerel çalışır',
    proBadge: 'PRO',
    freeBadge: 'ÜCRETSİZ',
    upgradeBtn: 'Pro’yu Aç',
    historyBtn: 'Geçmiş',
    heroTitle: 'Başvurmadan önce ATS filtresini geçin.',
    heroSub: 'PDF özgeçmişinizi yükleyin ve iş ilanını yapıştırın; 0–100 ATS uyum skoru, eksik anahtar kelimeler, zayıf madde uyarıları ve hazır AI düzenleme promptları anında çıksın.',
    loadDemoTech: 'Yazılım Örneği Dene',
    loadDemoMarketing: 'Pazarlama Örneği Dene',
    resumeHeading: '1. Özgeçmişiniz / CV',
    uploadPdfBtn: 'PDF / TXT Yükle',
    resumePlaceholder: 'CV metninizi buraya yapıştırın veya yukarıdan PDF / TXT dosyası seçin…',
    jdHeading: '2. Hedef İş İlanı',
    jdPlaceholder: 'İş ilanının tamamını yapıştırın (aranan nitelikler, sorumluluklar, beceriler)…',
    analyzeBtn: 'ATS Uyumunu Analiz Et',
    analyzingBtn: 'Analiz Ediliyor…',
    clearBtn: 'Temizle',
    charsLabel: 'kelime',
    pdfLoadedToast: 'PDF tarayıcınızda yerel olarak okundu',
    pdfErrorToast: 'PDF okunamadı. Metni kopyalayıp doğrudan yapıştırmayı deneyin.',
    needBothToast: 'Lütfen hem CV metninizi hem de hedef iş ilanını girin.',

    // Results
    scoreLabel: 'ATS Uyum Skoru',
    verdictStrong: 'Güçlü Uyum — Başvuruya Hazır',
    verdictGood: 'İyi Uyum — Birkaç Anahtar Kelime Dokunuşu Yeterli',
    verdictFair: 'Orta Uyum — Başvurmadan Önce Güçlendirin',
    verdictLow: 'Düşük Uyum — Ciddi Özelleştirme Gerekiyor',
    saveScanBtn: 'Skoru Kaydet',
    exportReportBtn: 'PDF Rapor / Yazdır',
    exportMdBtn: 'Dışa Aktar (.md)',

    // Dimensions
    dimKeywords: 'Anahtar Kelime & Beceri Uyumu',
    dimImpact: 'Ölçülebilir Etki & Aksiyon Fiilleri',
    dimStructure: 'Bölümler & İletişim Bilgisi',
    dimFormatting: 'ATS Formatı & Uzunluk',
    dimRole: 'Pozisyon & Deneyim Uyumu',

    // Keyword section
    keywordsTitle: 'Anahtar Kelime Eksik Analizi',
    matchedLabel: 'CV’de Bulunanlar',
    missingLabel: 'CV’de Eksik Olanlar',
    unlockMoreKeywords: 'eksik anahtar kelime gizli — Hepsini Pro ile açın',
    copyMissingBtn: 'Eksik Kelimeleri Kopyala',

    // Bullets section
    bulletsTitle: 'Madde & Etki Denetimi',
    metricsFound: 'Ölçülebilir metrik tespit edildi',
    weakBulletsHeading: 'Güçlendirilmesi Gereken Zayıf / Pasif Satırlar',
    noWeakBullets: 'Harika! Belirgin pasif/zayıf ifade tespit edilmedi.',
    unlockMoreBullets: 'satır önerisi daha kilitli — Pro ile açın',

    // Checks section
    checksTitle: 'ATS Teknik & Yapı Kontrolleri',

    // AI Tailor section
    aiTitle: 'AI CV Optimizasyon Promptları (Pro)',
    aiDesc: 'CV’nizi, iş ilanını ve tespit edilen eksik anahtar kelimeleri otomatik harmanlayıp tek tıkla ChatGPT, Claude veya Gemini’ye hazırlar.',
    aiCopyBtn: 'Promptu Kopyala',
    aiOpenIn: 'Kopyala ve Aç:',
    aiPrompt1Title: 'CV’yi İlana Göre Uyarla',
    aiPrompt1Desc: 'Eksik anahtar kelimeleri uydurma yapmadan gerçek deneyiminize doğal biçimde yerleştirir.',
    aiPrompt2Title: 'Zayıf Maddeleri STAR + Metrik ile Yeniden Yaz',
    aiPrompt2Desc: 'Pasif görev tanımlarını sonuç odaklı, ölçülebilir başarı maddelerine çevirir.',
    aiPrompt3Title: 'İlana Özel Ön Yazı (Cover Letter)',
    aiPrompt3Desc: 'Klişeden uzak, doğrudan bu pozisyonun beklentilerine oturan 3 paragraflık ön yazı yazar.',
    aiPrompt4Title: '10 Mülakat Sorusu ve Güçlü Cevaplar',
    aiPrompt4Desc: 'Eksik becerilerinize göre gelebilecek en zor mülakat sorularını öngörür.',

    // Cross-promo
    crossPromoTitle: 'Optimize ettiğiniz CV ile başvuruya hazır mısınız?',
    crossPromoDesc: 'Workday, Greenhouse ve LinkedIn formlarında CV’nizi tekrar tekrar yazmayın. JobFill ile tek tıkla doldurun.',
    crossPromoBtn: 'JobFill Eklentisini İncele',
    studioFooter: 'Alpovic tarafından geliştirildi — Gizlilik odaklı üretkenlik araçları:',

    // History modal
    historyTitle: 'Kayıtlı ATS Taramaları',
    historyEmpty: 'Henüz kayıtlı tarama yok. Analiz sonrası "Skoru Kaydet" ile gelişiminizi takip edin.',
    historyFreeNote: 'Ücretsiz planda 1 tarama kaydedilir. Sınırsız öncesi/sonrası geçmişi için Pro’ya geçin.',
    deleteBtn: 'Sil',

    // Pro / License modal
    proTitle: 'ResumePulse Pro’yu Açın',
    proSubtitle: 'Gumroad üzerinden tek seferlik $8.99 ödeme. Aylık abonelik yok.',
    proPerk1: 'Öncelik ve ilan sıklığına göre sıralı tüm eksik anahtar kelimeler',
    proPerk2: 'Satır satır zayıf madde tespiti ve yeniden yazım ipuçları',
    proPerk3: '4 uzman AI Promptu (CV Uyarlama, STAR Maddeler, Ön Yazı, Mülakat Hazırlığı)',
    proPerk4: 'Yazdırılabilir PDF Denetim Raporu, Markdown çıktısı ve sınırsız tarama geçmişi',
    buyProBtn: 'Gumroad’dan Tek Seferlik Pro Al ($8.99)',
    haveKeyLabel: 'Zaten Gumroad lisans anahtarınız var mı?',
    licensePlaceholder: 'Lisans anahtarınızı yapıştırın…',
    activateBtn: 'Etkinleştir',
    deactivateBtn: 'Lisansı Kaldır',
    proActiveStatus: 'Pro Aktif — Tüm özellikler açık',

    // Toasts
    toastCopied: 'Panoya kopyalandı!',
    toastOpenedAi: 'Prompt kopyalandı! Açılan sekmede yapıştırın (Ctrl+V):',
    toastSavedScan: 'Tarama yerel geçmişe kaydedildi',
    toastScanLimit: 'Ücretsiz limit (1 tarama) doldu. Sınırsız geçmiş için Pro’ya geçin.',
    toastExportMd: 'Markdown denetim raporu indirildi',
    toastLicenseOk: 'ResumePulse Pro etkinleştirildi!',
    toastLicenseErr: 'Geçersiz lisans anahtarı. Kontrol edip tekrar deneyin.',
    toastLicenseNotCfg: 'Gumroad Product ID henüz js/config.js içinde ayarlanmadı.',
    toastProOnly: 'Bu özellik ResumePulse Pro paketindedir.'
  }
};

function detectLang() {
  return (navigator.language || 'en').toLowerCase().startsWith('tr') ? 'tr' : 'en';
}

function t(lang, key) {
  return TRANSLATIONS[lang]?.[key] ?? TRANSLATIONS.en[key] ?? key;
}

window.RP.TRANSLATIONS = TRANSLATIONS;
window.RP.detectLang = detectLang;
window.RP.t = t;
