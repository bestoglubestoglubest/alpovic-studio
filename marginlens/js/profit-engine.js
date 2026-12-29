(function (global) {
  'use strict';

  function num(v) {
    const n = Number(v);
    return Number.isFinite(n) ? Math.max(0, n) : 0;
  }

  function round2(v) {
    return Math.round((Number(v) + Number.EPSILON) * 100) / 100;
  }

  function getRegionById(regionId) {
    const list = global.MARGINLENS_CONFIG.REGIONS;
    return list.find((r) => r.id === regionId) || list[0];
  }

  function calculateEtsyBreakdown(rawInput, region) {
    const reg = region || getRegionById(rawInput?.regionId);
    const itemPrice = num(rawInput?.itemPrice);
    const shippingCharged = num(rawInput?.shippingCharged);
    const itemCost = num(rawInput?.itemCost);
    const actualShipping = num(rawInput?.actualShipping);
    const packaging = num(rawInput?.packaging);
    const etsyAdsFee = num(rawInput?.etsyAdsPerOrder);
    const offsiteRatePct = Number(rawInput?.offsiteRatePct) === 12 ? 12 : 15;
    const offsiteSharePct = Math.min(100, Math.max(0, num(rawInput?.offsiteSharePct)));
    const includeVat = Boolean(rawInput?.includeVat);

    const buyerTotal = itemPrice + shippingCharged;
    const cogsTotal = itemCost + actualShipping + packaging;

    const listingFee = 0.20;
    const transactionFee = buyerTotal * 0.065;
    const paymentFee = buyerTotal * (reg.etsyPayPct / 100) + reg.etsyPayFixed;
    const regulatoryFee = buyerTotal * (reg.etsyRegPct / 100);

    // Etsy caps Offsite Ads fee at $100 per order
    const offsiteFullFee = Math.min(100, buyerTotal * (offsiteRatePct / 100));
    const offsiteBlendedFee = offsiteFullFee * (offsiteSharePct / 100);

    const vatRate = includeVat ? reg.vatOnFeesPct / 100 : 0;

    const basePlatformFees = listingFee + transactionFee + paymentFee + regulatoryFee + etsyAdsFee;
    const vatOrganic = basePlatformFees * vatRate;
    const vatOffsite = (basePlatformFees + offsiteFullFee) * vatRate;
    const vatBlended = (basePlatformFees + offsiteBlendedFee) * vatRate;

    const totalFeesOrganic = basePlatformFees + vatOrganic;
    const totalFeesOffsite = basePlatformFees + offsiteFullFee + vatOffsite;
    const totalFeesBlended = basePlatformFees + offsiteBlendedFee + vatBlended;

    const organicProfit = buyerTotal - cogsTotal - totalFeesOrganic;
    const offsiteProfit = buyerTotal - cogsTotal - totalFeesOffsite;
    const blendedProfit = buyerTotal - cogsTotal - totalFeesBlended;

    const organicMarginPct = buyerTotal > 0 ? (organicProfit / buyerTotal) * 100 : 0;
    const offsiteMarginPct = buyerTotal > 0 ? (offsiteProfit / buyerTotal) * 100 : 0;
    const blendedMarginPct = buyerTotal > 0 ? (blendedProfit / buyerTotal) * 100 : 0;

    let alertLevel = 'healthy';
    if (offsiteProfit < 0 || blendedProfit < 0) {
      alertLevel = 'loss';
    } else if (blendedMarginPct < 15) {
      alertLevel = 'thin';
    }

    return {
      region: reg,
      buyerTotal,
      cogsTotal,
      listingFee,
      transactionFee,
      paymentFee,
      regulatoryFee,
      paymentAndRegFee: paymentFee + regulatoryFee,
      etsyAdsFee,
      offsiteFullFee,
      offsiteBlendedFee,
      vatOrganic,
      vatOffsite,
      vatBlended,
      totalFeesOrganic,
      totalFeesOffsite,
      totalFeesBlended,
      organicProfit,
      offsiteProfit,
      blendedProfit,
      organicMarginPct,
      offsiteMarginPct,
      blendedMarginPct,
      hasOffsiteLoss: offsiteProfit < 0,
      isBlendedLoss: blendedProfit < 0,
      alertLevel
    };
  }

  function solvePrices(rawInput, region, targetMarginPct) {
    const reg = region || getRegionById(rawInput?.regionId);
    const target = Math.min(85, Math.max(0, num(targetMarginPct)));

    function solveForCondition(predicate) {
      let lo = 0;
      let hi = Math.max(50, (num(rawInput?.itemCost) + num(rawInput?.actualShipping) + num(rawInput?.packaging) + num(rawInput?.etsyAdsPerOrder) + 5) * 4);
      const maxHi = 100000;
      while (!predicate(calculateEtsyBreakdown({ ...rawInput, itemPrice: hi }, reg)) && hi < maxHi) {
        hi *= 2;
      }
      if (!predicate(calculateEtsyBreakdown({ ...rawInput, itemPrice: hi }, reg))) {
        return null;
      }
      if (predicate(calculateEtsyBreakdown({ ...rawInput, itemPrice: 0 }, reg))) {
        return 0;
      }
      for (let i = 0; i < 64; i += 1) {
        const mid = (lo + hi) / 2;
        if (predicate(calculateEtsyBreakdown({ ...rawInput, itemPrice: mid }, reg))) {
          hi = mid;
        } else {
          lo = mid;
        }
      }
      return Math.ceil(hi * 100) / 100;
    }

    const breakEvenPrice = solveForCondition((res) => res.blendedProfit >= 0);
    const recommendedPrice = solveForCondition((res) => res.buyerTotal > 0 && res.blendedMarginPct >= target);

    return {
      targetMarginPct: target,
      breakEvenPrice,
      recommendedPrice,
      feasible: recommendedPrice !== null
    };
  }

  function comparePlatforms(rawInput, region) {
    const reg = region || getRegionById(rawInput?.regionId);
    const etsy = calculateEtsyBreakdown(rawInput, reg);
    const buyerTotal = etsy.buyerTotal;
    const cogsTotal = etsy.cogsTotal;
    const vatRate = rawInput?.includeVat ? reg.vatOnFeesPct / 100 : 0;

    // 1. Etsy (Blended)
    const etsyRow = {
      id: 'etsy',
      name: 'Etsy (Blended)',
      feeNote: `6.5% + ${reg.etsyPayPct}% + Offsite`,
      totalFees: etsy.totalFeesBlended,
      netProfit: etsy.blendedProfit,
      marginPct: etsy.blendedMarginPct,
      isBest: false
    };

    // 2. Shopify (Shopify Payments Basic — card fee only, excl. monthly plan)
    const shopifyFees = buyerTotal * (reg.shopifyPayPct / 100) + reg.shopifyPayFixed;
    const shopifyNet = buyerTotal - cogsTotal - shopifyFees;
    const shopifyRow = {
      id: 'shopify',
      name: 'Shopify (Payments)',
      feeNote: `${reg.shopifyPayPct}% + ${reg.currency}${reg.shopifyPayFixed.toFixed(2)}`,
      totalFees: shopifyFees,
      netProfit: shopifyNet,
      marginPct: buyerTotal > 0 ? (shopifyNet / buyerTotal) * 100 : 0,
      isBest: false
    };

    // 3. eBay (Final Value Fee + Fixed Order Fee + regional VAT on fees)
    const ebayBaseFees = buyerTotal * (reg.ebayFinalPct / 100) + reg.ebayFixed;
    const ebayFees = ebayBaseFees * (1 + vatRate);
    const ebayNet = buyerTotal - cogsTotal - ebayFees;
    const ebayRow = {
      id: 'ebay',
      name: 'eBay',
      feeNote: `${reg.ebayFinalPct}% + ${reg.currency}${reg.ebayFixed.toFixed(2)}`,
      totalFees: ebayFees,
      netProfit: ebayNet,
      marginPct: buyerTotal > 0 ? (ebayNet / buyerTotal) * 100 : 0,
      isBest: false
    };

    // 4. Gumroad (10% + $0.50 flat + 2.9% + $0.30 payment processing)
    const gumroadFees = buyerTotal * 0.10 + 0.50 + (buyerTotal * 0.029 + 0.30);
    const gumroadNet = buyerTotal - cogsTotal - gumroadFees;
    const gumroadRow = {
      id: 'gumroad',
      name: 'Gumroad',
      feeNote: '10% + 2.9% + $0.80',
      totalFees: gumroadFees,
      netProfit: gumroadNet,
      marginPct: buyerTotal > 0 ? (gumroadNet / buyerTotal) * 100 : 0,
      isBest: false
    };

    const rows = [etsyRow, shopifyRow, ebayRow, gumroadRow];
    let bestIdx = 0;
    for (let i = 1; i < rows.length; i += 1) {
      if (rows[i].netProfit > rows[bestIdx].netProfit) {
        bestIdx = i;
      }
    }
    rows[bestIdx].isBest = true;

    return rows;
  }

  function parseCsv(text) {
    const clean = String(text || '').replace(/^\uFEFF/, '');
    const rows = [];
    let row = [];
    let field = '';
    let inQuotes = false;

    for (let i = 0; i < clean.length; i += 1) {
      const ch = clean[i];
      if (inQuotes) {
        if (ch === '"') {
          if (clean[i + 1] === '"') {
            field += '"';
            i += 1;
          } else {
            inQuotes = false;
          }
        } else {
          field += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(field.trim());
        field = '';
      } else if (ch === '\r') {
        if (clean[i + 1] === '\n') i += 1;
        row.push(field.trim());
        if (row.some((cell) => cell !== '')) rows.push(row);
        row = [];
        field = '';
      } else if (ch === '\n') {
        row.push(field.trim());
        if (row.some((cell) => cell !== '')) rows.push(row);
        row = [];
        field = '';
      } else {
        field += ch;
      }
    }
    if (field !== '' || row.length > 0) {
      row.push(field.trim());
      if (row.some((cell) => cell !== '')) rows.push(row);
    }
    return rows;
  }

  function parseMoneyCell(val) {
    const cleaned = String(val || '').replace(/[^0-9.\-]/g, '');
    const n = Number(cleaned);
    return Number.isFinite(n) ? Math.max(0, n) : 0;
  }

  function findHeaderIndex(headers, patterns, excludePatterns) {
    const norm = headers.map((h) => String(h || '').toLowerCase().trim());
    for (const pat of patterns) {
      const idx = norm.findIndex((h) => {
        if (excludePatterns && excludePatterns.some((ex) => h.includes(ex))) return false;
        return h === pat || h.includes(pat);
      });
      if (idx !== -1) return idx;
    }
    return -1;
  }

  function auditOrdersCsv(csvText, region, defaultOffsiteRatePct, includeVat) {
    const reg = region || getRegionById('US');
    const matrix = parseCsv(csvText);
    if (matrix.length < 2) {
      return {
        ok: false,
        rows: [],
        summary: { totalRevenue: 0, totalFees: 0, totalNetProfit: 0, lossSkuCount: 0, totalSkus: 0 }
      };
    }

    const headers = matrix[0];
    const idxSku = findHeaderIndex(headers, ['sku', 'listing id', 'item id', 'code']);
    const idxName = findHeaderIndex(headers, ['product name', 'title', 'item name', 'product', 'listing']);
    const idxPrice = findHeaderIndex(headers, ['sale price', 'item price', 'unit price', 'price']);
    const idxShipCharged = findHeaderIndex(headers, ['shipping charged', 'buyer shipping', 'shipping'], ['actual', 'cost', 'my ']);
    const idxCost = findHeaderIndex(headers, ['item cost', 'cogs', 'pod cost', 'unit cost', 'cost'], ['shipping']);
    const idxActualShip = findHeaderIndex(headers, ['actual shipping', 'shipping cost', 'my shipping', 'fulfillment shipping']);
    const idxPack = findHeaderIndex(headers, ['packaging', 'extras']);
    const idxQty = findHeaderIndex(headers, ['qty', 'quantity', 'units', 'orders', 'sold']);
    const idxOffsite = findHeaderIndex(headers, ['offsite ad', 'offsite ads', 'offsite']);

    const audited = [];
    let totalRevenue = 0;
    let totalFees = 0;
    let totalNetProfit = 0;
    let lossSkuCount = 0;

    for (let r = 1; r < matrix.length; r += 1) {
      const cells = matrix[r];
      const sku = idxSku >= 0 ? (cells[idxSku] || `SKU-${r}`) : `SKU-${r}`;
      const name = idxName >= 0 ? (cells[idxName] || sku) : sku;
      const itemPrice = idxPrice >= 0 ? parseMoneyCell(cells[idxPrice]) : 0;
      const shippingCharged = idxShipCharged >= 0 ? parseMoneyCell(cells[idxShipCharged]) : 0;
      const itemCost = idxCost >= 0 ? parseMoneyCell(cells[idxCost]) : 0;
      const actualShipping = idxActualShip >= 0 ? parseMoneyCell(cells[idxActualShip]) : 0;
      const packaging = idxPack >= 0 ? parseMoneyCell(cells[idxPack]) : 0;
      const rawQty = idxQty >= 0 ? parseMoneyCell(cells[idxQty]) : 1;
      const qty = Math.max(1, Math.round(rawQty || 1));

      const rawOff = idxOffsite >= 0 ? String(cells[idxOffsite] || '').toLowerCase().trim() : '';
      const isOffsite = rawOff === 'yes' || rawOff === 'true' || rawOff === '1' || rawOff === 'evet' || rawOff === 'y';

      const bd = calculateEtsyBreakdown(
        {
          itemPrice,
          shippingCharged,
          itemCost,
          actualShipping,
          packaging,
          etsyAdsPerOrder: 0,
          offsiteRatePct: defaultOffsiteRatePct === 12 ? 12 : 15,
          offsiteSharePct: isOffsite ? 100 : 0,
          includeVat: Boolean(includeVat)
        },
        reg
      );

      const unitRevenue = bd.buyerTotal;
      const unitFees = bd.totalFeesBlended;
      const unitNet = bd.blendedProfit;
      const rowRevenue = unitRevenue * qty;
      const rowFees = unitFees * qty;
      const rowNet = unitNet * qty;
      const marginPct = bd.blendedMarginPct;

      let status = 'ok';
      if (unitNet < 0) {
        status = 'loss';
        lossSkuCount += 1;
      } else if (marginPct < 15) {
        status = 'thin';
      }

      totalRevenue += rowRevenue;
      totalFees += rowFees;
      totalNetProfit += rowNet;

      audited.push({
        sku,
        name,
        qty,
        isOffsite,
        itemPrice,
        shippingCharged,
        itemCost,
        actualShipping,
        unitRevenue,
        unitFees,
        unitNet,
        rowRevenue,
        rowFees,
        rowNet,
        marginPct,
        status
      });
    }

    // Surface worst money-losing SKUs at the very top
    audited.sort((a, b) => a.unitNet - b.unitNet);

    return {
      ok: audited.length > 0,
      rows: audited,
      summary: {
        totalRevenue,
        totalFees,
        totalNetProfit,
        lossSkuCount,
        totalSkus: audited.length
      }
    };
  }

  function escapeCsvCell(val) {
    let s = String(val ?? '');
    if (/^[=+\-@]/.test(s)) {
      s = `'${s}`;
    }
    if (/[",\r\n]/.test(s)) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  }

  function buildAuditCsv(rows) {
    const header = [
      'SKU',
      'Product Name',
      'Qty',
      'Offsite Ad',
      'Total Revenue',
      'Total Platform Fees',
      'Profit Per Unit',
      'Total Net Profit',
      'Margin %',
      'Status'
    ];
    const lines = [header.join(',')];
    for (const r of rows || []) {
      lines.push(
        [
          escapeCsvCell(r.sku),
          escapeCsvCell(r.name),
          r.qty,
          r.isOffsite ? 'Yes' : 'No',
          round2(r.rowRevenue).toFixed(2),
          round2(r.rowFees).toFixed(2),
          round2(r.unitNet).toFixed(2),
          round2(r.rowNet).toFixed(2),
          round2(r.marginPct).toFixed(1),
          r.status.toUpperCase()
        ].join(',')
      );
    }
    return lines.join('\r\n');
  }

  global.MARGINLENS_ENGINE = {
    getRegionById,
    calculateEtsyBreakdown,
    solvePrices,
    comparePlatforms,
    parseCsv,
    auditOrdersCsv,
    buildAuditCsv
  };
})(window);
