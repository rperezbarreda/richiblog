#!/usr/bin/env python3
# =========================================
# A LA VISTA: ¿HA CAMBIADO ALGO QUE NO QUERÍAS?
# =========================================
# Hace capturas de las páginas principales del blog (en claro, en oscuro
# y en móvil) y las compara con las de la última vez que dijiste «así
# está bien». Lo que haya cambiado sale en un informe, con el antes y el
# después lado a lado y lo cambiado marcado en rojo.
#
#     python herramientas/4-comprobar/a-la-vista.py --referencia
#         saca las capturas y las guarda como «así está bien». Pásalo
#         cuando la web esté como quieres (por ejemplo, antes de tocar CSS).
#
#     python herramientas/4-comprobar/a-la-vista.py
#         saca las capturas de ahora, las compara y abre el informe en el
#         navegador (herramientas/4-comprobar/a-la-vista/informe.html).
#
#     python herramientas/4-comprobar/a-la-vista.py --solo home,blog
#         solo esas páginas (los nombres son los de PAGINAS, aquí abajo).
#
# NO CAMBIA NADA DE LA WEB: solo mira. Se monta su propio servidor local
# (en un puerto libre, solo para este ordenador) y lo cierra al acabar.
#
# QUÉ HACE FALTA: Pillow (ya lo usan las demás herramientas) y un
# navegador para hacer las capturas. Lo mejor es Playwright:
#
#     pip install playwright
#     python -m playwright install chromium
#
# Con él salen los tres modos (claro, oscuro y móvil), sin animaciones y
# con el mismo gato siempre en «gatin_random.exe», así que lo que cambie
# es de verdad. Sin él, usa el Edge o el Chrome que tengas instalado (sin
# instalar nada), pero solo en el tema de serie y con el gato al azar, así
# que esa ventanita puede salir como cambiada aunque no lo esté.
#
# Las capturas van en herramientas/4-comprobar/a-la-vista/, que no se
# sube a Neocities (está en herramientas/) ni a GitHub (.gitignore).

import argparse
import functools
import http.server
import json
import shutil
import socketserver
import subprocess
import sys
import tempfile
import threading
import webbrowser
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
CARPETA = Path(__file__).resolve().parent / "a-la-vista"
REFERENCIA = CARPETA / "referencia"
AHORA = CARPETA / "ahora"
INFORME = CARPETA / "informe.html"

# (nombre corto, dirección)
PAGINAS = [
    ("home", "/index.html"),
    ("blog", "/web/blog/diario.html"),
    ("entrada", "/web/blog/2026/noviembre/diario-del-bunker-de-kevin-brooks.html"),
    ("sobre-mi", "/web/sobre_mi/sobre_mi.html"),
    ("en-lo-que-ando", "/web/en_lo_que_ando/en_lo_que_ando.html"),
    ("estanteria", "/web/estanteria/estanteria.html"),
    ("recomendaciones", "/web/recomendaciones/recomendaciones.html"),
    ("santuarios", "/web/santuarios/index_santuarios.html"),
    ("contacto", "/web/contacto/contacto.html"),
    ("relatos", "/web/mis_movidas/relatos/index_relatos.html"),
    ("rol", "/web/mis_movidas/rol/index_rol.html"),
    ("campana", "/web/notas_rol/ragna/index_ragna.html"),
    ("npcs", "/web/notas_rol/ragna/npcs_ragna.html"),
    ("personajes", "/web/personajes/index_personajes.html"),
    ("accesibilidad", "/web/accesibilidad/accesibilidad.html"),
]

# (nombre, ancho, alto, tema guardado en richi-theme o None para el de serie)
MODOS_PLAYWRIGHT = [("claro", 1366, 900, "claro"), ("oscuro", 1366, 900, "oscuro"), ("movil", 390, 844, "claro")]
MODOS_NAVEGADOR = [("serie", 1366, 900, None), ("serie-movil", 390, 844, None)]

# Cuánto tiene que cambiar una captura (en % de sus píxeles) para contar.
# Con Playwright las capturas salen idénticas de una vez a otra, así que
# basta muy poco: quitar el redondeo de las esquinas ya cambia un 0,05%.
UMBRAL = 0.01

# Lo que se mete en cada página antes de que cargue (con Playwright): el
# tema, el aviso de la primera visita ya visto y un Math.random que da
# siempre lo mismo (el gato de gatin_random.exe, las frases…).
PREPARAR = """
(() => {
  try {
    if (%(tema)s) { localStorage.setItem('richi-theme', %(tema)s); }
    localStorage.setItem('richi-site-notice-dismissed', 'true');
    localStorage.setItem('richi-guestbook-notice-dismissed', 'true');
  } catch (e) {}
  let semilla = 12345;
  Math.random = () => { semilla = (semilla * 16807) %% 2147483647; return (semilla - 1) / 2147483646; };
})();
"""


