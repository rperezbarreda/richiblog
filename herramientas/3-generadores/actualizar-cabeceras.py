#!/usr/bin/env python3
# =========================================
# ESCRIBE EL BLOQUE DE CSS DE CADA PÁGINA
# =========================================
# Antes había un script (cargador-estilos.js) que, ya dentro del
# navegador, miraba la URL y escribía los <link> del CSS que esa página
# necesitaba. Funcionaba, pero costaba tiempo: el navegador tenía que
# pedir ese script y ejecutarlo ANTES de enterarse siquiera de que
# existía el CSS. Dos viajes de ida y vuelta al servidor antes de poder
# pintar nada, que en un móvil con mala cobertura eran ~200 ms de
# pantalla en blanco.
#
# Ahora los <link> van escritos en el <head> de cada página, así que el
# navegador los ve en cuanto le llega el HTML y los pide de inmediato.
# Los archivos de CSS siguen sueltos, uno por cosa, que es lo que hace
# que a partir de la segunda página casi todo salga de la caché.
#
# Para no tener que acordarse de qué lleva cada página, la lista se
# sigue decidiendo en UN SOLO SITIO: la función "hojas_de()" de aquí
# abajo. Esta herramienta la aplica a todas las páginas de golpe.
#
# TAMBIÉN PONE LA VERSIÓN ANTI-CACHÉ
# ----------------------------------
# El navegador se guarda el CSS y el JS para no volver a pedirlos, así
# que al subir cambios a Neocities quien ya había entrado en la web
# sigue viendo los viejos durante días. Por eso cada archivo va con su
# versión pegada a la dirección:
#
#     <link rel="stylesheet" href="/estilos/base.css?v=8f3a1c2d">
#
# Ese v= son los primeros ocho caracteres de un resumen (sha1) del
# CONTENIDO del archivo, así que cambia solo cuando el archivo cambia
# de verdad: el navegador se vuelve a bajar lo que has tocado y sigue
# usando de su caché todo lo demás.
#
# Esta herramienta escribe ese v= en dos sitios:
#   1. Los <link> del CSS y el <script> del cargador, en cada página.
#   2. La lista VERSIONES de scripts/cargador-scripts.js, que es de
#      donde salen los ?v= de los demás JS y de los fragmentos.
# Los JSON de datos/ no llevan v= a propósito: cambian cada vez que
# publicas algo y se piden con cache: "no-cache" (está explicado en
# cargador-scripts.js).
#
# CÓMO USARLO
# -----------
# Desde la carpeta raíz del sitio:
#
#     python3 herramientas/3-generadores/actualizar-cabeceras.py
#
# Te dice qué páginas ha cambiado y cuáles ya estaban bien. Si solo
# quieres ver qué haría, sin tocar nada:
#
#     python3 herramientas/3-generadores/actualizar-cabeceras.py --probar
#
# CUÁNDO HAY QUE EJECUTARLO
# -------------------------
#   - SIEMPRE ANTES DE SUBIR, si has tocado algún CSS o algún JS. Es lo
#     que hace que el cambio se vea en la web sin que nadie tenga que
#     hacer ctrl+F5.
#   - Cuando creas un archivo de CSS nuevo, o borras uno.
#   - Cuando cambias qué páginas usan qué (por ejemplo, si un día la
#     página de accesibilidad pasa a usar portada.css).
#   - Cuando añades un tipo de página que no existía.
# Publicar una entrada o un relato no necesita que te acuerdes:
# nuevo.py y publicar.py la pasan ellos solos (la página nueva
# necesita su bloque de CSS de todas formas). Y subir fotos o añadir
# algo al portfolio tampoco hace falta: eso solo cambia los JSON de
# datos/, que no llevan v= justamente por esto.
#
# NOTA: esta carpeta "herramientas" es solo para ti — no hace falta
# subirla a Neocities.

import sys
from pathlib import Path

# comun.py vive un piso más arriba, en herramientas/, y Python solo busca
# los imports en la carpeta del propio archivo. Sin esta línea, al estar
# esto dentro de una subcarpeta, "from comun import ..." no lo encuentra.
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "0-comun"))

import json
import hashlib
import re

from comun import APPS_APARTE, RAIZ, leer_texto, escribir_texto
# El CSS y el JS sin comentarios, que es lo que se sirve (ver ligero.py).
from ligero import sin_comentarios

# Las plantillas son páginas a medio hacer: no tienen URL propia, así
# que se les dice a mano qué tipo de página van a ser al copiarse.
PLANTILLAS = {
    "herramientas/plantillas/entrada-blog.html": "/web/blog/2026/enero/una-entrada.html",
    "herramientas/plantillas/entrada-relato.html": "/web/mis_movidas/relatos/un-relato.html",
    "herramientas/plantillas/archivo-anyo.html": "/web/blog/2026/index_2026.html",
    "herramientas/plantillas/sesion-rol.html": "/web/notas_rol/ragna/sesion-99.html",
    "herramientas/plantillas/npcs-rol.html": "/web/notas_rol/ragna/npcs_ragna.html",
    "herramientas/plantillas/campana-rol.html": "/web/notas_rol/ragna/index_ragna.html",
    "herramientas/plantillas/mapa-rol.html": "/web/notas_rol/ragna/mapa_mapamundi_de_ragna.html",
    "herramientas/plantillas/personajes-index.html": "/web/personajes/index_personajes.html",
    "herramientas/plantillas/personaje.html": "/web/personajes/un-personaje/un-personaje.html",
    "herramientas/plantillas/recetas-index.html": "/web/mis_movidas/recetas/index_recetas.html",
    "herramientas/plantillas/receta.html": "/web/mis_movidas/recetas/una-receta.html",
}

# Carpetas que no son el sitio, y las apps que van tal cual (comun.py).
FUERA = {"herramientas", "fragmentos"} | APPS_APARTE


# =========================================
# QUÉ CSS LLEVA CADA PÁGINA
# =========================================
# Esta es la única lista que hay que tocar. El orden importa: se
# escriben en el mismo orden en el <head>, y el de más abajo gana si dos
# dicen cosas distintas sobre lo mismo.

# Hojas que van al FINAL de la lista de cualquier página, después de las
# de su sección. Cuando dos reglas pesan lo mismo gana la que se carga
# después, así que aquí abajo va lo que tiene que poder con lo que haya
# puesto cualquier página.
#
# Por ahora solo las ventanas que se plieguen: plegar una consiste en
# esconder todo lo que no sea su barra de título, y eso tiene que ganarle
# al display (flex, grid, block...) que su página le haya dado a esos
# trozos. Así se consigue sin inflar los selectores ni usar !important,
# que en esta web no aparece en ningún archivo.
ULTIMAS = [
    "/estilos/componentes/ventanas-plegables.css",
    # Cómo sale la web en papel. Va aquí abajo porque tiene que poder
    # con el estilo de cualquier página: en papel se quita el menú, los
    # botones y los fondos, salga de donde salga.
    "/estilos/componentes/impresion.css",
    # Y lo último de lo último: el mando de "dejarlo todo quieto". Tiene
    # que poder parar CUALQUIER animación o transición de cualquier
    # página, así que estando al final le gana a todas sin tener que
    # inflar sus selectores ni usar !important.
    "/estilos/componentes/sin-movimiento.css",
]


