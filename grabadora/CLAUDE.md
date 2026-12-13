# Grabadora — contexto del proyecto

Web app instalable (PWA) que replica la estética y el funcionamiento de una grabadora de cinta digital de bolsillo estilo Teenage Engineering TP-7: cuerpo de aluminio, disco motorizado que se arrastra para moverse por el audio, pantalla OLED y tres teclas de transporte.

- Vive en la carpeta `grabadora/` del repo **público** `llucdiazrosello/yamaha-tech2.0` (el del groovebox TECH·2.0). No tiene repo propio: se decidió no crear uno nuevo. La portada del repo (`index.html`) enlaza a ella.
- Primero se subió al repo privado `llucdiazrosello/tako` (carpeta `grabadora/`, commits `d24e2b0` y `5a7afb4`), pero Pages no funciona gratis en repos privados, así que se trasladó aquí. La copia de `tako` sobra y se puede borrar.
- URL: https://llucdiazrosello.github.io/yamaha-tech2.0/grabadora/
- Idioma de la interfaz y de las respuestas al usuario: español.

## Estado actual

- Código terminado, subido a `main` y probado en Chromium con micrófono simulado: grabar, reproducir, arrastrar el disco, avance/retroceso rápido, memo, persistencia tras recargar. Sin errores de consola. **No probado aún en un iPhone ni en un Android reales.**
- **Pendiente:** comprobar que GitHub Pages está activo en `yamaha-tech2.0` (Settings → Pages → Deploy from a branch → `main` / `(root)`; o `gh api -X POST repos/llucdiazrosello/yamaha-tech2.0/pages -f "source[branch]=main" -f "source[path]=/"`) y que el link abre en el móvil.
- Instalar en el móvil: iPhone → Safari → Compartir → Añadir a pantalla de inicio. Android → Chrome → ⋮ → Instalar aplicación.

## Archivos

| Archivo | Qué es |
|---|---|
| `index.html` | Toda la app: HTML + CSS + JS en un solo archivo, sin dependencias salvo Google Fonts (Inter, Space Mono). |
| `manifest.webmanifest` | PWA: `start_url`/`scope` = `./`, standalone, vertical, fondo `#121214`. |
| `mp3.js` | Worker que convierte a MP3 con `lib/lame.min.js` (lamejs 1.2.1, LGPL). |
| `sw.js` | Service worker propio (scope `/yamaha-tech2.0/grabadora/`), red primero y caché como respaldo. Caché `grabadora-v4`: **sube la versión** al cambiar archivos del shell. |
| `icons/` | `icon-180.png` (apple-touch-icon), `icon-192.png`, `icon-512.png` (maskable). Generados con Playwright desde HTML del disco. |

## Controles (mapeo del TP-7)

| Control | Acción |
|---|---|
| ● | Graba una pista nueva; ● o ■ para parar. En modo borrar, confirma. |
| ▶ | Reproduce / pausa. |
| ■ | Para (si ya está parado, vuelve a 0). Mantener 0,9 s → «¿borrar?» (● sí, ■ no). |
| − / + | Pista anterior / siguiente. |
| Disco | Arrastrar en círculo: horario = adelante, antihorario = atrás, con sonido de scratch. Si sonaba, al soltar sigue. 1 vuelta = 1,8 s de audio (33⅓ rpm). |
| Borde izquierdo (2 botones, donde están los de volumen del iPhone) | Mantener = cue ×8 adelante/atrás; toque corto = salto de 3 s. |
| Botones de volumen físicos | Teclas `AudioVolumeUp/Down` (y `VolumeUp/Down`) = cue adelante/atrás. Solo funciona si el navegador entrega esos eventos (algunos Android); en iPhone nunca. |
| Borde derecho (memo) | Mantener = graba al instante; soltar = para. |
| Teclado | ↑/↓ cue, espacio ▶, R ●, S ■, ←/→ pistas, Supr borrar, Esc cancelar. |
| Deslizar a la derecha (sobre el aparato, fuera del disco y los botones) | Abre la pantalla **Grabaciones** (`#grabaciones`); se cierra deslizando a la izquierda, con ✕ o con atrás. Cada grabación: ▶/pausa, barra para saltar, tocar el nombre = renombrar, **Enviar al sinte**, Descargar/Guardar MP3, WAV, Compartir, Borrar (dos toques). |
| Botón «?» (encima de +) | Abre la página de ayuda a pantalla completa (`#ayuda`; el botón atrás de Android la cierra). Dentro: instrucciones + Compartir pista (WAV vía `navigator.share` o descarga), Importar audio, Color (aluminio/negro, en `localStorage`). |

## Decisiones y límites

- **La pantalla entera es la grabadora**, sin nada más alrededor (petición expresa del usuario). Las instrucciones y los extras solo se ven en la página de ayuda. En móvil el aparato es `position:fixed; inset:0` (no usar `svh`: en Safari deja huecos) y el fondo de `html`/`body` y el `theme-color` son del mismo aluminio, para que no se vean bandas oscuras bajo las barras de Safari ni en las zonas seguras. Solo en pantallas anchas (`min-aspect-ratio: 7/10`) se centra con proporción fija. Los botones laterales sobresalen hacia dentro desde los bordes.
- **El cabezal se queda al final de lo grabado** al parar una grabación y al abrir la app (como una cinta real), para poder rebobinar con el borde izquierdo o el disco sin darle a play. ▶ desde el final vuelve a empezar desde 0.

