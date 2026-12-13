// Utilidades compartidas por los aparatos del estudio (grabadora, sampler, efectos, arpa, groovebox).
// Todos viven en el mismo origen (llucdiazrosello.github.io), así que comparten IndexedDB:
//   «grabadora»   / store «tracks»  : {id, sr, pcm: Int16Array mono, created, name, sent}  ← las grabaciones
//   «sinte-buzon» / store «samples» : {id, name, sr, pcm, created, sent}                  ← muestras para el SAMPLER del groovebox
// Uso: <script src="../comun/estudio.js"></script> → window.Estudio
(function () {
  const open = (name, store) => new Promise(res => {
    try {
      const r = indexedDB.open(name, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(store, { keyPath: 'id' });
      r.onsuccess = () => res(r.result);
      r.onerror = () => res(null);
    } catch (e) { res(null); }
  });
  async function all(name, store) {
    const d = await open(name, store); if (!d) return [];
    return new Promise(r => {
      const q = d.transaction(store).objectStore(store).getAll();
      q.onsuccess = () => { d.close(); r(q.result || []); };
      q.onerror = () => { d.close(); r([]); };
    });
  }
  async function put(name, store, v) {
    const d = await open(name, store); if (!d) return false;
    return new Promise(r => {
      const tx = d.transaction(store, 'readwrite'); tx.objectStore(store).put(v);
      tx.oncomplete = () => { d.close(); r(true); };
      tx.onerror = () => { d.close(); r(false); };
    });
  }
  async function del(name, store, id) {
    const d = await open(name, store); if (!d) return false;
    return new Promise(r => {
      const tx = d.transaction(store, 'readwrite'); tx.objectStore(store).delete(id);
      tx.oncomplete = () => { d.close(); r(true); };
      tx.onerror = () => { d.close(); r(false); };
    });
  }
  const newId = () => Date.now() + '' + Math.floor(Math.random() * 1e3);
  const pad = x => String(x).padStart(2, '0');
  const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  // Float32 → Int16
  function toPcm(f) { const q = new Int16Array(f.length); for (let i = 0; i < f.length; i++) { const v = f[i] < -1 ? -1 : f[i] > 1 ? 1 : f[i]; q[i] = v * 32767; } return q; }

  // PCM Int16 → AudioBuffer; opciones: trim (quita silencio inicial), norm (normaliza a 0,9), max (segundos)
  function toBuffer(ctx, pcm, sr, o = {}) {
    let st = 0, n = pcm.length;
    if (o.trim) while (st < n - 1 && Math.abs(pcm[st]) < 655) st++;
    let len = n - st; if (o.max) len = Math.min(len, Math.floor(o.max * sr));
    const b = ctx.createBuffer(1, Math.max(1, len), sr), d = b.getChannelData(0);
    let pk = 0; for (let k = 0; k < len; k++) { d[k] = pcm[st + k] / 32768; const a = d[k] < 0 ? -d[k] : d[k]; if (a > pk) pk = a; }
    if (o.norm && pk > 0) for (let k = 0; k < len; k++) d[k] *= .9 / pk;
    return b;
  }

  // Graba la salida de un nodo como PCM mono Int16 (mezcla L+R). Devuelve {seconds, stop() → {pcm, sr}}
  function capture(ctx, node) {
    const sp = ctx.createScriptProcessor(4096, 2, 1), z = ctx.createGain(); z.gain.value = 0;
    sp.channelCountMode = 'explicit'; sp.channelCount = 2;
    const chunks = []; let n = 0, on = true;
    sp.onaudioprocess = e => {
      if (!on) return;
      const ib = e.inputBuffer, a = ib.getChannelData(0), b = ib.numberOfChannels > 1 ? ib.getChannelData(1) : a, q = new Int16Array(a.length);
      for (let i = 0; i < a.length; i++) { let v = (a[i] + b[i]) / 2; v = v < -1 ? -1 : v > 1 ? 1 : v; q[i] = v * 32767; }
      chunks.push(q); n += q.length;
    };
    node.connect(sp); sp.connect(z); z.connect(ctx.destination);
    return {
      get seconds() { return n / ctx.sampleRate; },
      stop() {
        on = false; try { node.disconnect(sp); } catch (e) {} sp.disconnect(); z.disconnect(); sp.onaudioprocess = null;
        const pcm = new Int16Array(n); let o = 0; for (const c of chunks) { pcm.set(c, o); o += c.length; }
        return { pcm, sr: ctx.sampleRate };
      }
    };
  }

  // Graba del micrófono mientras no se llame a stop(). Devuelve {stop() → Promise<{pcm, sr}|null>}
  async function mic(ctx) {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 } });
    const src = ctx.createMediaStreamSource(stream), sp = ctx.createScriptProcessor(4096, 1, 1), z = ctx.createGain(); z.gain.value = 0;
    const chunks = []; let n = 0;
    sp.onaudioprocess = e => { const q = toPcm(e.inputBuffer.getChannelData(0)); chunks.push(q); n += q.length; };
    src.connect(sp); sp.connect(z); z.connect(ctx.destination);
    return {
      stream, src,
      get seconds() { return n / ctx.sampleRate; },
      async stop() {
        sp.onaudioprocess = null; src.disconnect(); sp.disconnect(); z.disconnect(); stream.getTracks().forEach(t => t.stop());
        const pcm = new Int16Array(n); let o = 0; for (const c of chunks) { pcm.set(c, o); o += c.length; }
        return n ? { pcm, sr: ctx.sampleRate } : null;
      }
    };
  }

  const dateTxt = ms => { const d = new Date(ms); return `${d.getDate()} ${['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'][d.getMonth()]} · ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const durTxt = t => { const s = t.pcm.length / t.sr, m = Math.floor(s / 60); return m + ':' + pad(Math.floor(s % 60)); };

  // Hoja para elegir una grabación de la grabadora. Devuelve Promise<track|null>
  let cssDone = false;
  function css() {
    if (cssDone) return; cssDone = true;
    const s = document.createElement('style');
    s.textContent = `.es-sheet{position:fixed;inset:0;z-index:50;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center;font:16px/1.4 Inter,system-ui,sans-serif}
.es-box{background:#141416;color:#ececed;width:min(100%,560px);max-height:82%;border-radius:22px 22px 0 0;display:flex;flex-direction:column;padding:16px 16px calc(env(safe-area-inset-bottom) + 16px);-webkit-user-select:none;user-select:none}
.es-box header{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:10px}
.es-box h2{margin:0;font-size:22px;line-height:1.1}
.es-box p{margin:2px 0 0;color:#8e8f94;font-size:14px}
.es-x{min-width:44px;min-height:44px;border-radius:22px;border:1px solid #2e2f33;background:#1f2023;color:#ececed;font:inherit}
.es-l{list-style:none;margin:0;padding:0;overflow-y:auto;display:grid;gap:8px;touch-action:pan-y}
.es-l button{width:100%;min-height:58px;border:1px solid #2a2b2f;background:#1d1e21;color:#ececed;border-radius:14px;padding:10px 14px;text-align:start;font:inherit;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 12px;align-items:center}
.es-l b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.es-l span{color:#8e8f94;font-size:14px}
.es-l .es-a{grid-row:span 2;color:#ff6b3d;font-weight:700}
.es-e{color:#8e8f94;text-align:center;padding:30px 8px}`;
    document.head.append(s);
  }
  function elegir(opt = {}) {
    css();
    return new Promise(async done => {
      const list = (await all('grabadora', 'tracks')).filter(t => t.pcm && t.pcm.length).sort((a, b) => b.created - a.created);
      const el = document.createElement('div'); el.className = 'es-sheet';
      el.innerHTML = `<div class="es-box" role="dialog" aria-label="${esc(opt.titulo || 'Elegir grabación')}">
        <header><div><h2>${esc(opt.titulo || 'Elegir grabación')}</h2><p>${esc(opt.sub || 'De tu grabadora')}</p></div><button class="es-x" aria-label="Cerrar">✕</button></header>
        <ul class="es-l">${list.length ? list.map((t, i) => `<li><button data-i="${i}"><b>${esc(t.name || 'Grabación ' + (list.length - i))}</b><span class="es-a">${esc(opt.accion || 'Usar')}</span><span>${durTxt(t)} · ${dateTxt(t.created)}</span></button></li>`).join('') : '<li class="es-e">Aún no hay grabaciones. Graba algo con la grabadora.</li>'}</ul></div>`;
      const close = v => { el.remove(); done(v); };
      el.addEventListener('click', e => {
        if (e.target === el || e.target.closest('.es-x')) return close(null);
        const b = e.target.closest('[data-i]'); if (b) { const t = list[+b.dataset.i]; t.label = t.name || 'Grabación ' + (list.length - +b.dataset.i); close(t); }
      });
      document.body.append(el);
      el.querySelector('.es-x').focus();
    });
  }

  window.Estudio = {
    newId, esc, toPcm, toBuffer, capture, mic, elegir, dateTxt,
    // grabaciones de la grabadora (más recientes primero)
    grabaciones: () => all('grabadora', 'tracks').then(l => l.filter(t => t.pcm && t.pcm.length).sort((a, b) => b.created - a.created)),
    // guarda una grabación nueva en la grabadora
    guardar: ({ name, sr, pcm }) => put('grabadora', 'tracks', { id: newId(), sr, pcm, created: Date.now(), name: name || '', sent: false }),
    // envía una muestra al SAMPLER del groovebox
    alSinte: ({ id, name, sr, pcm }) => put('sinte-buzon', 'samples', { id: id || newId(), name, sr, pcm, created: Date.now(), sent: Date.now() }),
    db: { all, put, del }
  };
})();
