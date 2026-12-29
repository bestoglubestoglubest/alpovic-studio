(function (global) {
  'use strict';

  const FREE_MAX_PAGES = 1;
  const FREE_MAX_EXPORTS = 2;
  const FREE_MAX_REDACTIONS = 2;

  global.REDACTVAULT_CONFIG = {
    appName: 'RedactVault',
    version: '1.0.1',
    FREE_MAX_PAGES,
    FREE_MAX_EXPORTS,
    FREE_MAX_REDACTIONS,
    gumroad: {
      productId: 'cX_5Rcai_bwLOYzkTssSgg==',
      productPermalink: 'redactvault',
      checkoutUrl: 'https://alpovic.gumroad.com/l/redactvault',
      webProxyEndpoint: '/api/gumroad-verify',
      directEndpoint: 'https://api.gumroad.com/v2/licenses/verify'
    }
  };
})(window);