class _Callado(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def servidor():
    """Un servidor local de la carpeta del blog, en un puerto libre."""
    manejador = functools.partial(_Callado, directory=str(RAIZ))
    socketserver.TCPServer.allow_reuse_address = True
    srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), manejador)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, "http://127.0.0.1:%d" % srv.server_address[1]


def con_playwright(base, paginas, destino):
    from playwright.sync_api import sync_playwright
    hechas = []
    with sync_playwright() as p:
        navegador = p.chromium.launch()
        for modo, ancho, alto, tema in MODOS_PLAYWRIGHT:
            ctx = navegador.new_context(viewport={"width": ancho, "height": alto}, reduced_motion="reduce",
                                        device_scale_factor=1)
            ctx.add_init_script(PREPARAR % {"tema": json.dumps(tema)})
            for nombre, url in paginas:
                pagina = ctx.new_page()
                pagina.set_default_timeout(15000)
                try:
                    pagina.goto(base + url, wait_until="networkidle")
                    pagina.wait_for_timeout(400)
                    archivo = destino / ("%s-%s.png" % (nombre, modo))
                    pagina.screenshot(path=str(archivo))
                    hechas.append(archivo.name)
                    print("  ✓ %s (%s)" % (nombre, modo), flush=True)
                except Exception as error:  # una página rota no para las demás
                    print("  ✗ %s (%s): %s" % (nombre, modo, str(error).splitlines()[0]), flush=True)
                pagina.close()
            ctx.close()
        navegador.close()
    return hechas


def navegador_instalado():
    candidatos = ["msedge", "chrome", "google-chrome", "chromium", "chromium-browser"]
    rutas = [
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    ]
    for c in candidatos:
        if shutil.which(c):
            return shutil.which(c)
    for r in rutas:
        if Path(r).is_file():
            return r
    return None


def con_navegador(base, paginas, destino, exe):
    hechas = []
    perfil = tempfile.mkdtemp(prefix="a-la-vista-")
    for modo, ancho, alto, _ in MODOS_NAVEGADOR:
        for nombre, url in paginas:
            archivo = destino / ("%s-%s.png" % (nombre, modo))
            orden = [exe, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--no-first-run",
                     "--force-prefers-reduced-motion", "--user-data-dir=" + perfil,
                     "--window-size=%d,%d" % (ancho, alto), "--virtual-time-budget=4000",
                     "--screenshot=" + str(archivo), base + url]
            try:
                subprocess.run(orden, capture_output=True, timeout=60, check=False)
            except (OSError, subprocess.TimeoutExpired) as error:
                print("  ✗ %s (%s): %s" % (nombre, modo, error), flush=True)
                continue
            if archivo.is_file():
                hechas.append(archivo.name)
                print("  ✓ %s (%s)" % (nombre, modo), flush=True)
            else:
                print("  ✗ %s (%s): el navegador no ha hecho la captura" % (nombre, modo), flush=True)
    shutil.rmtree(perfil, ignore_errors=True)
    return hechas


def capturar(destino, paginas):
    if destino.exists():
        shutil.rmtree(destino)
    destino.mkdir(parents=True)
    srv, base = servidor()
    try:
        try:
            import playwright  # noqa: F401
            print("  Haciendo las capturas con Playwright (claro, oscuro y móvil)…\n")
            return con_playwright(base, paginas, destino)
        except ImportError:
            exe = navegador_instalado()
            if not exe:
                print("  No encuentro ni Playwright ni Edge ni Chrome para hacer las capturas.")
                print("  Instala Playwright: pip install playwright && python -m playwright install chromium")
                return []
            print("  Sin Playwright: uso %s (solo el tema de serie y el móvil).\n" % Path(exe).name)
            return con_navegador(base, paginas, destino, exe)
    finally:
        srv.shutdown()


def comparar(nombres):
    from PIL import Image, ImageChops
    cambios, nuevas = [], []
    (CARPETA / "diferencias").mkdir(exist_ok=True)
    for nombre in sorted(nombres):
        antes, ahora = REFERENCIA / nombre, AHORA / nombre
        if not antes.is_file():
            nuevas.append(nombre)
            continue
        a = Image.open(antes).convert("RGB")
        b = Image.open(ahora).convert("RGB")
        if a.size != b.size:
            cambios.append((nombre, 100.0))
            continue
        diferencia = ImageChops.difference(a, b).convert("L").point(lambda v: 255 if v > 24 else 0)
        distintos = sum(diferencia.histogram()[255:])
        porcentaje = distintos * 100.0 / (a.width * a.height)
        if porcentaje >= UMBRAL:
            marcada = b.copy()
            rojo = Image.new("RGB", b.size, (230, 0, 60))
            marcada.paste(rojo, mask=diferencia)
            marcada = Image.blend(b, marcada, 0.6)
            marcada.save(CARPETA / "diferencias" / nombre)
            cambios.append((nombre, porcentaje))
    return cambios, nuevas