- **Los botones de volumen físicos del iPhone NO se pueden leer desde una web** (ni en Safari ni como PWA instalada). Por eso los botones de cue están dibujados en el borde izquierdo, en la misma posición. La única vía real sería una app nativa iOS (Swift: `WKWebView` cargando esta página + KVO de `AVAudioSession.outputVolume` + `MPVolumeView` oculto para quitar el HUD y devolver el volumen al valor base tras cada pulsación). Requiere Mac + Xcode; no se ha hecho. La web ya expone el puente: `window.grabadora.vol(+1|-1)` (cada llamada alarga el cue 380 ms, pensado para pulsaciones repetidas), además de `.play()`, `.rec()`, `.stop()`.
- No se usa el nombre ni el logo de Teenage Engineering: la serigrafía pone «field recorder · 7». Copia de estética y funcionamiento, no de marca.
- El micrófono exige HTTPS: servirla por la wifi local con `http://IP` no permite grabar. Hace falta GitHub Pages (o cualquier hosting HTTPS).
- Un artifact de claude.ai tampoco sirve: el sandbox bloquea el micrófono.

## Exportar y enviar al sintetizador

- **MP3:** `mp3.js` es un Web Worker que codifica con lamejs (`lib/lame.min.js`, LGPL, sin modificar, licencia en `lib/lame.LICENSE.txt`) a 192 kbps mono. El blob se cachea en `t.mp3` (se borra al renombrar). **WAV:** 16 bit mono, función `wav(t)`.
- **Entrega del archivo:** en iPhone/iPad (`IOS`) siempre por la hoja de compartir (`navigator.share`, trae «Guardar en Archivos»), porque las descargas desde una PWA instalada fallan en iOS. En el resto, descarga con `<a download>`. «Compartir» fuerza la hoja de compartir. Nombre del archivo = nombre de la grabación sin acentos ni símbolos, o `grabacion-AAAAMMDD-HHMM`.
- **Enviar al sinte:** grabadora y groovebox (`../movil.html`, `../ordenador.html`) están en el mismo origen (`llucdiazrosello.github.io`), así que comparten IndexedDB. La grabadora pide un nombre (obligatorio), lo guarda y escribe `{id, name, sr, pcm, created, sent}` en la base **`sinte-buzon`**, store `samples` (mismo `id` que la pista: reenviar sustituye). Marca la pista con `sent: true` (etiqueta «en el sinte»).
- **Lado del groovebox** (`src/core.js`, `loadInbox()`; tras editar, `python src/build.py`): al arrancar el audio (`init()`) y cada vez que la página vuelve a primer plano lee el buzón, convierte cada muestra en `AudioBuffer` (recorta el silencio inicial y normaliza a 0,9) y la añade a `A.lib` con el nombre en mayúsculas y `ext: id`. Las nuevas o reenviadas (control en `localStorage['sinte-buzon-vistos']`) muestran «GRABADORA → PAD n» + nombre, seleccionan la pista SAMPLER y ponen la más reciente en el pad actual. Las demás se eligen girando SOUND en el SAMPLER.
- Ojo: los proyectos del groovebox guardan los pads por índice de `A.lib` (7 muestras de serie, luego las del buzón por fecha). No hay opción de quitar muestras del buzón para no desordenar esos índices.

## Cómo funciona por dentro (`index.html`)

- **Estado** `S`: `tracks`, `cur`, `pos` (segundos), `mode` (`stop | play | rec | cue | scrub | del`), `angle` del disco, `level`.
- **Almacenamiento:** IndexedDB `grabadora`, store `tracks` (`{id, sr, pcm: Int16Array mono, created}`). Si se cambia el formato, migrar: los usuarios ya tienen pistas guardadas.
- **Grabación:** `getUserMedia` sin cancelación de eco, supresión de ruido ni AGC → `ScriptProcessor(4096)` → trozos Int16. Los tracks del micro se paran al terminar (en iOS, si el micro sigue abierto, el audio sale por el auricular).
- **Reproducción:** `AudioBufferSourceNode`; para ir hacia atrás se usa una copia invertida del buffer (`t.rev`). La posición se calcula con el reloj: `p0 + dir·rate·(now − t0)` (`srcPos()`).
- **Scrub:** la velocidad angular del dedo se convierte en `playbackRate` (0,06–16) de una fuente que va por un `GainNode` aparte (`scrubG`); se reinicia si cambia el sentido o se desvía más de 90 ms; se silencia si el dedo para más de 70 ms.
- **Pantalla:** `<canvas>` dibujado a 240×120 lógicos en cada frame: icono de modo, nº de pista, kHz, tiempo grande, forma de onda (120 picos cacheados en `t.peaks`) con cabezal rojo, tiempo restante y vúmetro de 10 segmentos. LED encima: rojo = grabando, verde = reproduciendo, naranja = cue/scrub.
- Al ocultarse la app (`visibilitychange`) se para la grabación y la reproducción.

## Pruebas

Servir la raíz del repo (`python3 -m http.server 8765` en `yamaha-tech2.0/`) y abrir `http://localhost:8765/grabadora/` (localhost sí cuenta como seguro para el micro). Para Playwright: Chromium con `--use-fake-ui-for-media-stream --use-fake-device-for-media-stream`, permiso `microphone` y emulación `iPhone 13`.

## Ideas pendientes

- Probar en iPhone y Android reales (latencia del scrub, salida por altavoz tras grabar).
- App nativa iOS para usar los botones de volumen (ver arriba).
- Marcas dentro de una pista, ganancia de entrada.
- En el groovebox, un botón para cargar archivos de audio (ahora solo recibe lo que envía la grabadora).
