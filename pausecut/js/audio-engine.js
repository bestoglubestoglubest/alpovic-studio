(function (global) {
  'use strict';

  function dbToLinear(db) {
    return Math.pow(10, db / 20);
  }

  function linearToDb(lin) {
    if (lin <= 1e-7) return -140;
    return 20 * Math.log10(lin);
  }

  // Downmix any multi-channel AudioBuffer (or mock {sampleRate, length, numberOfChannels, getChannelData}) into mono Float32Array
  function extractMonoSamples(audioBuffer) {
    const len = audioBuffer.length;
    const chCount = audioBuffer.numberOfChannels || 1;
    if (chCount === 1) {
      return audioBuffer.getChannelData(0);
    }
    const mono = new Float32Array(len);
    const inv = 1 / chCount;
    for (let c = 0; c < chCount; c += 1) {
      const data = audioBuffer.getChannelData(c);
      for (let i = 0; i < len; i += 1) {
        mono[i] += data[i] * inv;
      }
    }
    return mono;
  }

  // Compute waveform envelope bins for fast high-DPI canvas drawing
  function computeWaveformPeaks(monoSamples, binCount) {
    const count = Math.max(16, Math.min(2400, Math.floor(binCount || 600)));
    const peaks = new Float32Array(count);
    const len = monoSamples.length;
    if (len === 0) return peaks;
    const step = len / count;
    for (let b = 0; b < count; b += 1) {
      const start = Math.floor(b * step);
      const end = Math.min(len, Math.max(start + 1, Math.floor((b + 1) * step)));
      let maxAbs = 0;
      for (let i = start; i < end; i += 1) {
        const a = Math.abs(monoSamples[i]);
        if (a > maxAbs) maxAbs = a;
      }
      peaks[b] = maxAbs;
    }
    return peaks;
  }

  // Auto-estimate recording room noise floor (15th percentile RMS frame + 6 dB margin)
  function estimateAutoThresholdDb(monoSamples, sampleRate) {
    const winSize = Math.max(64, Math.floor(sampleRate * 0.02)); // 20 ms frames
    const frameDbs = [];
    for (let i = 0; i + winSize <= monoSamples.length; i += winSize) {
      let sumSq = 0;
      for (let j = 0; j < winSize; j += 1) {
        const s = monoSamples[i + j];
        sumSq += s * s;
      }
      const rms = Math.sqrt(sumSq / winSize);
      frameDbs.push(linearToDb(rms));
    }
    if (frameDbs.length === 0) return -32;
    frameDbs.sort((a, b) => a - b);
    const p15 = frameDbs[Math.floor(frameDbs.length * 0.15)];
    const p85 = frameDbs[Math.floor(frameDbs.length * 0.85)];
    // Place threshold cleanly above room floor yet well below speech level
    const raw = Math.min(p85 - 8, Math.max(p15 + 7, -48));
    return Math.round(Math.max(-50, Math.min(-18, raw)));
  }

  /**
   * Detect silent cut regions & kept speech regions with breath padding.
   * Returns { cuts: [{id, startSec, endSec, restored}], kept: [{startSec, endSec}], stats }
   */
  function detectSilenceRegions(monoSamples, sampleRate, options, restoredIdsSet) {
    const thresholdDb = Number(options?.thresholdDb ?? -32);
    const minSilenceMs = Math.max(50, Number(options?.minSilenceMs ?? 400));
    const paddingMs = Math.max(0, Number(options?.paddingMs ?? 80));

    const totalLen = monoSamples.length;
    const totalSec = totalLen / sampleRate;
    if (totalLen === 0 || sampleRate <= 0) {
      return {
        cuts: [],
        kept: [],
        stats: { origSec: 0, finalSec: 0, savedSec: 0, savedPct: 0, cutCount: 0 }
      };
    }

    const threshLin = dbToLinear(thresholdDb);
    const winSize = Math.max(64, Math.floor(sampleRate * 0.01)); // 10 ms RMS window
    const numFrames = Math.ceil(totalLen / winSize);
    const isSilentFrame = new Uint8Array(numFrames);

    for (let f = 0; f < numFrames; f += 1) {
      const start = f * winSize;
      const end = Math.min(totalLen, start + winSize);
      let sumSq = 0;
      for (let i = start; i < end; i += 1) {
        const v = monoSamples[i];
        sumSq += v * v;
      }
      const rms = Math.sqrt(sumSq / Math.max(1, end - start));
      if (rms < threshLin) isSilentFrame[f] = 1;
    }

    const minSilentSec = minSilenceMs / 1000;
    const padSec = paddingMs / 1000;
    const rawCuts = [];
    let runStart = -1;

    for (let f = 0; f <= numFrames; f += 1) {
      const silent = f < numFrames ? isSilentFrame[f] === 1 : false;
      if (silent && runStart === -1) {
        runStart = f;
      } else if (!silent && runStart !== -1) {
        const startSec = (runStart * winSize) / sampleRate;
        const endSec = Math.min(totalSec, (f * winSize) / sampleRate);
        const dur = endSec - startSec;
        if (dur >= minSilentSec) {
          // Shrink silence inward by breath padding on interior boundaries
          const cutStart = runStart === 0 ? 0 : startSec + padSec;
          const cutEnd = f >= numFrames ? totalSec : endSec - padSec;
          if (cutEnd - cutStart >= 0.04) {
            const id = `${Math.round(cutStart * 100)}-${Math.round(cutEnd * 100)}`;
            rawCuts.push({
              id,
              startSec: cutStart,
              endSec: cutEnd,
              restored: Boolean(restoredIdsSet && restoredIdsSet.has(id))
            });
          }
        }
        runStart = -1;
      }
    }

    // Build kept intervals by subtracting ONLY active (non-restored) cuts
    const activeCuts = rawCuts.filter((c) => !c.restored);
    const kept = [];
    let cursor = 0;
    for (const c of activeCuts) {
      if (c.startSec > cursor + 0.005) {
        kept.push({ startSec: cursor, endSec: c.startSec });
      }
      cursor = Math.max(cursor, c.endSec);
    }
    if (totalSec - cursor > 0.005) {
      kept.push({ startSec: cursor, endSec: totalSec });
    }

    // Safety fallback: never return 0ms audio if threshold was set higher than entire clip
    if (kept.length === 0) {
      kept.push({ startSec: 0, endSec: totalSec });
    }

    const finalSec = kept.reduce((acc, seg) => acc + (seg.endSec - seg.startSec), 0);
    const savedSec = Math.max(0, totalSec - finalSec);
    const savedPct = totalSec > 0 ? (savedSec / totalSec) * 100 : 0;

    return {
      cuts: rawCuts,
      kept,
      stats: {
        origSec: totalSec,
        finalSec,
        savedSec,
        savedPct,
        cutCount: activeCuts.length
      }
    };
  }

  /**
   * Splice kept segments from channel arrays with equal-power cosine crossfades (zero clicks/pops).
   * Works both in browser (AudioBuffer) and Node.js unit tests (plain Float32Array channels).
   */
  function spliceChannelArrays(channelArrays, sampleRate, keptSegments, crossfadeMs) {
    const chCount = channelArrays.length;
    const srcLen = channelArrays[0].length;
    const fadeSamplesMax = Math.max(0, Math.floor((Math.max(0, Number(crossfadeMs ?? 10)) / 1000) * sampleRate));

    const validSegs = (keptSegments || [])
      .map((seg) => ({
        s: Math.max(0, Math.min(srcLen, Math.floor(seg.startSec * sampleRate))),
        e: Math.max(0, Math.min(srcLen, Math.floor(seg.endSec * sampleRate)))
      }))
      .filter((seg) => seg.e > seg.s);

    if (validSegs.length === 0) {
      return channelArrays.map((ch) => new Float32Array(ch));
    }

    // Compute exact total output sample length accounting for crossfade overlaps
    const fades = [];
    let outLen = validSegs[0].e - validSegs[0].s;
    for (let i = 1; i < validSegs.length; i += 1) {
      const prevLen = validSegs[i - 1].e - validSegs[i - 1].s;
      const curLen = validSegs[i].e - validSegs[i].s;
      const fade = Math.min(fadeSamplesMax, Math.floor(prevLen / 3), Math.floor(curLen / 3));
      fades.push(fade);
      outLen += curLen - fade;
    }

    const outChannels = [];
    for (let c = 0; c < chCount; c += 1) {
      const src = channelArrays[c];
      const dst = new Float32Array(outLen);

      // Copy first segment
      const first = validSegs[0];
      const firstLen = first.e - first.s;
      dst.set(src.subarray(first.s, first.e), 0);
      let writePos = firstLen;

      // Apply short 3ms anti-click fade-in at file start
      const edgeFade = Math.min(Math.floor(sampleRate * 0.003), Math.floor(firstLen / 4));
      for (let k = 0; k < edgeFade; k += 1) {
        dst[k] *= k / edgeFade;
      }

      for (let i = 1; i < validSegs.length; i += 1) {
        const seg = validSegs[i];
        const segLen = seg.e - seg.s;
        const fade = fades[i - 1];
        const overlapStart = writePos - fade;

        // Equal-power crossfade over `fade` samples
        for (let k = 0; k < fade; k += 1) {
          const t = fade > 1 ? k / (fade - 1) : 1;
          const gainOut = Math.cos(t * Math.PI * 0.5);
          const gainIn = Math.sin(t * Math.PI * 0.5);
          dst[overlapStart + k] = dst[overlapStart + k] * gainOut + src[seg.s + k] * gainIn;
        }

        // Copy remainder of segment
        if (segLen > fade) {
          dst.set(src.subarray(seg.s + fade, seg.e), writePos);
        }
        writePos += segLen - fade;
      }

      // Short 3ms anti-click fade-out at file end
      const endFade = Math.min(Math.floor(sampleRate * 0.003), Math.floor(outLen / 4));
      for (let k = 0; k < endFade; k += 1) {
        dst[outLen - 1 - k] *= k / endFade;
      }

      outChannels.push(dst);
    }

    return outChannels;
  }

  /**
   * RMS-based loudness normalization + smooth soft-clip peak limiter (-1 dBTP ceiling).
   */
  function normalizeAndLimitChannels(channelArrays, targetRmsDb, ceilingDb) {
    const chCount = channelArrays.length;
    const len = channelArrays[0].length;
    if (len === 0) return channelArrays;

    let sumSq = 0;
    let peak = 0;
    for (let c = 0; c < chCount; c += 1) {
      const ch = channelArrays[c];
      for (let i = 0; i < len; i += 1) {
        const v = ch[i];
        sumSq += v * v;
        const a = Math.abs(v);
        if (a > peak) peak = a;
      }
    }
    const rms = Math.sqrt(sumSq / Math.max(1, len * chCount));
    if (rms < 1e-6 || peak < 1e-6) return channelArrays;

    const targetLin = dbToLinear(Number(targetRmsDb ?? -14));
    const ceilingLin = dbToLinear(Number(ceilingDb ?? -1.0));
    const gain = Math.min(12.0, Math.max(0.25, targetLin / rms));

    const out = [];
    for (let c = 0; c < chCount; c += 1) {
      const src = channelArrays[c];
      const dst = new Float32Array(len);
      for (let i = 0; i < len; i += 1) {
        const x = src[i] * gain;
        // Transparent tanh soft-clipper only near ceiling
        if (Math.abs(x) <= ceilingLin * 0.85) {
          dst[i] = x;
        } else {
          dst[i] = Math.tanh(x / ceilingLin) * ceilingLin;
        }
      }
      out.push(dst);
    }
    return out;
  }

  /**
   * Full offline Web Audio rendering pipeline (Splice + optional Studio EQ + Compressor + Loudness Normalize).
   */
  async function renderProcessedAudioBuffer(audioCtx, sourceBuffer, keptSegments, options) {
    const sampleRate = sourceBuffer.sampleRate;
    const chCount = sourceBuffer.numberOfChannels;
    const rawChannels = [];
    for (let c = 0; c < chCount; c += 1) {
      rawChannels.push(sourceBuffer.getChannelData(c));
    }

    let spliced = spliceChannelArrays(rawChannels, sampleRate, keptSegments, options?.crossfadeMs ?? 10);
    const outLen = spliced[0].length;

    const enableMastering = Boolean(options?.enableMastering);
    const preset = options?.preset || global.PAUSECUT_CONFIG.MASTER_PRESETS.podcast;
    const useEq = enableMastering && Boolean(options?.useEq);
    const useComp = enableMastering && Boolean(options?.useComp);
    const useNorm = enableMastering && Boolean(options?.useNorm);

    if (useEq || useComp) {
      const OfflineCtx = global.OfflineAudioContext || global.webkitOfflineAudioContext;
      const offline = new OfflineCtx(chCount, outLen, sampleRate);
      const inBuf = offline.createBuffer(chCount, outLen, sampleRate);
      for (let c = 0; c < chCount; c += 1) {
        inBuf.copyToChannel(spliced[c], c);
      }

      const srcNode = offline.createBufferSource();
      srcNode.buffer = inBuf;
      let tail = srcNode;

      if (useEq) {
        const hp = offline.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = preset.highpassHz;
        hp.Q.value = 0.707;

        const lowShelf = offline.createBiquadFilter();
        lowShelf.type = 'lowshelf';
        lowShelf.frequency.value = 180;
        lowShelf.gain.value = preset.lowShelfDb;

        const presence = offline.createBiquadFilter();
        presence.type = 'peaking';
        presence.frequency.value = preset.presenceFreq;
        presence.Q.value = 1.2;
        presence.gain.value = preset.presenceDb;

        const air = offline.createBiquadFilter();
        air.type = 'highshelf';
        air.frequency.value = 9500;
        air.gain.value = preset.airDb;

        tail.connect(hp);
        hp.connect(lowShelf);
        lowShelf.connect(presence);
        presence.connect(air);
        tail = air;
      }

      if (useComp) {
        const comp = offline.createDynamicsCompressor();
        comp.threshold.value = preset.compThreshold;
        comp.knee.value = 14;
        comp.ratio.value = preset.compRatio;
        comp.attack.value = 0.005;
        comp.release.value = 0.14;
        tail.connect(comp);
        tail = comp;
      }

      tail.connect(offline.destination);
      srcNode.start(0);
      const rendered = await offline.startRendering();

      spliced = [];
      for (let c = 0; c < rendered.numberOfChannels; c += 1) {
        spliced.push(new Float32Array(rendered.getChannelData(c)));
      }
    }

    if (useNorm) {
      spliced = normalizeAndLimitChannels(spliced, preset.targetRmsDb, preset.ceilingDb);
    }

    const finalBuffer = audioCtx.createBuffer(spliced.length, spliced[0].length, sampleRate);
    for (let c = 0; c < spliced.length; c += 1) {
      finalBuffer.copyToChannel(spliced[c], c);
    }
    return finalBuffer;
  }

  /**
   * Pure-JS 16-bit PCM WAV Encoder (RIFF/WAVE, little-endian).
   * Accepts channel Float32Arrays + sampleRate and returns ArrayBuffer.
   */
  function encodeWav16(channelArrays, sampleRate) {
    const chCount = channelArrays.length;
    const numFrames = channelArrays[0].length;
    const bytesPerSample = 2;
    const blockAlign = chCount * bytesPerSample;
    const byteRate = sampleRate * blockAlign;
    const dataSize = numFrames * blockAlign;
    const buffer = new ArrayBuffer(44 + dataSize);
    const view = new DataView(buffer);

    function writeStr(offset, str) {
      for (let i = 0; i < str.length; i += 1) {
        view.setUint8(offset + i, str.charCodeAt(i));
      }
    }

    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + dataSize, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true); // PCM chunk size
    view.setUint16(20, 1, true); // PCM format
    view.setUint16(22, chCount, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, byteRate, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, 16, true); // bits per sample
    writeStr(36, 'data');
    view.setUint32(40, dataSize, true);

    let offset = 44;
    for (let i = 0; i < numFrames; i += 1) {
      for (let c = 0; c < chCount; c += 1) {
        let s = channelArrays[c][i];
        if (s > 1) s = 1;
        else if (s < -1) s = -1;
        const int16 = s < 0 ? Math.round(s * 0x8000) : Math.round(s * 0x7fff);
        view.setInt16(offset, int16, true);
        offset += 2;
      }
    }
    return buffer;
  }

  function formatSmpteFrames(totalFrames, fps) {
    const rate = fps || 30;
    const f = Math.max(0, Math.round(totalFrames));
    const ff = f % rate;
    const totalSec = Math.floor(f / rate);
    const ss = totalSec % 60;
    const mm = Math.floor(totalSec / 60) % 60;
    const hh = Math.floor(totalSec / 3600);
    const pad2 = (n) => String(n).padStart(2, '0');
    return `${pad2(hh)}:${pad2(mm)}:${pad2(ss)}:${pad2(ff)}`;
  }

  // CMX 3600 EDL for Adobe Premiere Pro & DaVinci Resolve (exact frame-locked source == record duration)
  function buildEdl(title, keptSegments, fps) {
    const rate = fps || 30;
    const cleanTitle = String(title || 'PAUSECUT_EDIT').replace(/[^a-zA-Z0-9_\- ]/g, '').slice(0, 40) || 'PAUSECUT_EDIT';
    const lines = [`TITLE: ${cleanTitle}`, 'FCM: NON-DROP FRAME', ''];
    let recCursorFrames = 0;
    (keptSegments || []).forEach((seg, idx) => {
      const srcInF = Math.max(0, Math.round(seg.startSec * rate));
      const srcOutF = Math.max(srcInF + 1, Math.round(seg.endSec * rate));
      const durF = srcOutF - srcInF;
      const num = String(idx + 1).padStart(3, '0');
      const srcIn = formatSmpteFrames(srcInF, rate);
      const srcOut = formatSmpteFrames(srcOutF, rate);
      const recIn = formatSmpteFrames(recCursorFrames, rate);
      const recOut = formatSmpteFrames(recCursorFrames + durF, rate);
      lines.push(`${num}  AX       AA/V  C        ${srcIn} ${srcOut} ${recIn} ${recOut}`);
      recCursorFrames += durF;
    });
    return lines.join('\r\n') + '\r\n';
  }

  // Audacity-compatible tab-separated label file
  function buildAudacityLabels(keptSegments, cuts) {
    const lines = [];
    (keptSegments || []).forEach((seg, idx) => {
      lines.push(`${seg.startSec.toFixed(3)}\t${seg.endSec.toFixed(3)}\tKEEP_${idx + 1}`);
    });
    (cuts || [])
      .filter((c) => !c.restored)
      .forEach((c, idx) => {
        lines.push(`${c.startSec.toFixed(3)}\t${c.endSec.toFixed(3)}\tCUT_SILENCE_${idx + 1}`);
      });
    lines.sort((a, b) => parseFloat(a) - parseFloat(b));
    return lines.join('\r\n') + '\r\n';
  }

  /**
   * Built-in 18-second realistic speech-cadence Demo Track generator (zero external audio files needed!).
   * Creates 6 warm voiced phrases separated by 5 distinct silent pauses + subtle room floor so users & reviewers
   * immediately hear PauseCut cut dead air and polish dynamics.
   */
  function generateDemoSpeechBuffer(audioCtx) {
    const sampleRate = audioCtx.sampleRate || 44100;
    const durationSec = 18.0;
    const totalLen = Math.floor(sampleRate * durationSec);
    const buffer = audioCtx.createBuffer(1, totalLen, sampleRate);
    const data = buffer.getChannelData(0);

    // 6 spoken phrases separated by 5 clear 1.0s - 1.8s dead-air pauses
    const phrases = [
      { start: 0.6, end: 2.3, f0: 148, amp: 0.34 },
      { start: 3.8, end: 5.7, f0: 162, amp: 0.28 },
      { start: 7.4, end: 9.2, f0: 140, amp: 0.36 },
      { start: 10.6, end: 12.1, f0: 170, amp: 0.22 },
      { start: 13.7, end: 15.4, f0: 152, amp: 0.35 },
      { start: 16.5, end: 17.5, f0: 136, amp: 0.30 }
    ];

    // Subtle deterministic room floor (~-52 dB) + light 60Hz rumble to show off 80Hz High-Pass
    let seed = 1337;
    function nextNoise() {
      seed = (seed * 16807) % 2147483647;
      return ((seed - 1) / 2147483646) * 2 - 1;
    }

    for (let i = 0; i < totalLen; i += 1) {
      const t = i / sampleRate;
      data[i] = nextNoise() * 0.002 + Math.sin(2 * Math.PI * 58 * t) * 0.004;
    }

    for (const p of phrases) {
      const sIdx = Math.floor(p.start * sampleRate);
      const eIdx = Math.min(totalLen, Math.floor(p.end * sampleRate));
      const pLen = eIdx - sIdx;
      for (let i = sIdx; i < eIdx; i += 1) {
        const localT = (i - sIdx) / sampleRate;
        const norm = (i - sIdx) / pLen;
        // Natural syllable cadence envelope (smooth fade-in & fade-out to 1.0 across phrase body)
        const fadeIn = Math.sin(Math.PI * 0.5 * Math.min(1, norm * 10));
        const fadeOut = Math.sin(Math.PI * 0.5 * Math.min(1, (1 - norm) * 10));
        const env = fadeIn * fadeOut * (0.55 + 0.45 * Math.pow(Math.sin(localT * 11.5), 2));
        const pitch = p.f0 * (1 + 0.07 * Math.sin(localT * 3.2));
        const voice =
          0.55 * Math.sin(2 * Math.PI * pitch * localT) +
          0.28 * Math.sin(2 * Math.PI * pitch * 2.0 * localT) +
          0.14 * Math.sin(2 * Math.PI * pitch * 3.0 * localT) +
          0.07 * Math.sin(2 * Math.PI * pitch * 5.0 * localT);
        data[i] += voice * env * p.amp;
      }
    }

    return buffer;
  }

  function measureLoudnessDb(monoSamples) {
    if (!monoSamples || monoSamples.length === 0) {
      return { rmsDb: -100, peakDb: -100 };
    }
    let sumSq = 0;
    let peak = 0;
    for (let i = 0; i < monoSamples.length; i += 1) {
      const v = monoSamples[i];
      sumSq += v * v;
      const a = Math.abs(v);
      if (a > peak) peak = a;
    }
    const rms = Math.sqrt(sumSq / monoSamples.length);
    return { rmsDb: linearToDb(rms), peakDb: linearToDb(peak) };
  }

  global.PAUSECUT_AUDIO = {
    dbToLinear,
    linearToDb,
    extractMonoSamples,
    computeWaveformPeaks,
    measureLoudnessDb,
    estimateAutoThresholdDb,
    detectSilenceRegions,
    spliceChannelArrays,
    normalizeAndLimitChannels,
    renderProcessedAudioBuffer,
    encodeWav16,
    buildEdl,
    buildAudacityLabels,
    generateDemoSpeechBuffer
  };
})(window);
