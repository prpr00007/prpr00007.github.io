/*
 * Sound: tiny lo-fi Web Audio synth, no audio files.
 * OS.sound.play(name) — 'startup' | 'click' | 'open' | 'close' | 'error' | 'trash' | 'collapse' | 'expand'
 * Voice: dreamy, washed-out, slightly detuned — everything runs through a
 * gentle "tape" bus (wobbling delay + low-pass + soft saturation).
 * Silent unless OS.settings.get('sounds') is true. Lazy AudioContext. Never throws.
 */
(() => {
  const OS = window.OS;
  if (!OS) return;

  const AC = window.AudioContext || window.webkitAudioContext;
  let ctx = null, master = null, tape = null, noiseBuf = null;

  function getCtx() {
    if (ctx || !AC) return ctx;
    try {
      ctx = new AC();
      // limiter so stacked sounds never clip
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16; comp.ratio.value = 6;
      comp.connect(ctx.destination);

      master = ctx.createGain();
      master.gain.value = .5;

      // tape bus: soft clip → low-pass (dull top end) → wobbling short delay (wow/flutter)
      const sat = ctx.createWaveShaper();
      const curve = new Float32Array(1024);
      for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(x * 1.6) / Math.tanh(1.6); }
      sat.curve = curve;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 5200; lp.Q.value = .4;
      const wow = ctx.createDelay(.1);
      wow.delayTime.value = .012;
      const lfo = ctx.createOscillator(), lfoG = ctx.createGain();
      lfo.frequency.value = .55; lfoG.gain.value = .0016;   // slow wow
      const flt = ctx.createOscillator(), fltG = ctx.createGain();
      flt.frequency.value = 6.3; fltG.gain.value = .00018;  // faint flutter
      lfo.connect(lfoG).connect(wow.delayTime);
      flt.connect(fltG).connect(wow.delayTime);
      lfo.start(); flt.start();

      master.connect(sat).connect(lp).connect(wow).connect(comp);
      tape = master;
    } catch { ctx = null; }
    return ctx;
  }

  function noise() {
    if (noiseBuf) return noiseBuf;
    const len = Math.floor(ctx.sampleRate * 1.2);
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    let b = 0;
    for (let i = 0; i < len; i++) {           // slightly pink: softer than white
      const w = Math.random() * 2 - 1;
      b = .86 * b + .14 * w;
      d[i] = (w * .5 + b * 1.4) * .7;
    }
    return noiseBuf;
  }

  // One enveloped oscillator. t = start offset (s), d = total length (s).
  function tone({ type = 'sine', f, f2, t = 0, d = .2, a = .005, g = .3, detune = 0, dest = tape, glide = 'exp' }) {
    const now = ctx.currentTime + t;
    const o = ctx.createOscillator();
    const v = ctx.createGain();
    o.type = type;
    o.detune.value = detune;
    o.frequency.setValueAtTime(f, now);
    if (f2) glide === 'step' ? o.frequency.setValueAtTime(f2, now + d * .45) : o.frequency.exponentialRampToValueAtTime(f2, now + d);
    v.gain.setValueAtTime(0.0001, now);
    v.gain.exponentialRampToValueAtTime(g, now + a);
    v.gain.exponentialRampToValueAtTime(0.0001, now + d);
    o.connect(v).connect(dest);
    o.start(now);
    o.stop(now + d + .05);
    return o;
  }

  function noiseBurst({ t = 0, d = .1, g = .3, a = .002, type = 'bandpass', f = 2000, f2, q = 1, dest = tape }) {
    const now = ctx.currentTime + t;
    const src = ctx.createBufferSource();
    src.buffer = noise();
    const filt = ctx.createBiquadFilter();
    filt.type = type; filt.Q.value = q;
    filt.frequency.setValueAtTime(f, now);
    if (f2) filt.frequency.exponentialRampToValueAtTime(f2, now + d);
    const v = ctx.createGain();
    v.gain.setValueAtTime(0.0001, now);
    v.gain.exponentialRampToValueAtTime(g, now + a);
    v.gain.exponentialRampToValueAtTime(0.0001, now + d);
    src.connect(filt).connect(v).connect(dest);
    src.start(now, Math.random() * .5);
    src.stop(now + d + .05);
  }

  const jitter = c => (Math.random() * 2 - 1) * c;   // cents of random detune

  const SOUNDS = {
    // Washed-out pad: an Fmaj9-ish cluster of detuned triangle/saw pairs through a slowly
    // opening low-pass, pitch sagging like a warped tape, with a soft noise swell under it.
    startup() {
      const now = ctx.currentTime, D = 3.4;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass'; lp.Q.value = 1.1;
      lp.frequency.setValueAtTime(260, now);
      lp.frequency.exponentialRampToValueAtTime(2600, now + 1.4);
      lp.frequency.exponentialRampToValueAtTime(700, now + D);
      lp.connect(tape);
      // shared pitch sag (tape slowing then catching up) applied via detune
      const sag = ctx.createConstantSource ? ctx.createConstantSource() : null;
      if (sag) {
        sag.offset.setValueAtTime(-35, now);
        sag.offset.linearRampToValueAtTime(0, now + .5);
        sag.offset.linearRampToValueAtTime(-12, now + 1.8);
        sag.offset.linearRampToValueAtTime(4, now + D);
        sag.start(now); sag.stop(now + D + .1);
      }
      const notes = [87.31, 174.61, 261.63, 329.63, 392.0, 440.0, 659.25]; // F2 F3 C4 E4 G4 A4 E5
      notes.forEach((f, i) => {
        const t = i * .07, g = i === 0 ? .14 : .075;
        [['triangle', 0, 1], ['sawtooth', 9, .22], ['sine', -11, .5]].forEach(([type, det, m]) => {
          const o = tone({ type, f, t, d: D - t, a: .7 + i * .05, g: g * m, detune: det + jitter(5), dest: lp });
          if (sag) sag.connect(o.detune);
        });
      });
      // soft noise swell, like tape hiss rising and falling
      noiseBurst({ d: 2.6, a: 1.1, g: .05, type: 'bandpass', f: 900, f2: 3200, q: .6 });
      // two faint high "glints" late in the bloom
      tone({ type: 'sine', f: 1318.5, t: .9, d: 1.8, a: .3, g: .025, detune: 14 });
      tone({ type: 'sine', f: 1760, t: 1.3, d: 1.5, a: .3, g: .016, detune: -18 });
    },
    // soft, dull tick
    click() {
      tone({ type: 'triangle', f: 1450 + jitter(60), f2: 900, d: .035, a: .002, g: .12 });
      noiseBurst({ d: .018, g: .05, f: 3400, q: 1.6 });
    },
    // tiny rising glitchy blip: stepped pitch + a crackle
    open() {
      tone({ type: 'square', f: 392, f2: 784, d: .09, a: .004, g: .045, glide: 'step', detune: jitter(12) });
      tone({ type: 'sine', f: 520, f2: 1180, d: .16, a: .01, g: .11, detune: -8 });
      tone({ type: 'sine', f: 524, f2: 1190, t: .012, d: .14, a: .01, g: .05, detune: 10 });
      noiseBurst({ t: .05, d: .025, g: .04, f: 6000, q: 3 });
    },
    // descending blip
    close() {
      tone({ type: 'sine', f: 1080, f2: 420, d: .15, a: .006, g: .11, detune: 7 });
      tone({ type: 'square', f: 784, f2: 392, d: .08, a: .004, g: .035, glide: 'step', detune: jitter(12) });
      noiseBurst({ d: .03, g: .03, f: 2400, f2: 900, q: 2 });
    },
    // low detuned buzz, two pulses
    error() {
      [0, .17].forEach((t, i) => {
        const f = i ? 98 : 110;
        tone({ type: 'sawtooth', f, t, d: .16, a: .006, g: .06, detune: -14 });
        tone({ type: 'sawtooth', f, t, d: .16, a: .006, g: .06, detune: 16 });
        tone({ type: 'sine', f: f / 2, t, d: .2, a: .006, g: .16 });
      });
    },
    // paper crumple: irregular filtered noise crackles, then a soft papery settle
    trash() {
      let t = 0;
      for (let i = 0; i < 11; i++) {
        t += .018 + Math.random() * .04;
        noiseBurst({ t, d: .03 + Math.random() * .05, g: .1 + Math.random() * .12, f: 1400 + Math.random() * 3200, q: 1.5 + Math.random() * 2 });
      }
      noiseBurst({ t: t + .02, d: .22, a: .02, g: .06, type: 'lowpass', f: 1400, f2: 300, q: .7 });
      tone({ type: 'sine', f: 120, f2: 70, t: t + .02, d: .18, a: .006, g: .12 });
    },
    // window-shade fold up / down: a short filtered swish with a tiny pitched edge
    collapse() {
      noiseBurst({ d: .12, a: .01, g: .07, f: 2800, f2: 900, q: 1.2 });
      tone({ type: 'triangle', f: 660, f2: 440, d: .1, a: .005, g: .05, detune: jitter(10) });
    },
    expand() {
      noiseBurst({ d: .12, a: .01, g: .07, f: 900, f2: 2800, q: 1.2 });
      tone({ type: 'triangle', f: 440, f2: 660, d: .1, a: .005, g: .05, detune: jitter(10) });
    },
  };

  const enabled = () => { try { return !!OS.settings.get('sounds'); } catch { return false; } };

  function unlock() {
    try {
      if (!enabled() && !ctx) return;
      const c = getCtx();
      if (c && c.state === 'suspended') c.resume().catch(() => {});
    } catch {}
  }

  function play(name) {
    try {
      if (!enabled() || !SOUNDS[name]) return;
      const c = getCtx();
      if (!c) return;
      if (c.state === 'suspended') c.resume().catch(() => {});
      SOUNDS[name]();
    } catch {}
  }

  const onGesture = () => unlock();
  addEventListener('pointerdown', onGesture, { capture: true, passive: true });
  addEventListener('keydown', onGesture, { capture: true });
  OS.on('settings:sounds', v => { if (v) unlock(); });

  // Keep the same object so anything that captured OS.sound early still works.
  Object.assign(OS.sound, { play, unlock, names: Object.keys(SOUNDS) });
})();
