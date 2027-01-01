#!/usr/bin/env python3
# =========================================
# EL HISTÓRICO DE LA ESTANTERÍA, AÑO POR AÑO
# =========================================
# La estantería (web/estanteria/estanteria.html) enseña el año de ahora.
# Este script hace una página por año para el histórico:
#
#     web/estanteria/2026.html, web/estanteria/2027.html…
#
# y escribe esos años en el menú (mi rincón → estantería → histórico), en
# fragmentos/barra-lateral.html.
#
# QUÉ AÑOS: los que tienen algo con fecha en datos/mi_rincon/estanteria.json
# («terminado» o, si no hay, «empezado») y, siempre, el de ahora: así el
# 1 de enero ya existe su página, aunque esté vacía.
#
# CADA PÁGINA ES UNA COPIA DE estanteria.html con su título y su caja
# marcada con data-estanteria-anyo="2026": el JavaScript
# (scripts/paginas/estanteria.js) ve eso y solo enseña ese año. Si cambias
# estanteria.html (el texto de arriba, lo que sea), pasa esto otra vez y
# las del histórico salen iguales.
#
# No borra nunca nada: si un año se queda sin cosas, su página se queda
# (y sigue en el menú mientras sea el de ahora). Después hay que pasar
# actualizar-cabeceras.py (el menú nuevo en todas las páginas, y las
# cabeceras de las páginas nuevas); el editor y generadores ya lo hacen.
#
#     python herramientas/3-generadores/generar-estanteria.py
#     python herramientas/3-generadores/generar-estanteria.py --probar

import datetime as dt
import json
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
DATOS = RAIZ / "datos" / "mi_rincon" / "estanteria.json"
PAGINA = RAIZ / "web" / "estanteria" / "estanteria.html"
MENU = RAIZ / "fragmentos" / "barra-lateral.html"
MARCA_MENU = "data-estanteria-anyos"


def anyos_con_cosas():
    try:
        datos = json.loads(DATOS.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        datos = {}
    cosas = datos.get("cosas") if isinstance(datos, dict) else datos
    anyos = {dt.date.today().year}
    for cosa in cosas or []:
        if not isinstance(cosa, dict):
            continue
        fecha = (cosa.get("terminado") or cosa.get("empezado") or "").strip()
        m = re.match(r"^\d{1,2}-\d{1,2}-(\d{4})$", fecha)
        if m:
            anyos.add(int(m.group(1)))
    return sorted(anyos, reverse=True)


def pagina_del_anyo(base, anyo):
    texto = base
    texto = re.sub(r"<title>[^<]*</title>", f"<title>Estantería {anyo} · El Blog de Richi</title>", texto, count=1)
    texto = texto.replace('content="Estantería · El Blog de Richi"', f'content="Estantería {anyo} · El Blog de Richi"')
    texto = texto.replace("/web/estanteria/estanteria.html", f"/web/estanteria/{anyo}.html")
    # …menos los enlaces del menú, que tienen que seguir llevando a la
    # estantería de verdad (actualizar-cabeceras los vuelve a poner igual).
    texto = re.sub(r"<em>estantería</em>", f"<em>estantería {anyo}</em>", texto, count=1)
    texto = re.sub(
        r'(<p class="estanteria-intro">).*?(</p>)',
        lambda m: (m.group(1) + f"\n                Lo que leí, vi y jugué en {anyo}, mes a mes y con su nota de"
                   "\n                una a cinco estrellas. Lo de ahora mismo está en"
                   '\n                <a href="/web/estanteria/estanteria.html">la estantería</a>.'
                   "\n                Pulsa cualquier portada para leer lo que cuento de ella.\n            "
                   + m.group(2)),
        texto, count=1, flags=re.S)
    texto = texto.replace('<div class="estanteria" data-estanteria>',
                          f'<div class="estanteria" data-estanteria data-estanteria-anyo="{anyo}">', 1)
    return texto


def poner_en_el_menu(anyos, probar):
    texto = MENU.read_text(encoding="utf-8")
    marca = texto.find(MARCA_MENU)
    if marca == -1:
        print("  No encuentro el histórico de la estantería en el menú; lo dejo como está.")
        return False
    abre = texto.rfind("<div", 0, marca)
    cierra = texto.find("</div>", marca)
    sangria = re.search(r"\n([ \t]*)[^\n]*$", texto[:abre]).group(1)
    dentro = sangria + "    "
    nuevo = (f'<div class="submenu" {MARCA_MENU}>\n'
             + "".join(f'{dentro}<a href="/web/estanteria/{a}.html">{a}</a>\n' for a in anyos)
             + sangria)
    completo = texto[:abre] + nuevo + texto[cierra:]
    if completo == texto:
        return False
    if not probar:
        MENU.write_text(completo, encoding="utf-8", newline="\n")
    return True


def main():
    probar = "--probar" in sys.argv[1:]
    if not PAGINA.is_file():
        print(f"  No encuentro {PAGINA.relative_to(RAIZ)}.")
        return 1
    base = PAGINA.read_text(encoding="utf-8")
    anyos = anyos_con_cosas()
    print("  EL HISTÓRICO DE LA ESTANTERÍA\n")
    for anyo in anyos:
        destino = PAGINA.parent / f"{anyo}.html"
        nueva = pagina_del_anyo(base, anyo)
        antes = destino.read_text(encoding="utf-8") if destino.is_file() else None
        if antes == nueva:
            print(f"  = {anyo}: igual")
            continue
        if not probar:
            destino.write_text(nueva, encoding="utf-8", newline="\n")
        print(f"  {'✓' if antes is None else '~'} {anyo}: {'nueva' if antes is None else 'rehecha'}")
    if poner_en_el_menu(anyos, probar):
        print("  ✓ El menú (histórico) con: " + ", ".join(map(str, anyos)))
        print("    Pasa actualizar-cabeceras.py para que salga en todas las páginas.")
    return 0


if __name__ == "__main__":
    try:
        sys.stdout.reconfigure(errors="replace")
    except (AttributeError, ValueError):
        pass
    sys.exit(main())
