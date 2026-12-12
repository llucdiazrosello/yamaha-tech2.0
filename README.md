# FM·2.0 Synthesizer

Sintetizador FM para el navegador, inspirado en los sintetizadores digitales de los 80. Web Audio puro, sin dependencias, funciona offline.

- **`movil.html`** — teclado táctil multitoque (glissando, pitch/mod, octavas, nº de teclas).
- **`ordenador.html`** — toca con el teclado del PC (`Z S X D C…` / `Q 2 W 3 E…`) o un teclado MIDI USB (Chrome/Edge).
- **`index.html`** — página de inicio con las dos versiones.

20 sonidos (E.Piano, Brass, Strings, FM Bass, Organ, Bells, Pads, Leads…), chorus, delay y reverb.

## Desarrollo
El código está en `src/` (`core.js` y `core.css` compartidos). Tras editar, regenera los archivos autónomos:

```
python src/build.py
```
