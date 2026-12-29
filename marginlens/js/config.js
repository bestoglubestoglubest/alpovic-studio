(function (global) {
  'use strict';

  // Verified 2026 regional Etsy payment processing, regulatory fee, and VAT-on-fees defaults
  const REGIONS = [
    {
      id: 'US',
      currency: '$',
      label: { en: 'United States (USD)', tr: 'ABD (USD)' },
      etsyPayPct: 3.0,
      etsyPayFixed: 0.25,
      etsyRegPct: 0.0,
      vatOnFeesPct: 0.0,
      shopifyPayPct: 2.9,
      shopifyPayFixed: 0.30,
      ebayFinalPct: 13.25,
      ebayFixed: 0.40
    },
    {
      id: 'UK',
      currency: '£',
      label: { en: 'United Kingdom (GBP)', tr: 'Birleşik Krallık (GBP)' },
      etsyPayPct: 4.0,
      etsyPayFixed: 0.20,
      etsyRegPct: 0.32,
      vatOnFeesPct: 20.0,
      shopifyPayPct: 2.0,
      shopifyPayFixed: 0.25,
      ebayFinalPct: 12.8,
      ebayFixed: 0.30
    },
    {
      id: 'EU',
      currency: '€',
      label: { en: 'European Union (EUR)', tr: 'Avrupa Birliği (EUR)' },
      etsyPayPct: 4.0,
      etsyPayFixed: 0.30,
      etsyRegPct: 0.40,
      vatOnFeesPct: 20.0,
      shopifyPayPct: 2.4,
      shopifyPayFixed: 0.25,
      ebayFinalPct: 12.5,
      ebayFixed: 0.35
    },
    {
      id: 'TR',
      currency: '$',
      label: { en: 'Turkey Seller (USD)', tr: 'Türkiye Satıcısı (USD)' },
      etsyPayPct: 6.5,
      etsyPayFixed: 0.25,
      etsyRegPct: 2.27,
      vatOnFeesPct: 20.0,
      shopifyPayPct: 2.9,
      shopifyPayFixed: 0.30,
      ebayFinalPct: 13.25,
      ebayFixed: 0.40
    },
    {
      id: 'CA',
      currency: '$',
      label: { en: 'Canada (CAD)', tr: 'Kanada (CAD)' },
      etsyPayPct: 3.0,
      etsyPayFixed: 0.25,
      etsyRegPct: 0.0,
      vatOnFeesPct: 5.0,
      shopifyPayPct: 2.9,
      shopifyPayFixed: 0.30,
      ebayFinalPct: 13.25,
      ebayFixed: 0.40
    },
    {
      id: 'AU',
      currency: '$',
      label: { en: 'Australia (AUD)', tr: 'Avustralya (AUD)' },
      etsyPayPct: 3.0,
      etsyPayFixed: 0.25,
      etsyRegPct: 0.0,
      vatOnFeesPct: 10.0,
      shopifyPayPct: 1.75,
      shopifyPayFixed: 0.30,
      ebayFinalPct: 13.4,
      ebayFixed: 0.30
    }
  ];

  // Built-in sample Etsy/POD orders CSV so first-time visitors can test the Loss Auditor in 1 click
  const SAMPLE_CSV = [
    'SKU,Product Name,Sale Price,Shipping Charged,Item Cost,Actual Shipping,Qty,Offsite Ad',
    'MUG-01,Minimalist Ceramic Mug,16.99,4.99,10.90,6.40,42,Yes',
    'TEE-04,Oversized Streetwear Tee (POD),29.90,0.00,15.80,4.75,68,No',
    'STK-09,Holographic Laptop Sticker Pack,4.50,0.00,2.10,1.35,115,Yes',
    'TOTE-02,Heavy Canvas Tote Bag,24.00,3.99,8.40,4.20,31,No',
    'HOOD-07,Embroidered Heavyweight Hoodie,54.00,0.00,29.50,8.90,24,Yes',
    'DIGI-11,Notion Freelance Finance Template,14.00,0.00,0.00,0.00,89,No',
    'PRINT-03,Framed Botanical Wall Art 16x20,38.00,6.00,21.50,9.40,19,Yes'
  ].join('\n');

  global.MARGINLENS_CONFIG = {
    appName: 'MarginLens',
    version: '1.0.0',
    gumroad: {
      productId: 'kySHfd1mgfQmUIiInbBB_g==',
      productPermalink: 'marginlens',
      checkoutUrl: 'https://alpovic.gumroad.com/l/marginlens',
      webProxyEndpoint: '/api/gumroad-verify',
      directEndpoint: 'https://api.gumroad.com/v2/licenses/verify'
    },
    REGIONS,
    SAMPLE_CSV
  };
})(window);
