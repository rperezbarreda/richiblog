#!/usr/bin/env python3
# =========================================
# GUARDAR LO CAMBIADO EN GITHUB
# =========================================
# Hace de una vez lo que antes había que copiar comando a comando:
#
#     git add -A                  preparar todo lo cambiado
#     git commit -m "…"           guardarlo con su mensaje
#     git pull --rebase           traer lo que haya en GitHub y ponerlo debajo
#     git push                    subirlo
#
# CÓMO SE USA
# -----------
#     python herramientas/1-publicar/guardar-en-github.py
#         enseña lo cambiado y pregunta el mensaje (Enter: «Cambios del
#         31-12-2026») y si seguir.
#
#     python herramientas/1-publicar/guardar-en-github.py --mensaje "Nueva entrada"
#         con ese mensaje, sin preguntarlo.
#
#     python herramientas/1-publicar/guardar-en-github.py --solo wiki sitemap.xml
#         solo esos archivos o carpetas (lo demás que tengas a medias se
#         queda sin guardar, tal cual). Lo usa traer-y-guardar.py.
#
#     python herramientas/1-publicar/guardar-en-github.py --sin-preguntar
#         no pregunta nada (lo usan el editor y traer-y-guardar.py). Si
#         GitHub pide entrar, falla con un aviso en vez de quedarse
#         esperando: en Windows, la primera vez hazlo desde una ventana de
#         comandos, que el «Git Credential Manager» se acuerda después.
#
# Sube a la rama en la que estés (en el blog, main). Si algo sale mal NO
# deja nada a medias: si al traer lo de GitHub hay choques, lo deja como
# estaba antes de traerlo y te cuenta qué hacer. Tu commit sigue guardado
# aquí, en el ordenador, y no se pierde nada.
#
# Los mensajes de los commits, en español y sin «Co-Authored-By».

import argparse
import datetime as dt
import os
import subprocess
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]

# Sin paginador: que git no se pare a esperar una tecla.
ENTORNO = dict(os.environ, GIT_PAGER="cat")


def git(*args, tiempo=180):
    """(código, salida, error) de una orden de git en la carpeta del blog."""
    try:
        hecho = subprocess.run(["git"] + list(args), cwd=RAIZ, capture_output=True, text=True,
                               encoding="utf-8", errors="replace", timeout=tiempo, env=ENTORNO,
                               stdin=subprocess.DEVNULL)
    except FileNotFoundError:
        return 127, "", "No encuentro git en este ordenador."
    except subprocess.TimeoutExpired:
        return 124, "", "git ha tardado demasiado (¿sin internet?)."
    return hecho.returncode, hecho.stdout.rstrip(), hecho.stderr.strip()


def decir(texto=""):
    print("  " + texto if texto else "", flush=True)


def explicar_fallo_de_subida(error):
    bajo = error.lower()
    if "authentication" in bajo or "could not read username" in bajo or "terminal prompts disabled" in bajo \
            or "403" in bajo or "permission" in bajo:
        decir("GitHub no me deja entrar. Abre una ventana de comandos en la carpeta del blog y escribe:")
        decir("    git push")
        decir("La primera vez te pedirá entrar en GitHub; después ya se acuerda y esto irá solo.")
    elif "could not resolve host" in bajo or "unable to access" in bajo:
        decir("No llego a GitHub: ¿hay internet? Prueba otra vez en un rato.")
    else:
        decir("git ha dicho esto:")
        for linea in error.splitlines()[-8:]:
            decir("    " + linea)


def hay_algo_a_medias():
    """Una mezcla o un rebase sin terminar: mejor no tocar nada."""
    codigo, carpeta_git, _ = git("rev-parse", "--git-dir")
    if codigo:
        return False
    base = (RAIZ / carpeta_git) if not Path(carpeta_git).is_absolute() else Path(carpeta_git)
    return any((base / x).exists() for x in ("MERGE_HEAD", "rebase-merge", "rebase-apply"))


def resumen_de_cambios(lineas):
    que = {"M": "cambiado", "A": "nuevo", "D": "borrado", "R": "movido", "?": "nuevo"}
    cuenta = {}
    for l in lineas:
        clave = que.get((l[:2].strip() or "M")[0], "cambiado")
        cuenta[clave] = cuenta.get(clave, 0) + 1
    return ", ".join(f"{n} {k}{'s' if n != 1 else ''}" for k, n in cuenta.items())