def hojas_de(ruta):
    """ruta es la dirección pública de la página, tal cual sale en la
    barra del navegador: "/index.html", "/web/blog/diario.html"..."""
    hojas = [
        # Base: la necesita cualquier página del sitio.
        "/estilos/base.css",
        "/estilos/base.responsive.css",
        "/estilos/componentes/visor-imagenes.css",
        # El aviso emergente es un componente: va en la base (como el
        # visor) para que cualquier página pueda montar uno sin tener
        # que acordarse de tocar esta lista.
        "/estilos/componentes/aviso.css",
        "/estilos/componentes/aviso.responsive.css",
        # Igual: la cabecera de ventana falsa (−■✕) se usa en tarjetas
        # de casi todas las páginas.
        "/estilos/componentes/cabecera-ventana.css",
        # Botón flotante de "volver arriba": solo se ve en móvil (lo
        # decide el propio CSS), pero lo puede necesitar cualquier
        # página, el 404 incluido.
        "/estilos/componentes/subir.css",
        # El botón "Aa" que abre la ventana de accesibilidad: va
        # flotando en una esquina de cualquier página.
        "/estilos/componentes/ajustes.css",
    ]

    es_portada = ruta in ("/", "/index.html")
    es_sobre_mi = "/sobre_mi/" in ruta
    es_contacto = "/contacto/" in ruta
    es_blog = "/blog/" in ruta
    es_santuarios = "/santuarios/" in ruta
    es_rol = "/mis_movidas/rol/" in ruta
    es_relatos = "/mis_movidas/relatos/" in ruta
    # Las recetas: el índice (buscador y filtros) y cada receta.
    es_recetas = "/mis_movidas/recetas/" in ruta
    # Las notas de las partidas de rol: el índice de una campaña y las
    # notas de cada partida. Las dos llevan la misma hoja, así que aquí no
    # hace falta distinguirlas (en scripts_de sí: el JavaScript solo lo
    # necesita el índice).
    # El MAPAMUNDI DE UNA CAMPAÑA (mapa_<clave>.html, lo escribe
    # generar-mapas-rol.py): es un mapa como los de la wiki, con lo suyo
    # (mundo.css y mundo-mapa.css), y NO una página del cuaderno.
    es_mapa_rol = bool(re.search(r"/notas_rol/[^/]+/mapa_[^/]+\.html$", ruta))
    es_notas_rol = "/notas_rol/" in ruta and not es_mapa_rol
    # La página de npcs de una campaña: la rejilla de tokens. Lleva lo
    # de las notas de rol MÁS su propia hoja y la de los filtros, que son
    # los mismos botones del archivo del blog y del portfolio.
    es_npcs_rol = bool(re.search(r"/notas_rol/[^/]+/npcs_[^/]+\.html$", ruta))
    # El índice de una campaña: la ficha, el botín y las misiones. Lleva
    # el papel del post-it (las misiones) y la ventana que se abre encima.
    es_campana_rol = bool(re.search(r"/notas_rol/[^/]+/index_[^/]+\.html$", ruta))
    # Las notas de una partida: lo que NO es el índice de la campaña ni el
    # la página de npcs. Son las únicas que llevan post-it.
    es_sesion_rol = (
        es_notas_rol
        and not es_npcs_rol
        and not re.search(r"/notas_rol/[^/]+/index_[^/]+\.html$", ruta)
    )
    # Mis personajes (mis OC): el índice y la ficha de cada uno. Van
    # aparte de las notas de rol y de la wiki, con su propia hoja.
    es_personajes = "/web/personajes/" in ruta
    es_accesibilidad = "/accesibilidad/" in ruta
    es_changelog = "/changelog/" in ruta
    es_mapa = "/mapa/" in ruta
    es_buscar = "/buscar/" in ruta
    es_recomendaciones = "/recomendaciones/" in ruta
    # La estantería (lo que leo, veo y juego, con nota): marcos propios y
    # la ventana modal de siempre para la ficha de cada cosa.
    es_estanteria = "/estanteria/" in ruta
    # "En lo que ando": cuatro bloques y uno de ellos es el post-it de los
    # pendientes, el mismo que el de las notas de una partida. De ahí que
    # lleve el componente del post-it sin ser una página de rol.
    es_ando = "/en_lo_que_ando/" in ruta
    # (La wiki de Cralëa ya no es del blog: va tal cual en wiki/, copiada
    # de su repo, y no pasa por aquí. Ver APPS_APARTE en comun.py.)
    es_404 = ruta.endswith("/not_found.html")
    # La página de un reto de escritura: vive en una subcarpeta de
    # relatos/ y se llama index_<loquesea>.html. No es una página de
    # lectura (no lleva un texto dentro) ni el listado de relatos.
    es_reto = bool(re.search(r"/mis_movidas/relatos/[^/]+/index_[^/]+\.html$", ruta))

    # Páginas de lectura: una entrada del blog (no el archivo del año ni
    # el diario) o un relato (no su índice). Son las únicas que
    # necesitan los estilos del texto que se escribe dentro.
    es_lectura = (
        (re.search(r"/blog/\d+/", ruta) and not re.search(r"/index_\d+\.html$", ruta))
        or (es_relatos and not ruta.endswith("/index_relatos.html") and not es_reto)
    )

    if es_404:
        # El 404 no lleva barra lateral, así que se corta aquí.
        return hojas + ["/estilos/paginas/no-encontrada.css"] + ULTIMAS

    if es_lectura:
        hojas.append("/estilos/componentes/texto-entrada.css")
        # El tiempo de lectura y el índice de apartados: los monta
        # scripts/componentes/lectura.js en estas mismas páginas.
        hojas.append("/estilos/componentes/lectura.css")

    if es_portada:
        hojas += [
            "/estilos/paginas/portada.css",
            "/estilos/paginas/portada.responsive.css",
            "/estilos/componentes/frases.css",
        ]
    elif es_sobre_mi:
        hojas += [
            "/estilos/paginas/portada.css",
            "/estilos/paginas/sobre-mi.css",
            "/estilos/paginas/sobre-mi.responsive.css",
            # El d20 que rueda al pulsar una estadística.
            "/estilos/componentes/dados-3d.css",
        ]
    elif es_contacto:
        hojas += [
            "/estilos/paginas/portada.css",
            "/estilos/paginas/contacto.css",
            "/estilos/paginas/contacto.responsive.css",
        ]
    elif es_blog:
        hojas += [
            "/estilos/paginas/blog.css",
            "/estilos/paginas/blog.responsive.css",
        ]
        # El buscador, solo en el archivo del año: es la única página
        # del blog que lleva un listado que filtrar.
        if re.search(r"/index_\d+\.html$", ruta):
            hojas.append("/estilos/componentes/buscador.css")
    elif es_santuarios:
        hojas += [
            "/estilos/paginas/santuarios.css",
            "/estilos/paginas/santuarios.responsive.css",
        ]
    elif es_rol:
        hojas += [
            "/estilos/paginas/mis-movidas.css",
            "/estilos/paginas/mis-movidas.responsive.css",
            # La ventana de filtros (filtros.lst) la comparten rol y
            # relatos, así que va en su propio archivo de componente. El
            # buscador, igual: lo llevan estas dos y el archivo del blog.
            "/estilos/componentes/filtros.css",
            "/estilos/componentes/filtros.responsive.css",
            "/estilos/componentes/buscador.css",
        ]
    elif es_recetas:
        hojas += [
            "/estilos/paginas/recetas.css",
            "/estilos/paginas/recetas.responsive.css",
        ]
        # El índice, con el buscador y los filtros de los relatos y el
        # portfolio de rol.
        if ruta.endswith("/index_recetas.html"):
            hojas += [
                "/estilos/componentes/filtros.css",
                "/estilos/componentes/filtros.responsive.css",
                "/estilos/componentes/buscador.css",
            ]
    elif es_notas_rol:
        # Las dos páginas de una campaña (su índice y las notas de cada
        # partida) comparten hoja: tienen la mitad de las piezas en común
        # y separarlas serían dos archivos de 200 líneas con lo mismo
        # dentro. Nada de relatos.css ni de texto-entrada.css: las hojas
        # del cuaderno se dibujan solas, con sus propios renglones.
        hojas += ["/estilos/paginas/notas-rol.css"]
        # El post-it va entre las dos, exactamente donde estaba cuando
        # vivía dentro de notas-rol.css: el responsive lo pisa en el móvil
        # (le quita el giro), así que tiene que cargarse después.
        #
        # Lo llevan las notas de una partida (la nota de cosas pendientes
        # que va al lado del cuaderno) y el índice de la campaña, que usa
        # el mismo papel amarillo para la ventana de las misiones.
        if es_sesion_rol or es_campana_rol:
            hojas += ["/estilos/componentes/postit.css"]
        hojas += ["/estilos/paginas/notas-rol.responsive.css"]
        # La ventana que se abre encima: la ficha de un NPC en la página de
        # npcs, y la ficha de un personaje, el botín y las misiones en el
        # índice de la campaña. Y en las notas de una partida, la ficha de
        # quien se pulse en el texto (un NPC o uno de la mesa).
        #
        # Y la lupa, que es la imagen a pantalla completa: el retrato de un
        # NPC y las fotos de los objetos del botín.
        hojas += [
            "/estilos/componentes/ventana-modal.css",
            "/estilos/componentes/ventana-modal.responsive.css",
            "/estilos/componentes/lupa.css",
        ]
        # La hoja de los npcs: su página, y las notas de una partida, que
        # abren la misma ficha de NPC al pulsar un nombre.
        if es_npcs_rol or es_sesion_rol:
            hojas += [
                "/estilos/paginas/npcs-rol.css",
                "/estilos/paginas/npcs-rol.responsive.css",
            ]
        if es_npcs_rol:
            hojas += [
                "/estilos/componentes/filtros.css",
                "/estilos/componentes/filtros.responsive.css",
                # El buscador de la rejilla, el mismo que el archivo del
                # blog, los relatos y el portfolio.
                "/estilos/componentes/buscador.css",
            ]
    elif es_reto:
        # La página del reto no usa nada de relatos.css: es una rejilla
        # de días, no un listado ni un texto.
        hojas += [
            "/estilos/paginas/reto.css",
            "/estilos/paginas/reto.responsive.css",
        ]
    elif es_relatos:
        hojas += [
            "/estilos/paginas/relatos.css",
            "/estilos/paginas/relatos.responsive.css",
        ]
        # Solo el listado lleva filtros; una página de lectura no. Y
        # también la tarjeta del reto, que vive ahí arriba.
        if ruta.endswith("/index_relatos.html"):
            hojas += [
                "/estilos/componentes/filtros.css",
                "/estilos/componentes/filtros.responsive.css",
                "/estilos/componentes/buscador.css",
                "/estilos/paginas/reto.css",
                "/estilos/paginas/reto.responsive.css",
            ]
    elif es_personajes:
        # Marcos propios. La lupa de las fotos (la del retrato y la de la
        # galería) es el visor de la base: no hace falta nada más.
        hojas += [
            "/estilos/paginas/personajes.css",
            "/estilos/paginas/personajes.responsive.css",
            "/estilos/componentes/dados-3d.css",
        ]
        # El índice lleva el filtro de etiquetas (el de los relatos).
        if ruta.endswith("/index_personajes.html"):
            hojas += [
                "/estilos/componentes/filtros.css",
                "/estilos/componentes/filtros.responsive.css",
            ]
    elif es_accesibilidad:
        # Sin portada.css: esta página no usa nada de la portada, se
        # dibuja sus propios marcos (ver el comentario de .acc-bloque).
        hojas.append("/estilos/paginas/accesibilidad.css")
    elif es_changelog:
        # Igual que accesibilidad: marcos propios, nada de portada.css.
        hojas.append("/estilos/paginas/changelog.css")
    elif es_estanteria or es_recomendaciones:
        # Las recomendaciones también son baldas: las pinta
        # scripts/paginas/estanteria.js (data-estanteria-modo).
        hojas += [
            "/estilos/paginas/estanteria.css",
            "/estilos/componentes/ventana-modal.css",
            "/estilos/paginas/estanteria.responsive.css",
            "/estilos/componentes/ventana-modal.responsive.css",
        ]
    elif es_mapa_rol:
        # Marcos propios (mundo.css: la página de un mapa) y lo del mapa
        # (el zoom, las capas y el dibujo).
        hojas += [
            "/estilos/paginas/mundo.css",
            "/estilos/paginas/mundo-mapa.css",
            "/estilos/paginas/mundo.responsive.css",
            "/estilos/paginas/mundo-mapa.responsive.css",
        ]
    elif es_ando:
        # Marcos propios, como el changelog o las recomendaciones. Y el
        # post-it, que aquí es un bloque más de la rejilla.
        hojas += [
            "/estilos/paginas/en-lo-que-ando.css",
            "/estilos/componentes/postit.css",
            "/estilos/paginas/en-lo-que-ando.responsive.css",
        ]
    elif es_mapa:
        hojas += [
            "/estilos/paginas/mapa.css",
            # La tabla se puede filtrar con el mismo buscador que el
            # archivo del blog, los relatos y el portfolio de rol.
            "/estilos/componentes/buscador.css",
        ]

    # El resto de páginas de contenido siempre llevan barra lateral.
    hojas += [
        "/estilos/componentes/barra-lateral.css",
        "/estilos/componentes/barra-lateral.responsive.css",
        # La lupa del menú y su ventana de buscar viven dentro de esa
        # barra, así que van con ella. Aquí abajo y no en la base porque
        # el 404 se sale antes: no tiene menú, y cargarle estos estilos
        # sería pedirle 3 KB para nada.
        "/estilos/paginas/buscar.css",
    ]
    return hojas + ULTIMAS


