# TECH·2.0 Groovebox

Groovebox para el navegador inspirada en el flujo de trabajo de las "music production studios" portátiles: batería, sintes, FM, sampler y secuenciador por pasos. Web Audio puro, sin dependencias, funciona offline. Proyecto no oficial, sin relación con ningún fabricante.

- **`movil.html`**: panel táctil multitoque (mejor en horizontal).
- **`ordenador.html`**: el panel completo; se toca con el teclado del PC, el ratón o un teclado MIDI USB (Chrome/Edge).
- **`index.html`**: página de inicio.
- **`grabadora/`**: grabadora de cinta de bolsillo, web instalable (PWA). Exporta MP3/WAV y envía grabaciones directamente al SAMPLER del groovebox. Ver `grabadora/CLAUDE.md`.
- **`sampler/`**: sampler de bolsillo (estilo EP-133): 4 grupos × 12 pads, secuenciador en directo, micro y grabaciones de la grabadora.
- **`efectos/`**: pad de efectos XY (estilo Kaoss Pad): 13 efectos sobre bucles, grabaciones o el micro.
- **`arpa/`**: arpa de acordes (estilo Omnichord): 36 acordes, placa de cuerdas, ritmos con bajo automático.
- **`comun/estudio.js`**: utilidades compartidas; todos los aparatos guardan en la grabadora y la leen. Ver `CLAUDE.md`.

## Qué tiene
- **11 pistas**: KICK, SNARE, CLAP, HAT 1, HAT 2, PERC 1, PERC 2 (batería sintetizada, 6 sonidos cada una), SYNTH 1 y SYNTH 2 (12 sonidos), DX (FM de 4 operadores, 8 algoritmos, 10 sonidos) y SAMPLER (7 pads, muestras incluidas + grabación con el micrófono).
- **Secuenciador**: 16 teclas de paso, 6 patrones por pista, 1/2/4/8 compases (PAGE), grabación en tiempo real (REC), swing, BPM 5–300.
- **Knobs de pista**: girar = cambiar patrón · pulsar = seleccionar · con MUTE / SOLO / DELETE = silenciar / solo / borrar.
- **Diseño de sonido**: 4 knobs con páginas (sonido, pitch/modo mono-poly-chord, pan, volumen · ataque, decay, filtro LP/HP, resonancia · reverb, delay, EQ · parámetros FM).
- **Efectos**: knob FX (reverb, delay, compresor, distorsión, flanger, ducker, lo-fi) en MASTER o SINGLE, sliders FX LEVEL, HIGH PASS y REPEATER, CLEAR FX, UNDO/REDO.
- **8 proyectos** (3 de ejemplo: House, Hip Hop, Techno) guardados en el navegador.

## Desarrollo
El código está en `src/` (`core.js` y `core.css` compartidos). Tras editar, regenera los archivos autónomos:

```
python src/build.py
```
