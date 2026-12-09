(function (root) {
  'use strict';

  function base64ToArrayBuffer(b64) {
    const clean = b64.includes(',') ? b64.split(',')[1] : b64;
    if (typeof atob === 'function') {
      const bin = atob(clean);
      const len = bin.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = bin.charCodeAt(i);
      }
      return bytes.buffer;
    }
    if (typeof Buffer !== 'undefined') {
      const buf = Buffer.from(clean, 'base64');
      return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    }
    return new ArrayBuffer(0);
  }

  function createAudioEngine(deps) {
    const opts = deps || {};
    const getSoundData = () => opts.soundData || root.SOUND_DATA || {};
    const speechApi =
      opts.speechSynthesis !== undefined
        ? opts.speechSynthesis
        : typeof root.speechSynthesis !== 'undefined'
          ? root.speechSynthesis
          : null;
    const UtteranceCtor =
      opts.UtteranceCtor !== undefined
        ? opts.UtteranceCtor
        : typeof root.SpeechSynthesisUtterance !== 'undefined'
          ? root.SpeechSynthesisUtterance
          : null;
    const setTimer = opts.setTimeoutFn || setTimeout;
    const clearTimer = opts.clearTimeoutFn || clearTimeout;

    let ctx = null;
    let bgmGain = null;
    let sfxGain = null;
    let voiceGain = null;
    let bgmEnabled = true;
    let voiceEnabled = true;
    let bgmTimer = null;
    let bgmStep = 0;

    let voiceToken = 0;
    let isDucked = false;
    let bgmGainLevel = 0.12;
    let activeSources = [];
    let activeCancelCallbacks = [];
    let activeFallbackTimer = null;
    const decodedCache = new Map();

    const BGM_NORMAL_GAIN = 0.12;
    const BGM_DUCKED_GAIN = 0.022;

    // Sunny island marimba & steel-drum melody (Hz)
    const BGM_MELODY = [
      523.25, 0, 659.25, 783.99,
      880.0, 783.99, 659.25, 0,
      587.33, 659.25, 783.99, 659.25,
      523.25, 0, 392.0, 0,
      523.25, 659.25, 783.99, 1046.5,
      880.0, 783.99, 659.25, 587.33,
      659.25, 0, 587.33, 523.25,
      523.25, 0, 0, 0,
    ];
    const BGM_BASS = [
      261.63, 0, 0, 0, 329.63, 0, 0, 0,
      293.66, 0, 0, 0, 196.0, 0, 0, 0,
      261.63, 0, 0, 0, 220.0, 0, 0, 0,
      196.0, 0, 0, 0, 261.63, 0, 0, 0,
    ];

    function ensureContext() {
      if (ctx) {
        if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
          ctx.resume().catch(() => {});
        }
        return ctx;
      }
      const CtxCtor =
        opts.audioContextFactory ||
        (typeof root.AudioContext !== 'undefined'
          ? root.AudioContext
          : typeof root.webkitAudioContext !== 'undefined'
            ? root.webkitAudioContext
            : null);
      if (!CtxCtor) return null;

      ctx = typeof opts.audioContextFactory === 'function' ? opts.audioContextFactory() : new CtxCtor();
      if (!ctx) return null;

      bgmGain = ctx.createGain();
      bgmGain.gain.value = bgmEnabled ? (isDucked ? BGM_DUCKED_GAIN : BGM_NORMAL_GAIN) : 0;
      bgmGain.connect(ctx.destination);

      sfxGain = ctx.createGain();
      sfxGain.gain.value = 0.4;
      sfxGain.connect(ctx.destination);

      voiceGain = ctx.createGain();
      voiceGain.gain.value = 1.18;
      voiceGain.connect(ctx.destination);

      if (bgmEnabled && !bgmTimer) {
        startBgmLoop();
      }
      return ctx;
    }

    function applyBgmGain(target) {
      bgmGainLevel = target;
      if (!bgmGain || !ctx) return;
      const now = ctx.currentTime || 0;
      if (bgmGain.gain && typeof bgmGain.gain.setTargetAtTime === 'function') {
        bgmGain.gain.setTargetAtTime(target, now, 0.06);
      } else if (bgmGain.gain) {
        bgmGain.gain.value = target;
      }
    }

    function duckBgm() {
      isDucked = true;
      if (bgmEnabled) applyBgmGain(BGM_DUCKED_GAIN);
    }

    function unduckBgm() {
      isDucked = false;
      applyBgmGain(bgmEnabled ? BGM_NORMAL_GAIN : 0);
    }

    function playBgmNote(freq, duration, type, gainVal) {
      if (!ctx || !bgmGain || !freq) return;
      try {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = type || 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(gainVal, now + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
        osc.connect(g);
        g.connect(bgmGain);
        osc.start(now);
        osc.stop(now + duration + 0.02);
      } catch (_e) {
        // ignore
      }
    }

    function startBgmLoop() {
      if (bgmTimer || !bgmEnabled) return;
      bgmTimer = setInterval(() => {
        if (!bgmEnabled || !ctx || ctx.state === 'suspended') return;
        const idx = bgmStep % BGM_MELODY.length;
        const note = BGM_MELODY[idx];
        const bass = BGM_BASS[idx];
        if (note > 0) playBgmNote(note, 0.25, 'triangle', 0.38);
        if (bass > 0) playBgmNote(bass, 0.44, 'sine', 0.25);
        bgmStep = (bgmStep + 1) % BGM_MELODY.length;
      }, 280);
    }

    function stopBgmLoop() {
      if (bgmTimer) {
        clearInterval(bgmTimer);
        bgmTimer = null;
      }
    }

    function setBgmEnabled(enabled) {
      bgmEnabled = Boolean(enabled);
      if (bgmEnabled) {
        ensureContext();
        applyBgmGain(isDucked ? BGM_DUCKED_GAIN : BGM_NORMAL_GAIN);
        startBgmLoop();
      } else {
        applyBgmGain(0);
        stopBgmLoop();
      }
    }

    function setVoiceEnabled(enabled) {
      voiceEnabled = Boolean(enabled);
      if (!voiceEnabled) stopVoice();
    }

    function stopVoice() {
      voiceToken += 1;
      try {
        if (activeFallbackTimer) {
          clearTimer(activeFallbackTimer);
          activeFallbackTimer = null;
        }
        while (activeSources.length > 0) {
          const src = activeSources.pop();
          try {
            if (typeof src.stop === 'function') src.stop();
            if (typeof src.pause === 'function') src.pause();
          } catch (_e) {
            // ignore
          }
        }
        if (speechApi && typeof speechApi.cancel === 'function') {
          try {
            speechApi.cancel();
          } catch (_e) {
            // ignore
          }
        }
        while (activeCancelCallbacks.length > 0) {
          const fn = activeCancelCallbacks.pop();
          try {
            fn();
          } catch (_e) {
            // ignore
          }
        }
      } finally {
        unduckBgm();
      }
    }

    function decodeClip(key, dataUri) {
      if (decodedCache.has(key)) {
        return Promise.resolve(decodedCache.get(key));
      }
      const audioCtx = ensureContext();
      if (!audioCtx || typeof audioCtx.decodeAudioData !== 'function') {
        return Promise.resolve(null);
      }
      const ab = base64ToArrayBuffer(dataUri);
      if (!ab || ab.byteLength === 0) return Promise.resolve(null);
      return new Promise((resolve) => {
        try {
          const p = audioCtx.decodeAudioData(
            ab.slice(0),
            (buf) => {
              decodedCache.set(key, buf);
              resolve(buf);
            },
            () => resolve(null)
          );
          if (p && typeof p.then === 'function') {
            p.then((buf) => {
              decodedCache.set(key, buf);
              resolve(buf);
            }).catch(() => resolve(null));
          }
        } catch (_e) {
          resolve(null);
        }
      });
    }

    function computeTrimmedSpan(buffer) {
      const total = buffer && typeof buffer.duration === 'number' ? buffer.duration : 1.0;
      if (!buffer || typeof buffer.getChannelData !== 'function' || !buffer.sampleRate) {
        return { offset: 0, duration: total };
      }
      const data = buffer.getChannelData(0);
      const len = data.length;
      if (!len) return { offset: 0, duration: total };
      const thresh = 0.01;
      let first = 0;
      while (first < len && Math.abs(data[first]) < thresh) first += 16;
      let last = len - 1;
      while (last > first && Math.abs(data[last]) < thresh) last -= 16;
      const sr = buffer.sampleRate;
      const offset = Math.max(0, first / sr - 0.03);
      const end = Math.min(total, last / sr + 0.06);
      const duration = Math.max(0.08, end - offset);
      return { offset, duration };
    }

    function playSingleClip(key, dataUri, token) {
      return new Promise((resolve) => {
        if (token !== voiceToken) {
          resolve(false);
          return;
        }
        const audioCtx = ensureContext();
        if (audioCtx && typeof audioCtx.createBufferSource === 'function') {
          decodeClip(key, dataUri).then((buffer) => {
            if (token !== voiceToken || !buffer) {
              resolve(false);
              return;
            }
            try {
              const source = audioCtx.createBufferSource();
              source.buffer = buffer;
              source.connect(voiceGain || audioCtx.destination);
              activeSources.push(source);
              const span = computeTrimmedSpan(buffer);
              let settled = false;
              const finish = (ok) => {
                if (settled) return;
                settled = true;
                resolve(ok);
              };
              const durMs = Math.max(300, Math.ceil(span.duration * 1000) + 380);
              const t = setTimer(() => finish(true), durMs);
              activeCancelCallbacks.push(() => {
                clearTimer(t);
                finish(false);
              });
              source.onended = () => {
                clearTimer(t);
                finish(true);
              };
              if (span.offset > 0 || span.duration < (buffer.duration || 0)) {
                source.start(0, span.offset, span.duration);
              } else {
                source.start(0);
              }
            } catch (_e) {
              resolve(false);
            }
          });
          return;
        }
        resolve(false);
      });
    }

    function speakWithSynthesis(text, options, token) {
      return new Promise((resolve) => {
        if (!text || !speechApi || !UtteranceCtor || token !== voiceToken) {
          resolve({ source: 'none', completed: false });
          return;
        }
        try {
          if (typeof speechApi.cancel === 'function') speechApi.cancel();
          const utt = new UtteranceCtor(text);
          utt.lang = 'en-US';
          utt.rate = typeof options.rate === 'number' ? options.rate : 0.92;
          utt.pitch = 1.12;
          let settled = false;
          const finish = (reason) => {
            if (settled) return;
            settled = true;
            if (activeFallbackTimer) {
              clearTimer(activeFallbackTimer);
              activeFallbackTimer = null;
            }
            resolve({ source: 'speechSynthesis', completed: true, reason });
          };
          const safetyMs =
            typeof options.safetyTimeoutMs === 'number'
              ? options.safetyTimeoutMs
              : Math.max(2200, text.length * 100 + 1500);
          activeFallbackTimer = setTimer(() => {
            if (token === voiceToken && speechApi && typeof speechApi.cancel === 'function') {
              try {
                speechApi.cancel();
              } catch (_e) {
                // ignore
              }
            }
            finish('safety_timeout');
          }, safetyMs);
          activeCancelCallbacks.push(() => finish('cancelled'));
          utt.onend = () => finish('onend');
          utt.onerror = () => finish('onerror');
          speechApi.speak(utt);
        } catch (_e) {
          resolve({ source: 'speechSynthesis', completed: false, reason: 'exception' });
        }
      });
    }

    async function speak(options) {
      const optsObj = typeof options === 'string' ? { text: options } : options || {};
      if (!voiceEnabled) {
        return { source: 'muted', token: voiceToken, cancelled: false };
      }

      stopVoice();
      const myToken = voiceToken;
      duckBgm();

      const soundData = getSoundData();
      const clips = Array.isArray(optsObj.clips) ? optsObj.clips.filter(Boolean) : [];
      const allClipsAvailable = clips.length > 0 && clips.every((k) => Boolean(soundData[k]));

      if (allClipsAvailable) {
        let playedCount = 0;
        let allPlayed = true;
        for (let i = 0; i < clips.length; i++) {
          const key = clips[i];
          if (myToken !== voiceToken) {
            return { source: 'sound_data', token: myToken, cancelled: true, playedCount };
          }
          const ok = await playSingleClip(key, soundData[key], myToken);
          if (!ok) {
            allPlayed = false;
            break;
          }
          playedCount += 1;
        }
        if (allPlayed) {
          if (myToken === voiceToken) unduckBgm();
          return { source: 'sound_data', token: myToken, cancelled: myToken !== voiceToken, playedCount };
        }
      }

      if (myToken !== voiceToken) {
        return { source: 'cancelled', token: myToken, cancelled: true };
      }

      const synthRes = await speakWithSynthesis(optsObj.text || '', optsObj, myToken);
      if (myToken === voiceToken) unduckBgm();
      return Object.assign({}, synthRes, {
        token: myToken,
        cancelled: myToken !== voiceToken,
      });
    }

    // ---- Tactile Synthesized Ocean & Aquarium SFX ----
    function playTone(freq, startOffset, duration, type, volume, endFreq) {
      const audioCtx = ensureContext();
      if (!audioCtx || !sfxGain) return;
      try {
        const t0 = audioCtx.currentTime + (startOffset || 0);
        const osc = audioCtx.createOscillator();
        const g = ctx.createGain();
        osc.type = type || 'sine';
        osc.frequency.setValueAtTime(freq, t0);
        if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + duration);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(volume || 0.4, t0 + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
        osc.connect(g);
        g.connect(sfxGain);
        osc.start(t0);
        osc.stop(t0 + duration + 0.02);
      } catch (_e) {
        // ignore
      }
    }

    function playCastPlop() {
      playTone(620, 0, 0.14, 'sine', 0.35, 220);
      playTone(260, 0.13, 0.16, 'sine', 0.46, 580);
    }

    function playBiteAlert() {
      playTone(587.33, 0, 0.11, 'triangle', 0.48);
      playTone(880.0, 0.09, 0.14, 'triangle', 0.52);
      playTone(1174.66, 0.18, 0.22, 'sine', 0.42);
    }

    function playPullPop(progress) {
      const base = 360 + Math.min(1, progress || 0) * 440;
      playTone(base, 0, 0.12, 'sine', 0.48, base * 1.38);
      playTone(base * 1.5, 0.03, 0.08, 'triangle', 0.22);
    }

    function playCatchFanfare(isGiant) {
      const notes = isGiant
        ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
        : [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, idx) => {
        playTone(f, idx * 0.085, 0.34, 'triangle', 0.46);
      });
    }

    function playPearlChime() {
      playTone(1046.5, 0, 0.14, 'sine', 0.42);
      playTone(1567.98, 0.08, 0.26, 'sine', 0.46);
    }

    function playChestUnlock() {
      playTone(440, 0, 0.09, 'triangle', 0.42);
      playTone(554.37, 0.08, 0.09, 'triangle', 0.44);
      playTone(659.25, 0.16, 0.12, 'triangle', 0.46);
      playTone(880, 0.25, 0.32, 'sine', 0.52);
      playTone(1318.5, 0.32, 0.38, 'sine', 0.38);
    }

    function playGentleWiggle() {
      playTone(340, 0, 0.13, 'triangle', 0.32, 280);
      playTone(300, 0.11, 0.14, 'triangle', 0.3, 350);
    }

    function playFeedDrop() {
      [740, 880, 1046].forEach((f, i) => {
        playTone(f, i * 0.05, 0.09, 'sine', 0.3, f * 0.65);
      });
    }

    function playChomp() {
      playTone(230, 0, 0.07, 'sawtooth', 0.32, 110);
      playTone(480, 0.05, 0.08, 'triangle', 0.32, 240);
    }

    function playPokeSfx(pokeType) {
      if (pokeType === 'inflate') {
        playTone(220, 0, 0.28, 'sine', 0.5, 680);
        playTone(660, 0.22, 0.15, 'triangle', 0.32, 520);
      } else if (pokeType === 'ink') {
        playTone(440, 0, 0.18, 'sawtooth', 0.34, 130);
        playTone(180, 0.1, 0.18, 'sine', 0.36, 95);
      } else if (pokeType === 'zap') {
        playTone(1200, 0, 0.06, 'sawtooth', 0.32, 420);
        playTone(1480, 0.06, 0.06, 'square', 0.24, 600);
        playTone(1760, 0.12, 0.08, 'sawtooth', 0.28, 720);
      } else if (pokeType === 'honk') {
        playTone(240, 0, 0.22, 'sawtooth', 0.38, 235);
        playTone(300, 0.24, 0.26, 'sawtooth', 0.38, 295);
      } else if (pokeType === 'bulb' || pokeType === 'glow' || pokeType === 'sparkle') {
        [880, 1174.66, 1567.98].forEach((f, i) => playTone(f, i * 0.06, 0.2, 'sine', 0.34));
      } else if (pokeType === 'chomp') {
        playTone(190, 0, 0.09, 'sawtooth', 0.42, 95);
        playTone(260, 0.11, 0.09, 'sawtooth', 0.38, 120);
      } else if (pokeType === 'spout' || pokeType === 'breach') {
        playTone(300, 0, 0.24, 'sine', 0.44, 980);
        playTone(760, 0.16, 0.22, 'triangle', 0.3, 420);
      } else {
        playTone(420, 0, 0.12, 'sine', 0.4, 760);
        playTone(720, 0.1, 0.12, 'triangle', 0.3, 560);
      }
    }

    function getDebugState() {
      return { bgmEnabled, voiceEnabled, isDucked, bgmGainLevel, voiceToken };
    }

    function destroy() {
      stopVoice();
      stopBgmLoop();
    }

    return {
      unlock: ensureContext,
      setBgmEnabled,
      setVoiceEnabled,
      duckBgm,
      unduckBgm,
      speak,
      stopVoice,
      destroy,
      playCastPlop,
      playBiteAlert,
      playPullPop,
      playCatchFanfare,
      playPearlChime,
      playChestUnlock,
      playGentleWiggle,
      playFeedDrop,
      playChomp,
      playPokeSfx,
      getDebugState,
    };
  }

  const api = { createAudioEngine };

  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.FishAudio = api;
})(typeof globalThis !== 'undefined' ? globalThis : window);
