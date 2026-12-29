(function (global) {
  'use strict';

  function isValidLuhn(digits) {
    let sum = 0;
    let alt = false;
    for (let i = digits.length - 1; i >= 0; i -= 1) {
      let n = parseInt(digits[i], 10);
      if (alt) {
        n *= 2;
        if (n > 9) n -= 9;
      }
      sum += n;
      alt = !alt;
    }
    return sum % 10 === 0;
  }

  function isValidTckn(digits) {
    if (!/^[1-9]\d{10}$/.test(digits)) return false;
    const d = digits.split('').map(Number);
    const oddSum = d[0] + d[2] + d[4] + d[6] + d[8];
    const evenSum = d[1] + d[3] + d[5] + d[7];
    const d10 = ((oddSum * 7 - evenSum) % 10 + 10) % 10;
    const d11 = (d.slice(0, 10).reduce((a, b) => a + b, 0)) % 10;
    return d[9] === d10 && d[10] === d11;
  }

  /**
   * Classify sensitive PII patterns inside a text string.
   * Returns array of { type: 'iban'|'email'|'card'|'phone'|'id', match: string }
   */
  function findPiiMatchesInText(text) {
    const s = String(text || '');
    const hits = [];

    // 1. Email
    for (const m of s.matchAll(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g)) {
      hits.push({ type: 'email', match: m[0] });
    }

    // 2. IBAN (e.g. TR33 0006 1005 1978 6457 8413 26, DE89 3704 0044 0532 0130 00, GB29 NWBK 6016 1331 9268 19)
    for (const m of s.matchAll(/\b[A-Z]{2}\d{2}(?:[ -]?[A-Z0-9]{4}){3,7}(?:[ -]?[A-Z0-9]{1,4})?\b/g)) {
      const compact = m[0].replace(/[ -]/g, '');
      if (compact.length >= 15 && compact.length <= 34) {
        hits.push({ type: 'iban', match: m[0] });
      }
    }

    // 3. Credit / Debit Card (13-19 digits, grouped or continuous, Luhn-checked or 4x4 dashed/spaced)
    for (const m of s.matchAll(/\b(?:\d{4}[ -]?){3}\d{3,4}\b/g)) {
      const digits = m[0].replace(/[^0-9]/g, '');
      if (digits.length >= 13 && digits.length <= 19 && (isValidLuhn(digits) || /[ -]/.test(m[0]))) {
        hits.push({ type: 'card', match: m[0] });
      }
    }

    // 4. US SSN (XXX-XX-XXXX) or Turkish TCKN (11-digit checksum valid)
    for (const m of s.matchAll(/\b\d{3}-\d{2}-\d{4}\b/g)) {
      hits.push({ type: 'id', match: m[0] });
    }
    for (const m of s.matchAll(/\b[1-9]\d{10}\b/g)) {
      if (isValidTckn(m[0])) {
        hits.push({ type: 'id', match: m[0] });
      }
    }

    // 5. Phone numbers (+90 532 123 45 67, +1 (415) 555-0192, (555) 234-5678)
    for (const m of s.matchAll(/(?:\+\d{1,3}[\s.-]?)?(?:\(\d{3}\)|\d{3})[\s.-]\d{3}[\s.-]\d{2,4}(?:[\s.-]\d{2})?\b/g)) {
      const digits = m[0].replace(/[^0-9]/g, '');
      if (digits.length >= 10 && digits.length <= 15 && !hits.some((h) => h.match.includes(m[0]))) {
        hits.push({ type: 'phone', match: m[0] });
      }
    }

    return hits;
  }

  /**
   * Scan normalized text items ({ str, nx, ny, nw, nh }) for PII and return redaction boxes.
   */
  function detectPiiBoxes(textItems) {
    const found = [];
    for (const item of textItems || []) {
      const matches = findPiiMatchesInText(item.str);
      if (matches.length === 0) continue;
      // Pad box slightly so zero pixels of characters leak around edges
      const padX = 0.006;
      const padY = 0.004;
      const nx = Math.max(0, item.nx - padX);
      const ny = Math.max(0, item.ny - padY);
      const nw = Math.min(1 - nx, Math.max(0.04, item.nw + padX * 2));
      const nh = Math.min(1 - ny, Math.max(0.018, item.nh + padY * 2));
      found.push({
        type: matches[0].type,
        match: matches[0].match,
        nx,
        ny,
        nw,
        nh
      });
    }
    return found;
  }

  function dataUrlToUint8Array(dataUrl) {
    const base64 = String(dataUrl || '').split(',')[1] || '';
    const binStr = atob(base64);
    const bytes = new Uint8Array(binStr.length);
    for (let i = 0; i < binStr.length; i += 1) {
      bytes[i] = binStr.charCodeAt(i);
    }
    return bytes;
  }

  /**
   * Pure-JS Flattened Multi-Page PDF 1.4 Writer (Zero external libraries).
   * Embeds rasterized JPEG pages directly with ZERO text layer and stripped metadata,
   * guaranteeing redacted regions are 100% permanently destroyed and uncopyable.
   *
   * Each page item: { jpegBytes: Uint8Array, pixelWidth, pixelHeight, ptWidth, ptHeight }
   */
  function buildFlattenedPdf(pages, stripMetadata) {
    if (!pages || pages.length === 0) {
      throw new Error('No pages to export');
    }

    const encoder = new TextEncoder();
    const chunks = [];
    let byteOffset = 0;
    const offsets = [0]; // obj 0 is free

    function pushStr(str) {
      const b = encoder.encode(str);
      chunks.push(b);
      byteOffset += b.length;
    }

    function pushBytes(u8) {
      chunks.push(u8);
      byteOffset += u8.length;
    }

    function startObj(objNum) {
      offsets[objNum] = byteOffset;
      pushStr(`${objNum} 0 obj\n`);
    }

    // Header + binary comment
    pushStr('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');

    // Object numbering plan:
    // 1: Catalog
    // 2: Pages
    // For page i (0..N-1):
    //   pageObj = 3 + i*3
    //   imgObj  = 4 + i*3
    //   cntObj  = 5 + i*3
    // infoObj = 3 + N*3 (minimal scrubbed info dictionary)
    const n = pages.length;
    const pageObjNums = [];
    for (let i = 0; i < n; i += 1) {
      pageObjNums.push(3 + i * 3);
    }
    const infoObjNum = 3 + n * 3;

    // 1. Catalog
    startObj(1);
    pushStr('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

    // 2. Pages
    startObj(2);
    pushStr(`<< /Type /Pages /Kids [${pageObjNums.map((num) => `${num} 0 R`).join(' ')}] /Count ${n} >>\nendobj\n`);

    // 3.. per page
    for (let i = 0; i < n; i += 1) {
      const p = pages[i];
      const pageNum = 3 + i * 3;
      const imgNum = 4 + i * 3;
      const cntNum = 5 + i * 3;
      const ptW = Number(p.ptWidth || 595.28).toFixed(2);
      const ptH = Number(p.ptHeight || 841.89).toFixed(2);

      // Page object
      startObj(pageNum);
      pushStr(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${ptW} ${ptH}] /Resources << /XObject << /Im0 ${imgNum} 0 R >> >> /Contents ${cntNum} 0 R >>\nendobj\n`
      );

      // Image XObject (DCTDecode JPEG)
      startObj(imgNum);
      pushStr(
        `<< /Type /XObject /Subtype /Image /Width ${p.pixelWidth} /Height ${p.pixelHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpegBytes.length} >>\nstream\n`
      );
      pushBytes(p.jpegBytes);
      pushStr('\nendstream\nendobj\n');

      // Content stream drawing image full-bleed
      const streamBody = `q\n${ptW} 0 0 ${ptH} 0 0 cm\n/Im0 Do\nQ\n`;
      const streamBytes = encoder.encode(streamBody);
      startObj(cntNum);
      pushStr(`<< /Length ${streamBytes.length} >>\nstream\n`);
      pushBytes(streamBytes);
      pushStr('endstream\nendobj\n');
    }

    // Info dict (scrubbed clean)
    startObj(infoObjNum);
    if (stripMetadata !== false) {
      pushStr('<< /Producer (RedactVault Local) >>\nendobj\n');
    } else {
      pushStr('<< /Producer (RedactVault Local) /Creator (RedactVault) >>\nendobj\n');
    }

    // XREF table
    const xrefOffset = byteOffset;
    const totalObjs = infoObjNum + 1;
    pushStr(`xref\n0 ${totalObjs}\n`);
    pushStr('0000000000 65535 f \n');
    for (let obj = 1; obj < totalObjs; obj += 1) {
      pushStr(`${String(offsets[obj]).padStart(10, '0')} 00000 n \n`);
    }

    // Trailer
    pushStr(`trailer\n<< /Size ${totalObjs} /Root 1 0 R /Info ${infoObjNum} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`);

    const out = new Uint8Array(byteOffset);
    let pos = 0;
    for (const c of chunks) {
      out.set(c, pos);
      pos += c.length;
    }
    return out;
  }

  /**
   * Generate a realistic 2-page sample Bank Statement + Rental Verification PDF preview
   * with fake IBAN, Email, Phone, Card, and SSN/TCKN + exact normalized text coordinates
   * so first-time users and store reviewers can test Auto-PII & Flattened Redaction in 1 click!
   */
  function generateSamplePages() {
    const W = 1240;
    const H = 1754; // A4 @ 150 DPI

    function makePage(drawFn) {
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, W, H);

      const textItems = [];
      function drawField(label, value, x, y, trackPii) {
        ctx.fillStyle = '#475569';
        ctx.font = '600 22px "Segoe UI", Arial, sans-serif';
        ctx.fillText(label, x, y);

        ctx.fillStyle = '#0f172a';
        ctx.font = '700 26px "Segoe UI", Arial, sans-serif';
        const valY = y + 36;
        ctx.fillText(value, x, valY);
        if (trackPii) {
          const metrics = ctx.measureText(value);
          textItems.push({
            str: value,
            nx: x / W,
            ny: (valY - 26) / H,
            nw: metrics.width / W,
            nh: 34 / H
          });
        }
      }

      drawFn(ctx, drawField, textItems);
      return {
        id: `sample-${Math.random().toString(36).slice(2, 8)}`,
        canvas,
        width: W,
        height: H,
        ptWidth: 595.28,
        ptHeight: 841.89,
        textItems,
        redactions: [],
        signatures: []
      };
    }

    // Page 1: Sample Bank Account Statement
    const page1 = makePage((ctx, drawField) => {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, W, 170);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 42px "Segoe UI", Arial, sans-serif';
      ctx.fillText('NORTHSTAR TRUST BANK', 80, 92);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '400 22px "Segoe UI", Arial, sans-serif';
      ctx.fillText('MONTHLY ACCOUNT STATEMENT  —  SAMPLE DOCUMENT (FAKE DATA)', 80, 134);

      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2;
      ctx.strokeRect(80, 220, W - 160, 420);

      drawField('ACCOUNT HOLDER', 'Alex Morgan', 120, 275, false);
      drawField('EMAIL ADDRESS', 'alex.morgan.demo@northstar-mail.com', 640, 275, true);
      drawField('IBAN ACCOUNT NUMBER', 'TR33 0006 1005 1978 6457 8413 26', 120, 395, true);
      drawField('CONTACT PHONE', '+1 (415) 555-0192', 640, 395, true);
      drawField('LINKED DEBIT CARD', '4532-0151-1283-0366', 120, 515, true);
      drawField('NATIONAL TAX ID (SSN)', '123-45-6789', 640, 515, true);

      // Summary Transactions table
      ctx.fillStyle = '#0f172a';
      ctx.font = '700 28px "Segoe UI", Arial, sans-serif';
      ctx.fillText('Recent Transactions', 80, 730);

      const rows = [
        ['Dec 03, 2026', 'Direct Deposit — Studio Payroll', '+$4,850.00'],
        ['Dec 08, 2026', 'Apartment Lease Payment', '-$1,650.00'],
        ['Dec 14, 2026', 'Cloud Infrastructure & Hosting', '-$49.00'],
        ['Dec 19, 2026', 'Client Retainer Wire Transfer', '+$2,400.00'],
        ['Dec 24, 2026', 'Grocery & Household Market', '-$184.60']
      ];
      let y = 780;
      for (const r of rows) {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(80, y, W - 160, 68);
        ctx.strokeStyle = '#e2e8f0';
        ctx.strokeRect(80, y, W - 160, 68);
        ctx.fillStyle = '#475569';
        ctx.font = '600 22px "Segoe UI", Arial, sans-serif';
        ctx.fillText(r[0], 110, y + 42);
        ctx.fillStyle = '#0f172a';
        ctx.fillText(r[1], 320, y + 42);
        ctx.fillStyle = r[2].startsWith('+') ? '#059669' : '#dc2626';
        ctx.font = '700 24px "Segoe UI", Arial, sans-serif';
        ctx.fillText(r[2], 960, y + 42);
        y += 82;
      }

      ctx.fillStyle = '#64748b';
      ctx.font = '400 20px "Segoe UI", Arial, sans-serif';
      ctx.fillText('Page 1 of 2  •  Use RedactVault to permanently flatten & hide sensitive fields before sharing.', 80, 1650);
    });

    // Page 2: Verification & Signature Page
    const page2 = makePage((ctx, drawField) => {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, W, 130);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 34px "Segoe UI", Arial, sans-serif';
      ctx.fillText('TENANT & INCOME VERIFICATION ADDENDUM', 80, 82);

      drawField('SECONDARY IBAN (EUR)', 'DE89 3704 0044 0532 0130 00', 100, 240, true);
      drawField('LANDLORD CONTACT EMAIL', 'leasing.desk@metro-apartments.org', 100, 360, true);
      drawField('VERIFICATION PHONE', '+90 532 555 01 44', 100, 480, true);

      ctx.fillStyle = '#334155';
      ctx.font = '400 24px "Segoe UI", Arial, sans-serif';
      ctx.fillText('I certify that the redacted financial statement provided herewith accurately', 100, 660);
      ctx.fillText('reflects my account standing and income for lease application purposes.', 100, 700);

      // Signature box
      ctx.strokeStyle = '#94a3b8';
      ctx.setLineDash([8, 6]);
      ctx.strokeRect(100, 840, 520, 180);
      ctx.setLineDash([]);
      ctx.fillStyle = '#64748b';
      ctx.font = '600 20px "Segoe UI", Arial, sans-serif';
      ctx.fillText('APPLICANT SIGNATURE (Use RedactVault Signature Tool Here)', 100, 1054);

      ctx.fillStyle = '#64748b';
      ctx.font = '400 20px "Segoe UI", Arial, sans-serif';
      ctx.fillText('Page 2 of 2  •  All redactions flatten into pure pixels — zero copyable text remains.', 80, 1650);
    });

    return [page1, page2];
  }

  global.REDACTVAULT_PDF = {
    isValidLuhn,
    isValidTckn,
    findPiiMatchesInText,
    detectPiiBoxes,
    dataUrlToUint8Array,
    buildFlattenedPdf,
    generateSamplePages
  };
})(window);
