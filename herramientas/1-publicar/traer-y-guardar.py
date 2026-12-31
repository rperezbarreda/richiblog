#!/usr/bin/env python3
# =========================================
# TRAER LO DE LOS OTROS REPOS Y GUARDARLO EN GITHUB
# =========================================
# Todo de una vez, sin preguntar nada por el camino:
#
#   1. Trae la wiki de Cralëa (traer-wiki.py: la rama main de wiki_cralea).
#   2. Trae la pantalla de máster (traer-pantalla-master.py).
#   3. Si ha cambiado algo, pasa el buscador y el sitemap, que son los que
#      cogen las páginas de la wiki.
#   4. Y lo guarda en GitHub (guardar-en-github.py), SOLO lo que ha traído:
#      si tenías otra cosa a medias, se queda sin guardar, como estaba.
#
#     python herramientas/1-publicar/traer-y-guardar.py
#     python herramientas/1-publicar/traer-y-guardar.py --solo-wiki
#     python herramientas/1-publicar/traer-y-guardar.py --wiki "C:\\ruta\\wiki_cralea"
#         la wiki de una copia que tengas en el ordenador, no de GitHub
#     python herramientas/1-publicar/traer-y-guardar.py --sin-guardar
#         (trae y genera, pero no hace el commit: para mirarlo antes)
#
# Lo mismo está en el editor (GitHub → «Traer la wiki y guardarlo») y en
# el menú de texto. NO sube nada a Neocities: eso sigue siendo aparte.

import argparse
import datetime as dt
import subprocess
import sys
from pathlib import Path

HERRAMIENTAS = Path(__file__).resolve().parents[1]
RAIZ = HERRAMIENTAS.parent

# Lo que tocan los pasos 1-3: es lo único que se guarda.
LO_TRAIDO = ["wiki", "pantalla-master", "datos/sitio/buscador.json", "sitemap.xml"]


def pasar(script, *argumentos):
    print(f"\n  ---- {script} ----", flush=True)
    return subprocess.run([sys.executable, str(HERRAMIENTAS / script)] + list(argumentos),
                          cwd=RAIZ, check=False).returncode


def ha_cambiado(rutas):
    try:
        hecho = subprocess.run(["git", "status", "--porcelain", "-uall", "--"] + rutas, cwd=RAIZ,
                               capture_output=True, text=True, encoding="utf-8", errors="replace")
    except FileNotFoundError:
        return True  # sin git no se puede saber: mejor generar
    return bool(hecho.stdout.strip())


def main():
    try:
        sys.stdout.reconfigure(errors="replace")
    except (AttributeError, ValueError):
        pass
    parser = argparse.ArgumentParser(description="Trae la wiki (y la pantalla de máster) y lo guarda en GitHub.")
    parser.add_argument("--solo-wiki", action="store_true", help="solo la wiki, no la pantalla de máster")
    parser.add_argument("--wiki", metavar="RUTA", help="traer la wiki de esta copia local y no de GitHub")
    parser.add_argument("--sin-guardar", action="store_true", help="no hacer el commit")
    parser.add_argument("--sin-preguntar", action="store_true", help="no preguntar nada (para el editor)")
    args = parser.parse_args()

    traidos = []
    if pasar("1-publicar/traer-wiki.py", *([args.wiki] if args.wiki else [])):
        print("\n  ✗ No he podido traer la wiki: paro aquí, sin guardar nada.")
        return 1
    traidos.append("la wiki de Cralëa")
    if not args.solo_wiki:
        if pasar("1-publicar/traer-pantalla-master.py"):
            print("\n  ✗ No he podido traer la pantalla de máster (la wiki sí está traída).")
        else:
            traidos.append("la pantalla de máster")

    if not ha_cambiado(["wiki", "pantalla-master"]):
        print("\n  ✓ Ya estaba todo al día: no hay nada nuevo que guardar.")
        return 0

    pasar("3-generadores/generar-buscador.py")
    pasar("3-generadores/generar-sitemap.py")

    if args.sin_guardar:
        print("\n  ✓ Traído y generado. No he hecho commit (--sin-guardar).")
        return 0

    mensaje = "Traída " + " y ".join(traidos) + " (" + dt.date.today().strftime("%d-%m-%Y") + ")"
    extra = ["--sin-preguntar"] if args.sin_preguntar else []
    return pasar("1-publicar/guardar-en-github.py", "--mensaje", mensaje, "--solo", *LO_TRAIDO, *extra)


if __name__ == "__main__":
    sys.exit(main())