# =========================================
# QUÉ JS LLEVA CADA PÁGINA
# =========================================
# Esta lista vivía dentro de scripts/cargador-scripts.js: ese archivo
# miraba la URL ya dentro del navegador y escribía los <script> que
# tocaban. Funcionaba, pero costaba caro y por la misma razón que costó
# el CSS en su día: el navegador no se entera de que existen esos
# scripts hasta que ha pedido el cargador y lo ha ejecutado.
#
# Medido con la red frenada (3G rápido, 150 ms de ida y vuelta) y el
# móvil haciendo como que va lento:
#
#   - Los scripts de la página no empezaban a pedirse hasta los 814 ms.
#     Escritos aquí se piden a los 190, con el CSS.
#   - La barra lateral tardaba 1,5 s en aparecer, porque su archivo
#     (barra-lateral.js) era uno de esos y encima tiene que pedir
#     después el trozo de HTML.
#
# "defer" no retrasa el pintado, que era el argumento de antes, pero sí
# retrasa TODO lo demás: el menú, los botones de las ventanas, el mando
# de accesibilidad. Esos 600 ms se notan.
#
# El orden importa y es el mismo de antes: unos cuantos scripts esperan
# a que otro haya montado algo (los −■✕ antes de plegar, el buscador
# antes del listado que avisa). Los comentarios de cada tramo explican
# cuál y por qué.
#
# De paso se arregla un apaño: el cargador tenía que adivinar el tipo de
# página quitándole el ".html" a la URL, porque Neocities sirve las
# páginas con y sin extensión y por el camino se quedaba alguna sin su
# JS. Aquí eso no puede pasar: cada página lleva escrito el suyo.


def scripts_de(ruta):
    """Igual que hojas_de(), pero con el JS. "ruta" es la dirección
    pública de la página: "/index.html", "/web/blog/diario.html"..."""
    # Sin ".html" ni barra final, que es como se escribían las
    # comprobaciones cuando esto vivía en el navegador.
    camino = re.sub(r"\.html$", "", ruta).rstrip("/") or "/"

    es_portada = camino in ("/", "/index")
    es_sobre_mi = "/sobre_mi/" in camino
    es_contacto = "/contacto/" in camino
    es_archivo_blog = bool(re.search(r"/blog/\d+/index_\d+$", camino))
    es_diario = camino.endswith("/blog/diario")
    es_rol = "/mis_movidas/rol/" in camino
    es_lista_relatos = camino.endswith("/mis_movidas/relatos/index_relatos")
    es_lista_recetas = camino.endswith("/mis_movidas/recetas/index_recetas")
    es_receta = "/mis_movidas/recetas/" in camino and not es_lista_recetas
    # La página de un reto de escritura: una subcarpeta de relatos/ con
    # su propio index_. Se mira ANTES que es_lectura, que si no se la
    # traga (está dentro de relatos/ y no es el listado).
    es_reto = bool(re.search(r"/mis_movidas/relatos/[^/]+/index_[^/]+$", camino))
    # El índice de una campaña de rol: ahí se pinta la ficha y la lista de
    # sesiones. Las notas de una partida son HTML escrito a mano y no
    # necesitan ningún script propio.
    es_campana_rol = bool(re.search(r"/notas_rol/[^/]+/index_[^/]+$", camino))
    # El mapamundi de una campaña: un mapa como los de la wiki.
    es_mapa_rol = bool(re.search(r"/notas_rol/[^/]+/mapa_[^/]+$", camino))
    # Y las notas de una partida: ahí el script pliega las escenas y
    # marca las cosas pendientes. La página funciona sin él —las escenas
    # las pliega el navegador solo, que son <details>—, pero con él se
    # pueden plegar todas de golpe y marcar las casillas.
    # La página de npcs: se mira ANTES que las notas de una partida,
    # que si no se lo traga (está dentro de notas_rol/ y no es el índice)
    # y acabaría cargando el script del cuaderno, que allí no pinta nada.
    es_npcs_rol = bool(re.search(r"/notas_rol/[^/]+/npcs_[^/]+$", camino))
    es_sesion_rol = ("/notas_rol/" in camino and not es_campana_rol
                     and not es_npcs_rol and not es_mapa_rol)
    # Solo las fichas de cada gato: el índice de santuarios no tiene
    # galería.
    es_ficha_santuario = bool(re.search(r"/santuarios/[^/]+/[^/]+$", camino))
    es_404 = camino.endswith("/not_found")
    # La ficha de uno de mis personajes (no el índice): las pestañas.
    es_ficha_personaje = bool(re.search(r"/web/personajes/[^/]+/[^/]+$", camino))
    es_changelog = "/changelog/" in camino
    es_mapa = "/mapa/" in camino
    es_buscar = "/buscar/" in camino
    es_recomendaciones = "/recomendaciones/" in camino
    es_estanteria = "/estanteria/" in camino
    es_ando = "/en_lo_que_ando/" in camino
    # Páginas de lectura: una entrada del blog (no el archivo del año)
    # o un relato (no su índice). Ahí va la ventana de "sigue leyendo".
    es_lectura = bool(
        (re.search(r"/blog/\d+/", camino) and not es_archivo_blog)
        or (
            "/mis_movidas/relatos/" in camino
            and not es_lista_relatos
            and not es_reto
        )
    )

    if es_404:
        # El 404 no lleva barra lateral ni componentes de navegación.
        return [
            # Lo primero: si lo pedido es una dirección vieja de algo que
            # se ha movido (la wiki, que ahora está en /wiki/), se va a la nueva.
            "/scripts/paginas/redirecciones.js",
            # El botón Aa y su ventana (fragmentos/ajustes.html, que el
            # 404 pide suelto: no tiene menú). tema.js antes, que los
            # botones del color de tema son suyos.
            "/scripts/tema.js",
            "/scripts/componentes/ajustes.js",
            "/scripts/componentes/botones-ventana.js",
            # Después de botones-ventana.js: este monta el mando de
            # plegar sobre las barras de título, y los −■✕ de dentro los
            # pone el otro. En el 404 la ventanita del gatete ASCII
            # también se pliega; los −■✕ grandes de la pantalla entera
            # no, que esos no tienen barra (siguen soltando brillos).
            "/scripts/componentes/ventanas-plegables.js",
            "/scripts/componentes/rastro-cursor.js",
            "/scripts/componentes/chispas-botones.js",
            "/scripts/componentes/enlaces-fuera.js",
            "/scripts/componentes/subir.js",
            "/scripts/componentes/teclado-scroll.js",
        ]

    # Base: la necesita cualquier página de contenido del sitio.
    js = [
        "/scripts/componentes/cargador-fragmentos.js",
        "/scripts/componentes/barra-lateral.js",
        # Vive dentro de la barra lateral, así que lo lleva cualquier
        # página que la tenga (el 404 sale antes, arriba).
        "/scripts/componentes/gatin-random.js",
        "/scripts/tema.js",
        # La ventana de accesibilidad, que es donde viven el tamaño del
        # texto, la separación entre líneas, la letra, el tema, la voz y
        # los efectos. Su HTML está en fragmentos/ajustes.html, que va
        # dentro del menú (y suelto en el 404, ver arriba).
        "/scripts/componentes/ajustes.js",
        # La lupa del final del menú, que abre la ventana de buscar. Va
        # en la base porque la barra lateral está en todas las páginas de
        # contenido (el 404 sale antes, arriba, y no tiene menú).
        "/scripts/componentes/buscar-lupa.js",
        "/scripts/componentes/botones-ventana.js",
        # El − y el ■ de las barras de título, que ya plegan la ventana
        # de verdad. Va en la base porque esas barras están en casi
        # todas las páginas, y después de botones-ventana.js, que es
        # quien pone los cuadraditos que este engancha.
        "/scripts/componentes/ventanas-plegables.js",
        "/scripts/componentes/rastro-cursor.js",
        "/scripts/componentes/chispas-botones.js",
        # Marca los enlaces que llevan fuera de la web. Va en la base
        # porque hay enlaces de ésos en media docena de páginas.
        "/scripts/componentes/enlaces-fuera.js",
        "/scripts/componentes/visor-imagenes.js",
        # Igual que el visor: va en la base para que cualquier página
        # pueda montar un aviso emergente sin tocar esta lista.
        "/scripts/componentes/aviso.js",
        # Avisa si el navegador enseña una copia vieja de la página
        # (ver poner_version, más abajo).
        "/scripts/componentes/version-nueva.js",
        "/scripts/componentes/subir.js",
        # Sin esto la página no se mueve con el teclado: ver el
        # comentario de arriba del propio archivo.
        "/scripts/componentes/teclado-scroll.js",
    ]

    if es_portada:
        js += [
            "/scripts/componentes/frases.js",
            # Antes que los dos que pintan las ventanas: ellos le
            # llaman en cuanto tienen la lista puesta, y si no está
            # cargado se la saltan y los títulos se quedan enteros.
            "/scripts/componentes/recortar-titulos.js",
            "/scripts/paginas/entradas-blog.js",
            "/scripts/paginas/novedades.js",
        ]
    elif es_sobre_mi:
        # dados-3d.js antes: es el d20 que rueda al pulsar una estadística.
        js += [
            "/scripts/componentes/dados-3d.js",
            "/scripts/paginas/sobre-mi.js",
        ]
    elif es_contacto:
        # Antes que guestbook.js: le da el cuadro de texto con formato y
        # el pintado seguro de los mensajes.
        js += [
            "/scripts/paginas/guestbook-texto.js",
            "/scripts/paginas/guestbook.js",
        ]
    elif es_archivo_blog:
        # Antes que entradas-blog.js: cuando el archivo termina de
        # pintarse le pide al buscador que aplique lo que venga en
        # ?buscar=, así que tiene que estar ya cargado.
        js += [
            "/scripts/componentes/buscador.js",
            "/scripts/paginas/entradas-blog.js",
        ]
    elif es_diario:
        js.append("/scripts/paginas/diario.js")
    elif es_rol:
        # Antes que rol.js, igual que en relatos: así los componentes ya
        # están escuchando cuando el portfolio termina de pintarse y
        # avisa de que hay categorías nuevas que contar.
        js += [
            "/scripts/componentes/buscador.js",
            "/scripts/componentes/filtros.js",
            "/scripts/paginas/rol.js",
        ]
    elif es_lista_recetas:
        # El buscador y los filtros (las tarjetas ya vienen escritas).
        js += [
            "/scripts/componentes/buscador.js",
            "/scripts/componentes/filtros.js",
        ]
    elif es_receta:
        # Las casillas de los ingredientes: recuerda las marcadas.
        js.append("/scripts/paginas/recetas.js")
    elif es_lista_relatos:
        js += [
            "/scripts/componentes/buscador.js",
            "/scripts/componentes/filtros.js",
            "/scripts/paginas/relatos.js",
            # La tarjeta del reto que va encima del listado.
            "/scripts/paginas/reto.js",
        ]
    elif es_reto:
        js.append("/scripts/paginas/reto.js")
    elif es_campana_rol:
        # ventana-modal.js antes: de ahí salen la ficha de un personaje,
        # el botín y las misiones. Y lupa.js, que es la foto de un objeto
        # del botín a pantalla completa.
        js += [
            "/scripts/componentes/ventana-modal.js",
            "/scripts/componentes/lupa.js",
            "/scripts/paginas/notas-rol.js",
        ]
    elif es_npcs_rol:
        # buscador.js y filtros.js antes que el de la página, y en ese
        # orden (el mismo que en los relatos y el portfolio): el filtro le
        # pregunta al buscador si cada token pasa, y los dos tienen que
        # estar escuchando cuando el reparto termina de pintarse y avisa.
        # ventana-modal.js antes también: es quien abre la ficha.
        js += [
            "/scripts/componentes/buscador.js",
            "/scripts/componentes/filtros.js",
            "/scripts/componentes/ventana-modal.js",
            # Y la lupa: el retrato de la ficha a pantalla completa.
            "/scripts/componentes/lupa.js",
            "/scripts/paginas/npcs-rol.js",
        ]
    elif es_sesion_rol:
        # tareas.js antes: monta las casillas de las cosas pendientes, y
        # cuaderno.js no depende de ellas pero sí al revés (el botón de
        # plegar se cuela en la misma barra).
        #
        # Y antes de cuaderno.js, lo que hace falta para abrir la ficha de
        # quien se pulse en las notas: la ventana, la lupa, y los dos
        # scripts que ya saben dibujar esas fichas (npcs-rol.js la de un
        # NPC, notas-rol.js la de uno de la mesa). Los dos se cargan aquí
        # solo por sus funciones: cada uno arranca únicamente si encuentra
        # su lista ([data-npcs-lista], [data-campana-sesiones]), y en las
        # notas no está ninguna.
        js += [
            "/scripts/componentes/tareas.js",
            "/scripts/componentes/ventana-modal.js",
            "/scripts/componentes/lupa.js",
            "/scripts/paginas/notas-rol.js",
            "/scripts/paginas/npcs-rol.js",
            "/scripts/paginas/cuaderno.js",
        ]
    elif es_lectura:
        # Antes que otras-entradas.js: ese avisa con la ficha de esta
        # entrada en cuanto le llega el listado, y lectura.js tiene que
        # estar ya escuchando.
        js.append("/scripts/componentes/lectura.js")
        # Después de lectura.js: el botón de escuchar se cuelga del
        # "4 min" que pinta ese, y si no lo encuentra se queda esperando
        # al aviso de que ya está puesto.
        js.append("/scripts/componentes/leer-en-voz.js")
        js.append("/scripts/paginas/otras-entradas.js")
    elif es_ficha_santuario:
        js.append("/scripts/paginas/santuarios.js")
    elif es_ficha_personaje:
        # dados-3d.js antes: los dados que ruedan de la ventana de dados.
        js += [
            "/scripts/componentes/dados-3d.js",
            "/scripts/paginas/personajes.js",
        ]
    elif camino.endswith("/web/personajes/index_personajes"):
        # El filtro de etiquetas del índice de mis personajes.
        js.append("/scripts/componentes/filtros.js")
    elif es_changelog:
        js.append("/scripts/paginas/changelog.js")
    elif es_estanteria or es_recomendaciones:
        # ventana-modal.js antes: es quien abre la ficha de cada cosa.
        js += [
            "/scripts/componentes/ventana-modal.js",
            "/scripts/paginas/estanteria.js",
        ]
    elif es_mapa_rol:
        # El mapa de una campaña: el zoom, las capas y el dibujo.
        js.append("/scripts/paginas/mundo-mapa.js")
    elif es_ando:
        # tareas.js ANTES que el de la página: ése pinta la lista de
        # pendientes cuando le llega el JSON y ahí mismo avisa
        # (tareas:actualizar) para que le pongan las casillas. Si llegara
        # después, no habría nadie escuchando ese aviso.
        js += [
            "/scripts/componentes/tareas.js",
            "/scripts/paginas/en-lo-que-ando.js",
        ]
    elif es_buscar:
        # La página de buscar en toda la web. No lleva el buscador de los
        # listados: aquel filtra lo que ya está en pantalla y éste busca
        # en un listado aparte con el texto de todo.
        js.append("/scripts/paginas/buscar.js")
    elif es_mapa:
        # Antes que mapa.js, como en el archivo del blog: la tabla se
        # pinta sola cuando llega el JSON y ahí mismo le pide al buscador
        # que aplique lo que venga en ?buscar=.
        js += [
            "/scripts/componentes/buscador.js",
            "/scripts/paginas/mapa.js",
        ]

    return js


