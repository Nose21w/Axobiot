#!/usr/bin/env python3
"""
Crea Axobiot-sin-internet.html: UN solo archivo con todo el juego adentro
(motor KAPLAY, main.js, sonidos y música). Se abre con doble click y
funciona sin internet, en la compu o en el celular.

Uso (cada vez que cambies main.js):   python3 crear-html-offline.py
"""
import base64
import pathlib

RAIZ = pathlib.Path(__file__).resolve().parent


def leer(ruta):
    return (RAIZ / ruta).read_text(encoding="utf-8")


def script_en_linea(codigo):
    # Un "</script>" dentro del código cerraría la etiqueta antes de tiempo
    return "<script>\n" + codigo.replace("</script", "<\\/script") + "\n</script>"


html = leer("index.html")
icono = base64.b64encode((RAIZ / "iconos/icono-192.png").read_bytes()).decode()

reemplazos = [
    # Motor del juego, la música y el juego, todo adentro del archivo
    ('<script src="lib/kaplay.js"></script>', script_en_linea(leer("lib/kaplay.js"))),
    ('<script src="main.js"></script>',
     script_en_linea(leer("musica.js")) + "\n  " + script_en_linea(leer("main.js"))),
    # Ícono incrustado; sin manifest ni service worker (no hacen falta sin internet)
    ('<link rel="manifest" href="manifest.json">\n', ""),
    ('<link rel="icon" href="iconos/icono-192.png">', f'<link rel="icon" href="data:image/png;base64,{icono}">'),
    ('<link rel="apple-touch-icon" href="iconos/icono-180.png">', f'<link rel="apple-touch-icon" href="data:image/png;base64,{icono}">'),
    ('<!-- Motor del juego: KAPLAY v4000 (copia local, funciona sin internet) -->',
     '<!-- Motor del juego: KAPLAY v4000 (licencia MIT) -->'),
]
for viejo, nuevo in reemplazos:
    if viejo not in html:
        raise SystemExit("No encontré en index.html: " + viejo)
    html = html.replace(viejo, nuevo, 1)

inicio = html.index("    // Guardar el juego en el celular para usarlo sin internet")
fin = html.index("    }\n", html.index('navigator.serviceWorker.register("sw.js")')) + len("    }\n")
html = html[:inicio] + html[fin:]

destino = RAIZ / "Axobiot-sin-internet.html"
destino.write_text(html, encoding="utf-8")
print(f"Listo: {destino.name} ({destino.stat().st_size / 1024 / 1024:.1f} MB)")
