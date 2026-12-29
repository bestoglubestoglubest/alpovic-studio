/* BrandQR — Pure-JS ISO/IEC 18004 QR Code Engine, Payload Builders, Contrast Checker & Renderers */
'use strict';

(function initBrandQREngine(globalScope) {
  // =========================================================================
  // 1. GF(256) ARITHMETIC & REED-SOLOMON ERROR CORRECTION
  // =========================================================================
  const GF_EXP = new Uint8Array(512);
  const GF_LOG = new Uint8Array(256);

  (function initGaloisField() {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) {
        x ^= 0x11d; // Primitive polynomial x^8 + x^4 + x^3 + x^2 + 1
      }
    }
    for (let i = 255; i < 512; i++) {
      GF_EXP[i] = GF_EXP[i - 255];
    }
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function rsGeneratorPoly(degree) {
    let poly = new Uint8Array([1]);
    for (let i = 0; i < degree; i++) {
      const next = new Uint8Array(poly.length + 1);
      const factor = GF_EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsComputeRemainder(dataBytes, ecCount) {
    const gen = rsGeneratorPoly(ecCount);
    const rem = new Uint8Array(ecCount);
    for (let i = 0; i < dataBytes.length; i++) {
      const factor = dataBytes[i] ^ rem[0];
      for (let j = 0; j < ecCount - 1; j++) {
        rem[j] = rem[j + 1] ^ gfMul(gen[j + 1], factor);
      }
      rem[ecCount - 1] = gfMul(gen[ecCount], factor);
    }
    return rem;
  }

  // =========================================================================
  // 2. ISO/IEC 18004 SPECIFICATION TABLES (VERSIONS 1..14, ECC L / M / Q / H)
  // =========================================================================
  const ECC_FORMAT_BITS = {
    L: 1, // 01
    M: 0, // 00
    Q: 3, // 11
    H: 2  // 10
  };

  const ALIGNMENT_CENTERS = {
    1: [],
    2: [6, 18],
    3: [6, 22],
    4: [6, 26],
    5: [6, 30],
    6: [6, 34],
    7: [6, 22, 38],
    8: [6, 24, 42],
    9: [6, 26, 46],
    10: [6, 28, 50],
    11: [6, 30, 54],
    12: [6, 32, 58],
    13: [6, 34, 62],
    14: [6, 26, 46, 66]
  };

  // Format: [ecCodewordsPerBlock, group1Blocks, group1DataCodewords, group2Blocks, group2DataCodewords]
  const RS_BLOCKS = {
    1:  { L: [7,  1, 19, 0, 0],  M: [10, 1, 16, 0, 0],  Q: [13, 1, 13, 0, 0],  H: [17, 1, 9,  0, 0]  },
    2:  { L: [10, 1, 34, 0, 0],  M: [16, 1, 28, 0, 0],  Q: [22, 1, 22, 0, 0],  H: [28, 1, 16, 0, 0]  },
    3:  { L: [15, 1, 55, 0, 0],  M: [26, 1, 44, 0, 0],  Q: [18, 2, 17, 0, 0],  H: [22, 2, 13, 0, 0]  },
    4:  { L: [20, 1, 80, 0, 0],  M: [18, 2, 32, 0, 0],  Q: [26, 2, 24, 0, 0],  H: [16, 4, 9,  0, 0]  },
    5:  { L: [26, 1, 108, 0, 0], M: [24, 2, 43, 0, 0],  Q: [18, 2, 15, 2, 16], H: [22, 2, 11, 2, 12] },
    6:  { L: [18, 2, 68, 0, 0],  M: [16, 4, 27, 0, 0],  Q: [24, 4, 19, 0, 0],  H: [28, 4, 15, 0, 0]  },
    7:  { L: [20, 2, 78, 0, 0],  M: [18, 4, 31, 0, 0],  Q: [18, 2, 14, 4, 15], H: [26, 4, 13, 1, 14] },
    8:  { L: [24, 2, 97, 0, 0],  M: [22, 2, 38, 2, 39], Q: [22, 4, 18, 2, 19], H: [26, 4, 14, 2, 15] },
    9:  { L: [30, 2, 116, 0, 0], M: [22, 3, 36, 2, 37], Q: [20, 4, 16, 4, 17], H: [24, 4, 12, 4, 13] },
    10: { L: [18, 2, 68, 2, 69], M: [26, 4, 43, 1, 44], Q: [24, 6, 19, 2, 20], H: [28, 6, 15, 2, 16] },
    11: { L: [20, 4, 81, 0, 0],  M: [30, 1, 50, 4, 51], Q: [28, 4, 22, 4, 23], H: [24, 3, 12, 8, 13] },
    12: { L: [24, 2, 92, 2, 93], M: [22, 6, 36, 2, 37], Q: [26, 4, 20, 6, 21], H: [28, 7, 14, 4, 15] },
    13: { L: [26, 4, 107, 0, 0], M: [22, 8, 37, 1, 38], Q: [24, 8, 20, 4, 21], H: [22, 12, 11, 4, 12] },
    14: { L: [30, 3, 115, 1, 116], M: [24, 4, 40, 5, 41], Q: [20, 11, 16, 5, 17], H: [24, 11, 12, 5, 13] }
  };

  const MIN_VERSION = 1;
  const MAX_VERSION = 14;

  function utf8Encode(str) {
    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(str);
    }
    const bytes = [];
    for (let i = 0; i < str.length; i++) {
      let code = str.charCodeAt(i);
      if (code < 0x80) {
        bytes.push(code);
      } else if (code < 0x800) {
        bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
      } else if ((code & 0xfc00) === 0xd800 && i + 1 < str.length && (str.charCodeAt(i + 1) & 0xfc00) === 0xdc00) {
        code = 0x10000 + (((code & 0x3ff) << 10) | (str.charCodeAt(++i) & 0x3ff));
        bytes.push(
          0xf0 | (code >> 18),
          0x80 | ((code >> 12) & 0x3f),
          0x80 | ((code >> 6) & 0x3f),
          0x80 | (code & 0x3f)
        );
      } else {
        bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
      }
    }
    return new Uint8Array(bytes);
  }

  function getTotalDataCodewords(version, ecLevel) {
    const spec = RS_BLOCKS[version][ecLevel];
    return spec[1] * spec[2] + spec[3] * spec[4];
  }

  function getByteModeMaxBytes(version, ecLevel) {
    const dataCodewords = getTotalDataCodewords(version, ecLevel);
    const headerBits = 4 + (version <= 9 ? 8 : 16);
    return Math.floor((dataCodewords * 8 - headerBits) / 8);
  }

  function selectMinimumVersion(byteLength, ecLevel) {
    for (let v = MIN_VERSION; v <= MAX_VERSION; v++) {
      if (byteLength <= getByteModeMaxBytes(v, ecLevel)) {
        return v;
      }
    }
    return -1;
  }

  // =========================================================================
  // 3. DATA BITSTREAM & INTERLEAVED CODEWORDS
  // =========================================================================
  function buildDataCodewords(payloadBytes, version, ecLevel) {
    const totalDataCodewords = getTotalDataCodewords(version, ecLevel);
    const totalDataBits = totalDataCodewords * 8;
    const bits = [];

    function pushBits(value, count) {
      for (let i = count - 1; i >= 0; i--) {
        bits.push((value >>> i) & 1);
      }
    }

    // Mode indicator: Byte mode (0100)
    pushBits(0b0100, 4);

    // Character count indicator: 8 bits for V1..V9, 16 bits for V10+
    const countBits = version <= 9 ? 8 : 16;
    pushBits(payloadBytes.length, countBits);

    // Payload bytes
    for (let i = 0; i < payloadBytes.length; i++) {
      pushBits(payloadBytes[i], 8);
    }

    // Terminator (up to 4 zero bits)
    const terminatorLen = Math.min(4, totalDataBits - bits.length);
    for (let i = 0; i < terminatorLen; i++) {
      bits.push(0);
    }

    // Pad to byte boundary
    while (bits.length % 8 !== 0) {
      bits.push(0);
    }

    // Pack bits to bytes
    const codewords = new Uint8Array(totalDataCodewords);
    const byteCount = bits.length / 8;
    for (let i = 0; i < byteCount; i++) {
      let b = 0;
      for (let j = 0; j < 8; j++) {
        b = (b << 1) | bits[i * 8 + j];
      }
      codewords[i] = b;
    }

    // Pad remaining capacity with alternating 0xEC and 0x11
    const padBytes = [0xec, 0x11];
    for (let i = byteCount, p = 0; i < totalDataCodewords; i++, p = (p + 1) & 1) {
      codewords[i] = padBytes[p];
    }

    return codewords;
  }

  function interleaveBlocks(dataCodewords, version, ecLevel) {
    const [ecPerBlock, g1Count, g1DataLen, g2Count, g2DataLen] = RS_BLOCKS[version][ecLevel];
    const dataBlocks = [];
    const ecBlocks = [];
    let offset = 0;

    for (let i = 0; i < g1Count; i++) {
      const block = dataCodewords.slice(offset, offset + g1DataLen);
      offset += g1DataLen;
      dataBlocks.push(block);
      ecBlocks.push(rsComputeRemainder(block, ecPerBlock));
    }
    for (let i = 0; i < g2Count; i++) {
      const block = dataCodewords.slice(offset, offset + g2DataLen);
      offset += g2DataLen;
      dataBlocks.push(block);
      ecBlocks.push(rsComputeRemainder(block, ecPerBlock));
    }

    const maxDataLen = Math.max(g1DataLen, g2DataLen);
    const totalLen = dataCodewords.length + (g1Count + g2Count) * ecPerBlock;
    const result = new Uint8Array(totalLen);
    let idx = 0;

    for (let i = 0; i < maxDataLen; i++) {
      for (let b = 0; b < dataBlocks.length; b++) {
        if (i < dataBlocks[b].length) {
          result[idx++] = dataBlocks[b][i];
        }
      }
    }
    for (let i = 0; i < ecPerBlock; i++) {
      for (let b = 0; b < ecBlocks.length; b++) {
        result[idx++] = ecBlocks[b][i];
      }
    }

    return result;
  }

  // =========================================================================
  // 4. MATRIX CONSTRUCTION, FORMAT/VERSION BCH, MASKING & ISO PENALTY SCORING
  // =========================================================================
  function computeFormatBits(ecLevel, maskPattern) {
    const data = (ECC_FORMAT_BITS[ecLevel] << 3) | maskPattern;
    let rem = data << 10;
    for (let i = 14; i >= 10; i--) {
      if ((rem >>> i) & 1) {
        rem ^= 0x537 << (i - 10);
      }
    }
    return ((data << 10) | rem) ^ 0x5412;
  }

  function computeVersionBits(version) {
    let rem = version << 12;
    for (let i = 17; i >= 12; i--) {
      if ((rem >>> i) & 1) {
        rem ^= 0x1f25 << (i - 12);
      }
    }
    return (version << 12) | rem;
  }

  function createEmptyGrid(size) {
    const grid = new Array(size);
    for (let r = 0; r < size; r++) {
      grid[r] = new Uint8Array(size);
    }
    return grid;
  }

  function cloneGrid(grid) {
    const size = grid.length;
    const copy = new Array(size);
    for (let r = 0; r < size; r++) {
      copy[r] = new Uint8Array(grid[r]);
    }
    return copy;
  }

  function placeFunctionPatterns(version) {
    const size = version * 4 + 17;
    const modules = createEmptyGrid(size);
    const isFunction = createEmptyGrid(size);

    function setFn(r, c, dark) {
      if (r >= 0 && r < size && c >= 0 && c < size) {
        modules[r][c] = dark ? 1 : 0;
        isFunction[r][c] = 1;
      }
    }

    // Finder patterns (7x7) + 1-module white separator
    function drawFinder(topR, topC) {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const r = topR + dr;
          const c = topC + dc;
          if (r < 0 || r >= size || c < 0 || c >= size) continue;
          const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const dist = Math.max(Math.abs(dr - 3), Math.abs(dc - 3));
          const dark = inOuter && (dist === 3 || dist <= 1);
          setFn(r, c, dark);
        }
      }
    }

    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    // Timing patterns (row 6 and col 6)
    for (let i = 8; i < size - 8; i++) {
      const dark = (i & 1) === 0;
      setFn(6, i, dark);
      setFn(i, 6, dark);
    }

    // Alignment patterns (5x5)
    const centers = ALIGNMENT_CENTERS[version] || [];
    for (let i = 0; i < centers.length; i++) {
      for (let j = 0; j < centers.length; j++) {
        if ((i === 0 && j === 0) ||
            (i === 0 && j === centers.length - 1) ||
            (i === centers.length - 1 && j === 0)) {
          continue;
        }
        const cr = centers[i];
        const cc = centers[j];
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const dist = Math.max(Math.abs(dr), Math.abs(dc));
            setFn(cr + dr, cc + dc, dist === 2 || dist === 0);
          }
        }
      }
    }

    // Reserve format information cells (written per mask)
    for (let i = 0; i <= 8; i++) {
      if (i !== 6) {
        isFunction[8][i] = 1;
        isFunction[i][8] = 1;
      }
    }
    for (let i = size - 8; i < size; i++) {
      isFunction[8][i] = 1;
      isFunction[i][8] = 1;
    }

    // Dark module (always dark at (size - 8, 8))
    setFn(size - 8, 8, true);

    // Version information blocks for Version 7+
    if (version >= 7) {
      const vBits = computeVersionBits(version);
      for (let i = 0; i < 18; i++) {
        const bit = ((vBits >>> i) & 1) === 1;
        const a = Math.floor(i / 3);
        const b = i % 3;
        setFn(size - 11 + b, a, bit);
        setFn(a, size - 11 + b, bit);
      }
    }

    return { size, modules, isFunction };
  }

  function placeDataBits(modules, isFunction, codewords) {
    const size = modules.length;
    let bitIndex = 0;
    const totalBits = codewords.length * 8;
    let upward = true;

    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5; // Skip vertical timing column
      for (let step = 0; step < size; step++) {
        const r = upward ? (size - 1 - step) : step;
        for (let offset = 0; offset < 2; offset++) {
          const c = right - offset;
          if (!isFunction[r][c]) {
            let dark = 0;
            if (bitIndex < totalBits) {
              dark = (codewords[bitIndex >>> 3] >>> (7 - (bitIndex & 7))) & 1;
              bitIndex++;
            }
            modules[r][c] = dark;
          }
        }
      }
      upward = !upward;
    }
  }

  function writeFormatInfo(modules, ecLevel, maskPattern) {
    const size = modules.length;
    const formatBits = computeFormatBits(ecLevel, maskPattern);

    // Helper: bit 14 is MSB, bit 0 is LSB
    const getBit = (idx) => (formatBits >>> idx) & 1;

    // Top-left horizontal (row 8): col 0..5 = bits 14..9, col 7 = bit 8, col 8 = bit 7
    for (let c = 0; c <= 5; c++) {
      modules[8][c] = getBit(14 - c);
    }
    modules[8][7] = getBit(8);
    modules[8][8] = getBit(7);

    // Top-left vertical (col 8): row 7 = bit 6, row 5..0 = bits 5..0
    modules[7][8] = getBit(6);
    for (let r = 5; r >= 0; r--) {
      modules[r][8] = getBit(r);
    }

    // Bottom-left vertical (col 8): row size-1..size-7 = bits 14..8
    for (let i = 0; i < 7; i++) {
      modules[size - 1 - i][8] = getBit(14 - i);
    }

    // Top-right horizontal (row 8): col size-8..size-1 = bits 7..0
    for (let i = 0; i < 8; i++) {
      modules[8][size - 8 + i] = getBit(7 - i);
    }

    // Ensure dark module stays dark
    modules[size - 8][8] = 1;
  }

  function isMaskActive(mask, r, c) {
    switch (mask) {
      case 0: return ((r + c) & 1) === 0;
      case 1: return (r & 1) === 0;
      case 2: return (c % 3) === 0;
      case 3: return ((r + c) % 3) === 0;
      case 4: return (((Math.floor(r / 2) + Math.floor(c / 3)) & 1) === 0);
      case 5: return ((r * c) % 2 + (r * c) % 3) === 0;
      case 6: return ((((r * c) % 2 + (r * c) % 3) & 1) === 0);
      case 7: return ((((r + c) % 2 + (r * c) % 3) & 1) === 0);
      default: return false;
    }
  }

  function applyMask(baseModules, isFunction, maskPattern) {
    const size = baseModules.length;
    const masked = cloneGrid(baseModules);
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!isFunction[r][c] && isMaskActive(maskPattern, r, c)) {
          masked[r][c] ^= 1;
        }
      }
    }
    return masked;
  }

  function computePenaltyScore(modules) {
    const size = modules.length;
    let penalty = 0;

    // Rule 1: 5+ consecutive same-color modules in row or column
    for (let r = 0; r < size; r++) {
      let runColor = modules[r][0];
      let runLen = 1;
      for (let c = 1; c < size; c++) {
        if (modules[r][c] === runColor) {
          runLen++;
          if (runLen === 5) penalty += 3;
          else if (runLen > 5) penalty += 1;
        } else {
          runColor = modules[r][c];
          runLen = 1;
        }
      }
    }
    for (let c = 0; c < size; c++) {
      let runColor = modules[0][c];
      let runLen = 1;
      for (let r = 1; r < size; r++) {
        if (modules[r][c] === runColor) {
          runLen++;
          if (runLen === 5) penalty += 3;
          else if (runLen > 5) penalty += 1;
        } else {
          runColor = modules[r][c];
          runLen = 1;
        }
      }
    }

    // Rule 2: 2x2 blocks of same color
    for (let r = 0; r < size - 1; r++) {
      for (let c = 0; c < size - 1; c++) {
        const v = modules[r][c];
        if (v === modules[r][c + 1] && v === modules[r + 1][c] && v === modules[r + 1][c + 1]) {
          penalty += 3;
        }
      }
    }

    // Rule 3: Finder-like 1:1:3:1:1 patterns (00001011101 or 10111010000)
    const patA = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
    const patB = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c <= size - 11; c++) {
        let matchA = true;
        let matchB = true;
        for (let k = 0; k < 11; k++) {
          if (modules[r][c + k] !== patA[k]) matchA = false;
          if (modules[r][c + k] !== patB[k]) matchB = false;
          if (!matchA && !matchB) break;
        }
        if (matchA || matchB) penalty += 40;
      }
    }
    for (let c = 0; c < size; c++) {
      for (let r = 0; r <= size - 11; r++) {
        let matchA = true;
        let matchB = true;
        for (let k = 0; k < 11; k++) {
          if (modules[r + k][c] !== patA[k]) matchA = false;
          if (modules[r + k][c] !== patB[k]) matchB = false;
          if (!matchA && !matchB) break;
        }
        if (matchA || matchB) penalty += 40;
      }
    }

    // Rule 4: Dark/light proportion deviation from 50%
    let darkCount = 0;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        darkCount += modules[r][c];
      }
    }
    const total = size * size;
    const k = Math.floor(Math.abs(darkCount * 20 - total * 10) / total);
    penalty += k * 10;

    return penalty;
  }

  /**
   * Main QR Matrix Encoder (ISO/IEC 18004)
   * @param {string} text - Input payload string (UTF-8 encoded)
   * @param {object} [options] - { ecLevel: 'L'|'M'|'Q'|'H', minVersion?: number }
   * @returns {{ version, size, ecLevel, mask, byteLength, modules, isFunction, codewords }}
   */
  function encodeQR(text, options) {
    const opts = options || {};
    const ecLevel = ['L', 'M', 'Q', 'H'].includes(opts.ecLevel) ? opts.ecLevel : 'M';
    const rawStr = typeof text === 'string' && text.length > 0 ? text : 'https://brandqr.local';
    const payloadBytes = utf8Encode(rawStr);

    const minVer = selectMinimumVersion(payloadBytes.length, ecLevel);
    if (minVer === -1) {
      const err = new Error('PAYLOAD_TOO_LARGE');
      err.code = 'PAYLOAD_TOO_LARGE';
      err.byteLength = payloadBytes.length;
      err.maxBytes = getByteModeMaxBytes(MAX_VERSION, ecLevel);
      throw err;
    }

    const version = opts.minVersion && opts.minVersion > minVer && opts.minVersion <= MAX_VERSION
      ? opts.minVersion
      : minVer;

    const dataCodewords = buildDataCodewords(payloadBytes, version, ecLevel);
    const codewords = interleaveBlocks(dataCodewords, version, ecLevel);
    const { size, modules: baseModules, isFunction } = placeFunctionPatterns(version);
    placeDataBits(baseModules, isFunction, codewords);

    let bestMask = 0;
    let bestScore = Infinity;
    let bestModules = null;

    for (let mask = 0; mask < 8; mask++) {
      const candidate = applyMask(baseModules, isFunction, mask);
      writeFormatInfo(candidate, ecLevel, mask);
      const score = computePenaltyScore(candidate);
      if (score < bestScore) {
        bestScore = score;
        bestMask = mask;
        bestModules = candidate;
      }
    }

    return {
      version,
      size,
      ecLevel,
      mask: bestMask,
      byteLength: payloadBytes.length,
      modules: bestModules,
      isFunction,
      codewords
    };
  }

  // =========================================================================
  // 5. PAYLOAD BUILDERS (URL, WI-FI, VCARD, WHATSAPP, EMAIL, TEXT)
  // =========================================================================
  function buildUrlPayload(rawUrl) {
    const trimmed = String(rawUrl || '').trim();
    if (!trimmed) return '';
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
      return trimmed;
    }
    return 'https://' + trimmed;
  }

  function escapeWifiField(value) {
    return String(value || '').replace(/([\\;,":])/g, '\\$1');
  }

  function buildWifiPayload(fields) {
    const f = fields || {};
    const ssid = String(f.ssid || '').trim();
    if (!ssid) return '';
    const enc = ['WPA', 'WEP', 'nopass'].includes(f.encryption) ? f.encryption : 'WPA';
    const pass = enc === 'nopass' ? '' : String(f.password || '');
    const hidden = f.hidden ? 'H:true;' : '';
    return 'WIFI:T:' + enc + ';S:' + escapeWifiField(ssid) + ';P:' + escapeWifiField(pass) + ';' + hidden + ';';
  }

  function escapeVcardField(value) {
    return String(value || '')
      .replace(/\\/g, '\\\\')
      .replace(/\n/g, '\\n')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,');
  }

  function buildVcardPayload(fields) {
    const f = fields || {};
    const first = String(f.firstName || '').trim();
    const last = String(f.lastName || '').trim();
    const org = String(f.org || '').trim();
    const title = String(f.title || '').trim();
    const phone = String(f.phone || '').trim();
    const email = String(f.email || '').trim();
    const url = f.url ? buildUrlPayload(f.url) : '';

    if (!first && !last && !org && !phone && !email) return '';

    const fullName = [first, last].filter(Boolean).join(' ') || org;
    const lines = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      'N:' + escapeVcardField(last) + ';' + escapeVcardField(first) + ';;;',
      'FN:' + escapeVcardField(fullName)
    ];
    if (org) lines.push('ORG:' + escapeVcardField(org));
    if (title) lines.push('TITLE:' + escapeVcardField(title));
    if (phone) lines.push('TEL;TYPE=CELL:' + phone);
    if (email) lines.push('EMAIL:' + email);
    if (url) lines.push('URL:' + url);
    lines.push('END:VCARD');
    return lines.join('\n');
  }

  function buildWhatsappPayload(fields) {
    const f = fields || {};
    const digits = String(f.phone || '').replace(/[^\d]/g, '');
    if (!digits) return '';
    const text = String(f.text || '').trim();
    if (!text) return 'https://wa.me/' + digits;
    return 'https://wa.me/' + digits + '?text=' + encodeURIComponent(text);
  }

  function buildEmailPayload(fields) {
    const f = fields || {};
    const to = String(f.to || '').trim();
    if (!to) return '';
    const params = [];
    if (f.subject && String(f.subject).trim()) {
      params.push('subject=' + encodeURIComponent(String(f.subject).trim()));
    }
    if (f.body && String(f.body).trim()) {
      params.push('body=' + encodeURIComponent(String(f.body).trim()));
    }
    return 'mailto:' + to + (params.length > 0 ? '?' + params.join('&') : '');
  }

  function buildTextPayload(text) {
    return String(text || '').trim();
  }

  // =========================================================================
  // 6. WCAG 2.1 CONTRAST & SCANNABILITY CHECKER
  // =========================================================================
  function normalizeHex(hex) {
    const cleaned = String(hex || '').trim().replace(/^#/, '');
    if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
      return '#' + cleaned.split('').map((ch) => ch + ch).join('').toLowerCase();
    }
    if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
      return '#' + cleaned.toLowerCase();
    }
    return '#000000';
  }

  function parseHexColor(hex) {
    const norm = normalizeHex(hex).slice(1);
    return {
      r: parseInt(norm.slice(0, 2), 16),
      g: parseInt(norm.slice(2, 4), 16),
      b: parseInt(norm.slice(4, 6), 16)
    };
  }

  function linearizeChannel(c255) {
    const s = c255 / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  }

  function getRelativeLuminance(hex) {
    const { r, g, b } = parseHexColor(hex);
    return 0.2126 * linearizeChannel(r) + 0.7152 * linearizeChannel(g) + 0.0722 * linearizeChannel(b);
  }

  function getContrastRatio(fgHex, bgHex) {
    const l1 = getRelativeLuminance(fgHex);
    const l2 = getRelativeLuminance(bgHex);
    const lighter = Math.max(l1, l2);
    const darker = Math.min(l1, l2);
    return (lighter + 0.05) / (darker + 0.05);
  }

  function evaluateScannability(fgHex, bgHex) {
    const fgLum = getRelativeLuminance(fgHex);
    const bgLum = getRelativeLuminance(bgHex);
    const ratio = getContrastRatio(fgHex, bgHex);
    return {
      ratio: Math.round(ratio * 100) / 100,
      safe: ratio >= 4.5,
      inverted: fgLum > bgLum
    };
  }

  // =========================================================================
  // 7. HELPER: FINDER PATTERN GEOMETRY & LOGO SAFE-ZONE EXCLUSION
  // =========================================================================
  function isInFinderArea(r, c, size) {
    return (r < 7 && c < 7) || (r < 7 && c >= size - 7) || (r >= size - 7 && c < 7);
  }

  function computeLogoBoxModules(size, logoScalePct) {
    const pct = Math.max(14, Math.min(24, Number(logoScalePct) || 20)) / 100;
    const boxModules = Math.max(5, Math.round(size * pct));
    // Make odd/even parity match matrix size so it sits symmetrically centered
    const adjusted = (boxModules % 2 === size % 2) ? boxModules : boxModules + 1;
    const start = (size - adjusted) / 2;
    return { start, end: start + adjusted, span: adjusted };
  }

  function escapeXml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // =========================================================================
  // 8. VECTOR SVG RENDERER (SQUARE, ROUNDED, DOTS + LOGO + BOTTOM CTA FRAME)
  // =========================================================================
  function renderToSvgString(qr, options) {
    const opts = options || {};
    const size = qr.size;
    const modules = qr.modules;
    const fgColor = normalizeHex(opts.fgColor || '#0f172a');
    const bgColor = normalizeHex(opts.bgColor || '#ffffff');
    const quietZone = Math.max(1, Math.min(8, Number.isFinite(opts.quietZone) ? opts.quietZone : 4));
    const style = ['square', 'rounded', 'dots'].includes(opts.style) ? opts.style : 'square';
    const frameText = String(opts.frameText || '').trim().slice(0, 36);
    const hasLogo = Boolean(opts.logoDataUrl);
    const logoBox = hasLogo ? computeLogoBoxModules(size, opts.logoScale) : null;

    const modulePx = 10;
    const qrSpanPx = (size + quietZone * 2) * modulePx;
    const bannerHeightPx = frameText ? Math.round(qrSpanPx * 0.16) : 0;
    const totalWidth = qrSpanPx;
    const totalHeight = qrSpanPx + bannerHeightPx;

    const parts = [];
    parts.push(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + totalWidth + ' ' + totalHeight +
      '" width="' + totalWidth + '" height="' + totalHeight + '" shape-rendering="geometricPrecision">'
    );
    parts.push('<rect width="' + totalWidth + '" height="' + totalHeight + '" fill="' + bgColor + '"/>');

    // Render Finder Patterns cleanly according to style
    const finderOrigins = [
      [0, 0],
      [0, size - 7],
      [size - 7, 0]
    ];
    for (let f = 0; f < finderOrigins.length; f++) {
      const [fr, fc] = finderOrigins[f];
      const fx = (fc + quietZone) * modulePx;
      const fy = (fr + quietZone) * modulePx;
      const outerR = style === 'square' ? 0 : (style === 'rounded' ? modulePx * 1.4 : modulePx * 1.8);
      const midR = style === 'square' ? 0 : (style === 'rounded' ? modulePx * 0.9 : modulePx * 1.1);
      const innerR = style === 'square' ? 0 : (style === 'rounded' ? modulePx * 0.7 : modulePx * 1.0);

      parts.push('<rect x="' + fx + '" y="' + fy + '" width="' + (7 * modulePx) + '" height="' + (7 * modulePx) + '" rx="' + outerR + '" fill="' + fgColor + '"/>');
      parts.push('<rect x="' + (fx + modulePx) + '" y="' + (fy + modulePx) + '" width="' + (5 * modulePx) + '" height="' + (5 * modulePx) + '" rx="' + midR + '" fill="' + bgColor + '"/>');
      parts.push('<rect x="' + (fx + 2 * modulePx) + '" y="' + (fy + 2 * modulePx) + '" width="' + (3 * modulePx) + '" height="' + (3 * modulePx) + '" rx="' + innerR + '" fill="' + fgColor + '"/>');
    }

    // Render Data & Alignment Modules
    if (style === 'square') {
      // Compact single <path> for ultra-clean crisp vector output
      let pathD = '';
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (!modules[r][c]) continue;
          if (isInFinderArea(r, c, size)) continue;
          if (logoBox && r >= logoBox.start && r < logoBox.end && c >= logoBox.start && c < logoBox.end) continue;
          const x = (c + quietZone) * modulePx;
          const y = (r + quietZone) * modulePx;
          pathD += 'M' + x + ' ' + y + 'h' + modulePx + 'v' + modulePx + 'h-' + modulePx + 'z';
        }
      }
      if (pathD) {
        parts.push('<path d="' + pathD + '" fill="' + fgColor + '"/>');
      }
    } else if (style === 'rounded') {
      const inset = 0.6;
      const w = modulePx - inset * 2;
      const rx = modulePx * 0.34;
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (!modules[r][c]) continue;
          if (isInFinderArea(r, c, size)) continue;
          if (logoBox && r >= logoBox.start && r < logoBox.end && c >= logoBox.start && c < logoBox.end) continue;
          const x = (c + quietZone) * modulePx + inset;
          const y = (r + quietZone) * modulePx + inset;
          parts.push('<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + w.toFixed(1) + '" rx="' + rx.toFixed(1) + '" fill="' + fgColor + '"/>');
        }
      }
    } else {
      // Classic dots
      const rad = (modulePx * 0.43).toFixed(2);
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (!modules[r][c]) continue;
          if (isInFinderArea(r, c, size)) continue;
          if (logoBox && r >= logoBox.start && r < logoBox.end && c >= logoBox.start && c < logoBox.end) continue;
          const cx = ((c + quietZone + 0.5) * modulePx).toFixed(1);
          const cy = ((r + quietZone + 0.5) * modulePx).toFixed(1);
          parts.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + rad + '" fill="' + fgColor + '"/>');
        }
      }
    }

    // Center Logo Safe-Zone Badge + Embedded Image
    if (hasLogo && logoBox) {
      const boxX = (logoBox.start + quietZone) * modulePx;
      const boxY = (logoBox.start + quietZone) * modulePx;
      const boxSize = logoBox.span * modulePx;
      const pad = boxSize * 0.12;
      const badgeRadius = boxSize * 0.18;
      parts.push(
        '<rect x="' + boxX + '" y="' + boxY + '" width="' + boxSize + '" height="' + boxSize +
        '" rx="' + badgeRadius.toFixed(1) + '" fill="#ffffff" stroke="' + bgColor + '" stroke-width="2"/>'
      );
      parts.push(
        '<image x="' + (boxX + pad).toFixed(1) + '" y="' + (boxY + pad).toFixed(1) +
        '" width="' + (boxSize - pad * 2).toFixed(1) + '" height="' + (boxSize - pad * 2).toFixed(1) +
        '" href="' + escapeXml(opts.logoDataUrl) + '" preserveAspectRatio="xMidYMid meet"/>'
      );
    }

    // Optional Bottom CTA Banner Frame
    if (frameText) {
      const pillPadX = Math.round(quietZone * modulePx * 0.65);
      const pillY = qrSpanPx - Math.round(modulePx * 0.6);
      const pillW = totalWidth - pillPadX * 2;
      const pillH = bannerHeightPx - Math.round(modulePx * 0.6);
      const pillR = Math.round(pillH * 0.28);
      const fontSize = Math.max(14, Math.min(Math.round(pillH * 0.52), Math.round((pillW * 1.45) / Math.max(frameText.length, 6))));
      parts.push(
        '<rect x="' + pillPadX + '" y="' + pillY + '" width="' + pillW + '" height="' + pillH +
        '" rx="' + pillR + '" fill="' + fgColor + '"/>'
      );
      parts.push(
        '<text x="' + (totalWidth / 2) + '" y="' + (pillY + pillH / 2 + fontSize * 0.35).toFixed(1) +
        '" text-anchor="middle" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-weight="800" letter-spacing="1.2" font-size="' + fontSize +
        '" fill="' + bgColor + '">' + escapeXml(frameText) + '</text>'
      );
    }

    parts.push('</svg>');
    return parts.join('');
  }

  // =========================================================================
  // 9. HIGH-DPI CANVAS RENDERER (FOR LIVE PREVIEW & 1024/2048px PNG EXPORT)
  // =========================================================================
  function fillRoundedRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    if (radius <= 0) {
      ctx.fillRect(x, y, w, h);
      return;
    }
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
    ctx.fill();
  }

  function renderToCanvas(canvas, qr, options) {
    const opts = options || {};
    const size = qr.size;
    const modules = qr.modules;
    const fgColor = normalizeHex(opts.fgColor || '#0f172a');
    const bgColor = normalizeHex(opts.bgColor || '#ffffff');
    const quietZone = Math.max(1, Math.min(8, Number.isFinite(opts.quietZone) ? opts.quietZone : 4));
    const style = ['square', 'rounded', 'dots'].includes(opts.style) ? opts.style : 'square';
    const frameText = String(opts.frameText || '').trim().slice(0, 36);
    const hasLogo = Boolean(opts.logoImage);
    const logoBox = hasLogo ? computeLogoBoxModules(size, opts.logoScale) : null;

    const targetWidth = Number(opts.width) || 512;
    const totalModules = size + quietZone * 2;
    const modulePx = targetWidth / totalModules;
    const bannerHeightPx = frameText ? Math.round(targetWidth * 0.16) : 0;
    const targetHeight = targetWidth + bannerHeightPx;

    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, targetWidth, targetHeight);

    // Draw Finder Patterns
    const finderOrigins = [
      [0, 0],
      [0, size - 7],
      [size - 7, 0]
    ];
    for (let f = 0; f < finderOrigins.length; f++) {
      const [fr, fc] = finderOrigins[f];
      const fx = (fc + quietZone) * modulePx;
      const fy = (fr + quietZone) * modulePx;
      const outerR = style === 'square' ? 0 : (style === 'rounded' ? modulePx * 1.4 : modulePx * 1.8);
      const midR = style === 'square' ? 0 : (style === 'rounded' ? modulePx * 0.9 : modulePx * 1.1);
      const innerR = style === 'square' ? 0 : (style === 'rounded' ? modulePx * 0.7 : modulePx * 1.0);

      ctx.fillStyle = fgColor;
      fillRoundedRect(ctx, fx, fy, 7 * modulePx, 7 * modulePx, outerR);
      ctx.fillStyle = bgColor;
      fillRoundedRect(ctx, fx + modulePx, fy + modulePx, 5 * modulePx, 5 * modulePx, midR);
      ctx.fillStyle = fgColor;
      fillRoundedRect(ctx, fx + 2 * modulePx, fy + 2 * modulePx, 3 * modulePx, 3 * modulePx, innerR);
    }

    // Draw Data & Alignment Modules
    ctx.fillStyle = fgColor;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!modules[r][c]) continue;
        if (isInFinderArea(r, c, size)) continue;
        if (logoBox && r >= logoBox.start && r < logoBox.end && c >= logoBox.start && c < logoBox.end) continue;

        const x = (c + quietZone) * modulePx;
        const y = (r + quietZone) * modulePx;

        if (style === 'square') {
          // Slight overlap avoids subpixel hairline seams on non-integer modulePx
          ctx.fillRect(x, y, modulePx + 0.35, modulePx + 0.35);
        } else if (style === 'rounded') {
          const inset = modulePx * 0.06;
          fillRoundedRect(ctx, x + inset, y + inset, modulePx - inset * 2, modulePx - inset * 2, modulePx * 0.34);
        } else {
          ctx.beginPath();
          ctx.arc(x + modulePx / 2, y + modulePx / 2, modulePx * 0.43, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Draw Center Brand Logo Safe-Zone + Logo
    if (hasLogo && logoBox && opts.logoImage) {
      const boxX = (logoBox.start + quietZone) * modulePx;
      const boxY = (logoBox.start + quietZone) * modulePx;
      const boxSize = logoBox.span * modulePx;
      const pad = boxSize * 0.12;
      const radius = boxSize * 0.18;

      ctx.fillStyle = '#ffffff';
      fillRoundedRect(ctx, boxX, boxY, boxSize, boxSize, radius);

      const img = opts.logoImage;
      const maxW = boxSize - pad * 2;
      const maxH = boxSize - pad * 2;
      const iw = img.naturalWidth || img.width || maxW;
      const ih = img.naturalHeight || img.height || maxH;
      const ratio = Math.min(maxW / iw, maxH / ih);
      const drawW = iw * ratio;
      const drawH = ih * ratio;
      const drawX = boxX + (boxSize - drawW) / 2;
      const drawY = boxY + (boxSize - drawH) / 2;
      ctx.drawImage(img, drawX, drawY, drawW, drawH);
    }

    // Draw Optional Bottom CTA Banner
    if (frameText) {
      const pillPadX = Math.round(quietZone * modulePx * 0.65);
      const pillY = targetWidth - Math.round(modulePx * 0.6);
      const pillW = targetWidth - pillPadX * 2;
      const pillH = bannerHeightPx - Math.round(modulePx * 0.6);
      const pillR = Math.round(pillH * 0.28);

      ctx.fillStyle = fgColor;
      fillRoundedRect(ctx, pillPadX, pillY, pillW, pillH, pillR);

      const fontSize = Math.max(14, Math.min(Math.round(pillH * 0.52), Math.round((pillW * 1.45) / Math.max(frameText.length, 6))));
      ctx.fillStyle = bgColor;
      ctx.font = '800 ' + fontSize + 'px system-ui, -apple-system, "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(frameText, targetWidth / 2, pillY + pillH / 2 + 1, pillW - 20);
    }

    return { width: targetWidth, height: targetHeight };
  }

  // =========================================================================
  // 10. CSV PARSER FOR BULK CSV-TO-QR BATCH GENERATOR
  // =========================================================================
  function parseCsvLine(line) {
    const fields = [];
    let current = '';
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (inQuotes) {
        if (ch === '"' && line[i + 1] === '"') {
          current += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          current += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',' || ch === ';') {
        fields.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    fields.push(current.trim());
    return fields;
  }

  function parseCsvRows(csvText, maxRows) {
    const limit = Number(maxRows) > 0 ? Number(maxRows) : 200;
    const lines = String(csvText || '')
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    const rows = [];
    for (let i = 0; i < lines.length && rows.length < limit; i++) {
      const cols = parseCsvLine(lines[i]);
      if (cols.length === 0) continue;

      let label = '';
      let content = '';
      if (cols.length === 1) {
        content = cols[0];
        label = 'QR ' + (rows.length + 1);
      } else {
        label = cols[0];
        content = cols.slice(1).join(',').trim();
      }

      // Skip common header row
      if (i === 0 && /^(label|name|title|etiket|id)$/i.test(label) && /^(url|link|content|data|qr|icerik|içerik)$/i.test(content)) {
        continue;
      }

      if (!content) continue;
      rows.push({
        index: rows.length + 1,
        label: label || ('QR ' + (rows.length + 1)),
        content
      });
    }
    return rows;
  }

  const api = {
    MIN_VERSION,
    MAX_VERSION,
    ALIGNMENT_CENTERS,
    RS_BLOCKS,
    gfMul,
    rsGeneratorPoly,
    rsComputeRemainder,
    computeFormatBits,
    computeVersionBits,
    getByteModeMaxBytes,
    encodeQR,
    buildUrlPayload,
    buildWifiPayload,
    buildVcardPayload,
    buildWhatsappPayload,
    buildEmailPayload,
    buildTextPayload,
    normalizeHex,
    getRelativeLuminance,
    getContrastRatio,
    evaluateScannability,
    renderToSvgString,
    renderToCanvas,
    parseCsvRows
  };

  globalScope.BrandQREngine = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
