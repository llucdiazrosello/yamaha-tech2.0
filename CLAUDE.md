# Estudio de bolsillo (repo `yamaha-tech2.0`)

Réplicas web de aparatos de música reales, hechas para el móvil y conectadas entre sí. Cada una copia el aspecto y el funcionamiento del original **sin usar su marca ni su logo** (serigrafías y títulos genéricos).

- Repo público `llucdiazrosello/yamaha-tech2.0`, servido con GitHub Pages en https://llucdiazrosello.github.io/yamaha-tech2.0/
- Todo en español (interfaz, ayuda, mensajes y respuestas al usuario).
- El usuario prueba en un **iPhone 14** (también Android). Cada aparato ocupa **toda la pantalla**, sin nada alrededor; la ayuda va en una página aparte que se abre con un botón «?».

## Aparatos

| Carpeta | Qué es | Inspirado en |
|---|---|---|
| `movil.html`, `ordenador.html` (código en `src/`, compilar con `python src/build.py`) | Groovebox TECH·2.0: 11 pistas, secuenciador, sampler | Yamaha SEQTRAK |
| `grabadora/` | Grabadora de cinta con disco para avanzar y retroceder (ver `grabadora/CLAUDE.md`) | Teenage Engineering TP-7 |
| `sampler/` | Sampler de bolsillo: 4 grupos (A–D) × 12 pads, secuenciador en directo con REC/PLAY, MIC (mantener un pad), GRAB. (carga de la grabadora), FX + fader, mezcla → grabadora | Teenage Engineering EP-133 K.O. II |
| `efectos/` | Pad de efectos XY: 13 efectos (filtros, delay, eco de cinta, reverb, flanger, ring mod, lo-fi, distorsión, repetidor, tono, freno), fuentes BUCLE / GRABACIÓN / MICRO, HOLD, TAP, REC → grabadora | Korg Kaoss Pad |
| `arpa/` | Arpa de acordes: 36 botones (12 notas por quintas × mayor/menor/7ª), placa de 13 cuerdas multitáctil, 4 timbres, sustain, 6 ritmos con bajo y acordes automáticos, REC → grabadora | Suzuki Omnichord |
| `index.html` | Portada con una tarjeta por aparato | — |

Cada aparato es una PWA independiente: `index.html` (todo en un archivo), `manifest.webmanifest`, `sw.js` (red primero, caché de respaldo; **sube la versión** al cambiar el shell) e `icons/` (180, 192, 512, generados con Playwright desde HTML).

## Cómo se conectan (`comun/estudio.js`)

Todos están en el mismo origen, así que comparten IndexedDB. `comun/estudio.js` (cargado con `<script src="../comun/estudio.js">`) expone `window.Estudio`:

- `grabaciones()` / `guardar({name, sr, pcm})` → base **`grabadora`**, store `tracks` (`{id, sr, pcm: Int16Array mono, created, name, sent}`). Es la "cinta" común: lo que se graba en cualquier aparato aparece en la grabadora, que recarga la lista al volver a primer plano.
- `alSinte({id, name, sr, pcm})` → base **`sinte-buzon`**, store `samples`, que el groovebox recoge al arrancar o al volver a primer plano (`loadInbox()` en `src/core.js`).
- `elegir({titulo, sub, accion})` → hoja inferior para escoger una grabación (devuelve la pista con `label` = su nombre o «Grabación N»).
- `capture(ctx, nodo)` graba la salida de un nodo; `mic(ctx)` graba del micro; `toBuffer(ctx, pcm, sr, {trim, norm, max})`; `toPcm(float32)`; `db.all/put/del`.

Otras bases propias: `sampler` / `pads` (sonidos de usuario por pad, id `grupo-pad`); estado en `localStorage` (`sampler-v1`, `efectos-v1`, `arpa-v1`).

Flujo típico: tocar en el arpa → REC → aparece en la grabadora → cargarlo en un pad del sampler o pasarlo por el pad de efectos → exportar MP3 o enviarlo al groovebox.

## Convenciones

- Audio con Web Audio puro, sin librerías (salvo lamejs para MP3 en la grabadora). Sonidos de serie sintetizados al vuelo u offline (`OfflineAudioContext`).
- El `AudioContext` se crea en el primer toque (`audio()`); en iOS el micro se cierra al terminar cada grabación para que el audio vuelva al altavoz.
- Layout: `.dev{position:fixed;inset:0}` con `env(safe-area-inset-*)`; en pantallas anchas (`min-aspect-ratio:7/10`) se centra con proporción de móvil. No usar `svh` (en Safari deja huecos). `touch-action:none` en el aparato; multitáctil con Pointer Events.
- Ayuda en `#ayuda` (el botón atrás de Android la cierra).
- Los botones de volumen físicos del iPhone **no** se pueden leer desde una web (ver `grabadora/CLAUDE.md`).

## Pruebas

`python3 -m http.server 8766` en la raíz del repo y Playwright con Chromium (`--use-fake-ui-for-media-stream --use-fake-device-for-media-stream`, permiso `microphone`, emulación `iPhone 14`). Multitáctil (arpa) con CDP `Input.dispatchTouchEvent`. Comprobar siempre que no haya errores de consola.

## Lo siguiente (acordado: en orden del aparato real más caro al más barato)

Precios orientativos del original (mercado de segunda mano / PVP, a finales de 2026):

1. **Caja de ritmos TR-808** (Roland) · original ~3.500–4.000 $ de segunda mano.
2. **Bajo ácido TB-303** (Roland) · original ~2.500 $ de segunda mano.
3. **Theremin** (Moog Etherwave) · ~700–900 $.
4. **Sampler de pads tipo MPC** (Akai MPC Sample) · unos cientos de dólares (precio sin verificar). Se solapa con `sampler/`.
5. **Grabadora de 4 pistas de casete** (Tascam Portastudio) · ~200–400 $ de segunda mano (sin verificar).
6. **Pocket Operator** (Teenage Engineering) · ~90 $ (sin verificar).
7. **Stylophone** (Dubreq) · ~40 $ (sin verificar).
