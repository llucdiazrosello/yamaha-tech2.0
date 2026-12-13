// Convierte PCM mono Int16 a MP3 fuera del hilo principal (lamejs, LGPL: lib/lame.LICENSE.txt).
importScripts('lib/lame.min.js');
onmessage = e => {
  const { pcm, sr, kbps } = e.data;
  const enc = new lamejs.Mp3Encoder(1, sr, kbps || 192), out = [], B = 1152 * 32;
  for (let i = 0; i < pcm.length; i += B) {
    const b = enc.encodeBuffer(pcm.subarray(i, i + B));
    if (b.length) out.push(b);
    if ((i / B) % 8 === 0) postMessage({ p: i / pcm.length });
  }
  const f = enc.flush(); if (f.length) out.push(f);
  postMessage({ done: true, blob: new Blob(out, { type: 'audio/mpeg' }) });
};