# =========================================
# LA VERSIÓN DE CADA ARCHIVO
# =========================================

CARGADOR = "/scripts/cargador-scripts.js"

# Lo que entra en la lista de cargador-scripts.js: lo que el navegador
# pide por su cuenta después de cargar la página. Hoy son solo los
# fragmentos de HTML (la barra lateral y las frases), que se piden con
# fetch() desde el propio navegador.
#
# El JS ya no está aquí: desde que cada página lleva sus <script>
# escritos en el <head>, su ?v= lo pone esta misma herramienta al
# escribirlos, igual que el del CSS. La lista pasó de 40 líneas a dos, y
# eso se nota: cargador-scripts.js es lo único que bloquea el pintado.
#
# Los JSON de datos/ tampoco están (ver la explicación de arriba).
VERSIONADAS = {
    "fragmentos": (".html",),
}


def version_de(ruta_publica):
    """Resumen corto del contenido, o "" si el archivo no está.

    Los saltos de línea de Windows (\\r\\n) cuentan como los de siempre
    (\\n): si no, el mismo archivo daba otro ?v= según el ordenador (git
    en Windows los cambia al bajarlos), y pasar esto allí cambiaba la
    cabecera de las doscientas páginas sin haber tocado nada."""
    # Una copia de ligero/ puede no estar escrita todavía (con --probar no
    # se escribe nada): su versión sale de lo que se va a escribir.
    for servida, texto in LIGERAS.values():
        if servida == ruta_publica:
            return hashlib.sha1(texto.replace("\r\n", "\n").encode("utf-8")).hexdigest()[:8]
    archivo = RAIZ / ruta_publica.lstrip("/")
    if not archivo.is_file():
        return ""
    return hashlib.sha1(archivo.read_bytes().replace(b"\r\n", b"\n")).hexdigest()[:8]


def con_version(ruta_publica):
    version = version_de(ruta_publica)
    return f"{ruta_publica}?v={version}" if version else ruta_publica


def rutas_versionadas():
    for carpeta, extensiones in sorted(VERSIONADAS.items()):
        base = RAIZ / carpeta
        if not base.is_dir():
            continue
        for archivo in sorted(base.rglob("*")):
            if not archivo.is_file() or archivo.suffix not in extensiones:
                continue
            ruta = "/" + archivo.relative_to(RAIZ).as_posix()
            if ruta != CARGADOR:
                yield ruta


# =========================================
# LO QUE SE SIRVE: LAS COPIAS SIN COMENTARIOS
# =========================================
# Las páginas no piden estilos/paginas/notas-rol.css sino
# ligero/estilos/paginas/notas-rol.css: el mismo archivo sin comentarios,
# que eran entre la mitad y tres cuartas partes de lo que se bajaba (el
# porqué y el cómo, en ligero.py). Los originales son la documentación y
# no se tocan; ligero/ se escribe entero aquí y no se edita a mano.
#
# Cada copia lleva arriba "fuente: <el original>": así sabe
# 4-comprobar/enlaces-rotos.py que el original se usa (igual que con los
# paquetes), y quien la abra en el navegador sabe de dónde sale.
LIGERO = "/ligero"
LIGERAS = {}  # ruta original -> (ruta servida, texto)
CABECERA_LIGERA = (
    "/* Copia sin comentarios. La escribe actualizar-cabeceras.py: no se edita.\n"
    "   fuente: %s\n"
    "*/\n"
)


