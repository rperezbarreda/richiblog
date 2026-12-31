#!/usr/bin/env python3
# =========================================
# GUARDAR EN GITHUB Y SUBIR A RICHI.BLOG, DE UNA VEZ
# =========================================
# Los dos últimos pasos de publicar, seguidos y sin preguntar nada:
#
#   1. guardar-en-github.py: el commit de lo cambiado y el push.
#   2. subir-neocities.py --sin-preguntar: sube a Neocities lo que haya
#      cambiado (nunca borra nada allí).
#
#     python herramientas/1-publicar/guardar-y-subir.py
#     python herramientas/1-publicar/guardar-y-subir.py --mensaje "Nueva entrada"
#
# Si lo de GitHub falla (sin internet, un choque…), para y no sube nada:
# así lo de la web y lo de GitHub no se separan. La clave de Neocities
# tiene que estar ya guardada (la pide subir-neocities.py la primera vez).
#
# Lo mismo está en el editor (Inicio y «Subir» → «Guardar y subir todo»),
# en el menú de texto y en «Guardar y subir a richi.blog.bat».

import argparse
import subprocess
import sys
from pathlib import Path

HERRAMIENTAS = Path(__file__).resolve().parents[1]
RAIZ = HERRAMIENTAS.parent


def pasar(script, *argumentos):
    print(f"\n  ---- {script} ----", flush=True)
    return subprocess.run([sys.executable, str(HERRAMIENTAS / script)] + list(argumentos),
                          cwd=RAIZ, check=False).returncode


def main():
    try:
        sys.stdout.reconfigure(errors="replace")
    except (AttributeError, ValueError):
        pass
    parser = argparse.ArgumentParser(description="Guarda en GitHub y sube a Neocities, de una vez.")
    parser.add_argument("--mensaje", help="el mensaje del commit")
    parser.add_argument("--sin-preguntar", action="store_true", help="no preguntar nada (para el editor)")
    args = parser.parse_args()

    guardar = ["--mensaje", args.mensaje] if args.mensaje else []
    if args.sin_preguntar:
        guardar.append("--sin-preguntar")
    if pasar("1-publicar/guardar-en-github.py", *guardar):
        print("\n  ✗ No se ha podido guardar en GitHub: no subo nada a Neocities.")
        return 1
    if pasar("1-publicar/subir-neocities.py", "--sin-preguntar"):
        print("\n  ✗ Guardado en GitHub, pero no se ha podido subir a Neocities.")
        return 1
    print("\n  ✓ Guardado en GitHub y subido a richi.blog.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
