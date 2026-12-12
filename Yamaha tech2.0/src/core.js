/* ==========================================================
   FM·2.0 — motor de síntesis FM + efectos + MIDI + UI común
   Web Audio puro, sin dependencias, funciona offline.
   ========================================================== */
(function () {
  'use strict';
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const mtof = n => 440 * Math.pow(2, (n - 69) / 12);
  const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const noteName = n => NOTE_NAMES[((n % 12) + 12) % 12] + (Math.floor(n / 12) - 1);

  /* ---------- Presets ----------
     op: r=ratio, l=nivel (portadora: amplitud / moduladora: índice FM),
         e=[ataque, caída, sostenido, liberación], to=-1 salida o índice del operador modulado,
         w=onda, dt=desafinación (cents), vs=sensibilidad a velocidad, ks=escala de teclado */
  const O = (r, l, e, to = -1, x = {}) => Object.assign({ r, l, e, to, w: 'sine', dt: 0, vs: 0.5, ks: 0 }, x);
  const PRESETS = [
    { n: 'E.PIANO 1', c: 'KEYS', vol: 0.9, fx: { cho: 0.45, dly: 0, rev: 0.25 },
      ops: [O(1, 0.55, [0.002, 4, 0, 0.5]), O(1, 1.5, [0.002, 1.4, 0.12, 0.4], 0, { vs: 1, ks: 0.4 }),
            O(1, 0.3, [0.002, 1.2, 0, 0.3], -1, { dt: 6 }), O(14, 1.1, [0.001, 0.25, 0, 0.1], 2, { vs: 1, ks: 0.8 })] },
    { n: 'PIANO', c: 'KEYS', vol: 0.9, fx: { cho: 0.1, dly: 0, rev: 0.35 },
      ops: [O(1, 0.5, [0.001, 4.5, 0, 0.4]), O(1, 1.6, [0.001, 2, 0, 0.35], 0, { vs: 1, ks: 0.5 }),
            O(1, 0.28, [0.001, 3, 0, 0.35], -1, { dt: 4 }), O(3, 0.6, [0.001, 0.8, 0, 0.3], 2, { dt: 4, ks: 0.6 })] },
    { n: 'BRASS 1', c: 'BRASS', vol: 0.8, lfo: { rate: 5.2, vib: 5 }, fx: { cho: 0.25, dly: 0, rev: 0.3 },
      ops: [O(1, 0.5, [0.06, 0.8, 0.85, 0.25]), O(1, 2.4, [0.1, 0.6, 0.6, 0.25], 0, { vs: 0.7 }),
            O(1, 0.3, [0.06, 0.8, 0.85, 0.25], -1, { dt: -9 }), O(1, 1.8, [0.12, 0.6, 0.5, 0.25], 2, { dt: -9 })] },
    { n: 'STRINGS', c: 'ENSEMBLE', vol: 0.8, lfo: { rate: 5, vib: 4 }, fx: { cho: 0.7, dly: 0, rev: 0.5 },
      filt: { t: 'lowpass', f: 2400, q: 0.7, e: [0.4, 1, 1, 0.9], amt: 0 },
      ops: [O(1, 0.22, [0.35, 1, 1, 0.9], -1, { w: 'sawtooth', dt: -8 }), O(1, 0.22, [0.35, 1, 1, 0.9], -1, { w: 'sawtooth', dt: 8 }),
            O(2, 0.07, [0.45, 1, 1, 0.9], -1, { w: 'sawtooth', dt: 3 })] },
    { n: 'FM BASS', c: 'BASS', vol: 1, fx: { cho: 0, dly: 0, rev: 0.05 },
      ops: [O(1, 0.75, [0.002, 1.2, 0.3, 0.12]), O(1, 3.2, [0.002, 0.35, 0.15, 0.1], 0, { vs: 1 }),
            O(0.5, 0.45, [0.002, 1.5, 0.4, 0.12])] },
    { n: 'ORGAN', c: 'ORGAN', vol: 0.55, lfo: { rate: 6.5, vib: 7 }, fx: { cho: 0.45, dly: 0, rev: 0.25 },
      ops: [O(0.5, 0.3, [0.005, 0.1, 1, 0.06]), O(1, 0.35, [0.005, 0.1, 1, 0.06]), O(1.5, 0.12, [0.005, 0.1, 1, 0.06]),
            O(2, 0.25, [0.005, 0.1, 1, 0.06]), O(3, 0.1, [0.005, 0.1, 1, 0.06]), O(4, 0.14, [0.005, 0.1, 1, 0.06]),
            O(8, 0.05, [0.005, 0.1, 1, 0.06]), O(3, 0.15, [0.002, 0.3, 0, 0.05])] },
    { n: 'TUB BELLS', c: 'BELL', vol: 0.8, fx: { cho: 0.2, dly: 0.15, rev: 0.55 },
      ops: [O(1, 0.45, [0.001, 7, 0, 2.5]), O(3.5, 3.5, [0.001, 5, 0, 2.5], 0),
            O(1, 0.3, [0.001, 6, 0, 2.5], -1, { dt: 5 }), O(3.5, 2, [0.001, 3.5, 0, 2], 2, { dt: 5 })] },
    { n: 'MARIMBA', c: 'MALLET', vol: 1, fx: { cho: 0, dly: 0, rev: 0.3 },
      ops: [O(1, 0.7, [0.001, 1, 0, 0.3]), O(4, 2.2, [0.001, 0.08, 0, 0.05], 0, { vs: 1 }),
            O(4, 0.08, [0.001, 0.15, 0, 0.08])] },
    { n: 'SYN LEAD', c: 'SYNTH', vol: 0.7, lfo: { rate: 5.5, vib: 9 }, fx: { cho: 0.2, dly: 0.35, rev: 0.2 },
      filt: { t: 'lowpass', f: 900, q: 6, e: [0.005, 0.4, 0.4, 0.3], amt: 3 },
      ops: [O(1, 0.3, [0.005, 0.3, 0.85, 0.2], -1, { w: 'sawtooth' }), O(1, 0.22, [0.005, 0.3, 0.85, 0.2], -1, { w: 'square', dt: 7 }),
            O(0.5, 0.15, [0.005, 0.3, 0.85, 0.2], -1, { w: 'square' })] },
    { n: 'WARM PAD', c: 'PAD', vol: 0.8, lfo: { rate: 0.4, vib: 3 }, fx: { cho: 0.6, dly: 0.1, rev: 0.65 },
      filt: { t: 'lowpass', f: 600, q: 1.5, e: [1.5, 3, 0.6, 2], amt: 2 },
      ops: [O(1, 0.18, [0.8, 2, 0.9, 2], -1, { w: 'sawtooth', dt: -12 }), O(1, 0.18, [0.8, 2, 0.9, 2], -1, { w: 'sawtooth' }),
            O(1, 0.18, [0.8, 2, 0.9, 2], -1, { w: 'sawtooth', dt: 12 })] },
    { n: 'HARPSICHRD', c: 'KEYS', vol: 0.85, fx: { cho: 0.1, dly: 0, rev: 0.3 },
      ops: [O(1, 0.5, [0.001, 2.5, 0, 0.2]), O(3, 2.5, [0.001, 1.2, 0.1, 0.2], 0),
            O(2, 0.25, [0.001, 2, 0, 0.2]), O(5, 1.5, [0.001, 0.6, 0, 0.2], 2)] },
    { n: 'CLAV', c: 'KEYS', vol: 0.9, fx: { cho: 0, dly: 0, rev: 0.15 },
      ops: [O(1, 0.6, [0.001, 0.9, 0.15, 0.05]), O(1, 4, [0.001, 0.4, 0.3, 0.05], 0, { vs: 1 }),
            O(3, 0.15, [0.001, 0.3, 0, 0.05])] },
    { n: 'FLUTE', c: 'WIND', vol: 0.9, lfo: { rate: 5, vib: 12 }, fx: { cho: 0.1, dly: 0.1, rev: 0.45 },
      filt: { t: 'lowpass', f: 5000, q: 0.5, e: [0.01, 1, 1, 0.2], amt: 0 },
      ops: [O(1, 0.55, [0.08, 0.3, 0.85, 0.15]), O(1, 0.35, [0.06, 0.3, 0.25, 0.15], 0),
            O(1, 0.035, [0.03, 0.15, 0.3, 0.1], -1, { w: 'noise' })] },
    { n: 'VIBES', c: 'MALLET', vol: 0.9, lfo: { rate: 5.5, trem: 0.35 }, fx: { cho: 0.15, dly: 0, rev: 0.45 },
      ops: [O(1, 0.6, [0.001, 4, 0, 0.8]), O(4, 1.2, [0.001, 0.4, 0.1, 0.5], 0, { vs: 1 })] },
    { n: 'CHOIR', c: 'VOICE', vol: 0.8, lfo: { rate: 5, vib: 6 }, fx: { cho: 0.8, dly: 0, rev: 0.7 },
      filt: { t: 'lowpass', f: 1100, q: 4, e: [0.5, 1, 1, 1.2], amt: 0 },
      ops: [O(1, 0.2, [0.5, 1, 1, 1.2], -1, { w: 'sawtooth', dt: -6 }), O(1, 0.2, [0.55, 1, 1, 1.2], -1, { w: 'sawtooth', dt: 6 })] },
    { n: 'SYN BRASS', c: 'SYNTH', vol: 0.8, fx: { cho: 0.4, dly: 0, rev: 0.3 },
      filt: { t: 'lowpass', f: 400, q: 2, e: [0.12, 0.6, 0.5, 0.3], amt: 3.2 },
      ops: [O(1, 0.25, [0.04, 0.5, 0.8, 0.3], -1, { w: 'sawtooth', dt: -10 }), O(1, 0.25, [0.04, 0.5, 0.8, 0.3], -1, { w: 'sawtooth', dt: 10 })] },
    { n: 'KALIMBA', c: 'MALLET', vol: 1, fx: { cho: 0.1, dly: 0.2, rev: 0.4 },
      ops: [O(1, 0.6, [0.001, 1.4, 0, 0.3]), O(5, 1.3, [0.001, 0.1, 0, 0.05], 0, { vs: 1 })] },
    { n: 'SAW BASS', c: 'BASS', vol: 0.9, fx: { cho: 0, dly: 0, rev: 0 },
      filt: { t: 'lowpass', f: 200, q: 8, e: [0.002, 0.25, 0.1, 0.1], amt: 3.5 },
      ops: [O(1, 0.35, [0.002, 0.5, 0.9, 0.08], -1, { w: 'sawtooth' }), O(0.5, 0.25, [0.002, 0.5, 0.9, 0.08], -1, { w: 'square' })] },
    { n: 'GLASS PAD', c: 'PAD', vol: 0.8, lfo: { rate: 0.3, vib: 4 }, fx: { cho: 0.5, dly: 0.2, rev: 0.7 },
      ops: [O(1, 0.35, [0.6, 3, 0.7, 2.5]), O(7, 0.8, [1.2, 3, 0.4, 2.5], 0),
            O(1, 0.25, [0.5, 3, 0.7, 2.5], -1, { dt: 9 }), O(2, 0.6, [0.8, 3, 0.5, 2.5], 2, { dt: 9 })] },
    { n: 'SQR LEAD', c: 'SYNTH', vol: 0.65, lfo: { rate: 5.8, vib: 14 }, fx: { cho: 0.1, dly: 0.4, rev: 0.25 },
      filt: { t: 'lowpass', f: 2500, q: 1, e: [0.01, 0.3, 1, 0.2], amt: 0.5 },
      ops: [O(1, 0.3, [0.01, 0.3, 0.9, 0.2], -1, { w: 'square' }), O(1, 0.2, [0.01, 0.3, 0.9, 0.2], -1, { w: 'square', dt: 5 })] }
  ];

  /* ---------- Envolventes (calculadas para soltar sin clics en cualquier navegador) ---------- */
  function envOn(param, t, from, peak, sus, a, d) {
    a = Math.max(a, 0.002);
    param.cancelScheduledValues(t);
    param.setValueAtTime(from, t);
    param.linearRampToValueAtTime(peak, t + a);
    const s = from + (peak - from) * sus;
    if (sus < 1) param.setTargetAtTime(s, t + a, Math.max(d, 0.01) / 4);
    return { t, from, peak, s, a, tau: Math.max(d, 0.01) / 4 };
  }
  function envAt(e, time) {
    if (time <= e.t) return e.from;
    if (time < e.t + e.a) return e.from + (e.peak - e.from) * (time - e.t) / e.a;
    return e.s + (e.peak - e.s) * Math.exp(-(time - e.t - e.a) / e.tau);
  }
  function envOff(param, e, t, r, to = 0) {
    const v = envAt(e, t);
    param.cancelScheduledValues(t);
    param.setValueAtTime(v, t);
    param.setTargetAtTime(to, t, Math.max(r, 0.005) / 5);
  }

  /* ---------- Motor ---------- */
  const E = {
    ctx: null, presets: PRESETS, presetIndex: 0, preset: PRESETS[0],
    params: { volume: 0.7, bright: 0.5, attack: 0.5, release: 0.5, chorus: 0.45, delay: 0, reverb: 0.25 },
    transpose: 0, sustain: false, mod: 0, bend: 0, bendRange: 2, maxVoices: 16,
    active: new Map(), held: new Set(), voices: [],
    onNote: null, onChange: null, noteName, mtof, clamp
  };

  function makeImpulse(ctx, sec) {
    const len = Math.floor(ctx.sampleRate * sec), buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) {
        const x = i / len, pre = i < ctx.sampleRate * 0.012 ? 0 : 1;
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - x, 3.2) * pre;
      }
    }
    return buf;
  }
  function makeNoise(ctx) {
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  E.init = function () {
    if (E.ctx) { if (E.ctx.state !== 'running') E.ctx.resume(); return E.ctx; }
    const AC = window.AudioContext || window.webkitAudioContext;
    const ctx = E.ctx = new AC({ latencyHint: 'interactive' });
    const G = v => { const g = ctx.createGain(); g.gain.value = v; return g; };

    E.voiceBus = G(0.5);
    const post = G(1);
    E.voiceBus.connect(post);

    // Chorus estéreo (2 líneas moduladas)
    E.choWet = G(0);
    [[0.011, 0.55, -0.8], [0.017, 0.73, 0.8]].forEach(([dt, rate, pan]) => {
      const d = ctx.createDelay(0.05); d.delayTime.value = dt;
      const l = ctx.createOscillator(); l.frequency.value = rate;
      const lg = G(0.0032); l.connect(lg); lg.connect(d.delayTime); l.start();
      const p = ctx.createStereoPanner ? ctx.createStereoPanner() : G(1);
      if (p.pan) p.pan.value = pan;
      E.voiceBus.connect(d); d.connect(p); p.connect(E.choWet);
    });
    E.choWet.connect(post);

    E.master = G(0.7);
    // Delay con realimentación
    E.dlySend = G(0);
    const dly = ctx.createDelay(2); dly.delayTime.value = 0.36;
    const fb = G(0.38), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
    E.dlySend.connect(dly); dly.connect(lp); lp.connect(fb); fb.connect(dly); lp.connect(E.master);
    // Reverb de convolución
    E.revSend = G(0);
    const conv = ctx.createConvolver(); conv.buffer = makeImpulse(ctx, 2.8);
    E.revSend.connect(conv); conv.connect(E.master);

    post.connect(E.master); post.connect(E.dlySend); post.connect(E.revSend);
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -10; comp.knee.value = 6; comp.ratio.value = 8; comp.attack.value = 0.003; comp.release.value = 0.2;
    E.analyser = ctx.createAnalyser(); E.analyser.fftSize = 2048;
    E.master.connect(comp); comp.connect(E.analyser); E.analyser.connect(ctx.destination);

    // LFO global (vibrato / trémolo) y pitch bend
    E.lfo = ctx.createOscillator(); E.lfo.frequency.value = 5; E.lfo.start();
    E.vibGain = G(0); E.lfo.connect(E.vibGain);
    E.bendSrc = ctx.createConstantSource(); E.bendSrc.offset.value = 0; E.bendSrc.start();
    E.noiseBuf = makeNoise(ctx);

    applyParams(); applyLfo();
    // iOS: un buffer vacío desbloquea la salida
    const b = ctx.createBufferSource(); b.buffer = ctx.createBuffer(1, 1, 22050); b.connect(ctx.destination); b.start(0);
    if (ctx.state !== 'running') ctx.resume();
    return ctx;
  };

  const expo = (v, range) => Math.pow(2, (v - 0.5) * range); // 0.5 = x1
  function applyParams() {
    if (!E.ctx) return;
    const p = E.params, t = E.ctx.currentTime;
    E.master.gain.setTargetAtTime(p.volume * p.volume * 1.4, t, 0.02);
    E.choWet.gain.setTargetAtTime(p.chorus * 0.9, t, 0.02);
    E.dlySend.gain.setTargetAtTime(p.delay * 0.55, t, 0.02);
    E.revSend.gain.setTargetAtTime(p.reverb * 0.9, t, 0.02);
  }
  function applyLfo() {
    if (!E.ctx) return;
    const l = E.preset.lfo || {}, t = E.ctx.currentTime;
    E.lfo.frequency.setTargetAtTime(l.rate || 5.5, t, 0.02);
    E.vibGain.gain.setTargetAtTime((l.vib || 0) + E.mod * 45, t, 0.03);
  }

  E.set = function (name, v) {
    E.params[name] = clamp(v, 0, 1);
    applyParams();
    E.onChange && E.onChange(name, E.params[name]);
  };
  E.setPreset = function (i) {
    E.presetIndex = ((i % PRESETS.length) + PRESETS.length) % PRESETS.length;
    E.preset = PRESETS[E.presetIndex];
    const fx = E.preset.fx;
    E.set('chorus', fx.cho); E.set('delay', fx.dly); E.set('reverb', fx.rev);
    applyLfo();
    E.onChange && E.onChange('preset', E.presetIndex);
  };
  E.setMod = function (v) { E.mod = clamp(v, 0, 1); applyLfo(); E.onChange && E.onChange('mod', E.mod); };
  E.setBend = function (v) {
    E.bend = clamp(v, -1, 1);
    if (E.ctx) E.bendSrc.offset.setTargetAtTime(E.bend * E.bendRange * 100, E.ctx.currentTime, 0.008);
    E.onChange && E.onChange('bend', E.bend);
  };
  E.setSustain = function (on) {
    E.sustain = !!on;
    if (!on) for (const [n, v] of E.active) if (!E.held.has(n)) { releaseVoice(v); E.active.delete(n); }
    E.onChange && E.onChange('sustain', E.sustain);
  };

  function startVoice(note, vel) {
    const ctx = E.ctx, p = E.preset, t = ctx.currentTime + 0.003, P = E.params;
    const base = mtof(note + E.transpose);
    const atk = expo(P.attack, 4), rel = expo(P.release, 4), bright = expo(P.bright, 2);
    const v = { note, t0: t, srcs: [], ops: [], nodes: [], rel };
    const amp = (p.vol || 0.8) * 0.5;

    const vca = ctx.createGain(); vca.gain.value = amp; v.nodes.push(vca);
    let out = vca;
    if (p.filt) {
      const f = ctx.createBiquadFilter(); f.type = p.filt.t; f.Q.value = p.filt.q;
      const kt = Math.pow(base / 261.6, 0.5); // seguimiento de teclado
      const f0 = clamp(p.filt.f * expo(P.bright, 4) * kt, 30, 18000);
      const fp = clamp(f0 * Math.pow(2, p.filt.amt * (0.5 + 0.5 * vel)), 30, 18000);
      const fe = p.filt.e;
      v.filt = { node: f, f0, r: fe[3], env: envOn(f.frequency, t, f0, fp, fe[2], fe[0] * atk, fe[1]) };
      vca.connect(f); out = f; v.nodes.push(f);
    }
    out.connect(E.voiceBus);

    // pitch común: vibrato + bend
    const pm = ctx.createGain(); pm.gain.value = 1; E.vibGain.connect(pm); E.bendSrc.connect(pm); v.pm = pm;
    if (p.lfo && p.lfo.trem) {
      const tg = ctx.createGain(); tg.gain.value = amp * p.lfo.trem * 0.5;
      E.lfo.connect(tg); tg.connect(vca.gain); v.trem = tg;
    }

    const built = p.ops.map(op => {
      let src, freq = base * op.r;
      if (op.w === 'noise') {
        src = ctx.createBufferSource(); src.buffer = E.noiseBuf; src.loop = true; src.isNoise = true;
      } else {
        src = ctx.createOscillator(); src.type = op.w; src.frequency.value = freq; src.detune.value = op.dt;
        pm.connect(src.detune);
      }
      const g = ctx.createGain(); g.gain.value = 0; src.connect(g);
      return { op, src, g, freq };
    });
    built.forEach(b => {
      const op = b.op; let peak;
      if (op.to < 0) {
        peak = op.l * (0.25 + 0.75 * vel);
        b.g.connect(vca);
      } else {
        const target = built[op.to];
        if (!target || target.src.isNoise) return;
        const ks = op.ks ? clamp(Math.pow(261.6 / base, op.ks), 0.15, 2.5) : 1;
        peak = op.l * bright * (1 - op.vs + op.vs * vel) * ks * b.freq;
        b.g.connect(target.src.frequency);
      }
      b.env = envOn(b.g.gain, t, 0, peak, op.e[2], op.e[0] * atk, op.e[1]);
      v.ops.push(b);
    });
    built.forEach(b => { b.src.start(t); v.srcs.push(b.src); v.nodes.push(b.g); });
    E.voices.push(v);
    return v;
  }

  function releaseVoice(v, fast) {
    if (v.released) return;
    v.released = true;
    const t = E.ctx.currentTime + 0.002;
    let maxR = 0.05;
    v.ops.forEach(b => {
      const r = fast ? 0.03 : b.op.e[3] * v.rel;
      maxR = Math.max(maxR, r);
      envOff(b.g.gain, b.env, t, r);
    });
    if (v.filt && !fast) envOff(v.filt.node.frequency, v.filt.env, t, v.filt.r * v.rel, v.filt.f0);
    const end = t + maxR * 1.3 + 0.05;
    v.srcs.forEach(s => { try { s.stop(end); } catch (e) {} });
    v.srcs[0].onended = () => {
      v.nodes.forEach(n => n.disconnect());
      try { E.vibGain.disconnect(v.pm); E.bendSrc.disconnect(v.pm); } catch (e) {}
      if (v.trem) { try { E.lfo.disconnect(v.trem); } catch (e) {} v.trem.disconnect(); }
      v.pm.disconnect();
      const i = E.voices.indexOf(v); if (i >= 0) E.voices.splice(i, 1);
    };
  }

  E.noteOn = function (note, vel = 0.8) {
    if (!E.ctx) E.init();
    if (note < 0 || note > 127) return;
    const prev = E.active.get(note);
    if (prev) releaseVoice(prev, true);
    const live = E.voices.filter(v => !v.released);
    if (live.length >= E.maxVoices) {
      const old = live[0];
      releaseVoice(old, true);
      for (const [n, v] of E.active) if (v === old) E.active.delete(n);
    }
    E.active.set(note, startVoice(note, clamp(vel, 0.05, 1)));
    E.held.add(note);
    E.onNote && E.onNote(note, true);
  };
  E.noteOff = function (note) {
    if (!E.held.has(note)) return;
    E.held.delete(note);
    E.onNote && E.onNote(note, false);
    if (E.sustain) return;
    const v = E.active.get(note);
    if (v) { releaseVoice(v); E.active.delete(note); }
  };
  E.allOff = function () {
    [...E.held].forEach(n => E.onNote && E.onNote(n, false));
    E.held.clear();
    if (E.ctx) E.voices.slice().forEach(v => releaseVoice(v, true));
    E.active.clear();
  };

  /* ---------- MIDI ---------- */
  E.initMIDI = async function (status) {
    if (!navigator.requestMIDIAccess) { status && status(null, 'MIDI no disponible en este navegador'); return; }
    try {
      const acc = await navigator.requestMIDIAccess();
      const bind = () => {
        const names = [];
        acc.inputs.forEach(inp => { inp.onmidimessage = onMidi; names.push(inp.name); });
        status && status(names.length ? names : null, names.length ? names.join(', ') : 'Sin teclado MIDI conectado');
      };
      bind(); acc.onstatechange = bind;
    } catch (e) { status && status(null, 'Permiso MIDI denegado'); }
  };
  function onMidi(e) {
    const [st, d1, d2] = e.data, cmd = st & 0xf0;
    if (cmd === 0x90 && d2 > 0) E.noteOn(d1, d2 / 127);
    else if (cmd === 0x80 || (cmd === 0x90 && d2 === 0)) E.noteOff(d1);
    else if (cmd === 0xB0) {
      if (d1 === 1) E.setMod(d2 / 127);
      else if (d1 === 64) E.setSustain(d2 >= 64);
      else if (d1 === 7) E.set('volume', d2 / 127);
      else if (d1 === 74) E.set('bright', d2 / 127);
      else if (d1 === 91) E.set('reverb', d2 / 127);
      else if (d1 === 93) E.set('chorus', d2 / 127);
      else if (d1 === 120 || d1 === 123) E.allOff();
    } else if (cmd === 0xE0) E.setBend((((d2 << 7) | d1) - 8192) / 8192);
    else if (cmd === 0xC0) E.setPreset(d1 % PRESETS.length);
  }

  /* ---------- Persistencia ---------- */
  const KEY = 'fm20-state';
  E.save = function () {
    try { localStorage.setItem(KEY, JSON.stringify({ preset: E.presetIndex, params: E.params })); } catch (e) {}
  };
  E.load = function () {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!s) return E.setPreset(0);
      E.setPreset(s.preset || 0);
      Object.keys(s.params || {}).forEach(k => { if (k in E.params) E.set(k, s.params[k]); });
    } catch (e) { E.setPreset(0); }
  };

  /* ==========================================================
     UI común: mando giratorio, teclado, pantalla LCD
     ========================================================== */
  const SVGNS = 'http://www.w3.org/2000/svg';
  function arc(cx, cy, r, a0, a1) {
    const p = a => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    const [x0, y0] = p(a0), [x1, y1] = p(a1);
    return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
  }
  function Knob(el, { label, value = 0.5, def = value, onInput }) {
    el.classList.add('knob');
    el.innerHTML = `<svg viewBox="0 0 48 48"><path class="k-track"/><path class="k-val"/><circle class="k-cap" cx="24" cy="24" r="13"/><line class="k-ptr" x1="24" y1="24" x2="24" y2="13"/></svg><span class="k-label">${label}</span>`;
    el.setAttribute('role', 'slider'); el.setAttribute('aria-label', label); el.tabIndex = 0;
    const [track, val] = el.querySelectorAll('path'), ptr = el.querySelector('.k-ptr');
    const A0 = Math.PI * 0.75, A1 = Math.PI * 2.25;
    track.setAttribute('d', arc(24, 24, 20, A0, A1));
    let v = value;
    function draw() {
      const a = A0 + (A1 - A0) * v;
      val.setAttribute('d', v > 0.001 ? arc(24, 24, 20, A0, a) : '');
      ptr.setAttribute('transform', `rotate(${(a - Math.PI * 1.5) * 180 / Math.PI} 24 24)`);
      el.setAttribute('aria-valuenow', Math.round(v * 100));
    }
    function set(nv, emit) { v = clamp(nv, 0, 1); draw(); if (emit) onInput && onInput(v); }
    let sy = 0, sv = 0, id = null;
    el.addEventListener('pointerdown', e => { e.preventDefault(); id = e.pointerId; el.setPointerCapture(id); sy = e.clientY; sv = v; el.classList.add('active'); });
    el.addEventListener('pointermove', e => { if (e.pointerId !== id) return; set(sv + (sy - e.clientY) / (e.shiftKey ? 600 : 160), true); });
    const end = e => { if (e.pointerId === id) { id = null; el.classList.remove('active'); } };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    el.addEventListener('wheel', e => { e.preventDefault(); set(v - Math.sign(e.deltaY) * 0.02, true); }, { passive: false });
    el.addEventListener('dblclick', () => set(def, true));
    el.addEventListener('keydown', e => {
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { set(v + 0.02, true); e.preventDefault(); e.stopPropagation(); }
      if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { set(v - 0.02, true); e.preventDefault(); e.stopPropagation(); }
    });
    draw();
    return { set: nv => set(nv, false), get: () => v };
  }

  const isBlack = n => [1, 3, 6, 8, 10].includes(((n % 12) + 12) % 12);
  function Keyboard(el, { from, to, onOn, onOff }) {
    el.classList.add('kbd');
    const keys = new Map(), pointers = new Map(), counts = new Map();
    let labels = {};
    const on = (n, vel) => { counts.set(n, (counts.get(n) || 0) + 1); onOn(n, vel); };
    const off = n => { const c = (counts.get(n) || 1) - 1; if (c <= 0) { counts.delete(n); onOff(n); } else counts.set(n, c); };
    function render() {
      el.innerHTML = ''; keys.clear();
      const whites = [];
      for (let n = from; n <= to; n++) if (!isBlack(n)) whites.push(n);
      const W = whites.length, ww = 100 / W, bw = ww * 0.62;
      let wi = 0;
      for (let n = from; n <= to; n++) {
        const k = document.createElement('div');
        k.dataset.note = n;
        if (isBlack(n)) {
          k.className = 'key black';
          k.style.left = (wi * ww - bw / 2) + '%'; k.style.width = bw + '%';
        } else {
          k.className = 'key white';
          k.style.left = (wi * ww) + '%'; k.style.width = ww + '%';
          if (n % 12 === 0) { const c = document.createElement('span'); c.className = 'cname'; c.textContent = noteName(n); k.appendChild(c); }
          wi++;
        }
        if (labels[n]) { const s = document.createElement('span'); s.className = 'klabel'; s.textContent = labels[n]; k.appendChild(s); }
        if (E.held.has(n)) k.classList.add('on');
        el.appendChild(k); keys.set(n, k);
      }
    }
    function hit(x, y) {
      const t = document.elementFromPoint(x, y);
      const k = t && t.closest && t.closest('.key');
      if (!k || !el.contains(k)) return null;
      const r = k.getBoundingClientRect();
      return { note: +k.dataset.note, vel: 0.35 + 0.65 * clamp((y - r.top) / r.height, 0, 1) };
    }
    el.addEventListener('pointerdown', e => {
      e.preventDefault();
      try { el.setPointerCapture(e.pointerId); } catch (_) {}
      const h = hit(e.clientX, e.clientY); if (!h) return;
      pointers.set(e.pointerId, h.note); on(h.note, h.vel);
    });
    el.addEventListener('pointermove', e => {
      if (!pointers.has(e.pointerId)) return;
      const h = hit(e.clientX, e.clientY), cur = pointers.get(e.pointerId);
      if (!h || h.note === cur) return;
      // si otro dedo ya mantiene esa nota, no la robamos
      if (cur != null) off(cur);
      pointers.set(e.pointerId, h.note); on(h.note, h.vel);
    });
    const up = e => { if (!pointers.has(e.pointerId)) return; const n = pointers.get(e.pointerId); pointers.delete(e.pointerId); if (n != null) off(n); };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => el.addEventListener(ev, up));
    el.addEventListener('contextmenu', e => e.preventDefault());
    render();
    return {
      setRange(f, t) { from = f; to = t; render(); },
      setLabels(map) { labels = map; render(); },
      setActive(n, on) { const k = keys.get(n); if (k) k.classList.toggle('on', on); },
      get range() { return [from, to]; }
    };
  }

  function LCD(el) {
    el.classList.add('lcd');
    el.innerHTML = '<div class="lcd-text"><div class="l1"></div><div class="l2"></div></div><canvas class="scope"></canvas>';
    const l1 = el.querySelector('.l1'), l2 = el.querySelector('.l2'), cv = el.querySelector('canvas'), cx = cv.getContext('2d');
    let base = ['', ''], timer = null;
    const W = 20, fit = s => (s + ' '.repeat(W)).slice(0, W);
    function show(a, b) { l1.textContent = fit(a); l2.textContent = fit(b); }
    let data = null;
    function loop() {
      const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
      if (cv.width !== Math.round(r.width * dpr)) { cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); }
      cx.clearRect(0, 0, cv.width, cv.height);
      if (E.analyser) {
        if (!data) data = new Float32Array(E.analyser.fftSize);
        E.analyser.getFloatTimeDomainData(data);
        let s = 0; while (s < data.length / 2 && !(data[s] <= 0 && data[s + 1] > 0)) s++; // disparo
        cx.strokeStyle = 'rgba(28,40,12,.85)'; cx.lineWidth = 1.5 * dpr; cx.beginPath();
        const N = 512, h = cv.height;
        for (let i = 0; i < N; i++) {
          const x = i / (N - 1) * cv.width, y = h / 2 - clamp(data[s + i] || 0, -1, 1) * h * 0.45;
          i ? cx.lineTo(x, y) : cx.moveTo(x, y);
        }
        cx.stroke();
      }
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
    return {
      set(a, b) { base = [a, b]; if (!timer) show(a, b); },
      flash(a, b, ms = 1200) { show(a, b); clearTimeout(timer); timer = setTimeout(() => { timer = null; show(base[0], base[1]); }, ms); }
    };
  }

  /* Rueda / tira de control (pitch con retorno a centro, mod sin retorno) */
  function Strip(el, { spring, value = 0, onInput, vertical = true }) {
    el.classList.add('strip'); if (spring) el.classList.add('spring');
    el.innerHTML = '<div class="strip-thumb"></div>';
    const th = el.firstChild;
    let v = value, id = null;
    function draw() { // spring: -1..1 ; sin spring: 0..1
      const pos = spring ? (1 - (v + 1) / 2) : (1 - v);
      th.style.top = (pos * 100) + '%';
    }
    function fromEvent(e) {
      const r = el.getBoundingClientRect(), y = clamp((e.clientY - r.top) / r.height, 0, 1);
      return spring ? (1 - y) * 2 - 1 : 1 - y;
    }
    el.addEventListener('pointerdown', e => { e.preventDefault(); id = e.pointerId; el.setPointerCapture(id); v = fromEvent(e); draw(); onInput(v); });
    el.addEventListener('pointermove', e => { if (e.pointerId !== id) return; v = fromEvent(e); draw(); onInput(v); });
    const end = e => { if (e.pointerId !== id) return; id = null; if (spring) { v = 0; draw(); onInput(0); } };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    draw();
    return { set(nv) { if (id == null) { v = nv; draw(); } } };
  }

  E.ui = { Knob, Keyboard, LCD, Strip, isBlack };
  E.PARAM_LABELS = { volume: 'VOLUME', bright: 'BRILLO', attack: 'ATAQUE', release: 'RELEASE', chorus: 'CHORUS', delay: 'DELAY', reverb: 'REVERB' };
  window.FM20 = E;
})();
