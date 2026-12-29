/* BrandQR — Application Configuration */
'use strict';

(function initBrandQRConfig(globalScope) {
  const BRANDQR_CONFIG = Object.freeze({
    appName: 'BrandQR',
    version: '1.0.1',
    storageKeys: Object.freeze({
      license: 'brandqr_pro_license_v1',
      theme: 'brandqr_theme_v1',
      lang: 'brandqr_lang_v1',
      preferences: 'brandqr_prefs_v1',
      freeExports: 'brandqr_free_exports_v1'
    }),
    pricing: Object.freeze({
      currency: '$',
      amount: 12,
      label: '$12 Lifetime'
    }),
    gumroad: Object.freeze({
      productId: '-ueJ5MDZwz5koE3YbMfcVQ==',
      productPermalink: 'brandqr',
      checkoutUrl: 'https://alpovic.gumroad.com/l/brandqr',
      webProxyEndpoint: '/api/gumroad-verify',
      directEndpoint: 'https://api.gumroad.com/v2/licenses/verify'
    }),
    limits: Object.freeze({
      maxBatchRows: 200,
      freeMaxExports: 2,
      freePngSize: 512,
      proStandardPngSize: 1024,
      proPngSize: 2048,
      minLogoScale: 14,
      maxLogoScale: 24,
      defaultLogoScale: 20,
      defaultQuietZone: 4
    })
  });

  globalScope.BRANDQR_CONFIG = BRANDQR_CONFIG;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = BRANDQR_CONFIG;
  }
})(typeof window !== 'undefined' ? window : globalThis);