def main():
    # Las consolas viejas de Windows no saben pintar ✓ y ✗: que salga otra
    # cosa en vez de romperse.
    try:
        sys.stdout.reconfigure(errors="replace")
    except (AttributeError, ValueError):
        pass
    parser = argparse.ArgumentParser(description="Guarda lo cambiado en GitHub (add, commit, pull y push).")
    parser.add_argument("--mensaje", help="el mensaje del commit")
    parser.add_argument("--sin-preguntar", action="store_true", help="no preguntar nada")
    parser.add_argument("--solo", nargs="+", metavar="RUTA", help="guardar solo estos archivos o carpetas")
    args = parser.parse_args()
    if args.sin_preguntar:
        # Si GitHub pidiera usuario y contraseña en la consola, se quedaría
        # colgado esperando a alguien que no está: mejor que falle y avise.
        ENTORNO["GIT_TERMINAL_PROMPT"] = "0"

    codigo, _, _ = git("rev-parse", "--git-dir")
    if codigo == 127:
        decir("No encuentro git en este ordenador. Se instala desde https://git-scm.com/downloads")
        return 1
    if codigo:
        decir("Esta carpeta no es un repositorio de git: no sé dónde guardarlo.")
        return 1
    codigo, rama, _ = git("symbolic-ref", "--short", "HEAD")
    if codigo or not rama:
        decir("No estás en ninguna rama (git dice «detached HEAD»). Cambia a main antes: git switch main")
        return 1
    if hay_algo_a_medias():
        decir("Hay una mezcla o un rebase de git sin terminar. Termínalo o deshazlo antes")
        decir("(git merge --abort o git rebase --abort) y vuelve a probar.")
        return 1

    rutas = ["--"] + args.solo if args.solo else []
    _, estado, _ = git("status", "--porcelain", "-uall", *rutas)
    lineas = [l for l in estado.splitlines() if l.strip()]

    if lineas:
        decir(f"Rama: {rama}. Hay {len(lineas)} archivo(s) cambiado(s): {resumen_de_cambios(lineas)}.")
        for l in lineas[:15]:
            decir("    " + l[3:])
        if len(lineas) > 15:
            decir(f"    … y {len(lineas) - 15} más.")
        mensaje = (args.mensaje or "").strip()
        if not mensaje and not args.sin_preguntar:
            por_defecto = "Cambios del " + dt.date.today().strftime("%d-%m-%Y")
            try:
                mensaje = input(f"\n  ¿Qué has cambiado? (Enter: «{por_defecto}»): ").strip()
            except (EOFError, KeyboardInterrupt):
                decir("\n  No he tocado nada.")
                return 1
            mensaje = mensaje or por_defecto
        mensaje = mensaje or "Cambios del " + dt.date.today().strftime("%d-%m-%Y")

        codigo, _, error = git("add", "-A", *rutas)
        if codigo:
            decir("No he podido preparar los cambios:")
            explicar_fallo_de_subida(error)
            return 1
        codigo, salida, error = git("commit", "-m", mensaje, *rutas)
        if codigo:
            decir("No he podido hacer el commit:")
            explicar_fallo_de_subida(error or salida)
            return 1
        decir(f"✓ Guardado aquí: «{mensaje}».")
    else:
        decir(f"Rama: {rama}. No hay nada cambiado que guardar.")

    # ¿Tiene esta rama dónde subirse?
    codigo, arriba, _ = git("rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{u}")
    tiene_arriba = codigo == 0 and bool(arriba)

    if tiene_arriba:
        decir("Trayendo lo último de GitHub…")
        codigo, _, error = git("pull", "--rebase", "--autostash")
        if codigo:
            git("rebase", "--abort")
            decir("✗ Lo de GitHub choca con lo tuyo en algún archivo: lo he dejado como estaba.")
            decir("Tu commit sigue guardado aquí. Para arreglarlo a mano: git pull, resuelve los")
            decir("archivos marcados con <<<<<<< y luego vuelve a pasar esto.")
            if error:
                decir("git ha dicho: " + error.splitlines()[-1])
            return 1
        _, por_subir, _ = git("rev-list", "--count", "@{u}..HEAD")
        if por_subir.strip() in ("", "0"):
            decir("✓ Todo estaba ya subido a GitHub.")
            return 0
        decir(f"Subiendo {por_subir} commit(s) a GitHub ({rama})…")
        codigo, _, error = git("push")
    else:
        decir(f"Subiendo la rama {rama} a GitHub por primera vez…")
        codigo, _, error = git("push", "-u", "origin", rama)

    if codigo:
        decir("✗ No se ha podido subir (lo tuyo sigue guardado aquí).")
        explicar_fallo_de_subida(error)
        return 1
    decir(f"✓ Subido a GitHub, en la rama {rama}.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
