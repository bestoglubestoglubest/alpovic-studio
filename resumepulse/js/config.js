window.RP = window.RP || {};

window.RP.APP_CONFIG = {
  appName: 'ResumePulse',
  version: '1.0.0',
  siteUrl: 'https://resumepulse-ats.netlify.app/',

  gumroad: {
    verifyEndpoint: 'https://api.gumroad.com/v2/licenses/verify',
    productId: '9r-iqEmAcJxDyc7_CiOtwQ==',
    productPermalink: 'resumepulse',
    checkoutUrl: 'https://alpovic.gumroad.com/l/resumepulse'
  },

  limits: {
    freeVisibleMissingKeywords: 5,
    freeVisibleWeakBullets: 2,
    freeMaxSavedScans: 1
  },

  alpovicTools: {
    jobfillUrl: 'https://alpovic.gumroad.com/l/jobfill-pro',
    promptvaultUrl: 'https://alpovic.gumroad.com/l/promtvault',
    scriptflowUrl: 'https://alpovic.gumroad.com/l/scriptflow'
  }
};