def escribir_informe(cambios, nuevas, total):
    filas = []
    for nombre, porcentaje in cambios:
        ruta = lambda carpeta: "%s/%s" % (carpeta, nombre)  # noqa: E731
        marcada = "diferencias/" + nombre if (CARPETA / "diferencias" / nombre).is_file() else ruta("ahora")
        filas.append(
            '<section><h2>%s <small>%s</small></h2><div class="tres">'
            '<figure><img src="%s" alt=""><figcaption>antes</figcaption></figure>'
            '<figure><img src="%s" alt=""><figcaption>ahora</figcaption></figure>'
            '<figure><img src="%s" alt=""><figcaption>lo cambiado, en rojo</figcaption></figure>'
            "</div></section>"
            % (nombre[:-4], "cambia el tamaño" if porcentaje >= 100 else "%.1f%% de la página" % porcentaje,
               ruta("referencia"), ruta("ahora"), marcada))
    resumen = ("Nada ha cambiado: las %d capturas son iguales que la referencia." % total if not cambios
               else "%d de %d capturas han cambiado." % (len(cambios), total))
    if nuevas:
        resumen += " %d no tenían referencia todavía (pasa --referencia para guardarlas)." % len(nuevas)
    INFORME.write_text(
        '<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>A la vista</title>'
        "<style>body{font-family:system-ui,sans-serif;margin:24px;background:#faf6ee;color:#241a12}"
        "h1{font-family:Georgia,serif;font-style:italic}section{margin:28px 0}"
        ".tres{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}"
        "img{width:100%%;border:1px solid #800c04;border-radius:6px}figure{margin:0}"
        "figcaption{font-family:monospace;font-size:.85rem}small{font-weight:400;color:#4c4236}</style>"
        "</head><body><h1>A la vista</h1><p>%s</p>%s</body></html>" % (resumen, "".join(filas)),
        encoding="utf-8")
    return resumen


def main():
    try:
        sys.stdout.reconfigure(errors="replace")
    except (AttributeError, ValueError):
        pass
    parser = argparse.ArgumentParser(description="Capturas de la web, comparadas con la última referencia.")
    parser.add_argument("--referencia", action="store_true", help="guardar las capturas como «así está bien»")
    parser.add_argument("--solo", help="solo estas páginas, separadas por comas")
    parser.add_argument("--sin-abrir", action="store_true", help="no abrir el informe en el navegador")
    args = parser.parse_args()

    paginas = PAGINAS
    if args.solo:
        pedidas = {x.strip() for x in args.solo.split(",") if x.strip()}
        paginas = [p for p in PAGINAS if p[0] in pedidas]
        if not paginas:
            print("  Ninguna de esas páginas está en la lista: " + ", ".join(p[0] for p in PAGINAS))
            return 1

    if args.referencia:
        hechas = capturar(REFERENCIA, paginas) if not args.solo else None
        if args.solo:
            # Solo esas: se rehacen en la referencia sin tocar las demás.
            REFERENCIA.mkdir(parents=True, exist_ok=True)
            hechas = capturar(AHORA, paginas)
            for nombre in hechas:
                shutil.copy2(AHORA / nombre, REFERENCIA / nombre)
        print("\n  ✓ Guardadas %d capturas como referencia («así está bien»)." % len(hechas or []))
        return 0

    if not REFERENCIA.is_dir() or not any(REFERENCIA.iterdir()):
        print("  Todavía no hay referencia. Pasa primero: python herramientas/4-comprobar/a-la-vista.py --referencia")
        return 1
    hechas = capturar(AHORA, paginas)
    if not hechas:
        return 1
    diferencias = CARPETA / "diferencias"
    if diferencias.exists():
        shutil.rmtree(diferencias)
    cambios, nuevas = comparar(hechas)
    resumen = escribir_informe(cambios, nuevas, len(hechas))
    print("\n  " + resumen)
    for nombre, porcentaje in cambios:
        print("     · %s" % nombre[:-4])
    print("\n  El informe: " + str(INFORME))
    if cambios and not args.sin_abrir:
        webbrowser.open(INFORME.as_uri())
    return 1 if cambios else 0


if __name__ == "__main__":
    sys.exit(main())