def servida(ruta_publica):
    """Lo que piden las páginas en lugar de 'ruta_publica'. Los paquetes
    se piden tal cual (ya salen sin comentarios); lo demás, su copia."""
    if ruta_publica in DESTINOS_DE_PAQUETES or not ruta_publica.endswith((".css", ".js")):
        return ruta_publica
    if ruta_publica not in LIGERAS:
        archivo = RAIZ / ruta_publica.lstrip("/")
        if not archivo.is_file():
            return ruta_publica
        texto = CABECERA_LIGERA % ruta_publica + sin_comentarios(
            ruta_publica, archivo.read_text(encoding="utf-8"))
        LIGERAS[ruta_publica] = (LIGERO + ruta_publica, texto)
    return LIGERAS[ruta_publica][0]


def escribir_ligeras(probar=False):
    """Escribe las copias que han cambiado y quita de ligero/ las que ya
    no pide nadie. Devuelve (escritas, quitadas)."""
    escritas, quitadas = [], []
    deben = set()
    for servida_, texto in LIGERAS.values():
        destino = RAIZ / servida_.lstrip("/")
        deben.add(destino)
        antes = destino.read_text(encoding="utf-8") if destino.is_file() else None
        if antes != texto:
            escritas.append(servida_)
            if not probar:
                destino.parent.mkdir(parents=True, exist_ok=True)
                escribir_texto(destino, texto)
    carpeta = RAIZ / LIGERO.lstrip("/")
    if carpeta.is_dir():
        for archivo in sorted(carpeta.rglob("*")):
            if archivo.is_file() and archivo not in deben:
                quitadas.append("/" + archivo.relative_to(RAIZ).as_posix())
                if not probar:
                    archivo.unlink()
        if not probar:
            for sub in sorted(carpeta.rglob("*"), key=lambda x: -len(x.parts)):
                if sub.is_dir() and not any(sub.iterdir()):
                    sub.rmdir()
    return escritas, quitadas


ABRE_VERSIONES = "        // ==== generado ===="
CIERRA_VERSIONES = "        // ==== fin del generado ===="


def escribir_versiones():
    """Rellena la lista VERSIONES de cargador-scripts.js. Devuelve
    cuántos archivos ha apuntado, o None si no encuentra las marcas."""
    archivo = RAIZ / CARGADOR.lstrip("/")
    texto, crlf = leer_texto(archivo)
    if ABRE_VERSIONES not in texto or CIERRA_VERSIONES not in texto:
        return None

    lineas = [
        f'        "{ruta}": "{version_de(ruta)}",' for ruta in rutas_versionadas()
    ]
    nuevo = "\n".join([ABRE_VERSIONES, *lineas, CIERRA_VERSIONES])
    antes, resto = texto.split(ABRE_VERSIONES, 1)
    _, despues = resto.split(CIERRA_VERSIONES, 1)
    salida = antes + nuevo + despues
    if salida != texto:
        escribir_texto(archivo, salida, crlf)
    return len(lineas)



# =========================================
# LOS PAQUETES
# =========================================
# Hay once hojas de estilo y quince scripts que lleva LA MISMA página,
# todas: la base, el aviso, la ventana de ajustes, la barra lateral... En
# la cabecera eso eran veintiséis líneas iguales en los 38 archivos, y
# veintiséis viajes del navegador.
#
# Así que se juntan: la herramienta escribe tres archivos pegando los de
# dentro, y en la cabecera va uno en vez de once.
#
# POR QUÉ TRES Y NO UNO SOLO
# --------------------------
# Porque el ORDEN del CSS decide quién gana: en esta web hay unas cuantas
# reglas que se apoyan en cargarse después de otra (la regla de "nav" de
# la barra lateral, los "[hidden]" de las notas de rol...). Los comunes no
# van todos seguidos: ocho van SIEMPRE antes de la hoja de la página y
# tres SIEMPRE después. Si se juntaran en uno, esos tres adelantarían a la
# hoja de la página y cambiaría lo que se ve. Son dos paquetes porque son
# dos sitios distintos de la cascada.
#
# Y POR QUÉ NO UN PAQUETE POR PÁGINA
# ----------------------------------
# Medido: hay 19 combinaciones distintas de CSS para 31 páginas, así que
# serían 19 paquetes de ~200 KB (3,8 MB) y cada página se bajaría el suyo
# entero en vez de reaprovechar la base que ya tenía de la anterior.
# Juntar solo lo común deja la caché compartida intacta.
#
# SI AÑADES O QUITAS ALGO de estas listas, hay que cambiarlo también en
# hojas_de() o scripts_de(): el paquete es lo que se pide, pero esas
# funciones siguen siendo las que dicen qué lleva cada página. La
# herramienta avisa si no cuadran.
#
# UNA PÁGINA QUE NO LOS LLEVE TODOS SEGUIDOS se queda con sus archivos
# sueltos y no pasa nada: es lo que le ocurre al 404, que no lleva ni
# barra lateral ni tema.

PAQUETES = (
    (
        "/estilos/paquete-comun.css",
        [
            "/estilos/base.css",
            "/estilos/base.responsive.css",
            "/estilos/componentes/visor-imagenes.css",
            "/estilos/componentes/aviso.css",
            "/estilos/componentes/aviso.responsive.css",
            "/estilos/componentes/cabecera-ventana.css",
            "/estilos/componentes/subir.css",
            "/estilos/componentes/ajustes.css",
        ],
    ),
    (
        "/estilos/paquete-cierre.css",
        [
            # La barra lateral y su buscador van justo antes de ULTIMAS en
            # todas las páginas que llevan menú (ver hojas_de), así que
            # entran también: tres viajes menos por página (auditoría de
            # velocidad del 16-10-2026: cada hoja suelta frenaba el primer
            # pintado en el móvil).
            "/estilos/componentes/barra-lateral.css",
            "/estilos/componentes/barra-lateral.responsive.css",
            "/estilos/paginas/buscar.css",
            "/estilos/componentes/ventanas-plegables.css",
            "/estilos/componentes/impresion.css",
            "/estilos/componentes/sin-movimiento.css",
        ],
    ),
    (
        "/scripts/paquete-comun.js",
        [
            "/scripts/componentes/cargador-fragmentos.js",
            "/scripts/componentes/barra-lateral.js",
            "/scripts/componentes/gatin-random.js",
            "/scripts/tema.js",
            "/scripts/componentes/ajustes.js",
            "/scripts/componentes/buscar-lupa.js",
            "/scripts/componentes/botones-ventana.js",
            "/scripts/componentes/ventanas-plegables.js",
            "/scripts/componentes/rastro-cursor.js",
            "/scripts/componentes/chispas-botones.js",
            "/scripts/componentes/enlaces-fuera.js",
            "/scripts/componentes/visor-imagenes.js",
            "/scripts/componentes/aviso.js",
            "/scripts/componentes/version-nueva.js",
            "/scripts/componentes/subir.js",
            "/scripts/componentes/teclado-scroll.js",
        ],
    ),
)


DESTINOS_DE_PAQUETES = {destino for destino, _ in PAQUETES}


def escribir_paquetes(probar=False):
    """Escribe los tres paquetes pegando sus archivos. Devuelve los que
    ha tenido que reescribir."""
    rehechos = []
    for destino, miembros in PAQUETES:
        trozos = [
            "/* ARCHIVO GENERADO — NO LO EDITES.\n"
            "   Lo escribe herramientas/3-generadores/actualizar-cabeceras.py\n"
            "   pegando los archivos de abajo, que son los que lleva TODA\n"
            "   página del sitio. Para cambiar algo se toca el archivo de\n"
            "   verdad y se vuelve a pasar la herramienta.\n"
            "\n"
            + "".join("   fuente: %s\n" % m for m in miembros)
            + "*/\n"
        ]
        for miembro in miembros:
            archivo = RAIZ / miembro.lstrip("/")
            if not archivo.is_file():
                print(f"  AVISO: el paquete {destino} nombra {miembro}, que no está.")
                continue
            trozos.append("\n/* ======== %s ======== */\n" % miembro)
            # Sin comentarios, como todo lo que se sirve (ver ligero.py).
            trozos.append(sin_comentarios(miembro, archivo.read_text(encoding="utf-8")))
        texto = "".join(trozos)
        # En JavaScript los /* */ también valen, así que el separador
        # sirve igual para los dos; lo que no vale es dejar un archivo sin
        # salto de línea pegado al siguiente.
        if not texto.endswith("\n"):
            texto += "\n"

        salida = RAIZ / destino.lstrip("/")
        antes = salida.read_text(encoding="utf-8") if salida.is_file() else None
        if antes != texto:
            rehechos.append(destino)
            if not probar:
                # Con escribir_texto, y no con write_text, por los saltos
                # de línea: es lo que usa todo lo demás del proyecto para
                # no dejar un archivo con los saltos cambiados.
                escribir_texto(salida, texto)
    return rehechos


def repasar_paquetes():
    """Que lo que dicen los paquetes siga cuadrando con lo que piden las
    páginas. Si alguien añade una hoja común en hojas_de() y se olvida de
    meterla en el paquete, o al revés, esto lo canta aquí en vez de
    dejarlo pasar."""
    avisos = []
    for destino, miembros in PAQUETES:
        usan, sueltas = 0, []
        for _, ruta in paginas():
            lista = hojas_de(ruta) if destino.endswith(".css") else scripts_de(ruta)
            if con_paquetes(lista) != lista:
                if destino in con_paquetes(lista):
                    usan += 1
                    continue
            if set(miembros) <= set(lista):
                # Los lleva todos pero no seguidos: el paquete ya no vale
                # para esa página y se queda con los archivos sueltos.
                sueltas.append(ruta)
        if not usan:
            avisos.append("  AVISO: el paquete %s no lo usa ninguna página."
                          " ¿Han cambiado hojas_de()/scripts_de()?" % destino)
        if sueltas:
            avisos.append(
                "  AVISO: %d página(s) llevan todo lo de %s pero no seguido,"
                " así que se quedan con los archivos sueltos: %s"
                % (len(sueltas), destino, ", ".join(sueltas[:3]))
            )
    return avisos


