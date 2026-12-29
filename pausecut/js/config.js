(function (global) {
  'use strict';

  const FREE_MAX_SECONDS = 60; // 60 seconds free tier
  const FREE_MAX_EXPORTS = 2; // 2 free WAV exports

  const MASTER_PRESETS = {
    podcast: {
      id: 'podcast',
      highpassHz: 80,
      lowShelfDb: 2.0,
      presenceFreq: 3000,
      presenceDb: 2.2,
      airDb: 1.0,
      compThreshold: -20,
      compRatio: 4,
      targetRmsDb: -16,
      ceilingDb: -1.0
    },
    youtube: {
      id: 'youtube',
      highpassHz: 95,
      lowShelfDb: 0.5,
      presenceFreq: 3500,
      presenceDb: 3.2,
      airDb: 2.2,
      compThreshold: -18,
      compRatio: 4.5,
      targetRmsDb: -14,
      ceilingDb: -1.0
    },
    voiceover: {
      id: 'voiceover',
      highpassHz: 75,
      lowShelfDb: 1.5,
      presenceFreq: 2800,
      presenceDb: 1.8,
      airDb: 1.5,
      compThreshold: -22,
      compRatio: 3.2,
      targetRmsDb: -16,
      ceilingDb: -1.0
    }
  };

  global.PAUSECUT_CONFIG = {
    appName: 'PauseCut',
    version: '1.0.1',
    FREE_MAX_SECONDS,
    FREE_MAX_EXPORTS,
    MASTER_PRESETS,
    gumroad: {
      productId: 'PLpHhvK21bHawmA16K8ncg==',
      productPermalink: 'pausecut',
      checkoutUrl: 'https://alpovic.gumroad.com/l/pausecut',
      webProxyEndpoint: '/api/gumroad-verify',
      directEndpoint: 'https://api.gumroad.com/v2/licenses/verify'
    }
  };
})(window);
