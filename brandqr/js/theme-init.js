/* BrandQR — Pre-Paint Theme & Language Initializer (No Inline Script) */
'use strict';

(function initThemePrePaint() {
  try {
    const savedTheme = localStorage.getItem('brandqr_theme_v1') || 'system';
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const resolvedTheme = savedTheme === 'system' ? (prefersDark ? 'dark' : 'light') : savedTheme;
    document.documentElement.dataset.theme = resolvedTheme;
    document.documentElement.dataset.themePref = savedTheme;

    const savedLang = localStorage.getItem('brandqr_lang_v1');
    const browserLang = (navigator.language || 'en').toLowerCase().startsWith('tr') ? 'tr' : 'en';
    const activeLang = savedLang === 'en' || savedLang === 'tr' ? savedLang : browserLang;
    document.documentElement.lang = activeLang;
  } catch (_err) {
    document.documentElement.dataset.theme = 'dark';
    document.documentElement.dataset.themePref = 'system';
  }
})();