def con_paquetes(lista):
    """Cambia cada tirada de archivos de un paquete por el paquete. Lo
    que no esté entero y seguido se queda como está."""
    salida = list(lista)
    for destino, miembros in PAQUETES:
        n = len(miembros)
        for i in range(len(salida) - n + 1):
            if salida[i:i + n] == miembros:
                salida[i:i + n] = [destino]
                break
    return salida


# =========================================
# EL BLOQUE QUE SE ESCRIBE EN EL <head>
# =========================================

ABRE = "<!-- ==== CSS ===="
CIERRA = "<!-- ==== fin del CSS ==== -->"

# LAS MARCAS VAN SOLAS, SIN EXPLICACIÓN. Esto se escribe en todas las
# páginas, así que cada línea de explicación se copiaba treinta y tantas
# veces y la bajaba cada visita. El porqué de cada cosa está AQUÍ, que es
# donde se toca, y en herramientas/LEEME-completo.txt («LA CABECERA DE LAS
# PÁGINAS»): ahí pone que este bloque lo escribe la herramienta y no se
# toca a mano. Las marcas se quedan porque son como esta herramienta
# encuentra el bloque la vez siguiente (y quitar-comentarios.py las
# respeta por eso, ver MARCAS allí).
CABECERA = f"""    {ABRE} -->
"""


ABRE_JS = "<!-- ==== JS ===="
CIERRA_JS = "<!-- ==== fin del JS ==== -->"

CABECERA_JS = f"""    {ABRE_JS} -->
"""


BARRA_LATERAL = "/fragmentos/barra-lateral.html"

# EL ADELANTO DEL MENÚ (ya no se usa)
#
# Hasta el 16-10-2026, cada página pedía el menú en el <head> con un
# <script> escrito a pelo (window.adelantoDeFragmentos) para no esperar a
# barra-lateral.js. Ahora el menú va escrito dentro de la página (ver LA
# BARRA LATERAL, aquí abajo) y no hay nada que pedir. La marca se sigue
# reconociendo (YA_PUESTO) para quitárselo a las páginas que aún lo
# lleven.
ABRE_ADELANTO = "<!-- ==== ADELANTO DEL MENÚ ===="


# =========================================
# LA BARRA LATERAL, ESCRITA EN CADA PÁGINA
# =========================================
# fragmentos/barra-lateral.html es el menú de todo el sitio, escrito UNA
# vez. Antes lo pedía el navegador al cargar cada página (con el adelanto
# de arriba) y el menú aparecía 200-250 ms después que lo demás; ahora
# esta herramienta lo copia dentro de cada página, entre dos marcas:
#
#     <div id="sidebar-container" data-fragmento="barra-lateral">
#     <!-- ==== BARRA LATERAL ==== -->
#     …el menú…
#     <!-- ==== fin de la BARRA LATERAL ==== -->
#     </div>
#
# y ya está desde el primer momento, aunque falle el JavaScript. SE SIGUE
# TOCANDO SOLO EL FRAGMENTO: al pasar esto se reescribe en todas.
#
# De paso se deja marcado dónde se está (el enlace de esta página con
# class="active" y aria-current, y su apartado abierto), lo mismo que hace
# scripts/componentes/barra-lateral.js al arrancar (initializeActivePage):
# así el submenú no se abre de golpe un momento después.
#
# Las plantillas (herramientas/plantillas/) se quedan con el contenedor
# vacío: no son ninguna página, y lo que salga de ellas se pasa por aquí
# después. Si una página llega sin menú, el script lo pide como antes.
#
# UN FRAGMENTO PUEDE LLEVAR OTROS DENTRO, con una línea así:
#
#     <!--! fragmento: ajustes -->
#
# que aquí se cambia por fragmentos/ajustes.html (el «!» es para que
# quitar-comentarios.py no la borre del fragmento). Así el menú
# (barra-lateral.html) lleva dentro la ventana de accesibilidad
# (ajustes.html) y la de buscar (buscar.html), cada una en su archivo.
#
# Y UNA PÁGINA PUEDE PEDIR UN FRAGMENTO SUELTO con un contenedor
#
#     <div id="lo-que-sea" data-fragmento="ajustes"></div>
#
# que esta herramienta rellena entre sus marcas. Es lo que hace el 404,
# que no tiene menú pero sí el botón Aa.
FRAGMENTOS = RAIZ / "fragmentos"
RE_INCLUIR = re.compile(r"[ \t]*<!--!\s*fragmento:\s*([\w-]+)\s*-->")


def abre_fragmento(nombre):
    return "<!-- ==== FRAGMENTO %s ==== -->" % nombre


def cierra_fragmento(nombre):
    return "<!-- ==== fin del FRAGMENTO %s ==== -->" % nombre


def fragmento(nombre, vistos=()):
    """El HTML de fragmentos/<nombre>.html con los que lleve dentro ya
    puestos. Un fragmento que se incluyera a sí mismo (o en círculo) se
    canta y se deja fuera."""
    if nombre in vistos:
        print("  AVISO: el fragmento %s se incluye a sí mismo (%s)." % (nombre, " → ".join(vistos)))
        return ""
    archivo = FRAGMENTOS / (nombre + ".html")
    if not archivo.is_file():
        print("  AVISO: no hay ningún fragmentos/%s.html." % nombre)
        return ""
    texto = archivo.read_text(encoding="utf-8").strip("\n")
    return RE_INCLUIR.sub(lambda m: fragmento(m.group(1), tuple(vistos) + (nombre,)), texto)


# Las marcas de antes de que hubiera más fragmentos que el menú: se
# reconocen para cambiarlas por las nuevas.
ABRE_BARRA = "<!-- ==== BARRA LATERAL ==== -->"
CIERRA_BARRA = "<!-- ==== fin de la BARRA LATERAL ==== -->"
RE_CONTENEDOR = re.compile(
    r'<div id="sidebar-container"[^>]*>(?:\s*(?:' + re.escape(ABRE_BARRA) + r'|'
    + re.escape(abre_fragmento("barra-lateral")) + r').*?(?:' + re.escape(CIERRA_BARRA) + r'|'
    + re.escape(cierra_fragmento("barra-lateral")) + r'))?\s*</div>', re.S)
RE_SUELTO = re.compile(
    r'<div id="([\w-]+)" data-fragmento="([\w-]+)">(?:\s*<!-- ==== FRAGMENTO [\w-]+ ==== -->.*?'
    r'<!-- ==== fin del FRAGMENTO [\w-]+ ==== -->)?\s*</div>', re.S)


def _normalizar(camino):
    if len(camino) > 1 and camino.endswith("/"):
        camino = camino[:-1]
    if camino.endswith("/index.html"):
        camino = camino[: -len("index.html")]
    return camino or "/"


def barra_para(ruta, fragmento):
    """El menú con el enlace de esta página marcado y su apartado abierto
    (mismas reglas que initializeActivePage en barra-lateral.js)."""
    actual = _normalizar(ruta)
    # Solo los del menú (dentro del <aside>): las ventanas de buscar y de
    # accesibilidad, que van en el mismo fragmento, no cuentan.
    desde = fragmento.find('<aside class="sidebar"')
    hasta = fragmento.find("</aside>", desde)
    enlaces = [(m, _normalizar(m.group(2))) for m in
               re.finditer(r'<a ([^>]*?)href="(/[^"#]*)"([^>]*)>', fragmento)
               if desde != -1 and desde < m.start() < hasta]
    elegido, tipo = None, "page"
    for m, camino in enlaces:
        if camino == actual:
            elegido = m
            break
    if elegido is None:
        tipo, mejor = "true", ""
        for m, camino in enlaces:
            carpeta = camino[: camino.rfind("/") + 1] if camino.rfind("/") > 0 else "/"
            if carpeta != "/" and (actual + "/").startswith(carpeta) and len(carpeta) > len(mejor):
                elegido, mejor = m, carpeta
    if elegido is None:
        return fragmento
    antes, despues = elegido.group(1), elegido.group(3)
    clase = re.search(r'class="([^"]*)"', antes + despues)
    nueva = elegido.group(0)
    if clase:
        nueva = nueva.replace(clase.group(0), 'class="%s active"' % clase.group(1), 1)
    else:
        nueva = nueva.replace("<a ", '<a class="active" ', 1)
    nueva = nueva[:-1] + ' aria-current="%s">' % tipo
    # Los apartados que lo contienen: los <div class="nav-group"> que
    # siguen abiertos (sin cerrar) al llegar al enlace.
    pila = []
    for t in re.finditer(r"<(/?)div\b[^>]*>", fragmento[: elegido.start()]):
        if t.group(1):
            if pila:
                pila.pop()
        else:
            pila.append(t)
    grupos = sorted((t for t in pila if 'class="nav-group"' in t.group(0)), key=lambda t: -t.start())
    texto = fragmento[: elegido.start()] + nueva + fragmento[elegido.end():]
    for g in grupos:
        # Desde el final hacia el principio, para no mover lo que queda
        # por cambiar.
        trozo = texto[g.start():]
        trozo = trozo.replace('<div class="nav-group">', '<div class="nav-group open">', 1)
        trozo = re.sub(r'(<button class="nav-toggle"[^>]*?)aria-expanded="false"', r'\1aria-expanded="true"',
                       trozo, count=1)
        trozo = re.sub(r'(<span class="arrow" aria-hidden="true">)\+(</span>)', "\\1\u2212\\2", trozo, count=1)
        texto = texto[: g.start()] + trozo
    return texto


def con_barra_lateral(texto, ruta):
    if not RE_CONTENEDOR.search(texto):
        return texto
    menu = barra_para(ruta, fragmento("barra-lateral"))
    if not menu:
        return texto
    lleno = ('<div id="sidebar-container" data-fragmento="barra-lateral">\n%s\n%s\n%s\n    </div>'
             % (abre_fragmento("barra-lateral"), menu, cierra_fragmento("barra-lateral")))
    return RE_CONTENEDOR.sub(lambda m: lleno, texto, count=1)


