/* ==========================================================
   TECH·2.0 — groovebox para navegador
   11 pistas (7 batería, 2 synth, 1 FM, 1 sampler), secuenciador
   por pasos, diseño de sonido, efectos y proyectos.
   Web Audio puro, sin dependencias, funciona offline.
   ========================================================== */
(function () {
  'use strict';
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const mtof = n => 440 * Math.pow(2, (n - 69) / 12);
  const NN = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

  /* ---------------- Definiciones ---------------- */
  const TRACKS = [['KICK', 'drum'], ['SNARE', 'drum'], ['CLAP', 'drum'], ['HAT 1', 'drum'], ['HAT 2', 'drum'], ['PERC 1', 'drum'], ['PERC 2', 'drum'],
    ['SYNTH 1', 'synth'], ['SYNTH 2', 'synth'], ['DX', 'dx'], ['SAMPLER', 'sampler']].map(([name, type]) => ({ name, type }));
  const TRIM = [1, 0.8, 0.7, 0.45, 0.42, 0.6, 0.55, 0.5, 0.55, 0.5, 0.6];
  const SCALES = [['MAJOR', [0, 2, 4, 5, 7, 9, 11]], ['MINOR', [0, 2, 3, 5, 7, 8, 10]], ['DORIAN', [0, 2, 3, 5, 7, 9, 10]],
    ['MIXOLYDIAN', [0, 2, 4, 5, 7, 9, 10]], ['HARM MINOR', [0, 2, 3, 5, 7, 8, 11]], ['PENTA MAJOR', [0, 2, 4, 7, 9]],
    ['PENTA MINOR', [0, 3, 5, 7, 10]], ['BLUES', [0, 3, 5, 6, 7, 10]]];
  const INDEX = ['SOUND', 'PITCH', 'MONO/POLY', 'CHORD', 'PAN', 'VOLUME', 'ATTACK', 'DECAY', 'MICROTIMING', 'FILTER', 'RESONANCE',
    'REVERB', 'DELAY', 'COMP', 'DISTORTION', 'MODULATION', 'DUCKER', 'OTHER', 'MIXER', 'SONG'];
  const FX_TYPES = ['REVERB', 'DELAY', 'COMP', 'DISTORTION', 'MODULATION', 'DUCKER', 'OTHER'];
  const FX_NAMES = ['REVERB', 'DELAY', 'COMPRESOR', 'DISTORSIÓN', 'FLANGER', 'DUCKER', 'LO-FI'];
  const MODES = ['MONO', 'POLY', 'CHORD'];

  // --- Batería (sintetizada) ---
  const D = (name, o) => Object.assign({ name }, o);
  const DRUMS = [
    [D('808 KICK', { tone: { w: 'sine', f: 48, x: 3.2, pd: .07, dec: .9 }, click: .15 }),
     D('909 KICK', { tone: { w: 'sine', f: 55, x: 4.5, pd: .035, dec: .42 }, click: .5, dist: .25 }),
     D('TECHNO KICK', { tone: { w: 'sine', f: 50, x: 5, pd: .03, dec: .55 }, click: .35, dist: .55 }),
     D('DEEP KICK', { tone: { w: 'sine', f: 41, x: 2.6, pd: .12, dec: 1.4 }, click: .08 }),
     D('PUNCH KICK', { tone: { w: 'sine', f: 62, x: 3.5, pd: .025, dec: .25 }, click: .7, dist: .3 }),
     D('LOFI KICK', { tone: { w: 'triangle', f: 58, x: 2.5, pd: .05, dec: .3 }, click: .3, dist: .7, lp: 2500 })],
    [D('909 SNARE', { tone: { w: 'triangle', f: 185, x: 1.6, pd: .02, dec: .12, lvl: .7 }, noise: { lvl: .8, t: 'hp', f: 1800, q: .7, dec: .2 } }),
     D('808 SNARE', { tone: { w: 'sine', f: 170, x: 1.3, pd: .02, dec: .15, lvl: .8 }, noise: { lvl: .5, t: 'hp', f: 3000, q: .7, dec: .15 } }),
     D('TIGHT SNARE', { tone: { w: 'triangle', f: 240, x: 1.5, pd: .01, dec: .06, lvl: .6 }, noise: { lvl: .9, t: 'bp', f: 5000, q: .8, dec: .08 } }),
     D('FAT SNARE', { tone: { w: 'triangle', f: 150, x: 1.8, pd: .03, dec: .2, lvl: .8 }, noise: { lvl: .9, t: 'bp', f: 2200, q: .5, dec: .32 }, dist: .3 }),
     D('BRUSH', { noise: { lvl: .6, t: 'bp', f: 4000, q: .6, dec: .35, att: .02 } }),
     D('LOFI SNARE', { tone: { w: 'triangle', f: 200, x: 1.4, pd: .02, dec: .1, lvl: .6 }, noise: { lvl: .8, t: 'bp', f: 2500, q: .7, dec: .18 }, dist: .6, lp: 3500 })],
    [D('909 CLAP', { noise: { lvl: 1, t: 'bp', f: 1200, q: 1.2, dec: .22 }, bursts: 3 }),
     D('808 CLAP', { noise: { lvl: 1, t: 'bp', f: 1000, q: 1.6, dec: .35 }, bursts: 4 }),
     D('SNAP', { noise: { lvl: 1, t: 'bp', f: 2500, q: 2, dec: .08 }, bursts: 2 }),
     D('BIG CLAP', { noise: { lvl: 1, t: 'bp', f: 900, q: .8, dec: .6 }, bursts: 4, dist: .2 }),
     D('FINGER SNAP', { tone: { w: 'sine', f: 1800, x: 1, pd: .01, dec: .02, lvl: .4 }, noise: { lvl: .8, t: 'bp', f: 3200, q: 3, dec: .06 } }),
     D('LOFI CLAP', { noise: { lvl: 1, t: 'bp', f: 1400, q: 1, dec: .25 }, bursts: 3, dist: .6, lp: 3000 })],
    [D('808 CL HAT', { metal: { lvl: .6, f: 40, hp: 7000, dec: .05 } }),
     D('909 CL HAT', { noise: { lvl: .6, t: 'hp', f: 8000, q: .7, dec: .05 }, metal: { lvl: .25, f: 45, hp: 8000, dec: .04 } }),
     D('TIGHT HAT', { noise: { lvl: .6, t: 'hp', f: 10000, q: .7, dec: .025 } }),
     D('DARK HAT', { metal: { lvl: .6, f: 35, hp: 4000, dec: .07 }, lp: 8000 }),
     D('SHAKER', { noise: { lvl: .5, t: 'bp', f: 6500, q: 1.5, dec: .07, att: .025 } }),
     D('TICK', { tone: { w: 'square', f: 3200, x: 1, pd: .001, dec: .012, lvl: .25 }, noise: { lvl: .3, t: 'hp', f: 9000, q: .7, dec: .015 } })],
    [D('808 OP HAT', { metal: { lvl: .6, f: 40, hp: 7000, dec: .35 } }),
     D('909 OP HAT', { noise: { lvl: .55, t: 'hp', f: 7500, q: .7, dec: .4 }, metal: { lvl: .25, f: 45, hp: 8000, dec: .35 } }),
     D('RIDE', { metal: { lvl: .45, f: 60, hp: 5000, dec: 1.2 }, noise: { lvl: .15, t: 'hp', f: 9000, q: .7, dec: .8 } }),
     D('CRASH', { noise: { lvl: .6, t: 'hp', f: 5000, q: .5, dec: 1.6 }, metal: { lvl: .3, f: 52, hp: 6000, dec: 1.2 } }),
     D('SIZZLE', { noise: { lvl: .5, t: 'bp', f: 9000, q: 1, dec: .6, att: .05 } }),
     D('PEDAL HAT', { metal: { lvl: .55, f: 42, hp: 6000, dec: .12 } })],
    [D('LOW TOM', { tone: { w: 'sine', f: 95, x: 1.6, pd: .06, dec: .45 }, noise: { lvl: .08, t: 'lp', f: 2000, q: .7, dec: .05 } }),
     D('MID TOM', { tone: { w: 'sine', f: 135, x: 1.6, pd: .05, dec: .38 }, noise: { lvl: .08, t: 'lp', f: 2500, q: .7, dec: .05 } }),
     D('HIGH TOM', { tone: { w: 'sine', f: 190, x: 1.5, pd: .04, dec: .3 }, noise: { lvl: .08, t: 'lp', f: 3000, q: .7, dec: .04 } }),
     D('CONGA', { tone: { w: 'sine', f: 300, x: 1.25, pd: .015, dec: .22 } }),
     D('BONGO', { tone: { w: 'sine', f: 420, x: 1.2, pd: .01, dec: .13 } }),
     D('TIMBALE', { tone: { w: 'triangle', f: 520, x: 1.1, pd: .01, dec: .35 }, noise: { lvl: .15, t: 'bp', f: 4000, q: 2, dec: .05 } })],
    [D('RIMSHOT', { tone: { w: 'square', f: 480, x: 1, pd: .01, dec: .03, lvl: .5 }, noise: { lvl: .35, t: 'bp', f: 3000, q: 2, dec: .025 } }),
     D('COWBELL', { tone: { w: 'square', f: 540, x: 1, pd: .01, dec: .3, lvl: .35 }, tone2: { w: 'square', f: 800, dec: .3, lvl: .3 }, filt: { t: 'bandpass', f: 900, q: 1.5 } }),
     D('CLAVE', { tone: { w: 'sine', f: 2500, x: 1, pd: .001, dec: .05, lvl: .7 } }),
     D('TAMBOURINE', { noise: { lvl: .6, t: 'hp', f: 7000, q: .7, dec: .18 }, metal: { lvl: .25, f: 80, hp: 6000, dec: .15 }, bursts: 2 }),
     D('SHAKER', { noise: { lvl: .5, t: 'bp', f: 5500, q: 1.2, dec: .1, att: .04 } }),
     D('ZAP', { tone: { w: 'sine', f: 180, x: 8, pd: .08, dec: .12, lvl: .7 } })]
  ];

  // --- Synth (SYNTH 1 / SYNTH 2): osc = [forma, desafinación cents, octava, nivel] ---
  const Sy = (name, o) => Object.assign({ name }, o);
  const SYNTHS = [
    Sy('PLUCK', { osc: [['sawtooth', 0, 0, .5], ['square', 7, 0, .3]], f: { f: 600, q: 4, env: 3.5, dec: .25 }, amp: [.002, .35, 0, .2] }),
    Sy('SUB BASS', { osc: [['sine', 0, -1, .9], ['triangle', 0, -1, .25]], f: { f: 900, q: .5, env: 0, dec: .2 }, amp: [.005, .3, .9, .1], mono: true }),
    Sy('ACID BASS', { osc: [['sawtooth', 0, -1, .7]], f: { f: 300, q: 14, env: 4, dec: .18 }, amp: [.002, .2, .7, .06], mono: true }),
    Sy('SAW LEAD', { osc: [['sawtooth', -8, 0, .4], ['sawtooth', 8, 0, .4]], f: { f: 2200, q: 2, env: 1.5, dec: .3 }, amp: [.005, .2, .8, .15], vib: 8 }),
    Sy('SQUARE LEAD', { osc: [['square', 0, 0, .45], ['square', 6, 1, .15]], f: { f: 3000, q: 1, env: .5, dec: .2 }, amp: [.005, .2, .85, .12], vib: 12 }),
    Sy('SUPERSAW', { osc: [['sawtooth', -14, 0, .25], ['sawtooth', -5, 0, .25], ['sawtooth', 5, 0, .25], ['sawtooth', 14, 0, .25]], f: { f: 3500, q: 1, env: .8, dec: .5 }, amp: [.01, .4, .8, .35] }),
    Sy('WARM PAD', { osc: [['sawtooth', -10, 0, .3], ['sawtooth', 10, 0, .3], ['triangle', 0, 1, .15]], f: { f: 900, q: 1.2, env: 1.5, dec: 1.5 }, amp: [.6, 1.5, .8, 1.2] }),
    Sy('STRINGS', { osc: [['sawtooth', -7, 0, .3], ['sawtooth', 7, 0, .3]], f: { f: 2400, q: .7, env: .4, dec: .6 }, amp: [.25, 1, .85, .7], vib: 5 }),
    Sy('ORGAN', { osc: [['sine', 0, 0, .4], ['sine', 0, 1, .3], ['sine', 2, 2, .15], ['square', 0, -1, .06]], f: { f: 5000, q: .5, env: 0, dec: .2 }, amp: [.005, .1, 1, .06] }),
    Sy('BRASS', { osc: [['sawtooth', -5, 0, .4], ['sawtooth', 5, 0, .4]], f: { f: 500, q: 2, env: 2.8, dec: .45 }, amp: [.04, .5, .75, .2] }),
    Sy('CHORD STAB', { osc: [['sawtooth', -6, 0, .35], ['square', 6, 0, .25]], f: { f: 900, q: 3, env: 3, dec: .15 }, amp: [.002, .25, 0, .15] }),
    Sy('SQUARE BASS', { osc: [['square', 0, -1, .5], ['sine', 0, -1, .4]], f: { f: 700, q: 3, env: 2, dec: .15 }, amp: [.002, .25, .6, .08], mono: true })
  ];

  // --- DX (FM 4 operadores): op = [ratio, nivel, [a,d,s,r], detune] ---
  const ALGOS = [[-1, 0, 1, 2], [-1, 0, -1, 2], [-1, 0, 0, 0], [-1, 0, 1, -1], [-1, 0, 0, -1], [-1, -1, 0, 1], [-1, 0, -1, -1], [-1, -1, -1, -1]];
  const X = (name, algo, ops) => ({ name, algo, ops });
  const DXS = [
    X('DX E.PIANO', 1, [[1, .6, [.002, 3.5, 0, .4]], [1, 1.5, [.002, 1.3, .1, .4]], [1, .35, [.002, 1.6, 0, .3], 7], [14, 1, [.001, .22, 0, .1], 7]]),
    X('DX BASS', 1, [[1, .8, [.002, 1, .4, .1]], [1, 3, [.002, .3, .15, .1]], [.5, .5, [.002, 1.4, .5, .1]], [1, .8, [.002, .2, .1, .1]]]),
    X('TUB BELLS', 1, [[1, .5, [.001, 5, 0, 2]], [3.5, 3.5, [.001, 4, 0, 2]], [1, .3, [.001, 5, 0, 2], 5], [3.5, 2, [.001, 3, 0, 2], 5]]),
    X('FM BRASS', 1, [[1, .55, [.06, .8, .85, .25]], [1, 2.4, [.1, .6, .6, .25]], [1, .3, [.06, .8, .85, .25], -8], [1, 1.8, [.12, .6, .5, .25], -8]]),
    X('MARIMBA', 6, [[1, .7, [.001, 1, 0, .3]], [4, 2.2, [.001, .08, 0, .05]], [4, .08, [.001, .15, 0, .08]], [10, .03, [.001, .05, 0, .05]]]),
    X('GLASS', 1, [[1, .4, [.3, 2.5, .6, 1.5]], [7, .8, [.5, 2.5, .4, 1.5]], [1, .3, [.3, 2.5, .6, 1.5], 9], [2, .6, [.6, 2.5, .5, 1.5], 9]]),
    X('CLAV', 2, [[1, .6, [.001, .9, .15, .05]], [1, 3, [.001, .4, .3, .05]], [3, .6, [.001, .2, 0, .05]], [1, .3, [.001, .2, 0, .05]]]),
    X('FM PLUCK', 0, [[1, .7, [.001, .6, 0, .2]], [2, 1.5, [.001, .3, 0, .2]], [1, .8, [.001, .2, 0, .2]], [3, .5, [.001, .15, 0, .2]]]),
    X('FM ORGAN', 7, [[.5, .3, [.005, .1, 1, .06]], [1, .35, [.005, .1, 1, .06]], [2, .25, [.005, .1, 1, .06]], [3, .12, [.005, .1, 1, .06]]]),
    X('METAL', 2, [[1, .6, [.001, 2, 0, 1]], [1.41, 3, [.001, 1.5, 0, 1]], [2.76, 2, [.001, 1, 0, 1]], [3.9, 1.5, [.001, .8, 0, 1]]])
  ];

  // --- Sampler: biblioteca generada al arrancar (y grabaciones de micro) ---
  const SAMPLE_DEFS = [['VOX AH', 1.1, c => formant(c, [800, 1150, 2900], [1, .5, .25])], ['VOX OH', 1.1, c => formant(c, [450, 800, 2830], [1, .35, .12])],
    ['CHORD STAB', .8, c => stab(c)], ['ORCH HIT', .9, c => orch(c)], ['LASER', .5, c => laser(c)], ['RISER', 2.2, (c, d) => riser(c, d)], ['FM BELL', 1.6, c => bell(c)]];

  const PDEF = {
    sound: { label: 'SOUND', name: 'SONIDO', disc: true }, pitch: { label: 'PITCH', name: 'PITCH' }, mode: { label: 'MONO/POLY', name: 'MODO', disc: true },
    pan: { label: 'PAN', name: 'PAN' }, vol: { label: 'VOLUME', name: 'VOLUMEN' }, atk: { label: 'ATTACK', name: 'ATAQUE' }, dec: { label: 'DECAY', name: 'DECAY' },
    filt: { label: 'FILTER', name: 'FILTRO LP·HP' }, res: { label: 'RESONANCE', name: 'RESONANCIA' }, rev: { label: 'REVERB', name: 'REVERB' }, dly: { label: 'DELAY', name: 'DELAY' },
    eqh: { label: 'OTHER', name: 'EQ AGUDOS' }, eql: { label: 'OTHER', name: 'EQ GRAVES' }, algo: { label: 'OTHER', name: 'ALGORITMO FM', disc: true },
    mamt: { label: 'OTHER', name: 'MOD AMOUNT' }, mfrq: { label: 'OTHER', name: 'MOD FREQ' }, fb: { label: 'OTHER', name: 'FEEDBACK' }
  };
  function pagesFor(type) {
    const p = [type === 'synth' || type === 'dx' ? ['sound', 'mode', 'pan', 'vol'] : ['sound', 'pitch', 'pan', 'vol'], ['atk', 'dec', 'filt', 'res'], ['rev', 'dly', 'eqh', 'eql']];
    if (type === 'dx') p.push(['algo', 'mamt', 'mfrq', 'fb']);
    return p;
  }

  /* ---------------- Estado / proyectos ---------------- */
  const DEFAULT_SOUND = [1, 0, 0, 1, 1, 1, 0, 0, 1, 0, 0];
  function newTrack(i) {
    const type = TRACKS[i].type;
    return {
      sound: DEFAULT_SOUND[i], pat: 0, patterns: Array.from({ length: 6 }, () => ({ len: 16, steps: [] })),
      p: { pitch: .5, mode: type === 'synth' && SYNTHS[DEFAULT_SOUND[i]].mono ? 0 : 1, pan: .5, vol: .8, atk: type === 'drum' ? 0 : .5, dec: .5, filt: .5, res: 0,
        rev: type === 'drum' ? .05 : .15, dly: 0, eqh: .5, eql: .5, algo: type === 'dx' ? DXS[DEFAULT_SOUND[i]].algo : 0, mamt: .5, mfrq: .5, fb: 0 },
      fx: { type: 3, level: 0 }, mute: false, solo: false, slots: [0, 1, 2, 3, 4, 5, 6]
    };
  }
  function newProject(name) {
    return { name, bpm: 120, swing: 0, key: 0, scale: 1, octave: 0, tracks: TRACKS.map((_, i) => newTrack(i)), master: { type: 0, level: 0 }, hp: 0 };
  }
  const clean = s => s.replace(/\s/g, '');
  function dp(str, extra) { // patrón de batería: x=normal X=acento o=suave
    const s = clean(str), steps = [];
    [...s].forEach((c, i) => { if (c !== '.') steps[i] = { n: [0], v: c === 'X' ? 1 : c === 'o' ? .5 : .8, l: 1 }; });
    return Object.assign({ len: s.length, steps }, extra);
  }
  function np(len, list) { const steps = []; list.forEach(([s, n, l = 1, v = .8]) => { steps[s] = { n: Array.isArray(n) ? n : [n], v, l }; }); return { len, steps }; }
  function setPats(t, pats) { pats.forEach((p, k) => { if (p) t.patterns[k] = p; }); }

  function demoProjects() {
    const P = [];
    // 1 · HOUSE (La menor) — notas guardadas relativas a la tonalidad
    let p = newProject('HOUSE'); p.bpm = 124; p.key = 9; p.scale = 1;
    let T = p.tracks;
    setPats(T[0], [dp('x...x...x...x...'), dp('x...x...x...x.x.'), dp('x...x...x..xx.xx')]);
    setPats(T[2], [dp('....x.......x...'), dp('....x.......x..o'), dp('....x...o...x.xx')]);
    T[3].sound = 2; setPats(T[3], [dp('o.o.o.o.o.o.o.o.'), dp('ooxoooxoooxoooxo')]);
    setPats(T[4], [dp('..x...x...x...x.'), dp('..x...x...x...xx')]);
    T[6].sound = 0; setPats(T[6], [dp('...x......x..x..'), dp('.x.x..x...x..x.x')]);
    T[5].sound = 3; setPats(T[5], [null, dp('..........x..x.x')]);
    T[7].sound = 10; T[7].p.mode = 1; T[7].p.dly = .25;
    setPats(T[7], [np(32, [[2, [60, 63, 67, 70], 1], [6, [60, 63, 67, 70], 1], [10, [60, 63, 67, 70], 1], [18, [56, 60, 63, 67], 1], [22, [56, 60, 63, 67], 1], [26, [58, 62, 65, 70], 1]])]);
    T[8].sound = 1; T[8].p.mode = 0;
    setPats(T[8], [np(32, [[0, 36, 2], [3, 36], [6, 48], [8, 36, 2], [11, 43], [14, 46], [16, 32, 2], [19, 32], [22, 44], [24, 34, 2], [27, 41], [30, 46]])]);
    T[9].sound = 0; T[9].p.vol = .6; T[9].p.rev = .3;
    setPats(T[9], [null, np(32, [[0, [60, 63, 67], 6], [16, [56, 60, 63], 6]])]);
    T[10].p.rev = .35; setPats(T[10], [np(32, [[28, 0, 4, .7]]), np(32, [[0, 0, 4], [16, 1, 4]])]);
    P.push(p);

    // 2 · HIP HOP (Re menor, swing)
    p = newProject('HIP HOP'); p.bpm = 88; p.swing = .45; p.key = 2; p.scale = 2;
    T = p.tracks;
    T[0].sound = 0; setPats(T[0], [dp('x.......xx.x....'), dp('x.......xx.x..x.')]);
    T[1].sound = 5; setPats(T[1], [dp('....x.......x...'), dp('....x.......x.o.')]);
    T[3].sound = 0; setPats(T[3], [dp('x.x.x.x.x.x.x.xo'), dp('x.xox.x.x.xox.xo')]);
    T[4].sound = 5; setPats(T[4], [dp('..............x.')]);
    T[6].sound = 4; setPats(T[6], [dp('..o...o...o...o.')]);
    T[9].sound = 0; T[9].p.rev = .25;
    setPats(T[9], [np(32, [[0, [57, 60, 64, 67], 7], [8, [55, 58, 62, 65], 7], [16, [53, 57, 60, 64], 7], [24, [55, 59, 62, 65], 7]])]);
    T[8].sound = 1; T[8].p.mode = 0;
    setPats(T[8], [np(32, [[0, 33, 3], [6, 33], [8, 31, 3], [14, 31], [16, 29, 3], [22, 29], [24, 31, 4]])]);
    T[7].sound = 7; T[7].p.vol = .5; setPats(T[7], [null, np(32, [[0, 69, 8], [16, 72, 8]])]);
    T[10].p.vol = .6; setPats(T[10], [np(32, [[14, 1, 2, .6]])]);
    P.push(p);

    // 3 · TECHNO (Fa menor)
    p = newProject('TECHNO'); p.bpm = 130; p.key = 5; p.scale = 1; p.master = { type: 5, level: .5 };
    T = p.tracks;
    T[0].sound = 2; setPats(T[0], [dp('x...x...x...x...'), dp('x...x...x...x..x')]);
    T[2].sound = 3; setPats(T[2], [dp('....x.......x...')]);
    T[3].sound = 2; setPats(T[3], [dp('oxoxoxoxoxoxoxox')]);
    T[4].sound = 1; setPats(T[4], [dp('..x...x...x...x.')]);
    T[6].sound = 0; setPats(T[6], [dp('..x..x....x..x.x')]);
    T[7].sound = 2; T[7].p.mode = 0; T[7].p.res = .2; T[7].p.dly = .2;
    setPats(T[7], [np(16, [[0, 36], [2, 36], [3, 48], [5, 36], [7, 39], [8, 36], [10, 51], [11, 36], [13, 43], [14, 36], [15, 46]])]);
    T[9].sound = 9; T[9].p.vol = .5; T[9].p.dly = .35; setPats(T[9], [np(32, [[6, 72, 1, .6], [22, 75, 1, .6]])]);
    T[10].sound = 0; T[10].slots[0] = 5; setPats(T[10], [np(64, [[48, 0, 16, .7]])]);
    P.push(p);
    for (let k = 4; k <= 8; k++) P.push(newProject('PROJECT ' + k));
    return P;
  }

  const STORE = 'tech20-projects-v1';
  const App = { projects: null, cur: 0, sel: 0, page: 0, sdPage: 0, fxMaster: true, volume: 7, recArmed: false,
    sliderPage: 0, lp: 1, lastNotes: Array.from({ length: 11 }, () => [60]), lastSlot: 0, fxIdx: 0 };
  const pj = () => App.projects[App.cur];
  const trk = i => pj().tracks[i];
  const curPat = i => trk(i).patterns[trk(i).pat];

  function loadStore() {
    try {
      const s = JSON.parse(localStorage.getItem(STORE) || 'null');
      if (s && s.projects && s.projects.length === 8) { App.projects = s.projects; App.cur = s.cur || 0; return; }
    } catch (e) {}
    App.projects = demoProjects(); App.cur = 0;
  }
  let saveT;
  function save() {
    clearTimeout(saveT);
    saveT = setTimeout(() => { try { localStorage.setItem(STORE, JSON.stringify({ projects: App.projects, cur: App.cur })); } catch (e) {} }, 600);
  }
  // Undo/Redo de un nivel (como en el aparato: el mismo botón alterna)
  let undoSnap = null, lastUndoPush = 0;
  function pushUndo(force) {
    const now = performance.now();
    if (!force && now - lastUndoPush < 700) return;
    lastUndoPush = now; undoSnap = JSON.stringify(pj());
  }

  /* ---------------- Audio ---------------- */
  const A = { ctx: null, tr: [], voices: Array.from({ length: 11 }, () => new Set()), lib: [], duckers: new Set(), delayUnits: new Set(), hatOpen: null };
  const stepDur = () => 60 / pj().bpm / 4;

  function G(v) { const g = A.ctx.createGain(); g.gain.value = v; return g; }
  function BQ(type, f, q) { const b = A.ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q != null) b.Q.value = q; return b; }
  const curves = {};
  function distCurve(amt) {
    const k = Math.round(amt * 20) / 20;
    if (curves[k]) return curves[k];
    const n = 2048, c = new Float32Array(n), d = 1 + k * 30;
    for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(x * d) / Math.tanh(d); }
    return (curves[k] = c);
  }
  function crushCurve(amt) {
    const steps = Math.max(3, Math.round(64 * Math.pow(1 - amt, 2.2))), n = 4096, c = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.round(x * steps) / steps; }
    return c;
  }
  function impulse(sec, decay) {
    const ctx = A.ctx, len = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay); }
    return b;
  }

  function init() {
    if (A.ctx) { if (A.ctx.state !== 'running') A.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    const ctx = A.ctx = new AC({ latencyHint: 'interactive' });
    const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), nd = nb.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    A.noise = nb;
    A.irShort = impulse(1.6, 3); A.irLong = impulse(2.6, 2.6);

    // Bus maestro: master → [FX master] → HP → LP → volumen → limitador → salida
    A.master = G(1);
    A.mhp = BQ('highpass', 10, .9); A.mlp = BQ('lowpass', 20000, .7);
    A.vol = G(1); A.lim = ctx.createDynamicsCompressor();
    A.lim.threshold.value = -6; A.lim.knee.value = 4; A.lim.ratio.value = 12; A.lim.attack.value = .002; A.lim.release.value = .15;
    A.analyser = ctx.createAnalyser(); A.analyser.fftSize = 512;
    A.mhp.connect(A.mlp); A.mlp.connect(A.vol); A.vol.connect(A.lim); A.lim.connect(A.analyser); A.analyser.connect(ctx.destination);
    A.mfx = null; A.master.connect(A.mhp);
    // Envíos globales de reverb y delay
    A.rev = ctx.createConvolver(); A.rev.buffer = A.irLong; A.revIn = G(1); A.revIn.connect(A.rev); A.rev.connect(A.master);
    A.dly = ctx.createDelay(2); A.dlyIn = G(1); A.dlyFb = G(.38); A.dlyLp = BQ('lowpass', 3000);
    A.dlyIn.connect(A.dly); A.dly.connect(A.dlyLp); A.dlyLp.connect(A.dlyFb); A.dlyFb.connect(A.dly); A.dlyLp.connect(A.master);
    // Pistas
    A.tr = TRACKS.map((_, i) => {
      const t = { in: G(1), lp: BQ('lowpass', 20000, .7), hp: BQ('highpass', 10, .7), eqh: BQ('highshelf', 6000), eql: BQ('lowshelf', 200),
        pan: ctx.createStereoPanner ? ctx.createStereoPanner() : G(1), vol: G(1), rs: G(0), ds: G(0), fx: null };
      t.in.connect(t.lp); t.lp.connect(t.hp); t.hp.connect(t.eqh); t.eqh.connect(t.eql); t.eql.connect(t.pan);
      t.pan.connect(t.vol); t.vol.connect(A.master); t.vol.connect(t.rs); t.vol.connect(t.ds); t.rs.connect(A.revIn); t.ds.connect(A.dlyIn);
      return t;
    });
    applyAll();
    // muestras del sampler
    SAMPLE_DEFS.forEach(([name, dur, build], k) => {
      A.lib[k] = { name, buf: null };
      renderSample(dur, build).then(b => { A.lib[k].buf = b; }).catch(() => {});
    });
    loadInbox();
    // desbloqueo iOS
    const b = ctx.createBufferSource(); b.buffer = ctx.createBuffer(1, 1, 22050); b.connect(ctx.destination); b.start(0);
    if (ctx.state !== 'running') ctx.resume();
  }

  function renderSample(dur, build) {
    const sr = 44100, c = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, Math.ceil(sr * dur), sr);
    build(c, dur);
    return c.startRendering().then(buf => {
      const d = buf.getChannelData(0); let pk = 0;
      for (let i = 0; i < d.length; i++) pk = Math.max(pk, Math.abs(d[i]));
      if (pk > 0) for (let i = 0; i < d.length; i++) d[i] *= .9 / pk;
      return buf;
    });
  }
  function envGain(c, g, a, hold, rel) { g.gain.setValueAtTime(0, 0); g.gain.linearRampToValueAtTime(1, a); g.gain.setValueAtTime(1, a + hold); g.gain.linearRampToValueAtTime(0, a + hold + rel); }
  function formant(c, fs, amps) {
    const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 261.63;
    const l = c.createOscillator(); l.frequency.value = 5.2; const lg = c.createGain(); lg.gain.value = 3; l.connect(lg); lg.connect(o.frequency);
    const g = c.createGain(); envGain(c, g, .06, .75, .25);
    fs.forEach((f, k) => { const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = f / 90; const a = c.createGain(); a.gain.value = amps[k] * 4; o.connect(b); b.connect(a); a.connect(g); });
    g.connect(c.destination); o.start(); l.start();
  }
  function stab(c) {
    const g = c.createGain(); g.gain.setValueAtTime(1, 0); g.gain.setTargetAtTime(0, .02, .18);
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 3; f.frequency.setValueAtTime(4000, 0); f.frequency.setTargetAtTime(600, 0, .1);
    [0, 3, 7, 10].forEach(s => [-6, 6].forEach(dt => { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 261.63 * Math.pow(2, s / 12); o.detune.value = dt; o.connect(f); o.start(); }));
    f.connect(g); g.connect(c.destination);
  }
  function orch(c) {
    const g = c.createGain(); g.gain.setValueAtTime(1, 0); g.gain.setTargetAtTime(0, .05, .2);
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(6000, 0); f.frequency.setTargetAtTime(1500, 0, .15);
    [[1, .5], [.5, .5], [1.5, .35], [2, .3]].forEach(([m, lv]) => [-9, 0, 9].forEach(dt => { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 261.63 * m; o.detune.value = dt; const a = c.createGain(); a.gain.value = lv / 3; o.connect(a); a.connect(f); o.start(); }));
    const n = c.createBufferSource(), nb = c.createBuffer(1, c.sampleRate * .2, c.sampleRate), d = nb.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 4);
    n.buffer = nb; const na = c.createGain(); na.gain.value = .4; n.connect(na); na.connect(f); n.start();
    f.connect(g); g.connect(c.destination);
  }
  function laser(c) {
    const o = c.createOscillator(); o.type = 'square'; o.frequency.setValueAtTime(2400, 0); o.frequency.exponentialRampToValueAtTime(90, .35);
    const g = c.createGain(); g.gain.setValueAtTime(.6, 0); g.gain.linearRampToValueAtTime(0, .48);
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 3500;
    o.connect(f); f.connect(g); g.connect(c.destination); o.start();
  }
  function riser(c, dur) {
    const n = c.createBufferSource(), nb = c.createBuffer(1, c.sampleRate * dur, c.sampleRate), d = nb.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    n.buffer = nb;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 4; f.frequency.setValueAtTime(300, 0); f.frequency.exponentialRampToValueAtTime(7000, dur * .95);
    const g = c.createGain(); g.gain.setValueAtTime(0, 0); g.gain.linearRampToValueAtTime(1, dur * .95); g.gain.linearRampToValueAtTime(0, dur);
    n.connect(f); f.connect(g); g.connect(c.destination); n.start();
  }
  function bell(c) {
    const car = c.createOscillator(), mod = c.createOscillator(); car.frequency.value = 261.63; mod.frequency.value = 261.63 * 3.5;
    const mg = c.createGain(); mg.gain.setValueAtTime(261.63 * 4, 0); mg.gain.setTargetAtTime(0, 0, .5);
    const g = c.createGain(); g.gain.setValueAtTime(1, 0); g.gain.setTargetAtTime(0, 0, .45);
    mod.connect(mg); mg.connect(car.frequency); car.connect(g); g.connect(c.destination); car.start(); mod.start();
  }

  // --- parámetros de pista → nodos ---
  function audible(i) {
    const T = pj().tracks;
    return T.some(t => t.solo) ? T[i].solo : !T[i].mute;
  }
  function applyTrack(i) {
    if (!A.ctx) return;
    const t = A.tr[i], P = trk(i).p, now = A.ctx.currentTime, s = (prm, v) => prm.setTargetAtTime(v, now, .015);
    const f = P.filt;
    s(t.lp.frequency, f < .5 ? 20000 * Math.pow(2, (f - .5) * 2 * 9.5) : 20000);
    s(t.hp.frequency, f > .5 ? 10 * Math.pow(2, (f - .5) * 2 * 10) : 10);
    s(t.lp.Q, .7 + P.res * 18); s(t.hp.Q, .7 + P.res * 18);
    s(t.eqh.gain, (P.eqh - .5) * 24); s(t.eql.gain, (P.eql - .5) * 24);
    if (t.pan.pan) s(t.pan.pan, (P.pan - .5) * 2);
    s(t.vol.gain, audible(i) ? P.vol * P.vol * 1.5 * TRIM[i] : 0);
    s(t.rs.gain, P.rev * P.rev * 1.2); s(t.ds.gain, P.dly * .8);
    setTrackFx(i);
  }
  function applyAll() {
    if (!A.ctx) return;
    TRACKS.forEach((_, i) => applyTrack(i));
    applyMaster();
    setDelayTimes();
  }
  function applyMaster() {
    if (!A.ctx) return;
    const now = A.ctx.currentTime, m = pj().master;
    A.vol.gain.setTargetAtTime(Math.pow(App.volume / 10, 2) * 1.4, now, .02);
    A.mhp.frequency.setTargetAtTime(10 * Math.pow(2, pj().hp * 10), now, .02);
    A.mlp.frequency.setTargetAtTime(20000 * Math.pow(2, -(1 - App.lp) * 9), now, .02);
    // FX master
    if (m.level > 0 || A.mfx) {
      if (!A.mfx || A.mfx.type !== m.type) {
        const nu = makeFx(m.type);
        A.master.disconnect();
        if (A.mfx) A.mfx.dispose();
        A.master.connect(nu.input); nu.out.connect(A.mhp); A.mfx = nu;
      }
      A.mfx.set(m.level);
    }
  }
  function setTrackFx(i) {
    const t = A.tr[i], f = trk(i).fx;
    if (!(f.level > 0 || t.fx)) return;
    if (!t.fx || t.fx.type !== f.type) {
      const nu = makeFx(f.type);
      t.eql.disconnect();
      if (t.fx) t.fx.dispose();
      t.eql.connect(nu.input); nu.out.connect(t.pan); t.fx = nu;
    }
    t.fx.set(f.level);
  }
  function setDelayTimes() {
    if (!A.ctx) return;
    const now = A.ctx.currentTime, d = stepDur() * 3;
    A.dly.delayTime.setTargetAtTime(d, now, .05);
    A.delayUnits.forEach(u => u.d.delayTime.setTargetAtTime(d, now, .05));
  }

  // --- unidades de efecto (inserción) ---
  function makeFx(type) {
    const ctx = A.ctx, input = G(1), out = G(1), dry = G(1), wet = G(0), nodes = [input, dry, wet];
    input.connect(dry); dry.connect(out); wet.connect(out);
    const u = { type, input, out, set: () => {}, dispose() { nodes.forEach(n => n.disconnect()); out.disconnect(); A.duckers.delete(u); A.delayUnits.delete(u); if (u.lfo) u.lfo.stop(); } };
    const now = () => ctx.currentTime, s = (p, v) => p.setTargetAtTime(v, now(), .02);
    switch (type) {
      case 0: { const c = ctx.createConvolver(); c.buffer = A.irShort; input.connect(c); c.connect(wet); nodes.push(c);
        u.set = l => { s(wet.gain, l * 1.3); s(dry.gain, 1 - l * .35); }; break; }
      case 1: { const d = ctx.createDelay(2), fb = G(.3), lp = BQ('lowpass', 3500); d.delayTime.value = stepDur() * 3;
        input.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(wet); nodes.push(d, fb, lp); u.d = d; A.delayUnits.add(u);
        u.set = l => { s(wet.gain, l); s(fb.gain, .2 + l * .55); }; break; }
      case 2: { const c = ctx.createDynamicsCompressor(), mk = G(1); c.attack.value = .005; c.release.value = .12;
        input.connect(c); c.connect(mk); mk.connect(wet); nodes.push(c, mk);
        u.set = l => { s(c.threshold, -6 - l * 34); s(c.ratio, 2 + l * 14); s(mk.gain, 1 + l * 2.2); s(wet.gain, l > 0 ? 1 : 0); s(dry.gain, l > 0 ? 0 : 1); }; break; }
      case 3: { const pre = G(1), sh = ctx.createWaveShaper(), post = G(.5), tone = BQ('lowpass', 7000); sh.oversample = '2x';
        input.connect(pre); pre.connect(sh); sh.connect(tone); tone.connect(post); post.connect(wet); nodes.push(pre, sh, post, tone);
        u.set = l => { sh.curve = distCurve(.15 + l * .85); s(pre.gain, 1 + l * 3); s(wet.gain, l > 0 ? .55 : 0); s(dry.gain, 1 - Math.min(1, l * 1.6)); }; break; }
      case 4: { const d = ctx.createDelay(.05), fb = G(.6), lfo = ctx.createOscillator(), lg = G(.0025); d.delayTime.value = .004; lfo.frequency.value = .35;
        lfo.connect(lg); lg.connect(d.delayTime); input.connect(d); d.connect(fb); fb.connect(d); d.connect(wet); lfo.start(); nodes.push(d, fb, lg); u.lfo = lfo;
        u.set = l => { s(wet.gain, l * .9); s(fb.gain, .3 + l * .5); }; break; }
      case 5: { const dk = G(1); input.connect(dk); dk.connect(wet); nodes.push(dk); u.depth = 0; A.duckers.add(u);
        u.duck = t => { if (u.depth <= 0) return; dk.gain.cancelScheduledValues(t); dk.gain.setTargetAtTime(1 - u.depth * .92, t, .004); dk.gain.setTargetAtTime(1, t + .03, stepDur() * .9); };
        u.set = l => { u.depth = l; s(wet.gain, l > 0 ? 1 : 0); s(dry.gain, l > 0 ? 0 : 1); }; break; }
      case 6: { const sh = ctx.createWaveShaper(), lp = BQ('lowpass', 18000); input.connect(sh); sh.connect(lp); lp.connect(wet); nodes.push(sh, lp);
        u.set = l => { sh.curve = crushCurve(l); s(lp.frequency, 18000 * Math.pow(2, -l * 3)); s(wet.gain, l > 0 ? 1 : 0); s(dry.gain, l > 0 ? 0 : 1); }; break; }
    }
    return u;
  }

  /* ---------------- Voces ---------------- */
  function envOn(param, t, from, peak, sus, a, d) {
    a = Math.max(a, .002);
    param.cancelScheduledValues(t); param.setValueAtTime(from, t); param.linearRampToValueAtTime(peak, t + a);
    const s = from + (peak - from) * sus;
    if (sus < 1) param.setTargetAtTime(s, t + a, Math.max(d, .01) / 4);
    return { t, from, peak, s, a, tau: Math.max(d, .01) / 4 };
  }
  function envAt(e, time) {
    if (time <= e.t) return e.from;
    if (time < e.t + e.a) return e.from + (e.peak - e.from) * (time - e.t) / e.a;
    return e.s + (e.peak - e.s) * Math.exp(-(time - e.t - e.a) / e.tau);
  }
  function envOff(param, e, t, r, to = 0) {
    const v = envAt(e, t);
    param.cancelScheduledValues(t); param.setValueAtTime(v, t); param.setTargetAtTime(to, t, Math.max(r, .005) / 5);
  }
  const atkTime = (base, k) => Math.max(.001, k <= .5 ? base * k * 2 : base + Math.pow((k - .5) * 2, 2) * 3);
  const decMul = k => Math.pow(2, (k - .5) * 4);

  function noiseSrc(t) { const n = A.ctx.createBufferSource(); n.buffer = A.noise; n.loop = true; n.start(t, Math.random() * 1.5); return n; }

  function drumHit(i, t, vel, semis) {
    const ctx = A.ctx, tr = trk(i), def = DRUMS[i][tr.sound], P = tr.p;
    const ps = Math.pow(2, (P.pitch - .5) * 2 + (semis || 0) / 12), dm = Math.pow(2, (P.dec - .5) * 3), atk = P.atk * P.atk * .25;
    const bus = G(.15 + .85 * vel); let node = bus; const srcs = [];
    if (def.filt) { const f = BQ(def.filt.t, def.filt.f * ps, def.filt.q); node.connect(f); node = f; }
    if (def.dist) { const sh = ctx.createWaveShaper(); sh.curve = distCurve(def.dist); const c = G(.7); node.connect(sh); sh.connect(c); node = c; }
    if (def.lp) { const f = BQ('lowpass', def.lp, .7); node.connect(f); node = f; }
    node.connect(A.tr[i].in);
    let end = t;
    const env = (g, lvl, dec, att = 0) => {
      const a = Math.max(.001, att + atk);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(lvl, t + a); g.gain.setTargetAtTime(0, t + a, dec * dm / 4);
      end = Math.max(end, t + a + dec * dm * 1.7);
    };
    if (def.tone) {
      const o = ctx.createOscillator(); o.type = def.tone.w; const f = def.tone.f * ps;
      o.frequency.setValueAtTime(f * (def.tone.x || 1), t);
      if (def.tone.x > 1) o.frequency.exponentialRampToValueAtTime(f, t + def.tone.pd);
      const g = G(0); o.connect(g); g.connect(bus); env(g, def.tone.lvl || 1, def.tone.dec); o.start(t); srcs.push(o);
    }
    if (def.tone2) {
      const o = ctx.createOscillator(); o.type = def.tone2.w; o.frequency.value = def.tone2.f * ps;
      const g = G(0); o.connect(g); g.connect(bus); env(g, def.tone2.lvl, def.tone2.dec); o.start(t); srcs.push(o);
    }
    if (def.noise) {
      const N = def.noise, n = noiseSrc(t), ty = { hp: 'highpass', bp: 'bandpass', lp: 'lowpass' }[N.t];
      const f = BQ(ty, N.f * Math.sqrt(ps), N.q), g = G(0); n.connect(f); f.connect(g); g.connect(bus); srcs.push(n);
      if (def.bursts) {
        g.gain.setValueAtTime(0, t);
        for (let k = 0; k < def.bursts; k++) { const tk = t + k * .011; g.gain.setValueAtTime(N.lvl, tk); g.gain.setTargetAtTime(N.lvl * .2, tk + .001, .003); }
        const tl = t + (def.bursts - 1) * .011 + .004;
        g.gain.setValueAtTime(N.lvl * .9, tl); g.gain.setTargetAtTime(0, tl, N.dec * dm / 4);
        end = Math.max(end, tl + N.dec * dm * 1.7);
      } else env(g, N.lvl, N.dec, N.att || 0);
    }
    if (def.metal) {
      const M = def.metal, mix = G(.16), bp = BQ('bandpass', 10000, .8), hp = BQ('highpass', M.hp, .7), g = G(0);
      [1, 1.4471, 1.617, 1.9265, 2.5028, 2.6637].forEach(r => { const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = M.f * ps * r * 8; o.connect(mix); o.start(t); srcs.push(o); });
      mix.connect(bp); bp.connect(hp); hp.connect(g); g.connect(bus); env(g, M.lvl, M.dec);
    }
    if (def.click) {
      const n = noiseSrc(t), f = BQ('highpass', 1500), g = G(0); n.connect(f); f.connect(g); g.connect(bus); srcs.push(n);
      g.gain.setValueAtTime(def.click * .6, t); g.gain.setTargetAtTime(0, t + .001, .002);
    }
    srcs.forEach(s => s.stop(end + .05));
    srcs[0].onended = () => bus.disconnect();
    // choke: HAT 1 corta el abierto de HAT 2; el kick dispara el ducker
    if (i === 4) A.hatOpen = { bus, end };
    if (i === 3 && A.hatOpen && A.hatOpen.end > t) { A.hatOpen.bus.gain.setTargetAtTime(0, t, .012); A.hatOpen = null; }
    if (i === 0) A.duckers.forEach(u => u.duck(t));
  }

  function synthVoice(i, midi, vel, t) {
    const ctx = A.ctx, tr = trk(i), pr = SYNTHS[tr.sound], P = tr.p, f = mtof(midi);
    const a = atkTime(pr.amp[0], P.atk), dm = decMul(P.dec);
    const vca = G(0), flt = BQ('lowpass', 100, pr.f.q);
    flt.connect(vca); vca.connect(A.tr[i].in);
    const f0 = clamp(pr.f.f * Math.pow(f / 261.6, .4), 40, 18000), fp = clamp(f0 * Math.pow(2, pr.f.env * (.5 + .5 * vel)), 40, 18000);
    const fe = envOn(flt.frequency, t, f0, fp, 0, Math.max(.002, a * .5), pr.f.dec * dm);
    const peak = .25 + .75 * vel;
    const ae = envOn(vca.gain, t, 0, peak, pr.amp[2], a, pr.amp[1] * dm);
    const srcs = [];
    let lfo = null;
    if (pr.vib) { lfo = ctx.createOscillator(); lfo.frequency.value = 5.5; lfo.start(t); srcs.push(lfo); }
    pr.osc.forEach(([w, dt, oct, lv]) => {
      const o = ctx.createOscillator(); o.type = w; o.frequency.value = f * Math.pow(2, oct); o.detune.value = dt;
      if (lfo) { const lg = G(pr.vib); lfo.connect(lg); lg.connect(o.detune); }
      const g = G(lv); o.connect(g); g.connect(flt); o.start(t); srcs.push(o);
    });
    const v = { srcs, released: false, freqs: srcs, release(rt, fast) {
      if (v.released) return; v.released = true;
      const r = fast ? .015 : pr.amp[3] * dm;
      envOff(vca.gain, ae, rt, r); envOff(flt.frequency, fe, rt, r, f0);
      srcs.forEach(s => s.stop(rt + r * 1.4 + .05));
      srcs[srcs.length - 1].onended = () => { vca.disconnect(); A.voices[i].delete(v); };
    } };
    return v;
  }

  const fbWaves = {};
  function fbWave(fb) {
    const k = Math.round(fb * 10);
    if (fbWaves[k]) return fbWaves[k];
    const n = 24, re = new Float32Array(n), im = new Float32Array(n);
    for (let h = 1; h < n; h++) im[h] = h === 1 ? 1 : (k / 10) * (1 / h);
    return (fbWaves[k] = A.ctx.createPeriodicWave(re, im));
  }
  function dxVoice(i, midi, vel, t) {
    const ctx = A.ctx, tr = trk(i), pr = DXS[tr.sound], P = tr.p, base = mtof(midi);
    const algo = ALGOS[P.algo] || ALGOS[pr.algo], atkK = P.atk, dm = decMul(P.dec);
    const mAmt = Math.pow(2, (P.mamt - .5) * 4), mfr = [.25, .5, .75, 1, 1.5, 2, 3][Math.round(P.mfrq * 6)];
    const nCar = algo.filter(x => x < 0).length;
    const vca = G(1 / Math.sqrt(nCar)); vca.connect(A.tr[i].in);
    const ops = pr.ops.map(([r, , , dt], k) => {
      const isMod = algo[k] >= 0, o = ctx.createOscillator();
      const fr = base * r * (isMod ? mfr : 1);
      if (k === 3 && P.fb > 0) o.setPeriodicWave(fbWave(P.fb)); else o.type = 'sine';
      o.frequency.value = fr; o.detune.value = dt || 0;
      const g = G(0); o.connect(g);
      return { o, g, fr, isMod };
    });
    const envs = [];
    ops.forEach((op, k) => {
      const [, l, e] = pr.ops[k], to = algo[k];
      let peak;
      if (to < 0) { peak = Math.min(l, 1) * (.25 + .75 * vel) * .6; op.g.connect(vca); }
      else { const ks = clamp(Math.pow(261.6 / base, .4), .3, 2); peak = l * mAmt * (.5 + .5 * vel) * ks * op.fr; op.g.connect(ops[to].o.frequency); }
      envs.push({ op, env: envOn(op.g.gain, t, 0, peak, e[2], atkTime(e[0], atkK), e[1] * dm), r: e[3] * dm });
    });
    ops.forEach(op => op.o.start(t));
    const v = { released: false, release(rt, fast) {
      if (v.released) return; v.released = true;
      let mr = .02;
      envs.forEach(x => { const r = fast ? .015 : x.r; mr = Math.max(mr, r); envOff(x.op.g.gain, x.env, rt, r); });
      ops.forEach(op => op.o.stop(rt + mr * 1.4 + .05));
      ops[0].o.onended = () => { ops.forEach(op => op.g.disconnect()); vca.disconnect(); A.voices[i].delete(v); };
    } };
    return v;
  }

  function sampleVoice(i, slot, vel, t) {
    const tr = trk(i), entry = A.lib[tr.slots[slot]] || A.lib[slot];
    if (!entry || !entry.buf) return null;
    const P = tr.p, src = A.ctx.createBufferSource(); src.buffer = entry.buf;
    src.playbackRate.value = Math.pow(2, (P.pitch - .5) * 2);
    const g = G(0), a = atkTime(.002, P.atk), dur = entry.buf.duration / src.playbackRate.value;
    const len = P.dec >= .5 ? dur : dur * Math.pow(P.dec * 2, 1.5) + .03;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.3 + .7 * vel, t + a);
    g.gain.setValueAtTime(.3 + .7 * vel, t + Math.max(a, len - .03)); g.gain.linearRampToValueAtTime(0, t + len);
    src.connect(g); g.connect(A.tr[i].in); src.start(t); src.stop(t + len + .05);
    const v = { released: false, release(rt) { v.released = true; } };
    src.onended = () => { g.disconnect(); A.voices[i].delete(v); };
    return v;
  }

  // Disparo genérico. note: drum → semitonos; synth/dx → MIDI relativo a la tonalidad; sampler → ranura
  function trigger(i, note, vel, t, endT) {
    if (!A.ctx) return null;
    const type = TRACKS[i].type;
    App.hits[i] = t;
    if (type === 'drum') { drumHit(i, t, vel, note); return null; }
    if (type === 'sampler') { const v = sampleVoice(i, note, vel, t); if (v) A.voices[i].add(v); return v; }
    const midi = note + pj().key;
    if (trk(i).p.mode === 0) A.voices[i].forEach(v => v.release(t, true));
    if (A.voices[i].size > 12) { const old = A.voices[i].values().next().value; old.release(t, true); }
    const v = type === 'dx' ? dxVoice(i, midi, vel, t) : synthVoice(i, midi, vel, t);
    A.voices[i].add(v);
    if (endT) v.release(endT);
    return v;
  }
  function stopAllVoices() { if (!A.ctx) return; const t = A.ctx.currentTime; A.voices.forEach(s => s.forEach(v => v.release(t, true))); }

  /* ---------------- Secuenciador ---------------- */
  const SEQ = { playing: false, g: 0, next: 0, timer: null, queue: [], cur: null, rep: null };
  App.hits = new Array(11).fill(-1);
  function play() {
    init();
    if (SEQ.playing) return;
    SEQ.playing = true; SEQ.g = 0; SEQ.next = A.ctx.currentTime + .06; SEQ.queue = [];
    SEQ.timer = setInterval(schedule, 25); schedule();
    UI.render();
  }
  function stop() {
    SEQ.playing = false; clearInterval(SEQ.timer); SEQ.queue = []; SEQ.cur = null;
    stopAllVoices(); UI.render();
  }
  function schedule() {
    const ctx = A.ctx;
    while (SEQ.next < ctx.currentTime + .12) {
      const sd = stepDur(), g = SEQ.g;
      const sw = g % 2 ? pj().swing * .33 * sd : 0;
      let gr = g;
      if (SEQ.rep) gr = SEQ.rep.anchor + ((g - SEQ.rep.anchor) % SEQ.rep.R);
      doStep(gr, SEQ.next + sw, sd);
      SEQ.queue.push({ g, gr, t: SEQ.next + sw });
      SEQ.next += sd; SEQ.g++;
    }
  }
  function doStep(gr, t, sd) {
    for (let i = 0; i < 11; i++) {
      if (!audible(i)) continue;
      const pat = curPat(i), pos = gr % pat.len, st = pat.steps[pos];
      if (!st) continue;
      if (st.skip === gr) { delete st.skip; continue; }
      if (st.p != null && Math.random() > st.p) continue;
      const type = TRACKS[i].type;
      if (type === 'drum' || type === 'sampler') trigger(i, st.n[0] || 0, st.v, t);
      else st.n.forEach(n => trigger(i, n, st.v, t, t + st.l * sd * .92));
    }
  }
  function setRepeater(v) { // 0 = apagado; resto: repetir los últimos 8/4/2/1 pasos
    if (v <= 0.02) { SEQ.rep = null; return; }
    const R = [8, 4, 2, 1][Math.min(3, Math.floor(v * 4))];
    if (SEQ.rep && SEQ.rep.R === R) return;
    const g = SEQ.g; SEQ.rep = { R, anchor: Math.floor(g / R) * R };
  }
  // paso cuantizado en este instante (para grabar en tiempo real)
  function nowStep() {
    if (!SEQ.playing || !SEQ.queue.length) return null;
    const now = A.ctx.currentTime; let cur = null;
    for (const q of SEQ.queue) if (q.t <= now) cur = q;
    if (!cur) cur = SEQ.queue[0];
    const frac = (now - cur.t) / stepDur();
    return frac > .5 ? { gr: cur.gr + 1, ahead: true } : { gr: cur.gr, ahead: false };
  }

  /* ---------------- Acciones del aparato ---------------- */
  const msg = (a, b) => UI.flash(a, b);
  function selectTrack(i) {
    App.sel = i; App.page = 0;
    const max = pagesFor(TRACKS[i].type).length; if (App.sdPage >= max) App.sdPage = 0;
    UI.render(); msg(TRACKS[i].name, soundName(i));
  }
  function soundName(i) {
    const t = TRACKS[i].type, s = trk(i).sound;
    if (t === 'drum') return DRUMS[i][s].name;
    if (t === 'synth') return SYNTHS[s].name;
    if (t === 'dx') return DXS[s].name;
    const e = A.lib[trk(i).slots[App.lastSlot]]; return 'PAD ' + (App.lastSlot + 1) + ': ' + (e ? e.name : SAMPLE_DEFS[trk(i).slots[App.lastSlot]] ? SAMPLE_DEFS[trk(i).slots[App.lastSlot]][0] : '—');
  }
  function soundCount(i) {
    const t = TRACKS[i].type;
    return t === 'drum' ? DRUMS[i].length : t === 'synth' ? SYNTHS.length : t === 'dx' ? DXS.length : Math.max(A.lib.length, SAMPLE_DEFS.length);
  }
  function audition(i) {
    init();
    const t = A.ctx.currentTime + .01, type = TRACKS[i].type;
    if (type === 'drum') trigger(i, 0, .85, t);
    else if (type === 'sampler') trigger(i, App.lastSlot, .85, t);
    else App.lastNotes[i].forEach(n => trigger(i, n, .8, t, t + .35));
  }
  function setPattern(i, k) {
    k = clamp(k, 0, 5);
    if (trk(i).pat === k) return;
    trk(i).pat = k; save(); UI.render();
    msg(TRACKS[i].name, 'PATRÓN ' + (k + 1));
  }
  function toggleMute(i) { pushUndo(); trk(i).mute = !trk(i).mute; applyTrack(i); save(); UI.render(); msg(TRACKS[i].name, trk(i).mute ? 'MUTE' : 'ON'); }
  function toggleSolo(i) { pushUndo(); trk(i).solo = !trk(i).solo; applyAll(); save(); UI.render(); msg(TRACKS[i].name, trk(i).solo ? 'SOLO' : 'SOLO OFF'); }
  function clearPattern(i) {
    pushUndo(true);
    const p = curPat(i); p.steps = []; save(); UI.render(); msg(TRACKS[i].name, 'PATRÓN ' + (trk(i).pat + 1) + ' BORRADO');
  }

  function toggleStep(k) {
    const i = App.sel, pat = curPat(i), pos = App.page * 16 + k;
    if (pos >= pat.len) return;
    pushUndo();
    if (pat.steps[pos]) pat.steps[pos] = null;
    else {
      const type = TRACKS[i].type;
      pat.steps[pos] = { n: type === 'drum' ? [0] : type === 'sampler' ? [App.lastSlot] : App.lastNotes[i].slice(), v: .8, l: 1 };
      if (!SEQ.playing) {
        const st = pat.steps[pos]; init(); const t = A.ctx.currentTime + .01;
        if (type === 'drum' || type === 'sampler') trigger(i, st.n[0], st.v, t); else st.n.forEach(n => trigger(i, n, st.v, t, t + .25));
      }
    }
    save(); UI.render();
  }
  // tecla de paso mantenida + tecla de synth = añadir/quitar nota en ese paso
  function editStepNote(k, notes) {
    const i = App.sel, pat = curPat(i), pos = App.page * 16 + k;
    if (pos >= pat.len) return;
    pushUndo();
    const st = pat.steps[pos] || (pat.steps[pos] = { n: [], v: .8, l: 1 });
    notes.forEach(n => { const j = st.n.indexOf(n); if (j >= 0) st.n.splice(j, 1); else st.n.push(n); });
    if (!st.n.length) pat.steps[pos] = null;
    save(); UI.render();
  }

  function keyNotes(k) { // tecla de synth k (0..) → notas relativas
    const sc = SCALES[pj().scale][1], L = sc.length, base = 60 + pj().octave * 12;
    const deg = d => base + sc[((d % L) + L) % L] + 12 * Math.floor(d / L);
    const i = App.sel, type = TRACKS[i].type;
    if (type === 'drum') return [sc[k % L] + 12 * Math.floor(k / L)];
    if (type === 'sampler') return [k % 7];
    if (trk(i).p.mode === 2) return [deg(k), deg(k + 2), deg(k + 4)];
    return [deg(k)];
  }
  const liveHeld = new Map();
  function synthKeyDown(k, vel = .85) {
    init();
    const i = App.sel, type = TRACKS[i].type, notes = keyNotes(k);
    if (UI.heldStep != null && type !== 'drum') { editStepNote(UI.heldStep, notes); UI.usedStep = true; }
    if (type === 'sampler') App.lastSlot = k % 7;
    if (type === 'synth' || type === 'dx') App.lastNotes[i] = notes.slice();
    const t = A.ctx.currentTime + .005;
    const voices = notes.map(n => trigger(i, n, vel, t)).filter(Boolean);
    let rec = null;
    if (App.recArmed && SEQ.playing) {
      const q = nowStep();
      if (q) {
        const pat = curPat(i), pos = q.gr % pat.len;
        const st = pat.steps[pos] && type !== 'drum' && type !== 'sampler' ? pat.steps[pos] : (pat.steps[pos] = { n: [], v: vel, l: 1 });
        if (type === 'drum' || type === 'sampler') st.n = [notes[0]];
        else notes.forEach(n => { if (!st.n.includes(n)) st.n.push(n); });
        if (q.ahead) st.skip = q.gr;
        rec = { st, t0: A.ctx.currentTime }; save();
      }
    }
    liveHeld.set(k, { voices, rec });
    UI.render();
  }
  function synthKeyUp(k) {
    const h = liveHeld.get(k); if (!h) return;
    liveHeld.delete(k);
    const t = A.ctx.currentTime;
    h.voices.forEach(v => v.release(t));
    if (h.rec) h.rec.st.l = clamp(Math.round((t - h.rec.t0) / stepDur()), 1, 32);
    UI.render();
  }
  function midiNote(note, vel, on) { // teclado MIDI externo: toca la pista seleccionada
    init();
    const i = App.sel, type = TRACKS[i].type;
    const rel = note - pj().key;
    const id = 'm' + note;
    if (!on) { const h = liveHeld.get(id); if (h) { liveHeld.delete(id); h.voices.forEach(v => v.release(A.ctx.currentTime)); if (h.rec) h.rec.st.l = clamp(Math.round((A.ctx.currentTime - h.rec.t0) / stepDur()), 1, 32); } return; }
    const n = type === 'drum' ? note - 60 : type === 'sampler' ? ((note % 12) % 7) : rel;
    const t = A.ctx.currentTime + .005, v = trigger(i, n, vel, t);
    let rec = null;
    if (App.recArmed && SEQ.playing) {
      const q = nowStep(); if (q) { const pat = curPat(i), pos = q.gr % pat.len; const st = pat.steps[pos] || (pat.steps[pos] = { n: [], v: vel, l: 1 });
        if (type === 'drum' || type === 'sampler') st.n = [n]; else if (!st.n.includes(n)) st.n.push(n); if (q.ahead) st.skip = q.gr; rec = { st, t0: A.ctx.currentTime }; save(); }
    }
    liveHeld.set(id, { voices: v ? [v] : [], rec });
  }

  // --- parámetros de sonido ---
  function getParam(i, key) {
    const t = trk(i);
    if (key === 'sound') return TRACKS[i].type === 'sampler' ? t.slots[App.lastSlot] : t.sound;
    return t.p[key];
  }
  function paramCount(i, key) { return key === 'sound' ? soundCount(i) : key === 'mode' ? 3 : key === 'algo' ? 8 : 0; }
  function paramText(i, key) {
    const v = getParam(i, key);
    if (key === 'sound') return soundName(i);
    if (key === 'mode') return MODES[v];
    if (key === 'algo') return 'ALGO ' + (v + 1);
    if (key === 'pan') return v < .49 ? 'L' + Math.round((.5 - v) * 128) : v > .51 ? 'R' + Math.round((v - .5) * 128) : 'C';
    if (key === 'filt') return v < .49 ? 'LPF ' + Math.round((.5 - v) * 200) : v > .51 ? 'HPF ' + Math.round((v - .5) * 200) : 'OFF';
    if (key === 'pitch' || key === 'eqh' || key === 'eql') { const d = Math.round((v - .5) * (key === 'pitch' ? 24 : 24)); return (d > 0 ? '+' : '') + d + (key === 'pitch' ? ' st' : ' dB'); }
    if (key === 'mfrq') return '×' + [.25, .5, .75, 1, 1.5, 2, 3][Math.round(v * 6)];
    return String(Math.round(v * 127));
  }
  function setParam(i, key, v) {
    const t = trk(i), type = TRACKS[i].type;
    if (key === 'sound') {
      const n = soundCount(i); v = ((v % n) + n) % n;
      if (type === 'sampler') { t.slots[App.lastSlot] = v; }
      else {
        t.sound = v;
        if (type === 'synth') t.p.mode = SYNTHS[v].mono ? 0 : (t.p.mode === 0 ? 1 : t.p.mode);
        if (type === 'dx') t.p.algo = DXS[v].algo;
      }
    } else if (PDEF[key].disc) t.p[key] = clamp(v, 0, paramCount(i, key) - 1);
    else t.p[key] = clamp(v, 0, 1);
    applyTrack(i); save();
  }
  function paramValue01(i, key) {
    const v = getParam(i, key), n = paramCount(i, key);
    return n ? v / Math.max(1, n - 1) : v;
  }

  function setBpm(b) { pj().bpm = clamp(Math.round(b), 5, 300); setDelayTimes(); save(); msg('BPM', String(pj().bpm)); UI.meterValue((pj().bpm - 60) / 120); UI.render(); }
  function cycleBarLength() {
    const i = App.sel, pat = curPat(i), opts = [16, 32, 64, 128];
    pushUndo(true);
    const cur = opts.indexOf(pat.len), nl = opts[(cur + 1) % opts.length];
    if (nl > pat.len) { // los compases nuevos copian a los anteriores (como el aparato)
      for (let s = pat.len; s < nl; s++) { const src = pat.steps[s % pat.len]; pat.steps[s] = src ? JSON.parse(JSON.stringify(src)) : null; }
    }
    pat.len = nl; if (App.page * 16 >= nl) App.page = 0;
    save(); UI.render(); msg(TRACKS[i].name, 'LONGITUD ' + nl / 16 + (nl === 16 ? ' COMPÁS' : ' COMPASES'));
    UI.meterPages();
  }
  function nextPage() {
    const n = Math.ceil(curPat(App.sel).len / 16);
    App.page = (App.page + 1) % n; UI.render(); UI.meterPages();
    msg('PÁGINA', (App.page + 1) + ' / ' + n);
  }
  function cycleOctave() { const o = pj().octave; pj().octave = o >= 2 ? -3 : o + 1; save(); msg('OCTAVA', (pj().octave > 0 ? '+' : '') + pj().octave); UI.meterValue((pj().octave + 3) / 5); UI.render(); }
  function setOctave(o) { pj().octave = clamp(o, -3, 2); save(); msg('OCTAVA', (pj().octave > 0 ? '+' : '') + pj().octave); UI.meterValue((pj().octave + 3) / 5); UI.render(); }
  function cycleScale() { pj().scale = (pj().scale + 1) % SCALES.length; save(); msg('ESCALA', SCALES[pj().scale][0]); UI.meterValue(pj().scale / 7); UI.render(); }
  function cycleKey() { pj().key = (pj().key + 1) % 12; save(); msg('TONALIDAD', NN[pj().key]); UI.meterValue(pj().key / 11); UI.render(); }
  function cycleSwing() { const o = [0, .15, .3, .45, .6], i = o.indexOf(pj().swing); pj().swing = o[(i + 1) % o.length]; save(); msg('SWING', Math.round(pj().swing * 100) + '%'); UI.meterValue(pj().swing / .6); }
  function nextProject() {
    const wasPlaying = SEQ.playing; if (wasPlaying) stop();
    App.cur = (App.cur + 1) % App.projects.length; App.page = 0; undoSnap = null;
    applyAll(); save(); UI.render(); msg('PROYECTO ' + (App.cur + 1), pj().name + ' · ' + pj().bpm + ' BPM'); UI.meterValue(App.cur / 7);
    if (wasPlaying) play();
  }
  function volStep(d) { App.volume = clamp(App.volume + d, 0, 10); applyMaster(); msg('VOLUMEN', String(App.volume)); UI.meterValue(App.volume / 10); }
  function undo() {
    if (!undoSnap) { msg('UNDO', 'NADA QUE DESHACER'); return; }
    const cur = JSON.stringify(pj());
    App.projects[App.cur] = JSON.parse(undoSnap); undoSnap = cur;
    applyAll(); save(); UI.render(); msg('UNDO / REDO', 'HECHO');
  }
  function fxTarget() { return App.fxMaster ? pj().master : trk(App.sel).fx; }
  function applyFx() { if (App.fxMaster) applyMaster(); else applyTrack(App.sel); save(); }
  function turnFx(d) {
    const f = fxTarget(); f.type = ((f.type + d) % FX_TYPES.length + FX_TYPES.length) % FX_TYPES.length;
    applyFx(); UI.render(); UI.showFx(); msg((App.fxMaster ? 'MASTER FX' : TRACKS[App.sel].name + ' FX'), FX_NAMES[f.type]);
  }
  function setFxLevel(v) { const f = fxTarget(); f.level = clamp(v, 0, 1); applyFx(); UI.showFx(); }
  function clearFx() { pushUndo(true); fxTarget().level = 0; pj().hp = 0; App.lp = 1; applyFx(); applyMaster(); UI.render(); msg('CLEAR FX', App.fxMaster ? 'MASTER' : TRACKS[App.sel].name); }

  // --- grabación de muestras con el micrófono ---
  let recorder = null;
  async function recSample() {
    init();
    if (recorder) { recorder.stop(); return; }
    if (!navigator.mediaDevices || !window.MediaRecorder) { msg('REC SAMPLE', 'NO DISPONIBLE'); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false } });
      const mr = new MediaRecorder(stream), chunks = [];
      mr.ondataavailable = e => chunks.push(e.data);
      mr.onstop = async () => {
        stream.getTracks().forEach(t => t.stop()); recorder = null; UI.render();
        try {
          const ab = await new Blob(chunks).arrayBuffer(), buf = await A.ctx.decodeAudioData(ab);
          const d = buf.getChannelData(0); let st = 0; while (st < d.length && Math.abs(d[st]) < .02) st++;
          const len = Math.max(1, d.length - st), nb = A.ctx.createBuffer(1, len, buf.sampleRate), nd = nb.getChannelData(0);
          let pk = 0; for (let k = 0; k < len; k++) { nd[k] = d[st + k]; pk = Math.max(pk, Math.abs(nd[k])); }
          if (pk > 0) for (let k = 0; k < len; k++) nd[k] *= .9 / pk;
          const n = A.lib.filter(e => e.rec).length + 1;
          A.lib.push({ name: 'MIC ' + n, buf: nb, rec: true });
          trk(10).slots[App.lastSlot] = A.lib.length - 1;
          if (App.sel !== 10) selectTrack(10);
          msg('SAMPLER', 'GRABADO EN PAD ' + (App.lastSlot + 1)); audition(10);
        } catch (e) { msg('REC SAMPLE', 'ERROR AL GRABAR'); }
      };
      mr.start(); recorder = mr; UI.render(); msg('REC SAMPLE', 'GRABANDO… (PULSA PARA PARAR)');
      setTimeout(() => { if (recorder === mr) mr.stop(); }, 5000);
    } catch (e) { msg('REC SAMPLE', 'SIN PERMISO DE MICRÓFONO'); }
  }

  // --- muestras enviadas desde la grabadora (grabadora/) ---
  // Mismo origen → misma IndexedDB: la grabadora deja {id, name, sr, pcm} en «sinte-buzon».
  // Se recogen al arrancar el audio y cada vez que la página vuelve a primer plano. Las nuevas
  // (o reenviadas) se avisan en pantalla y la última se pone en el pad del SAMPLER seleccionado.
  const SEEN_KEY = 'sinte-buzon-vistos';
  function inboxBuffer(s) {
    const pcm = s.pcm, n = pcm && pcm.length; if (!n) return null;
    let st = 0; while (st < n - 1 && Math.abs(pcm[st]) < 655) st++;
    const len = n - st, b = A.ctx.createBuffer(1, len, s.sr), d = b.getChannelData(0);
    let pk = 0; for (let k = 0; k < len; k++) { d[k] = pcm[st + k] / 32768; pk = Math.max(pk, Math.abs(d[k])); }
    if (pk > 0) for (let k = 0; k < len; k++) d[k] *= .9 / pk;
    return b;
  }
  function loadInbox() {
    if (!A.ctx || !window.indexedDB) return;
    let r; try { r = indexedDB.open('sinte-buzon', 1); } catch (e) { return; }
    r.onupgradeneeded = () => r.result.createObjectStore('samples', { keyPath: 'id' });
    r.onsuccess = () => {
      const d = r.result, q = d.transaction('samples').objectStore('samples').getAll();
      q.onsuccess = () => {
        d.close();
        let seen = {}; try { seen = JSON.parse(localStorage.getItem(SEEN_KEY)) || {}; } catch (e) {}
        let fresh = null;
        (q.result || []).sort((a, b) => a.created - b.created).forEach(s => {
          let e = A.lib.find(x => x.ext === s.id);
          if (e && e.sent === s.sent) return;
          const buf = inboxBuffer(s); if (!buf) return;
          const name = String(s.name || 'GRABACIÓN').toUpperCase().slice(0, 24);
          if (e) Object.assign(e, { name, buf, sent: s.sent });
          else A.lib.push(e = { name, buf, ext: s.id, sent: s.sent });
          if (seen[s.id] !== s.sent) { seen[s.id] = s.sent; if (!fresh || s.sent > fresh.sent) fresh = e; }
        });
        try { localStorage.setItem(SEEN_KEY, JSON.stringify(seen)); } catch (e) {}
        if (fresh) {
          trk(10).slots[App.lastSlot] = A.lib.indexOf(fresh);
          if (App.sel !== 10) selectTrack(10);
          save(); UI.render();
          msg('GRABADORA → PAD ' + (App.lastSlot + 1), fresh.name);
        }
      };
    };
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) loadInbox(); });

  // --- MIDI ---
  async function initMIDI(cb) {
    if (!navigator.requestMIDIAccess) { cb && cb(null); return; }
    try {
      const acc = await navigator.requestMIDIAccess();
      const bind = () => { const names = []; acc.inputs.forEach(inp => { inp.onmidimessage = onMidi; names.push(inp.name); }); cb && cb(names); };
      bind(); acc.onstatechange = bind;
    } catch (e) { cb && cb(null); }
  }
  function onMidi(e) {
    const [st, d1, d2] = e.data, c = st & 0xf0;
    if (c === 0x90 && d2 > 0) midiNote(d1, d2 / 127, true);
    else if (c === 0x80 || (c === 0x90 && d2 === 0)) midiNote(d1, 0, false);
    else if (c === 0xFA) play(); else if (c === 0xFC) stop();
  }

  /* ==========================================================
     Interfaz del panel
     ========================================================== */
  const UI = {
    heldStep: null, usedStep: false, flashT: null, meterT: null, fxShowT: null, root: null, els: {},
    mods: { mute: false, solo: false, del: false }, used: {}, latch: null, keyLabels: null
  };
  const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

  // Encoder sin fin: arrastre vertical / rueda = girar; toque sin mover = pulsar
  function encoder(el, { onTurn, onPress, onStart, sens = 120 }) {
    el.classList.add('enc'); el.style.touchAction = 'none';
    if (!el.querySelector('.ind')) el.appendChild(h('i', 'ind'));
    let id = null, y0 = 0, last = 0, moved = 0, rot = Math.random() * 60 - 30;
    const ind = () => el.style.setProperty('--rot', rot + 'deg');
    ind();
    el.addEventListener('pointerdown', e => { e.preventDefault(); id = e.pointerId; try { el.setPointerCapture(id); } catch (_) {} y0 = last = e.clientY; moved = 0; el.classList.add('active'); onStart && onStart(); });
    el.addEventListener('pointermove', e => {
      if (e.pointerId !== id) return;
      const dy = last - e.clientY; last = e.clientY; moved += Math.abs(dy);
      if (moved > 4) { rot += dy * 2.2; ind(); onTurn && onTurn(dy / sens); }
    });
    const end = e => { if (e.pointerId !== id) return; id = null; el.classList.remove('active'); if (moved <= 4 && onPress) onPress(); };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', e => { if (e.pointerId === id) { id = null; el.classList.remove('active'); } });
    el.addEventListener('wheel', e => { e.preventDefault(); const d = -Math.sign(e.deltaY) * .06; rot += d * 120; ind(); onStart && onStart(); onTurn && onTurn(d); }, { passive: false });
    return { setRot(r) { rot = r; ind(); } };
  }
  // acumulador para pasos discretos
  function stepper(th = .1) { let acc = 0; return d => { acc += d; let s = 0; while (acc >= th) { acc -= th; s++; } while (acc <= -th) { acc += th; s--; } return s; }; }

  function pressable(el, down, up) {
    el.addEventListener('pointerdown', e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (_) {} el.classList.add('pressed'); down && down(e); });
    const u = e => { if (!el.classList.contains('pressed')) return; el.classList.remove('pressed'); up && up(e); };
    el.addEventListener('pointerup', u); el.addEventListener('pointercancel', u);
    el.addEventListener('contextmenu', e => e.preventDefault());
  }

  function buildTrackKnob(idx, label) {
    const w = h('div', 'tk'); w.dataset.track = idx;
    const k = h('div', 'knob-w'); const leds = h('div', 'leds', '<i></i><i></i><i></i>');
    const row = h('div', 'tk-row'); row.append(k, leds);
    w.append(row, h('span', 'tlabel', label));
    const st = stepper(.12);
    encoder(k, {
      onStart: () => init(),
      onTurn: d => {
        const s = st(d); if (!s) return;
        if (idx === 'all') { pj().tracks.forEach((_, i) => { trk(i).pat = clamp(trk(i).pat + s, 0, 5); }); save(); UI.render(); msg('ALL', 'PATRÓN ' + (trk(App.sel).pat + 1)); }
        else setPattern(idx, trk(idx).pat + s);
      },
      onPress: () => trackPress(idx)
    });
    return w;
  }
  function trackPress(idx) {
    const m = UI.mods, L = UI.latch;
    if (m.mute || L === 'mute') { UI.used.mute = true; if (idx === 'all') { pj().tracks.forEach(t => t.mute = false); applyAll(); save(); UI.render(); msg('MUTE', 'TODO ACTIVO'); } else toggleMute(idx); return; }
    if (m.solo || L === 'solo') { UI.used.solo = true; if (idx === 'all') { pj().tracks.forEach(t => t.solo = false); applyAll(); save(); UI.render(); msg('SOLO', 'OFF'); } else toggleSolo(idx); return; }
    if (m.del || L === 'del') {
      UI.used.del = true;
      if (idx === 'all') { pushUndo(true); pj().tracks.forEach(t => t.patterns[t.pat].steps = []); save(); UI.render(); msg('DELETE', 'TODOS LOS PATRONES'); }
      else clearPattern(idx);
      if (L === 'del') UI.latch = null;
      UI.render(); return;
    }
    if (idx === 'all') return;
    selectTrack(idx);
    if (!SEQ.playing) audition(idx);
  }

  function buildSideButton(label, cls, onDown, onUp) {
    const b = h('div', 'sbtn ' + (cls || ''), '<span>' + label + '</span><i></i>');
    b.setAttribute('role', 'button');
    pressable(b, onDown, onUp);
    return b;
  }
  function modButton(name, label) {
    return buildSideButton(label, 'mod-' + name, () => { UI.mods[name] = true; UI.used[name] = false; },
      () => { UI.mods[name] = false; if (!UI.used[name]) { UI.latch = UI.latch === name ? null : name; UI.render(); msg(label, UI.latch === name ? 'MODO ' + label + ': TOCA UN KNOB DE PISTA' : 'OFF'); } });
  }

  function mount(root, opts = {}) {
    UI.root = root; UI.keyLabels = opts.keyLabels || null;
    const part = n => root.querySelector('[data-part="' + n + '"]');
    const E = UI.els;

    // Lateral izquierdo
    const L = part('side-left');
    if (L) {
      L.append(buildSideButton('VOL +', '', () => volStep(1)), buildSideButton('VOL −', '', () => volStep(-1)),
        modButton('del', 'DELETE'), modButton('mute', 'MUTE'), modButton('solo', 'SOLO'),
        buildSideButton('PAGE', '', null, () => nextPage()),
        E.play = buildSideButton('⏻/PLAY', 'play', () => { init(); SEQ.playing ? stop() : play(); }));
    }
    // Knobs de pista
    const TD = part('track-drum');
    if (TD) { TD.append(buildTrackKnob('all', 'ALL')); for (let i = 0; i < 7; i++) TD.append(buildTrackKnob(i, TRACKS[i].name)); }
    const TS = part('track-synth');
    if (TS) for (let i = 7; i < 11; i++) TS.append(buildTrackKnob(i, TRACKS[i].name));
    // Botones superiores
    const TB = part('top-buttons');
    if (TB) [['BAR LENGTH', cycleBarLength], ['OCTAVE', cycleOctave], ['SCALE', cycleScale], ['KEY', cycleKey], ['REC SAMPLE', recSample]].forEach(([l, fn]) => {
      const b = h('div', 'tbtn', '<span>' + l + '</span><i></i>'); b.dataset.fn = l; pressable(b, () => { init(); fn(); }); TB.append(b);
    });
    // Teclas de paso (16)
    const DK = part('drum-keys');
    E.dkeys = [];
    if (DK) for (let k = 0; k < 16; k++) {
      const b = h('div', 'key dkey', '<i class="dash"></i>'); b.dataset.k = k;
      if (UI.keyLabels && UI.keyLabels.drum) b.append(h('small', 'kl', UI.keyLabels.drum[k]));
      pressable(b, () => { UI.heldStep = k; UI.usedStep = false; }, () => { if (!UI.usedStep) toggleStep(k); UI.heldStep = null; });
      DK.append(b); E.dkeys.push(b);
    }
    // Teclas de synth (REC + 7)
    const SK = part('synth-keys');
    E.skeys = [];
    if (SK) {
      E.rec = h('div', 'key rec', '<i class="dot"></i>');
      if (UI.keyLabels && UI.keyLabels.rec) E.rec.append(h('small', 'kl', UI.keyLabels.rec));
      pressable(E.rec, () => { App.recArmed = !App.recArmed; UI.render(); msg('REC', App.recArmed ? (SEQ.playing ? 'GRABANDO EN TIEMPO REAL' : 'ARMADO: DALE A PLAY') : 'OFF'); });
      const order = [4, 5, 6, 0, 1, 2, 3]; // fila de arriba: 5 6 7 · fila de abajo: 1 2 3 4
      const mk = k => { const b = h('div', 'key skey', '<i class="dash"></i>'); b.dataset.k = k;
        if (UI.keyLabels && UI.keyLabels.synth) b.append(h('small', 'kl', UI.keyLabels.synth[k]));
        pressable(b, e => synthKeyDown(k, .85), () => synthKeyUp(k)); E.skeys[k] = b; return b; };
      SK.append(E.rec); order.forEach(k => SK.append(mk(k)));
    }
    // Index + medidor
    const IX = part('index');
    E.index = {};
    if (IX) INDEX.forEach(l => { const s = h('span', 'ix', l); E.index[l] = s; IX.append(s); });
    const ME = part('meter');
    E.meter = [];
    if (ME) for (let k = 0; k < 10; k++) { const i = h('i'); E.meter.push(i); ME.prepend(i); }
    // Sound design
    const SD = part('sound');
    E.sk = [];
    if (SD) {
      const u = h('div', 'flatbtn', '<span>UNDO / REDO</span><i></i>'); pressable(u, undo); SD.append(u);
      for (let k = 0; k < 4; k++) {
        const w = h('div', 'sdk'); const kn = h('div', 'knob-w ok'); w.append(kn, h('span', 'sdots', '<i></i><i></i><i></i>'));
        if (k === 0) w.append(h('span', 'sdlabel', 'SOUND'));
        const st = stepper(.09);
        encoder(kn, {
          sens: 140,
          onStart: () => { init(); pushUndo(); },
          onTurn: d => {
            const i = App.sel, key = pagesFor(TRACKS[i].type)[App.sdPage][k];
            if (PDEF[key].disc) { const s = st(d); if (!s) return; setParam(i, key, getParam(i, key) + s); if (key === 'sound' && !SEQ.playing) audition(i); }
            else setParam(i, key, getParam(i, key) + d);
            UI.sdActive = key; UI.render(); msg(PDEF[key].name, paramText(i, key)); UI.meterValue(paramValue01(i, key));
          }
        });
        E.sk.push({ w, kn }); SD.append(w);
      }
      const pg = h('div', 'pagebtn', '<span class="pdots"><i></i><i></i><i></i></span>');
      pressable(pg, () => { const n = pagesFor(TRACKS[App.sel].type).length; App.sdPage = (App.sdPage + 1) % n; UI.sdActive = null; UI.render(); msg('SOUND DESIGN', 'PÁGINA ' + (App.sdPage + 1) + ': ' + pagesFor(TRACKS[App.sel].type)[App.sdPage].map(p => PDEF[p].name).join(' · ')); });
      E.sdPage = pg; SD.append(pg);
    }
    // FX
    const FX = part('fx');
    if (FX) {
      const c = h('div', 'flatbtn', '<span>CLEAR FX</span><i></i>'); pressable(c, clearFx);
      const kn = h('div', 'knob-w ok big'); const st = stepper(.12);
      encoder(kn, { onStart: init, onTurn: d => { const s = st(d); if (s) turnFx(s); }, onPress: () => { UI.showFx(); msg(App.fxMaster ? 'MASTER FX' : TRACKS[App.sel].name + ' FX', FX_NAMES[fxTarget().type] + ' · ' + Math.round(fxTarget().level * 127)); } });
      const sw = h('div', 'msw', '<span>MASTER</span><b class="sw"><i></i></b><span>SINGLE</span>');
      sw.addEventListener('pointerdown', e => { e.preventDefault(); App.fxMaster = !App.fxMaster; UI.render(); UI.showFx(); msg('FX', App.fxMaster ? 'MASTER (TODAS LAS PISTAS)' : 'SINGLE: ' + TRACKS[App.sel].name); });
      E.msw = sw;
      FX.append(c, kn, h('span', 'fxlabel', 'FX'), sw);
    }
    // Sliders táctiles
    const SL = part('sliders');
    E.sliders = [];
    if (SL) {
      const defs = [['FX LEVEL', v => { setFxLevel(v); msg('FX LEVEL', FX_NAMES[fxTarget().type] + ' · ' + Math.round(v * 127)); }, () => fxTarget().level],
        ['HIGH PASS', v => { if (App.sliderPage) { App.lp = 1 - v; applyMaster(); msg('LOW PASS', Math.round(v * 127)); } else { pj().hp = v; applyMaster(); msg('HIGH PASS', Math.round(v * 127)); } save(); }, () => App.sliderPage ? 1 - App.lp : pj().hp],
        ['REPEATER', v => { setRepeater(v); msg('REPEATER', v > .02 ? ['1/2 COMPÁS', '1/4', '1/8', '1/16'][Math.min(3, Math.floor(v * 4))] : 'OFF'); }, () => SEQ.rep ? 1 : 0, true]];
      defs.forEach(([label, set, get, spring], k) => {
        const w = h('div', 'tsl'), strip = h('div', 'strip');
        for (let j = 0; j < 8; j++) strip.append(h('i'));
        w.append(h('span', 'tsl-l', label), strip);
        if (k === 0) { const p = h('div', 'pagebtn small', '<span class="pdots"><i></i><i></i></span>');
          pressable(p, () => { App.sliderPage = 1 - App.sliderPage; UI.render(); msg('FX PAGE', App.sliderPage ? 'HIGH PASS → LOW PASS' : 'HIGH PASS'); }); w.append(p); E.fxPage = p; }
        else w.append(h('div', 'pagebtn small ghost', '<span class="pdots"><i></i><i></i></span>'));
        let id = null;
        const from = e => { const r = strip.getBoundingClientRect(); return clamp(1 - (e.clientY - r.top) / r.height, 0, 1); };
        strip.addEventListener('pointerdown', e => { e.preventDefault(); init(); id = e.pointerId; try { strip.setPointerCapture(id); } catch (_) {} set(from(e)); UI.render(); });
        strip.addEventListener('pointermove', e => { if (e.pointerId === id) { set(from(e)); UI.render(); } });
        const end = e => { if (e.pointerId !== id) return; id = null; if (spring) { set(0); } UI.render(); };
        strip.addEventListener('pointerup', end); strip.addEventListener('pointercancel', end);
        E.sliders.push({ strip, get }); SL.append(w);
      });
    }
    const SP = part('speaker');
    if (SP) { SP.append(h('span', 'mic', 'MIC')); E.speaker = SP; }
    // Lateral derecho
    const R = part('side-right');
    if (R) {
      ['USB', 'PHONES', 'AUDIO IN', 'MIDI'].forEach(p => R.append(h('div', 'port', '<span>' + p + '</span><i></i>')));
      let rep = null;
      const bpmBtn = (l, d) => buildSideButton(l, 'bpm', () => { init(); setBpm(pj().bpm + d); clearInterval(rep); let n = 0; rep = setInterval(() => { if (++n > 4) setBpm(pj().bpm + d); }, 90); }, () => clearInterval(rep));
      R.append(bpmBtn('BPM +', 1), bpmBtn('BPM −', -1), buildSideButton('SWING', '', () => cycleSwing()), buildSideButton('PROJECT ↑', '', () => nextProject()));
    }
    UI.status = part('status');
    loadStore();
    UI.render();
    requestAnimationFrame(UI.loop);
  }

  UI.flash = (a, b) => {
    if (!UI.status) return;
    UI.status.innerHTML = '<b>' + a + '</b>' + (b ? '<span>' + b + '</span>' : '');
    UI.status.classList.add('flash');
    clearTimeout(UI.flashT);
    UI.flashT = setTimeout(() => { UI.status.classList.remove('flash'); UI.idleStatus(); }, 1800);
  };
  UI.idleStatus = () => {
    if (!UI.status) return;
    const i = App.sel, p = pj();
    UI.status.innerHTML = `<b>${TRACKS[i].name}</b><span>${soundName(i)}</span><span>PAT ${trk(i).pat + 1} · ${curPat(i).len / 16} COMP.</span><span>${p.bpm} BPM</span><span>${NN[p.key]} ${SCALES[p.scale][0]} · OCT ${p.octave > 0 ? '+' : ''}${p.octave}</span><span>P${App.cur + 1} ${p.name}</span>`;
  };
  UI.meterMode = null;
  UI.meterValue = v => { UI.meterMode = { type: 'v', v: clamp(v, 0, 1) }; clearTimeout(UI.meterT); UI.meterT = setTimeout(() => UI.meterMode = null, 1300); };
  UI.meterPages = () => { UI.meterMode = { type: 'p' }; clearTimeout(UI.meterT); UI.meterT = setTimeout(() => UI.meterMode = null, 1500); };
  UI.showFx = () => { UI.fxShow = true; clearTimeout(UI.fxShowT); UI.fxShowT = setTimeout(() => { UI.fxShow = false; UI.render(); }, 1800); UI.render(); };

  UI.render = () => {
    const E = UI.els; if (!UI.root) return;
    const sel = App.sel, T = pj().tracks, anySolo = T.some(t => t.solo);
    UI.root.querySelectorAll('.tk').forEach(w => {
      const id = w.dataset.track, leds = w.querySelectorAll('.leds i');
      w.classList.toggle('sel', +id === sel && id !== 'all');
      if (id === 'all') { leds.forEach(l => l.className = ''); return; }
      const t = T[+id], pat = t.pat, color = t.solo ? 'solo' : (t.mute || (anySolo && !t.solo)) ? 'mute' : pat < 3 ? 'y' : 'c';
      leds.forEach((l, k) => { l.className = k === pat % 3 ? 'on ' + color : (t.mute ? 'dim-mute' : ''); });
    });
    // teclas de paso
    const pat = curPat(sel);
    E.dkeys.forEach((b, k) => {
      const pos = App.page * 16 + k, st = pat.steps[pos];
      b.classList.toggle('na', pos >= pat.len); b.classList.toggle('on', !!st && pos < pat.len);
      b.classList.toggle('chord', !!st && st.n.length > 1);
    });
    if (E.rec) { E.rec.classList.toggle('armed', App.recArmed); E.rec.classList.toggle('recording', App.recArmed && SEQ.playing); }
    if (E.play) E.play.classList.toggle('on', SEQ.playing);
    UI.root.querySelectorAll('.sbtn.mod-mute,.sbtn.mod-solo,.sbtn.mod-del').forEach(b => {
      const n = b.className.match(/mod-(\w+)/)[1]; b.classList.toggle('latched', UI.latch === n);
    });
    const recBtn = UI.root.querySelector('.tbtn[data-fn="REC SAMPLE"]'); if (recBtn) recBtn.classList.toggle('on', !!recorder);
    // Index
    const pages = pagesFor(TRACKS[sel].type), keys = pages[App.sdPage] || pages[0];
    Object.values(E.index).forEach(s => s.className = 'ix');
    if (UI.fxShow) { const f = fxTarget(); E.index[FX_TYPES[f.type]].className = 'ix act'; }
    else keys.forEach(k => {
      let l = PDEF[k].label; if (k === 'mode' && trk(sel).p.mode === 2) l = 'CHORD';
      const s = E.index[l]; if (s) s.className = 'ix lit' + (UI.sdActive === k ? ' act' : '');
    });
    // knobs de sonido: posición
    E.sk.forEach((o, k) => {
      const key = keys[k];
      o.kn.style.setProperty('--rot', (-135 + paramValue01(sel, key) * 270) + 'deg');
      o.w.querySelectorAll('.sdots i').forEach((d, j) => d.className = UI.sdActive === key && j === 0 ? 'on' : '');
    });
    if (E.sdPage) E.sdPage.querySelectorAll('.pdots i').forEach((d, j) => d.className = (App.sdPage === 3 ? true : j === App.sdPage) ? 'on' : '');
    if (E.msw) E.msw.classList.toggle('single', !App.fxMaster);
    if (E.fxPage) E.fxPage.querySelectorAll('.pdots i').forEach((d, j) => d.className = j === App.sliderPage ? 'on' : '');
    E.sliders.forEach(s => { const v = s.get(); s.strip.querySelectorAll('i').forEach((l, j) => l.className = (7 - j) < Math.round(v * 8) ? 'on' : ''); });
    if (!UI.status || !UI.status.classList.contains('flash')) UI.idleStatus();
  };

  let lastPh = -1, lastMeter = '';
  UI.loop = () => {
    const E = UI.els;
    let ph = -1;
    if (SEQ.playing && A.ctx) {
      const now = A.ctx.currentTime;
      while (SEQ.queue.length > 1 && SEQ.queue[1].t <= now) SEQ.queue.shift();
      const q = SEQ.queue[0];
      if (q && q.t <= now) { SEQ.cur = q; const pat = curPat(App.sel); const pos = q.gr % pat.len; if (Math.floor(pos / 16) === App.page) ph = pos % 16; }
    }
    if (ph !== lastPh) { E.dkeys.forEach((b, k) => b.classList.toggle('ph', k === ph)); lastPh = ph; }
    // destellos de disparo en los LEDs de pista
    if (A.ctx) {
      const now = A.ctx.currentTime;
      UI.root.querySelectorAll('.tk').forEach(w => { const id = w.dataset.track; if (id === 'all') return; const d = now - App.hits[+id]; w.classList.toggle('hit', d >= 0 && d < .07); });
    }
    // medidor
    let lit = 0, mode = 'v';
    if (UI.meterMode && UI.meterMode.type === 'v') lit = Math.round(UI.meterMode.v * 10);
    else if (UI.meterMode && UI.meterMode.type === 'p') mode = 'p';
    else if (SEQ.playing && SEQ.cur) { mode = 'b'; lit = (SEQ.cur.gr % 16) >> 2; }
    const sig = mode + lit + App.page;
    if (sig !== lastMeter) {
      lastMeter = sig;
      E.meter.forEach((m, k) => {
        if (mode === 'v') m.className = k < lit ? 'on' : '';
        else if (mode === 'p') { const n = Math.ceil(curPat(App.sel).len / 16); m.className = k < n ? (k === App.page ? 'on cy' : 'dim') : ''; }
        else m.className = k === lit ? 'on' : '';
      });
    }
    // altavoz: brillo según nivel
    if (E.speaker && A.analyser) {
      if (!UI.ad) UI.ad = new Uint8Array(A.analyser.fftSize);
      A.analyser.getByteTimeDomainData(UI.ad); let pk = 0; for (let k = 0; k < UI.ad.length; k += 4) pk = Math.max(pk, Math.abs(UI.ad[k] - 128));
      E.speaker.style.setProperty('--lvl', (pk / 128).toFixed(2));
    }
    requestAnimationFrame(UI.loop);
  };

  window.TECH20 = {
    mount, init, play, stop, get playing() { return SEQ.playing; }, selectTrack, toggleStep, synthKeyDown, synthKeyUp, setBpm, nextPage,
    setOctave, get octave() { return pj().octave; }, get bpm() { return pj().bpm; }, get sel() { return App.sel; },
    turnSound: d => { const i = App.sel; init(); setParam(i, 'sound', getParam(i, 'sound') + d); UI.render(); msg('SOUND', soundName(i)); if (!SEQ.playing) audition(i); },
    toggleMute, toggleRec: () => { App.recArmed = !App.recArmed; UI.render(); msg('REC', App.recArmed ? 'ARMADO' : 'OFF'); },
    panic: () => { stopAllVoices(); msg('PANIC', 'SONIDO CORTADO'); }, initMIDI, TRACKS, ui: UI
  };
})();
