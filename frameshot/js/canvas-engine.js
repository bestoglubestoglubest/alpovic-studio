(function (global) {
  'use strict';

  function roundRectPath(ctx, x, y, w, h, r) {
    const rad = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function createBuiltInSampleImage() {
    const w = 1120;
    const h = 680;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');

    // Clean modern SaaS dashboard mockup
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    // Sidebar
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, 220, h);
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(219, 0, 1, h);

    // Logo in sidebar
    const g = ctx.createLinearGradient(26, 26, 58, 58);
    g.addColorStop(0, '#6366f1');
    g.addColorStop(1, '#ec4899');
    roundRectPath(ctx, 26, 26, 32, 32, 8);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 18px Inter, Segoe UI, sans-serif';
    ctx.fillText('Acme Analytics', 68, 48);

    const navItems = ['Overview', 'Live Revenue', 'Customers', 'API Keys', 'Billing'];
    navItems.forEach((item, idx) => {
      const y = 96 + idx * 44;
      if (idx === 0) {
        roundRectPath(ctx, 16, y - 24, 188, 36, 8);
        ctx.fillStyle = 'rgba(99, 102, 241, 0.22)';
        ctx.fill();
        ctx.fillStyle = '#a5b4fc';
      } else {
        ctx.fillStyle = '#94a3b8';
      }
      ctx.font = '600 14px Inter, Segoe UI, sans-serif';
      ctx.fillText(item, 32, y);
    });

    // Header bar
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 24px Inter, Segoe UI, sans-serif';
    ctx.fillText('Monthly Growth Snapshot', 256, 56);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 13px Inter, Segoe UI, sans-serif';
    ctx.fillText('Account: founder@acme-demo.io  •  API Key: sk_live_98a7c4f21e88b12', 256, 82);

    // 3 Metric Cards
    const metrics = [
      { label: 'Net Revenue', val: '$18,420', delta: '+24.8%', col: '#22c55e' },
      { label: 'Active Users', val: '4,892', delta: '+16.2%', col: '#38bdf8' },
      { label: 'Conversion Rate', val: '6.42%', delta: '+1.9%', col: '#a855f7' }
    ];
    metrics.forEach((m, i) => {
      const x = 256 + i * 278;
      roundRectPath(ctx, x, 110, 260, 122, 14);
      ctx.fillStyle = '#1e293b';
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 13px Inter, Segoe UI, sans-serif';
      ctx.fillText(m.label, x + 20, 142);

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 32px Inter, Segoe UI, sans-serif';
      ctx.fillText(m.val, x + 20, 186);

      ctx.fillStyle = m.col;
      ctx.font = '700 13px Inter, Segoe UI, sans-serif';
      ctx.fillText(m.delta + ' vs last month', x + 20, 214);
    });

    // Chart Panel
    roundRectPath(ctx, 256, 256, 816, 388, 16);
    ctx.fillStyle = '#1e293b';
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.stroke();

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 16px Inter, Segoe UI, sans-serif';
    ctx.fillText('Daily License Sales (Last 14 Days)', 282, 294);

    // Bar chart
    const bars = [38, 52, 48, 66, 74, 62, 85, 92, 114, 102, 134, 152, 178, 210];
    bars.forEach((bh, i) => {
      const bx = 292 + i * 54;
      const by = 594 - bh;
      const bg = ctx.createLinearGradient(bx, by, bx, 594);
      bg.addColorStop(0, i >= 11 ? '#ec4899' : '#6366f1');
      bg.addColorStop(1, 'rgba(99, 102, 241, 0.28)');
      roundRectPath(ctx, bx, by, 34, bh, 8);
      ctx.fillStyle = bg;
      ctx.fill();
    });

    return c;
  }

  function drawBackground(ctx, w, h, bgDef, customColor) {
    if (!bgDef || bgDef.type === 'transparent') {
      ctx.clearRect(0, 0, w, h);
      return;
    }

    if (bgDef.type === 'solid') {
      ctx.fillStyle = customColor || '#1e1b4b';
      ctx.fillRect(0, 0, w, h);
      return;
    }

    if (bgDef.type === 'mesh') {
      ctx.fillStyle = bgDef.base || '#0f172a';
      ctx.fillRect(0, 0, w, h);
      for (const blob of bgDef.blobs || []) {
        const cx = blob.x * w;
        const cy = blob.y * h;
        const r = blob.r * Math.max(w, h);
        const rad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        rad.addColorStop(0, blob.color);
        rad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = rad;
        ctx.fillRect(0, 0, w, h);
      }
      return;
    }

    // Linear gradient
    const angleRad = ((bgDef.angle || 135) * Math.PI) / 180;
    const dx = Math.cos(angleRad) * w * 0.65;
    const dy = Math.sin(angleRad) * h * 0.65;
    const grad = ctx.createLinearGradient(w / 2 - dx, h / 2 - dy, w / 2 + dx, h / 2 + dy);
    const stops = bgDef.stops || ['#4f46e5', '#ec4899'];
    stops.forEach((col, idx) => {
      grad.addColorStop(idx / Math.max(1, stops.length - 1), col);
    });
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  function computeLayout(imgW, imgH, style) {
    const frameId = style.frame || 'macos-dark';
    const isRawNoFrame = frameId === 'none';

    // Pro "No Frame (Raw SS)" mode: exact raw screenshot with 0 padding, 0 chrome, 0 shadow!
    if (isRawNoFrame) {
      const maxBase = 1440;
      let drawImgW = imgW;
      let drawImgH = imgH;
      if (drawImgW > maxBase) {
        const k = maxBase / drawImgW;
        drawImgW = Math.round(drawImgW * k);
        drawImgH = Math.round(drawImgH * k);
      }
      return {
        canvasW: Math.max(120, drawImgW),
        canvasH: Math.max(120, drawImgH),
        frameX: 0,
        frameY: 0,
        frameW: drawImgW,
        frameH: drawImgH,
        headerH: 0,
        glassPad: 0,
        imgX: 0,
        imgY: 0,
        imgW: drawImgW,
        imgH: drawImgH,
        isRawNoFrame: true
      };
    }

    const aspectDef = global.FRAMESHOT_CONFIG.ASPECT_RATIOS.find((a) => a.id === style.aspect) || global.FRAMESHOT_CONFIG.ASPECT_RATIOS[0];
    const pad = Math.max(32, Number(style.padding ?? 72));
    const headerH = frameId.startsWith('browser-') ? 42 : (frameId.startsWith('macos-') ? 34 : 0);
    const glassPad = frameId === 'glass-border' ? 12 : 0;

    // Normalize display base size so huge 4K captures stay crisp & responsive
    const maxBase = 1280;
    let drawImgW = imgW;
    let drawImgH = imgH;
    if (drawImgW > maxBase) {
      const k = maxBase / drawImgW;
      drawImgW = Math.round(drawImgW * k);
      drawImgH = Math.round(drawImgH * k);
    }

    let canvasW;
    let canvasH;

    if (aspectDef.id === 'auto') {
      canvasW = drawImgW + (pad + glassPad) * 2;
      canvasH = drawImgH + headerH + (pad + glassPad) * 2;
    } else if (aspectDef.fixed) {
      canvasW = aspectDef.w;
      canvasH = aspectDef.h;
      const availW = Math.max(120, canvasW - (pad + glassPad) * 2);
      const availH = Math.max(120, canvasH - headerH - (pad + glassPad) * 2);
      const scale = Math.min(availW / imgW, availH / imgH);
      drawImgW = Math.round(imgW * scale);
      drawImgH = Math.round(imgH * scale);
    } else {
      const targetRatio = aspectDef.w / aspectDef.h;
      const rawW = drawImgW + (pad + glassPad) * 2;
      const rawH = drawImgH + headerH + (pad + glassPad) * 2;
      if (rawW / rawH > targetRatio) {
        canvasW = rawW;
        canvasH = Math.round(rawW / targetRatio);
      } else {
        canvasH = rawH;
        canvasW = Math.round(rawH * targetRatio);
      }
      const availW = Math.max(120, canvasW - (pad + glassPad) * 2);
      const availH = Math.max(120, canvasH - headerH - (pad + glassPad) * 2);
      const scale = Math.min(availW / imgW, availH / imgH);
      drawImgW = Math.round(imgW * scale);
      drawImgH = Math.round(imgH * scale);
    }

    const frameW = drawImgW + glassPad * 2;
    const frameH = drawImgH + headerH + glassPad * 2;
    const frameX = Math.round((canvasW - frameW) / 2);
    const frameY = Math.round((canvasH - frameH) / 2);
    const imgX = frameX + glassPad;
    const imgY = frameY + glassPad + headerH;

    return {
      canvasW: Math.max(320, Math.round(canvasW)),
      canvasH: Math.max(240, Math.round(canvasH)),
      frameX,
      frameY,
      frameW,
      frameH,
      headerH,
      glassPad,
      imgX,
      imgY,
      imgW: drawImgW,
      imgH: drawImgH
    };
  }

  function applyBlurRect(ctx, sourceImg, x, y, w, h, rx, ry, rw, rh, strength) {
    if (rw < 3 || rh < 3) return;
    const outW = Math.max(1, Math.round(rw));
    const outH = Math.max(1, Math.round(rh));
    const pxBlur = Math.max(1.5, Math.min(28, Number(strength) || 6.0));
    const pad = Math.ceil(pxBlur * 2);

    const srcCanvas = document.createElement('canvas');
    srcCanvas.width = outW + pad * 2;
    srcCanvas.height = outH + pad * 2;
    const sctx = srcCanvas.getContext('2d');

    const scaleX = sourceImg.width / Math.max(1, w);
    const scaleY = sourceImg.height / Math.max(1, h);

    // Fill edge fallback first so boxes touching screenshot borders never get dark edge halos
    const cSx = Math.max(0, Math.min(sourceImg.width - 1, (rx - x) * scaleX));
    const cSy = Math.max(0, Math.min(sourceImg.height - 1, (ry - y) * scaleY));
    const cSw = Math.max(1, Math.min(sourceImg.width - cSx, rw * scaleX));
    const cSh = Math.max(1, Math.min(sourceImg.height - cSy, rh * scaleY));
    sctx.drawImage(sourceImg, cSx, cSy, cSw, cSh, 0, 0, srcCanvas.width, srcCanvas.height);

    // Draw exact 1:1 source patch + surrounding pad pixels (zero zoom/shift when stacking blurs)
    const sxRaw = (rx - x - pad) * scaleX;
    const syRaw = (ry - y - pad) * scaleY;
    const swRaw = (outW + pad * 2) * scaleX;
    const shRaw = (outH + pad * 2) * scaleY;

    const sx = Math.max(0, sxRaw);
    const sy = Math.max(0, syRaw);
    const sx2 = Math.min(sourceImg.width, sxRaw + swRaw);
    const sy2 = Math.min(sourceImg.height, syRaw + shRaw);
    const dx = (sx - sxRaw) / scaleX;
    const dy = (sy - syRaw) / scaleY;
    const dw = (sx2 - sx) / scaleX;
    const dh = (sy2 - sy) / scaleY;
    if (dw > 0 && dh > 0) {
      sctx.drawImage(sourceImg, sx, sy, sx2 - sx, sy2 - sy, dx, dy, dw, dh);
    }

    const blurred = document.createElement('canvas');
    blurred.width = srcCanvas.width;
    blurred.height = srcCanvas.height;
    const bctx = blurred.getContext('2d');
    bctx.filter = `blur(${pxBlur}px)`;
    bctx.drawImage(srcCanvas, 0, 0);
    bctx.filter = 'none';

    ctx.save();
    roundRectPath(ctx, rx, ry, rw, rh, 6);
    ctx.clip();
    ctx.drawImage(blurred, pad, pad, outW, outH, rx, ry, rw, rh);
    ctx.restore();
  }

  function applyPixelateRect(ctx, sourceImg, x, y, w, h, rx, ry, rw, rh, strength) {
    if (rw < 3 || rh < 3) return;
    const blockSize = Math.max(6, Math.min(26, Number(strength) || 12));
    const cols = Math.max(2, Math.round(rw / blockSize));
    const rows = Math.max(2, Math.round(rh / blockSize));

    const small = document.createElement('canvas');
    small.width = cols;
    small.height = rows;
    const sctx = small.getContext('2d');

    const sx = ((rx - x) / w) * sourceImg.width;
    const sy = ((ry - y) / h) * sourceImg.height;
    const sw = (rw / w) * sourceImg.width;
    const sh = (rh / h) * sourceImg.height;

    sctx.drawImage(sourceImg, sx, sy, sw, sh, 0, 0, cols, rows);

    ctx.save();
    roundRectPath(ctx, rx, ry, rw, rh, 5);
    ctx.clip();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(small, 0, 0, cols, rows, rx, ry, rw, rh);
    ctx.imageSmoothingEnabled = true;
    ctx.restore();
  }

  function drawArrow(ctx, x1, y1, x2, y2, color, strokeWidth) {
    const headLen = Math.max(12, strokeWidth * 3.8);
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const lineEndX = x2 - Math.cos(angle) * (headLen * 0.6);
    const lineEndY = y2 - Math.sin(angle) * (headLen * 0.6);

    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 2;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = strokeWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(lineEndX, lineEndY);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - headLen * Math.cos(angle - Math.PI / 6), y2 - headLen * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(x2 - headLen * Math.cos(angle + Math.PI / 6), y2 - headLen * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawStepBadge(ctx, cx, cy, num, color, size) {
    const r = Math.max(14, size);
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 3;

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${Math.round(r * 1.05)}px Inter, Segoe UI, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(num), cx, cy + 1);
    ctx.restore();
  }

  function drawTextLabel(ctx, x, y, text, color, size) {
    if (!text) return;
    const fontSize = Math.max(14, size);
    ctx.save();
    ctx.font = `700 ${fontSize}px Inter, Segoe UI, sans-serif`;
    const metrics = ctx.measureText(text);
    const padX = 12;
    const padY = 7;
    const boxW = metrics.width + padX * 2;
    const boxH = fontSize + padY * 2;

    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 3;
    roundRectPath(ctx, x, y - boxH / 2, boxW, boxH, 8);
    ctx.fillStyle = color;
    ctx.fill();

    ctx.shadowColor = 'transparent';
    ctx.fillStyle = color.toLowerCase() === '#ffffff' || color.toLowerCase() === '#facc15' ? '#0f172a' : '#ffffff';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + padX, y + 1);
    ctx.restore();
  }

  /**
   * Renders the full FrameShot composition onto targetCtx at the requested output scale (1x, 2x, 3x).
   */
  function renderComposition(targetCanvas, sourceImg, style, annotations, draftAnnotation, scale = 1, selectedIndex = -1) {
    if (!sourceImg) return null;

    const layout = computeLayout(sourceImg.width, sourceImg.height, style);
    targetCanvas.width = Math.round(layout.canvasW * scale);
    targetCanvas.height = Math.round(layout.canvasH * scale);

    const ctx = targetCanvas.getContext('2d');
    ctx.save();
    ctx.scale(scale, scale);

    // 1. Background (skipped in Raw No-Frame mode)
    if (!layout.isRawNoFrame) {
      const bgDef = global.FRAMESHOT_CONFIG.BACKGROUNDS.find((b) => b.id === style.background) || global.FRAMESHOT_CONFIG.BACKGROUNDS[0];
      if (bgDef.type === 'transparent' && style.forceOpaqueBg) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, layout.canvasW, layout.canvasH);
      } else {
        drawBackground(ctx, layout.canvasW, layout.canvasH, bgDef, style.solidColor);
      }
    } else {
      ctx.clearRect(0, 0, layout.canvasW, layout.canvasH);
    }

    // Optional subtle 3D tilt (Pro, disabled in Raw No-Frame mode)
    ctx.save();
    if (!layout.isRawNoFrame && style.tilt && Number(style.tilt) !== 0) {
      const cx = layout.canvasW / 2;
      const cy = layout.canvasH / 2;
      const tiltVal = Number(style.tilt) * 0.012;
      ctx.translate(cx, cy);
      ctx.transform(1, tiltVal * 0.55, -tiltVal * 0.75, 0.96, 0, 0);
      ctx.translate(-cx, -cy);
    }

    const radius = layout.isRawNoFrame ? 0 : Number(style.radius ?? 14);
    const shadowStrength = layout.isRawNoFrame ? 0 : Number(style.shadow ?? 42);
    const frameId = style.frame || 'macos-dark';
    const isLightFrame = frameId === 'macos-light' || frameId === 'browser-light';

    // 2. Outer Drop Shadow
    ctx.save();
    if (shadowStrength > 0) {
      ctx.shadowColor = `rgba(2, 6, 23, ${Math.min(0.75, 0.22 + shadowStrength * 0.007)})`;
      ctx.shadowBlur = shadowStrength * 1.35;
      ctx.shadowOffsetY = Math.round(shadowStrength * 0.42);
    }
    roundRectPath(ctx, layout.frameX, layout.frameY, layout.frameW, layout.frameH, radius);
    if (frameId === 'glass-border') {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    } else if (isLightFrame) {
      ctx.fillStyle = '#f1f5f9';
    } else {
      ctx.fillStyle = '#0f172a';
    }
    ctx.fill();
    ctx.restore();

    // 3. Clipped Frame Content
    ctx.save();
    roundRectPath(ctx, layout.frameX, layout.frameY, layout.frameW, layout.frameH, radius);
    ctx.clip();

    // Glass bezel inner backdrop
    if (frameId === 'glass-border') {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.fillRect(layout.frameX, layout.frameY, layout.frameW, layout.frameH);
    }

    // Window Header (macOS / Browser)
    if (layout.headerH > 0) {
      ctx.fillStyle = isLightFrame ? '#e2e8f0' : '#1e293b';
      ctx.fillRect(layout.frameX, layout.frameY, layout.frameW, layout.headerH);

      // Traffic lights
      const dotY = layout.frameY + layout.headerH / 2;
      const dots = ['#ef4444', '#f59e0b', '#22c55e'];
      dots.forEach((col, i) => {
        ctx.beginPath();
        ctx.arc(layout.frameX + 18 + i * 19, dotY, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.fill();
      });

      // Browser URL pill
      if (frameId.startsWith('browser-')) {
        const pillW = Math.min(440, layout.frameW - 160);
        const pillH = 24;
        const pillX = layout.frameX + (layout.frameW - pillW) / 2;
        const pillY = layout.frameY + (layout.headerH - pillH) / 2;
        roundRectPath(ctx, pillX, pillY, pillW, pillH, 6);
        ctx.fillStyle = isLightFrame ? '#ffffff' : '#0f172a';
        ctx.fill();
        ctx.fillStyle = isLightFrame ? '#475569' : '#94a3b8';
        ctx.font = '500 12px Inter, Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(style.urlText || 'app.frameshot.studio', pillX + pillW / 2, pillY + pillH / 2 + 0.5);
        ctx.textAlign = 'left';
      }

      // Subtle divider line
      ctx.fillStyle = isLightFrame ? 'rgba(15, 23, 42, 0.1)' : 'rgba(255, 255, 255, 0.08)';
      ctx.fillRect(layout.frameX, layout.frameY + layout.headerH - 1, layout.frameW, 1);
    }

    // 4. Source Screenshot
    ctx.save();
    if (frameId === 'glass-border') {
      roundRectPath(ctx, layout.imgX, layout.imgY, layout.imgW, layout.imgH, Math.max(4, radius - 6));
      ctx.clip();
    }
    ctx.drawImage(sourceImg, layout.imgX, layout.imgY, layout.imgW, layout.imgH);

    // 5. Annotations (stored in 0..1 relative image coords)
    const allItems = draftAnnotation ? [...annotations, draftAnnotation] : annotations;

    // 5a. Blur & Pixelate Redaction first (cumulatively on workCanvas so stacked blurs compound in strength!)
    const redactItems = allItems.filter((it) => it.type === 'blur' || it.type === 'pixel');
    if (redactItems.length > 0) {
      const workW = Math.max(1, Math.round(layout.imgW));
      const workH = Math.max(1, Math.round(layout.imgH));
      const workCanvas = document.createElement('canvas');
      workCanvas.width = workW;
      workCanvas.height = workH;
      const wctx = workCanvas.getContext('2d');
      wctx.drawImage(sourceImg, 0, 0, workW, workH);

      for (const item of redactItems) {
        const lx = Math.min(item.x1, item.x2) * workW;
        const ly = Math.min(item.y1, item.y2) * workH;
        const lw = Math.abs(item.x2 - item.x1) * workW;
        const lh = Math.abs(item.y2 - item.y1) * workH;
        if (item.type === 'blur') {
          applyBlurRect(wctx, workCanvas, 0, 0, workW, workH, lx, ly, lw, lh, item.strength);
        } else {
          applyPixelateRect(wctx, workCanvas, 0, 0, workW, workH, lx, ly, lw, lh, item.strength);
        }
        if (lw >= 3 && lh >= 3) {
          const rx = layout.imgX + Math.min(item.x1, item.x2) * layout.imgW;
          const ry = layout.imgY + Math.min(item.y1, item.y2) * layout.imgH;
          const rw = Math.abs(item.x2 - item.x1) * layout.imgW;
          const rh = Math.abs(item.y2 - item.y1) * layout.imgH;
          ctx.save();
          roundRectPath(ctx, rx, ry, rw, rh, item.type === 'blur' ? 6 : 5);
          ctx.clip();
          ctx.drawImage(workCanvas, lx, ly, lw, lh, rx, ry, rw, rh);
          ctx.restore();
        }
      }
    }

    // 5b. Spotlight Dim Scrim (if any spotlight boxes exist)
    const spotlights = allItems.filter((it) => it.type === 'spotlight');
    if (spotlights.length > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(layout.imgX, layout.imgY, layout.imgW, layout.imgH);
      for (const sp of spotlights) {
        const rx = layout.imgX + Math.min(sp.x1, sp.x2) * layout.imgW;
        const ry = layout.imgY + Math.min(sp.y1, sp.y2) * layout.imgH;
        const rw = Math.abs(sp.x2 - sp.x1) * layout.imgW;
        const rh = Math.abs(sp.y2 - sp.y1) * layout.imgH;
        if (rw > 4 && rh > 4) {
          ctx.rect(rx + rw, ry, -rw, rh);
        }
      }
      ctx.fillStyle = 'rgba(2, 6, 23, 0.58)';
      ctx.fill('evenodd');

      // Crisp glow ring around each spotlight
      for (const sp of spotlights) {
        const rx = layout.imgX + Math.min(sp.x1, sp.x2) * layout.imgW;
        const ry = layout.imgY + Math.min(sp.y1, sp.y2) * layout.imgH;
        const rw = Math.abs(sp.x2 - sp.x1) * layout.imgW;
        const rh = Math.abs(sp.y2 - sp.y1) * layout.imgH;
        if (rw > 4 && rh > 4) {
          ctx.strokeStyle = sp.color || '#38bdf8';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(rx, ry, rw, rh);
        }
      }
      ctx.restore();
    }

    // 5c. Vector Callouts (Rect, Arrow, Step Badge, Text)
    for (const item of allItems) {
      if (item.type === 'rect') {
        const rx = layout.imgX + Math.min(item.x1, item.x2) * layout.imgW;
        const ry = layout.imgY + Math.min(item.y1, item.y2) * layout.imgH;
        const rw = Math.abs(item.x2 - item.x1) * layout.imgW;
        const rh = Math.abs(item.y2 - item.y1) * layout.imgH;
        ctx.save();
        ctx.strokeStyle = item.color || '#ef4444';
        ctx.lineWidth = Math.max(2, Number(item.strokeWidth) || 4);
        roundRectPath(ctx, rx, ry, rw, rh, 8);
        ctx.stroke();
        ctx.restore();
      } else if (item.type === 'arrow') {
        const x1 = layout.imgX + item.x1 * layout.imgW;
        const y1 = layout.imgY + item.y1 * layout.imgH;
        const x2 = layout.imgX + item.x2 * layout.imgW;
        const y2 = layout.imgY + item.y2 * layout.imgH;
        drawArrow(ctx, x1, y1, x2, y2, item.color || '#ef4444', Math.max(2.5, Number(item.strokeWidth) || 4));
      } else if (item.type === 'step') {
        const cx = layout.imgX + item.x1 * layout.imgW;
        const cy = layout.imgY + item.y1 * layout.imgH;
        drawStepBadge(ctx, cx, cy, item.stepNum || 1, item.color || '#6366f1', Math.max(14, (Number(item.strokeWidth) || 4) * 3.6));
      } else if (item.type === 'text') {
        const tx = layout.imgX + item.x1 * layout.imgW;
        const ty = layout.imgY + item.y1 * layout.imgH;
        drawTextLabel(ctx, tx, ty, item.text || '', item.color || '#6366f1', Math.max(15, (Number(item.strokeWidth) || 4) * 3.8));
      }
    }

    // 5d. Live selection outline + draggable resize handles (preview only, never drawn on export)
    if (selectedIndex >= 0 && annotations[selectedIndex]) {
      const sel = annotations[selectedIndex];
      const drawHandle = (hx, hy) => {
        ctx.beginPath();
        ctx.arc(hx, hy, 6.5, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#38bdf8';
        ctx.stroke();
      };

      ctx.save();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      if (sel.type === 'step') {
        const sx = layout.imgX + sel.x1 * layout.imgW;
        const sy = layout.imgY + sel.y1 * layout.imgH;
        const r = Math.max(18, (Number(sel.strokeWidth) || 4) * 3.6 + 6);
        ctx.strokeRect(sx - r, sy - r, r * 2, r * 2);
      } else if (sel.type === 'text') {
        const sx = layout.imgX + sel.x1 * layout.imgW;
        const sy = layout.imgY + sel.y1 * layout.imgH;
        const fontSize = Math.max(15, (Number(sel.strokeWidth) || 4) * 3.8);
        ctx.font = `700 ${fontSize}px Inter, Segoe UI, sans-serif`;
        const boxW = ctx.measureText(sel.text || '').width + 28;
        const boxH = fontSize + 18;
        ctx.strokeRect(sx - 3, sy - boxH / 2 - 2, boxW, boxH + 4);
      } else if (sel.type === 'arrow') {
        const ax1 = layout.imgX + sel.x1 * layout.imgW;
        const ay1 = layout.imgY + sel.y1 * layout.imgH;
        const ax2 = layout.imgX + sel.x2 * layout.imgW;
        const ay2 = layout.imgY + sel.y2 * layout.imgH;
        ctx.beginPath();
        ctx.moveTo(ax1, ay1);
        ctx.lineTo(ax2, ay2);
        ctx.stroke();
        ctx.setLineDash([]);
        drawHandle(ax1, ay1);
        drawHandle(ax2, ay2);
      } else {
        const rx = layout.imgX + Math.min(sel.x1, sel.x2) * layout.imgW;
        const ry = layout.imgY + Math.min(sel.y1, sel.y2) * layout.imgH;
        const rw = Math.abs(sel.x2 - sel.x1) * layout.imgW;
        const rh = Math.abs(sel.y2 - sel.y1) * layout.imgH;
        ctx.strokeRect(rx, ry, rw, rh);
        ctx.setLineDash([]);
        drawHandle(rx, ry);
        drawHandle(rx + rw, ry);
        drawHandle(rx, ry + rh);
        drawHandle(rx + rw, ry + rh);
      }
      ctx.restore();
    }

    ctx.restore(); // inner image clip
    ctx.restore(); // frame clip

    // Subtle crisp frame border rim
    if (!layout.isRawNoFrame && style.insetBorder !== false) {
      roundRectPath(ctx, layout.frameX + 0.5, layout.frameY + 0.5, layout.frameW - 1, layout.frameH - 1, radius);
      ctx.strokeStyle = frameId === 'glass-border'
        ? 'rgba(255, 255, 255, 0.35)'
        : (isLightFrame ? 'rgba(15, 23, 42, 0.14)' : 'rgba(255, 255, 255, 0.14)');
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    ctx.restore(); // 3D tilt transform

    // 6. Optional Pro Custom Brand Tag (bottom-right)
    if (style.watermarkText && style.watermarkText.trim()) {
      ctx.save();
      ctx.font = '700 13px Inter, Segoe UI, sans-serif';
      const txt = style.watermarkText.trim();
      const tw = ctx.measureText(txt).width;
      const bx = layout.canvasW - tw - 34;
      const by = layout.canvasH - 36;
      roundRectPath(ctx, bx, by, tw + 20, 24, 999);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.56)';
      ctx.fill();
      ctx.fillStyle = 'rgba(248, 250, 252, 0.92)';
      ctx.textBaseline = 'middle';
      ctx.fillText(txt, bx + 10, by + 12.5);
      ctx.restore();
    }

    ctx.restore(); // scale
    return layout;
  }

  global.FRAMESHOT_ENGINE = {
    createBuiltInSampleImage,
    renderComposition,
    computeLayout
  };
})(window);
