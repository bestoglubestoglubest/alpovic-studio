(function (global) {
  'use strict';

  const LICENSE_STORAGE_KEY = 'frameshot_pro_license_v1';

  function isExtensionEnv() {
    return location.protocol === 'chrome-extension:' || location.protocol === 'moz-extension:';
  }

  function getStoredLicense() {
    try {
      const raw = localStorage.getItem(LICENSE_STORAGE_KEY);
      if (!raw) return { isPro: false, licenseKey: '', verifiedAt: 0 };
      const parsed = JSON.parse(raw);
      return {
        isPro: Boolean(parsed?.isPro),
        licenseKey: String(parsed?.licenseKey || ''),
        verifiedAt: Number(parsed?.verifiedAt || 0)
      };
    } catch {
      return { isPro: false, licenseKey: '', verifiedAt: 0 };
    }
  }

  function saveStoredLicense(lic) {
    const clean = {
      isPro: Boolean(lic?.isPro),
      licenseKey: String(lic?.licenseKey || ''),
      verifiedAt: Number(lic?.verifiedAt || Date.now())
    };
    try {
      localStorage.setItem(LICENSE_STORAGE_KEY, JSON.stringify(clean));
    } catch {
      // ignore
    }
    return clean;
  }

  function clearStoredLicense() {
    const empty = { isPro: false, licenseKey: '', verifiedAt: 0 };
    try {
      localStorage.removeItem(LICENSE_STORAGE_KEY);
    } catch {
      // ignore
    }
    return empty;
  }

  function maskKey(key) {
    const s = String(key || '').trim();
    if (s.length <= 8) return '••••-••••';
    return `${s.slice(0, 4)}••••${s.slice(-4)}`;
  }

  async function verifyLicenseKey(rawKey) {
    const cfg = global.FRAMESHOT_CONFIG.gumroad;
    const key = String(rawKey || '').trim();
    if (!key) return { ok: false, errorCode: 'EMPTY_KEY' };
    if (!cfg.productId || cfg.productId === 'YOUR_GUMROAD_PRODUCT_ID') {
      return { ok: false, errorCode: 'NOT_CONFIGURED' };
    }

    const endpoint = isExtensionEnv()
      ? cfg.directEndpoint
      : (location.protocol === 'file:' ? cfg.directEndpoint : cfg.webProxyEndpoint);

    const body = new URLSearchParams({
      product_id: cfg.productId,
      license_key: key,
      increment_uses_count: 'true'
    });

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString()
      });
      const data = await res.json();
      if (data?.success && !data?.purchase?.refunded && !data?.purchase?.chargebacked) {
        const license = saveStoredLicense({ isPro: true, licenseKey: key, verifiedAt: Date.now() });
        return { ok: true, license };
      }
      return { ok: false, errorCode: 'INVALID_KEY' };
    } catch {
      return { ok: false, errorCode: 'NETWORK_ERROR' };
    }
  }

  global.FRAMESHOT_LICENSE = {
    getStoredLicense,
    clearStoredLicense,
    maskKey,
    verifyLicenseKey
  };
})(window);