def con_fragmentos_sueltos(texto):
    """Los <div id="…" data-fragmento="…"> que no son el menú, rellenos."""
    def rellenar(m):
        ident, nombre = m.group(1), m.group(2)
        if ident == "sidebar-container":
            return m.group(0)
        dentro = fragmento(nombre)
        if not dentro:
            return m.group(0)
        return ('<div id="%s" data-fragmento="%s">\n%s\n%s\n%s\n    </div>'
                % (ident, nombre, abre_fragmento(nombre), dentro, cierra_fragmento(nombre)))
    return RE_SUELTO.sub(rellenar, texto)


def bloque(ruta):
    links = "\n".join(
        f'    <link rel="stylesheet" href="{con_version(servida(h))}">'
        for h in con_paquetes(hojas_de(ruta))
    )
    # El cargador va SIN defer y antes que los demás: es quien pone el
    # tamaño del texto, la letra y el filtro CRT antes del primer
    # pintado, y quien deja preparado window.conVersion() para los que
    # vienen detrás.
    cargador = f'    <script src="{con_version(servida(CARGADOR))}"></script>'
    defer = "\n".join(
        f'    <script defer src="{con_version(servida(s))}"></script>'
        for s in con_paquetes(scripts_de(ruta))
    )
    # Ya no hay adelanto que valga: la barra lateral va escrita dentro de
    # cada página (ver con_barra_lateral, abajo). Las páginas que aún lo
    # llevan lo pierden al pasar esto (YA_PUESTO se lo traga).
    adelanto = ""

    return (
        f"{adelanto}{CABECERA}{links}\n    {CIERRA}\n{cargador}\n"
        f"{CABECERA_JS}{defer}\n    {CIERRA_JS}"
    )


# =========================================
# EL TEMA, ANTES DE PINTAR NADA
# =========================================
# Las primeras líneas de cada página ponen el tema elegido en el <html>
# ANTES del primer pintado. Tiene que ir ahí, escrito a pelo: si esperara
# a scripts/tema.js (que va con defer, o sea al final), la página se
# pintaría con el tema de fábrica y daría un fogonazo al cambiar.
#
# ANTES ESTABA COPIADO EN LAS 38 PÁGINAS, cincuenta líneas cada una, y
# añadir un tema significaba tocarlas todas a mano —de ahí que exista
# herramientas/4-comprobar/temas-completos.py, para cazar las que se
# quedaban sin él—. Ahora lo escribe esta herramienta leyendo la lista de
# scripts/tema.js: los temas se tocan ahí y aquí no hay que acordarse de
# nada.
#
# Sale compacto a propósito: es código generado, se repite 38 veces y no
# se lee ni se toca a mano. El porqué de cada cosa está en scripts/tema.js
# y en herramientas/LEEME-completo.txt.

TEMA_JS = RAIZ / "scripts" / "tema.js"
ABRE_TEMA = "<!-- ==== TEMA ===="

# El color con el que arranca la barra del navegador en el móvil: el del
# tema de fábrica. El script de abajo lo cambia si hay otro puesto.
COLOR_DE_FABRICA = "#12091c"


def _entre(texto, desde, hasta):
    i = texto.find(desde)
    if i == -1:
        return ""
    i += len(desde)
    j = texto.find(hasta, i)
    return texto[i:j] if j != -1 else texto[i:]


def temas_del_sitio():
    """{clave: [atributo, color de la barra]} sacado de scripts/tema.js,
    que es donde vive la lista. El tema de fábrica no entra: es el que
    sale cuando no hay ninguno puesto, así que no tiene nada que poner."""
    js = TEMA_JS.read_text(encoding="utf-8")
    atributos = dict(re.findall(
        r'"?([\w-]+)"?\s*:\s*"([^"]*)"', _entre(js, "const TEMA_ATRIBUTO = {", "};")))
    barras = dict(re.findall(
        r'"?([\w-]+)"?\s*:\s*"([^"]*)"', _entre(js, "const COLOR_BARRA = {", "};")))
    claves = re.findall(r'"([^"]+)"', _entre(js, "const TEMAS = [", "];"))
    salida = []
    for clave in claves:
        atributo = atributos.get(clave, "")
        if not atributo:
            continue
        salida.append((clave, atributo, barras.get(clave, COLOR_DE_FABRICA)))
    return salida


def bloque_del_tema():
    temas = temas_del_sitio()
    if not temas:
        print("  AVISO: no encuentro los temas en scripts/tema.js;"
              " dejo el pre-pintado como estaba.")
        return None
    # Una clave por línea pero sin comentarios: así sigue siendo legible
    # en el inspector del navegador sin ocupar media pantalla. Las comillas
    # de la clave solo hacen falta si lleva un guion, pero se ponen siempre:
    # cuesta dos caracteres y evita tener que pensarlo.
    filas = ",\n".join(
        '            "%s": ["%s", "%s"]' % (clave, atributo, barra)
        for clave, atributo, barra in temas
    )
    # LA CLASE "js" del <html>: una marca de que el JavaScript funciona,
    # puesta ANTES del primer pintado. Sirve para que una hoja de estilo
    # pueda decir "esto solo si hay JavaScript": un spoiler tapado, por
    # ejemplo, que sin JavaScript sería texto perdido y con él se destapa
    # al pulsarlo. Va aquí porque es el único script que corre antes de
    # pintar: puesto más tarde habría fogonazo. (El comentario estaba
    # dentro del script y se copiaba en cada página; vive aquí.)
    #
    # Y LA BARRA LATERAL PLEGADA ("lateral-plegada" en el <html>), por lo
    # mismo: el botón ☰ de al lado del título la pliega y lo apunta en
    # richi-lateral; si se pusiera al cargar el menú, en cada página se
    # vería la barra entera un momento y luego plegarse.
    return f"""    {ABRE_TEMA} -->
    <meta name="theme-color" content="{COLOR_DE_FABRICA}">
    <script>
      (function () {{
        document.documentElement.classList.add("js");
        try {{
          var temas = {{
{filas}
          }};
          var guardado = localStorage.getItem("richi-theme");
          var elegido = temas[guardado];
          if (!elegido && !guardado &&
              window.matchMedia("(prefers-color-scheme: light)").matches) {{
            elegido = temas.claro;
          }}
          if (elegido) {{
            document.documentElement.setAttribute("data-theme", elegido[0]);
            var barra = document.querySelector('meta[name="theme-color"]');
            if (barra) {{ barra.setAttribute("content", elegido[1]); }}
          }}
          if (localStorage.getItem("richi-lateral") === "plegada") {{
            document.documentElement.classList.add("lateral-plegada");
          }}
        }} catch (e) {{}}
      }})();
    </script>
"""


# Lo que hay que sustituir: el bloque viejo (el que empezaba con el
# comentario del color de la barra) o el nuevo. Los dos terminan en el
# </script> del pre-pintado.
TEMA_PUESTO = re.compile(
    r"[ \t]*(?:<!-- Color de la barra del navegador|"
    + re.escape(ABRE_TEMA) + r").*?</script>\n",
    re.S,
)


# La línea del cargador, con o sin su ?v=: hay que reconocer las dos
# para no dejar de encontrar el bloque justo cuando ya está bien.
LINEA_CARGADOR = (
    r'[ \t]*<script src="(?:/ligero)?/scripts/cargador-scripts\.js(?:\?v=[^"]*)?"></script>'
)

# Lo que había antes de pasar esta herramienta por primera vez: el
# cargador de scripts, el comentario viejo y el cargador de estilos.
VIEJO = re.compile(
    LINEA_CARGADOR + r"\n"
    r'(?:[ \t]*<!-- ==== CSS ==== -->\n)?'
    r'[ \t]*<script src="/scripts/cargador-estilos\.js"></script>'
)

# Lo que hay a partir de la segunda vez. El bloque del JS va con "?":
# las páginas que todavía no lo tengan (la primera vez que se pasa la
# herramienta después de este cambio) se reconocen igual y lo reciben.
YA_PUESTO = re.compile(
    # El adelanto del menú, si ya está puesto: va delante del CSS y
    # también hay que sustituirlo (su ?v= cambia al tocar el fragmento).
    # Se reconocen las dos formas, la de antes y la de ahora: si solo
    # valiera la nueva, la primera vez que se pasara esto después de
    # acortar los comentarios quedarían los dos, el viejo y el nuevo.
    r"(?:[ \t]*(?:<!-- El menú, pedido LO PRIMERO\.|"
    + re.escape(ABRE_ADELANTO) + r").*?</script>\n)?"
    r"[ \t]*" + re.escape(ABRE) + r".*?" + re.escape(CIERRA) + r"\n" + LINEA_CARGADOR
    + r"(?:\n[ \t]*" + re.escape(ABRE_JS) + r".*?" + re.escape(CIERRA_JS) + r")?",
    re.S,
)


