/* BrandQR — Gumroad License Verification & Pro Entitlement Manager */
'use strict';

(function initBrandQRGumroad(globalScope) {
  function getConfig() {
    return (globalScope.BRANDQR_CONFIG && globalScope.BRANDQR_CONFIG.gumroad) || {
      productId: 'YOUR_GUMROAD_PRODUCT_ID',
      productPermalink: 'brandqr',
      checkoutUrl: 'https://alpovic.gumroad.com/l/brandqr',
      webProxyEndpoint: '/api/gumroad-verify',
      directEndpoint: 'https://api.gumroad.com/v2/licenses/verify'
    };
  }

  function getStorageKey() {
    return (globalScope.BRANDQR_CONFIG && globalScope.BRANDQR_CONFIG.storageKeys && globalScope.BRANDQR_CONFIG.storageKeys.license)
      || 'brandqr_pro_license_v1';
  }

  /**
   * Routes http:/https: to webProxyEndpoint (to avoid browser CORS errors on Web App)
   * and chrome-extension:/moz-extension:/file: directly to directEndpoint.
   */
  function resolveVerifyEndpoint(protocolOverride) {
    const cfg = getConfig();
    const proto = typeof protocolOverride === 'string'
      ? protocolOverride
      : (typeof window !== 'undefined' && window.location ? window.location.protocol : 'https:');

    if (proto === 'http:' || proto === 'https:') {
      return cfg.webProxyEndpoint;
    }
    if (proto === 'chrome-extension:' || proto === 'moz-extension:' || proto === 'file:') {
      return cfg.directEndpoint;
    }
    return cfg.directEndpoint;
  }

  function loadStoredLicense() {
    try {
      const raw = localStorage.getItem(getStorageKey());
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.active === true && typeof parsed.licenseKey === 'string' && parsed.licenseKey.length > 4) {
        return parsed;
      }
      return null;
    } catch (_err) {
      return null;
    }
  }

  function isProActive() {
    return loadStoredLicense() !== null;
  }

  function saveLicense(licenseKey, purchase) {
    const record = {
      active: true,
      licenseKey: licenseKey.trim(),
      email: (purchase && purchase.email) || '',
      verifiedAt: new Date().toISOString()
    };
    try {
      localStorage.setItem(getStorageKey(), JSON.stringify(record));
    } catch (_err) {}
    return record;
  }

  function clearLicense() {
    try {
      localStorage.removeItem(getStorageKey());
    } catch (_err) {}
  }

  async function verifyLicenseKey(rawKey, fetchImpl) {
    const key = String(rawKey || '').trim();
    if (!key) {
      return { ok: false, reason: 'empty' };
    }

    const cfg = getConfig();
    const endpoint = resolveVerifyEndpoint();
    const bodyParams = new URLSearchParams();
    bodyParams.set('license_key', key);
    if (cfg.productId && cfg.productId !== 'YOUR_GUMROAD_PRODUCT_ID') {
      bodyParams.set('product_id', cfg.productId);
    } else {
      bodyParams.set('product_permalink', cfg.productPermalink);
    }
    bodyParams.set('increment_uses_count', 'false');

    const doFetch = typeof fetchImpl === 'function' ? fetchImpl : fetch;

    try {
      const response = await doFetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: bodyParams.toString()
      });

      const data = await response.json().catch(() => null);
      if (!response.ok || !data || data.success !== true) {
        return { ok: false, reason: 'invalid', data };
      }

      const purchase = data.purchase || {};
      if (purchase.refunded === true || purchase.chargebacked === true || purchase.disputed === true) {
        return { ok: false, reason: 'refunded', data };
      }

      const saved = saveLicense(key, purchase);
      return { ok: true, license: saved, data };
    } catch (err) {
      return { ok: false, reason: 'network', error: err };
    }
  }

  const api = {
    resolveVerifyEndpoint,
    loadStoredLicense,
    isProActive,
    saveLicense,
    clearLicense,
    verifyLicenseKey
  };

  globalScope.BrandQRGumroad = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
