# Une core.css + core.js dentro de cada página -> archivos autónomos en la carpeta superior
import pathlib
here = pathlib.Path(__file__).parent
css = (here / 'core.css').read_text(encoding='utf8')
js = (here / 'core.js').read_text(encoding='utf8')
for name in ('movil.html', 'ordenador.html'):
    page = (here / name).read_text(encoding='utf8')
    out = page.replace('/*CORE_CSS*/', css).replace('/*CORE_JS*/', js)
    (here.parent / name).write_text(out, encoding='utf8')
    print('ok', name, len(out))