# =========================================
# LA POLÍTICA DE SEGURIDAD (Content-Security-Policy)
# =========================================
# Una segunda red debajo de lo que ya protege la web (todo lo que se pinta
# va escapado y las direcciones se comprueban; ver
# 4-comprobar/inyecciones.py). Le dice al navegador de dónde puede venir
# cada cosa, y así, aunque un día se colara un <script> en una página,
# el navegador no lo ejecutaría.
#
# Neocities no deja poner cabeceras, así que va en un <meta>, el PRIMERO
# del <head> después del charset: lo que hubiera antes no lo cubriría.
#
# LOS SCRIPTS ESCRITOS EN LA PÁGINA (el pre-pintado del tema, el adelanto
# del menú, el del dibujo de la portada) se permiten uno a uno por su
# HUELLA (sha256 de su texto exacto), que esta herramienta calcula al
# escribir la cabecera. Por eso:
#
#     SI TOCAS A MANO UN <script> ESCRITO EN UNA PÁGINA, PASA ESTO DETRÁS.
#
# Si no, su huella ya no cuadra y el navegador no lo ejecuta (lo dice en la
# consola, F12). Los scripts de archivo (/ligero/..., los paquetes) no
# necesitan nada: valen todos los de esta misma web.
#
# Lo demás:
#   - estilos: los de la web y los escritos en línea (style="..."). Meter
#     estilos no ejecuta nada, y el mapa de la wiki y «sobre mí» llevan
#     style= dentro;
#   - imágenes: las de la web y las "data:" (la flechita de los enlaces de
#     fuera está dibujada así en el CSS);
#   - peticiones: las de la web y las del guestbook, que habla con Google
#     (script.google.com, que contesta desde script.googleusercontent.com);
#   - ni plugins, ni <base>, ni formularios que manden a otra web;
#   - marcos (iframes): ninguno, salvo el reproductor de Spotify en las
#     páginas que lo llevan (la música de mis personajes: data-oc-spotify,
#     y solo se carga si se pide).
CSP_GOOGLE = "https://script.google.com https://script.googleusercontent.com"
CSP_SPOTIFY = "https://open.spotify.com"
RE_SCRIPT_EN_LINEA = re.compile(r"<script(?![^>]*\bsrc=)[^>]*>(.*?)</script>", re.S)
RE_CSP = re.compile(r'[ \t]*<meta http-equiv="Content-Security-Policy"[^>]*>\n')
RE_CHARSET = re.compile(r'(<meta charset="[^"]*">\n)', re.I)


def politica(texto):
    import base64
    sin = RE_CSP.sub("", texto)
    huellas = sorted({
        "'sha256-%s'" % base64.b64encode(hashlib.sha256(m.group(1).encode("utf-8")).digest()).decode()
        for m in RE_SCRIPT_EN_LINEA.finditer(sin)
    })
    return "; ".join([
        "default-src 'self'",
        "script-src 'self'" + "".join(" " + h for h in huellas),
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data:",
        "font-src 'self'",
        "connect-src 'self' " + CSP_GOOGLE,
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
    ] + marcos(sin))


def marcos(sin):
    """Los marcos (iframes) que deja: el reproductor de Spotify en las
    páginas que lo llevan."""
    fuentes = [CSP_SPOTIFY] if "data-oc-spotify=" in sin else []
    return ["frame-src " + " ".join(fuentes)] if fuentes else []


def poner_csp(texto):
    """La página con su <meta> de seguridad al día, justo después del
    charset. Si no tiene charset (no es una página entera), tal cual."""
    if not RE_CHARSET.search(texto):
        return texto
    sin = RE_CSP.sub("", texto)
    meta = '    <meta http-equiv="Content-Security-Policy" content="%s">\n' % politica(sin)
    return RE_CHARSET.sub(lambda m: m.group(1) + meta, sin, count=1)


def paginas():
    """Todas las páginas del sitio (con su dirección pública) más las
    plantillas (con el tipo de página que van a ser)."""
    for archivo in sorted(RAIZ.rglob("*.html")):
        rel = archivo.relative_to(RAIZ)
        clave = rel.as_posix()
        if clave in PLANTILLAS:
            yield archivo, PLANTILLAS[clave]
            continue
        if rel.parts[0] in FUERA:
            continue
        yield archivo, "/" + clave


def montar_pagina(texto, ruta, tema=None, con_menu=True):
    """Una página con su cabecera al día: el pre-pintado del tema, el
    bloque de CSS y JS, el menú (si con_menu) y la política de seguridad.
    None si no es una página completa. Lo usa main() con cada archivo, y
    el editor para la vista previa de un personaje (que no se escribe en
    ningún sitio: se sirve tal cual)."""
    if tema is None:
        tema = bloque_del_tema()
    nuevo = bloque(ruta)

    # El pre-pintado del tema, que vive en las primeras líneas y es
    # igual en todas las páginas.
    if tema and TEMA_PUESTO.search(texto):
        texto = TEMA_PUESTO.sub(lambda m: tema, texto, count=1)

    # Las dos expresiones se tragan la sangría de la primera línea,
    # así que el bloque nuevo se pone entero, con la suya.
    if YA_PUESTO.search(texto):
        salida = YA_PUESTO.sub(lambda m: nuevo, texto, count=1)
    elif VIEJO.search(texto):
        salida = VIEJO.sub(lambda m: nuevo, texto, count=1)
    else:
        return None

    # El menú, escrito dentro (no en las plantillas: ver
    # con_barra_lateral).
    if con_menu:
        if "/scripts/componentes/barra-lateral.js" in scripts_de(ruta):
            salida = con_barra_lateral(salida, ruta)
        salida = con_fragmentos_sueltos(salida)

    # Lo último, cuando ya está todo escrito: la política de seguridad
    # lleva las huellas de los scripts que haya quedado en la página.
    return poner_csp(salida)


# =========================================
# LA HUELLA DE CADA PÁGINA (hay una versión más nueva)
# =========================================
# Cada página lleva <meta name="richi-version" content="…"> con una huella
# de sí misma (sin contar esa línea), y datos/sitio/versiones.json lista
# las de todas. scripts/componentes/version-nueva.js compara las dos y,
# si el navegador enseña una copia vieja, avisa para recargar.

VERSIONES = RAIZ / "datos" / "sitio" / "versiones.json"
RE_VERSION = re.compile(r'\n[ \t]*<meta name="richi-version" content="[^"]*">')
RE_CHARSET_VERSION = re.compile(r'(\n([ \t]*)<meta charset="[^"]*">)', re.I)


def poner_version(texto):
    """El texto con su huella puesta, y la huella. Sin <meta charset>
    (no es una página completa), tal cual y sin huella."""
    sin = RE_VERSION.sub("", texto)
    m = RE_CHARSET_VERSION.search(sin)
    if not m:
        return texto, None
    huella = hashlib.sha1(sin.encode("utf-8")).hexdigest()[:12]
    linea = '\n%s<meta name="richi-version" content="%s">' % (m.group(2), huella)
    return sin[:m.end()] + linea + sin[m.end():], huella


def escribir_versiones_de_paginas(huellas, probar):
    nuevo = json.dumps(dict(sorted(huellas.items())), ensure_ascii=False, indent=1) + "\n"
    antes = VERSIONES.read_text(encoding="utf-8") if VERSIONES.is_file() else ""
    if nuevo != antes and not probar:
        VERSIONES.write_text(nuevo, encoding="utf-8", newline="\n")
    return nuevo != antes


def main():
    probar = "--probar" in sys.argv

    # Primero la lista de versiones y después las páginas: el <head>
    # lleva el v= de cargador-scripts.js, y ese archivo acaba de
    # cambiar al escribirle la lista dentro.
    # Lo PRIMERO: los paquetes. El ?v= de cada uno sale de su contenido,
    # así que tienen que estar escritos antes de ponerle la dirección a
    # ninguna página.
    rehechos = escribir_paquetes(probar)
    if rehechos:
        print("Paquetes rehechos: %s" % ", ".join(rehechos))
    for aviso in repasar_paquetes():
        print(aviso)

    if not probar:
        cuantas = escribir_versiones()
        if cuantas is None:
            print(
                f"  AVISO: no encuentro las marcas de la lista de versiones en"
                f" {CARGADOR}.\n"
                "         Los CSS llevarán su ?v=, pero los demás JS y los"
                " fragmentos no."
            )
        else:
            print(f"Versiones apuntadas en el cargador: {cuantas} archivo(s).")

    # El pre-pintado del tema: es el mismo para todas las páginas, así que
    # se arma una sola vez y no una por archivo.
    tema = bloque_del_tema()

    cambiadas, iguales, saltadas = [], [], []
    huellas = {}
    for archivo, ruta in paginas():
        texto, crlf = leer_texto(archivo)
        # Lo que había al abrir el archivo: es contra esto contra lo que
        # hay que comparar al final para saber si ha cambiado algo. Sin
        # guardarlo, una página a la que solo le cambiara el pre-pintado
        # se daba por "ya estaba al día" y no se escribía.
        original = texto
        salida = montar_pagina(texto, ruta, tema, FUERA.isdisjoint(archivo.relative_to(RAIZ).parts))
        if salida is None:
            # Un fragmento suelto (barra-lateral.html, frases.html) o
            # algo que no es una página completa: ni se toca.
            saltadas.append(archivo.relative_to(RAIZ).as_posix())
            continue
        if archivo.relative_to(RAIZ).as_posix() not in PLANTILLAS:
            salida, huella = poner_version(salida)
            if huella:
                huellas[ruta] = huella

        if salida == original:
            iguales.append(archivo.relative_to(RAIZ).as_posix())
        else:
            cambiadas.append(
                (archivo.relative_to(RAIZ).as_posix(), len(hojas_de(ruta)))
            )
            if not probar:
                escribir_texto(archivo, salida, crlf)

    if huellas and escribir_versiones_de_paginas(huellas, probar):
        print("Huellas de las páginas apuntadas en datos/sitio/versiones.json: %d" % len(huellas))

    escritas, quitadas = escribir_ligeras(probar)
    if escritas:
        print(("Copias sin comentarios escritas en ligero/: %d" if not probar
               else "Copias sin comentarios que se escribirían: %d") % len(escritas))
    if quitadas:
        print("Quitadas de ligero/ (ya no las pide nadie): %s" % ", ".join(quitadas))

    if cambiadas:
        print("Actualizadas:" if not probar else "Se actualizarían:")
        for nombre, cuantas in cambiadas:
            print(f"  {nombre}  ({cuantas} hojas de estilo)")
    if iguales:
        print(f"Ya estaban al día: {len(iguales)} página(s).")
    if saltadas:
        print(f"Sin cabecera (no son páginas completas): {', '.join(saltadas)}")
    if not cambiadas and not iguales:
        print("No he encontrado ninguna página. ¿Estás en la carpeta raíz?")
        sys.exit(1)


if __name__ == "__main__":
    main()
