(function (global) {
  'use strict';

  const BACKGROUNDS = [
    // Free curated studio gradients (4)
    {
      id: 'indigo-pulse',
      name: { en: 'Indigo Pulse', tr: 'İndigo Nabız' },
      isPro: false,
      type: 'gradient',
      stops: ['#4f46e5', '#7c3aed', '#ec4899'],
      angle: 135
    },
    {
      id: 'ocean-glass',
      name: { en: 'Ocean Glass', tr: 'Okyanus Camı' },
      isPro: false,
      type: 'gradient',
      stops: ['#0ea5e9', '#2563eb', '#1e1b4b'],
      angle: 135
    },
    {
      id: 'sunset-amber',
      name: { en: 'Sunset Glow', tr: 'Gün Batımı' },
      isPro: false,
      type: 'gradient',
      stops: ['#f97316', '#ec4899', '#6d28d9'],
      angle: 125
    },
    {
      id: 'slate-minimal',
      name: { en: 'Slate Studio', tr: 'Koyu Stüdyo' },
      isPro: false,
      type: 'gradient',
      stops: ['#1e293b', '#0f172a', '#020617'],
      angle: 145
    },

    // Pro backgrounds (8 mesh/studio gradients + Solid + Transparent)
    {
      id: 'aurora-mint',
      name: { en: 'Aurora Mint', tr: 'Aurora Nane' },
      isPro: true,
      type: 'mesh',
      base: '#064e3b',
      blobs: [
        { x: 0.15, y: 0.2, r: 0.75, color: '#10b981' },
        { x: 0.85, y: 0.25, r: 0.7, color: '#06b6d4' },
        { x: 0.55, y: 0.85, r: 0.75, color: '#3b82f6' }
      ]
    },
    {
      id: 'peach-velvet',
      name: { en: 'Peach Velvet', tr: 'Şeftali Kadife' },
      isPro: true,
      type: 'mesh',
      base: '#4c1d95',
      blobs: [
        { x: 0.2, y: 0.2, r: 0.8, color: '#fb7185' },
        { x: 0.82, y: 0.3, r: 0.72, color: '#fbbf24' },
        { x: 0.48, y: 0.88, r: 0.78, color: '#c084fc' }
      ]
    },
    {
      id: 'cyber-violet',
      name: { en: 'Cyber Violet', tr: 'Siber Mor' },
      isPro: true,
      type: 'mesh',
      base: '#09090b',
      blobs: [
        { x: 0.18, y: 0.8, r: 0.72, color: '#7c3aed' },
        { x: 0.82, y: 0.2, r: 0.72, color: '#ec4899' },
        { x: 0.5, y: 0.5, r: 0.6, color: '#2563eb' }
      ]
    },
    {
      id: 'apple-titanium',
      name: { en: 'Clean Silver', tr: 'Temiz Gümüş' },
      isPro: true,
      type: 'gradient',
      stops: ['#f8fafc', '#e2e8f0', '#cbd5e1'],
      angle: 135
    },
    {
      id: 'emerald-noir',
      name: { en: 'Emerald Noir', tr: 'Zümrüt Gece' },
      isPro: true,
      type: 'gradient',
      stops: ['#022c22', '#065f46', '#0f172a'],
      angle: 135
    },
    {
      id: 'crimson-flare',
      name: { en: 'Crimson Flare', tr: 'Kızıl Parlama' },
      isPro: true,
      type: 'gradient',
      stops: ['#450a0a', '#dc2626', '#f97316'],
      angle: 130
    },
    {
      id: 'cobalt-sky',
      name: { en: 'Cobalt Mesh', tr: 'Kobalt Işık' },
      isPro: true,
      type: 'mesh',
      base: '#0f172a',
      blobs: [
        { x: 0.2, y: 0.25, r: 0.75, color: '#38bdf8' },
        { x: 0.8, y: 0.75, r: 0.75, color: '#6366f1' },
        { x: 0.75, y: 0.2, r: 0.55, color: '#a855f7' }
      ]
    },
    {
      id: 'gold-luxe',
      name: { en: 'Warm Gold', tr: 'Sıcak Altın' },
      isPro: true,
      type: 'gradient',
      stops: ['#1c1917', '#78350f', '#d97706'],
      angle: 135
    },
    {
      id: 'solid-custom',
      name: { en: 'Custom Solid', tr: 'Özel Düz Renk' },
      isPro: true,
      type: 'solid'
    },
    {
      id: 'transparent',
      name: { en: 'Transparent PNG', tr: 'Şeffaf PNG' },
      isPro: true,
      type: 'transparent'
    }
  ];

  const FRAMES = [
    { id: 'macos-dark', isPro: false, label: { en: 'macOS Dark', tr: 'macOS Koyu' } },
    { id: 'macos-light', isPro: false, label: { en: 'macOS Light', tr: 'macOS Açık' } },
    { id: 'clean', isPro: false, label: { en: 'Clean Card', tr: 'Sade Kart' } },
    { id: 'none', isPro: true, label: { en: 'No Frame (Raw SS)', tr: 'Çerçevesiz (Ham SS)' } },
    { id: 'browser-dark', isPro: true, label: { en: 'Browser Bar (Dark)', tr: 'Tarayıcı Çubuğu (Koyu)' } },
    { id: 'browser-light', isPro: true, label: { en: 'Browser Bar (Light)', tr: 'Tarayıcı Çubuğu (Açık)' } },
    { id: 'glass-border', isPro: true, label: { en: 'Glass Frame', tr: 'Cam Çerçeve' } }
  ];

  const ASPECT_RATIOS = [
    { id: 'auto', isPro: false, w: 0, h: 0, label: { en: 'Auto Fit', tr: 'Otomatik' } },
    { id: '16:9', isPro: false, w: 16, h: 9, label: { en: '16:9 (X / YouTube)', tr: '16:9 (X / YouTube)' } },
    { id: '1:1', isPro: false, w: 1, h: 1, label: { en: '1:1 Square', tr: '1:1 Kare' } },
    { id: 'gumroad', isPro: true, w: 1280, h: 720, fixed: true, label: { en: 'Gumroad Cover (1280×720)', tr: 'Gumroad Kapak (1280×720)' } },
    { id: 'cws', isPro: true, w: 1280, h: 800, fixed: true, label: { en: 'Store Shot (1280×800)', tr: 'Mağaza Görseli (1280×800)' } },
    { id: 'ph', isPro: true, w: 1270, h: 760, fixed: true, label: { en: 'Product Hunt (1270×760)', tr: 'Product Hunt (1270×760)' } },
    { id: '4:5', isPro: true, w: 4, h: 5, label: { en: '4:5 Portrait (IG/LinkedIn)', tr: '4:5 Dikey (IG/LinkedIn)' } }
  ];

  const ANNOTATION_COLORS = [
    '#ef4444', '#f97316', '#facc15', '#22c55e', '#06b6d4', '#6366f1', '#ec4899', '#ffffff'
  ];

  global.FRAMESHOT_CONFIG = {
    appName: 'FrameShot',
    version: '1.0.0',
    gumroad: {
      productId: 'bOZytkmzi4vhhKG2X0fjLw==',
      productPermalink: 'frameshot',
      checkoutUrl: 'https://alpovic.gumroad.com/l/frameshot',
      webProxyEndpoint: '/api/gumroad-verify',
      directEndpoint: 'https://api.gumroad.com/v2/licenses/verify'
    },
    BACKGROUNDS,
    FRAMES,
    ASPECT_RATIOS,
    ANNOTATION_COLORS
  };
})(window);
