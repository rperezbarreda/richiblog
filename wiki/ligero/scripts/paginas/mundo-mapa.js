/* Copia sin comentarios. La escribe actualizar-cabeceras.py: no se edita.
   fuente: /wiki/scripts/paginas/mundo-mapa.js
*/
const ZOOMS_DE_MAPA = [1, 1.5, 2, 3, 4, 6, 8, 12, 16];
const ZOOM_MAXIMO_DE_MAPA = 6;
const PIN_EN_PANTALLA = 15;
const TIPOS_DE_SITIO_DE_MAPA = [["capital", "capitales"], ["capital-provincial", "capitales de provincia"], ["ciudad", "ciudades"], ["pueblo", "pueblos"],
    ["fortaleza", "fortalezas"], ["ruina", "ruinas"], ["puerto", "puertos"], ["templo", "templos"],
    ["torre", "torres"], ["cueva", "cuevas"], ["mina", "minas"], ["puente", "puentes"], ["batalla", "batallas"],
    ["mazmorra", "mazmorras"], ["campamento", "campamentos"], ["", "sin tipo"]];
const MEMORIA_DE_PANELES_DE_MAPA = "mapa-paneles";
const ANCHO_ESTRECHO_DE_MAPA = 700;
const CLASES_DE_ZONA_DE_MAPA = [["vecino", "países vecinos"], ["provincia", "provincias y comarcas"], ["lago", "lagos"],
    ["mar", "mares"], ["bahia", "bahías y golfos"], ["estrecho", "estrechos y canales"], ["bosque", "bosques"], ["montana", "montañas"], ["desierto", "desiertos"],
    ["pantano", "pantanos y ciénagas"], ["valle", "valles y llanuras"], ["hielo", "hielos y glaciares"], ["otra", "países y regiones"]];
const CLASES_DE_RED_DE_MAPA = ["camino", "sendero", "ruta", "maritima"];
const COSTE_DE_RAYA_DE_MAPA = { camino: 1, sendero: 1.3, ruta: 1, maritima: 1 };
const COSTE_CAMPO_DE_MAPA = 2;
const ZONAS_NATURALES_DE_MAPA = ["lago", "mar", "bahia", "estrecho", "bosque", "montana", "desierto", "pantano", "valle", "hielo"];
const MODOS_CON_DATOS_DE_MAPA = [["region", "región", "◍"], ["gobierno", "gobierno", "♛"], ["religion", "religión", "☼"],
    ["pueblos", "pueblos", "☺"], ["diplomacia", "diplomacia", "⚔"]];
const COLORES_DE_DATOS_DE_MAPA = 10;
const PESTANAS_DE_CAPAS = [["politico", "político"], ["fisico", "físico"], ["rutas", "rutas"], ["sitios", "sitios"], ["mas", "más"]];
const ZONAS_POLITICAS_DE_MAPA = ["vecino", "provincia", "otra"];
initializeMundoMapa();
function elementosDeMapa(mando, selector) {
    const espera = mando.caja.querySelector("template[data-mapa-a-la-espera]");
    return [...mando.dibujo.querySelectorAll(selector)].concat(espera ? [...espera.content.querySelectorAll(selector)] : []);
}
function cargarLoQueEsperaDeMapa(mando, cuales) {
    const espera = mando.caja.querySelector("template[data-mapa-a-la-espera]");
    if (!espera) {
        return false;
    }
    const destinos = { pines: ".mapa-pines", caminos: ".mapa-lineas.es-caminos:not(.es-puentes)", rios: ".mapa-lineas.es-rios",
        otras: ".mapa-lineas.es-otras", puentes: ".mapa-lineas.es-puentes", zonas: ".mapa-zonas-regionales" };
    let alguno = false;
    espera.content.querySelectorAll("[data-mapa-destino]").forEach((grupo) => {
        const cual = grupo.getAttribute("data-mapa-destino");
        if (cuales && !cuales.includes(cual)) {
            return;
        }
        const donde = mando.dibujo.querySelector(destinos[cual] || "nada");
        if (donde) {
            grupo.querySelectorAll("title").forEach((viejo) => viejo.remove());
            donde.append(...grupo.childNodes);
            alguno = true;
        }
        grupo.remove();
    });
    if (!espera.content.querySelector("[data-mapa-destino]")) {
        espera.remove();
    }
    if (alguno) {
        escalarPinesDeMapa(mando);
    }
    return alguno;
}
function cargarLoQueHaceFaltaDeMapa(mando) {
    if (mando.poniendoVista || !mando.caja.querySelector("template[data-mapa-a-la-espera]")) {
        return;
    }
    const marcada = (selector) => {
        const casilla = mando.caja.querySelector(selector);
        return !casilla || casilla.checked;
    };
    const regional = mando.caja.querySelector("[data-mapa-regional]");
    const cuales = [];
    if (regional && regional.checked) {
        if (marcada("[data-mapa-pines]")) {
            cuales.push("pines");
        }
        if (marcada('[data-mapa-lineas="caminos"]')) {
            cuales.push("caminos", "puentes");
        }
        if (marcada('[data-mapa-lineas="rios"]')) {
            cuales.push("rios");
        }
        if (marcada('[data-mapa-lineas="otras"]')) {
            cuales.push("otras");
        }
    }
    const zonas = mando.caja.querySelector("[data-mapa-zonas-regionales]");
    if (zonas && zonas.checked) {
        cuales.push("zonas");
    }
    if (cuales.length) {
        cargarLoQueEsperaDeMapa(mando, cuales);
    }
}
function initializeMundoMapa() {
    const caja = document.querySelector("[data-mapa]");
    const lienzo = caja && caja.querySelector("[data-mapa-lienzo]");
    const dibujo = lienzo && lienzo.querySelector(".mapa-svg");
    if (!caja || !lienzo || !dibujo) {
        return;
    }
    const mando = {
        caja: caja,
        lienzo: lienzo,
        dibujo: dibujo,
        zoom: 1,
        maximo: parseFloat(dibujo.getAttribute("data-mapa-zoom-maximo")) || ZOOM_MAXIMO_DE_MAPA,
        cerca: parseFloat(dibujo.getAttribute("data-mapa-cerca")) || 2,
        pin: parseFloat(dibujo.getAttribute("data-mapa-pin")) || PIN_EN_PANTALLA,
        cifra: caja.querySelector("[data-mapa-cifra]"),
        mas: caja.querySelector("[data-mapa-mas]"),
        menos: caja.querySelector("[data-mapa-menos]"),
        ajustar: caja.querySelector("[data-mapa-ajustar]"),
    };
    if (mando.mas) {
        mando.mas.addEventListener("click", () => moverZoomDeMapa(mando, 1));
    }
    if (mando.menos) {
        mando.menos.addEventListener("click", () => moverZoomDeMapa(mando, -1));
    }
    if (mando.ajustar) {
        mando.ajustar.addEventListener("click", () => {
            ponerZoomDeMapa(mando, 1);
            centrarMapa(mando);
        });
    }
    lienzo.addEventListener("wheel", (evento) => {
        if (evento.shiftKey) {
            return;
        }
        const cuanto = ruedaDeMapa(evento);
        if (cuanto > 0 && mando.zoom <= 1.0005) {
            return;
        }
        evento.preventDefault();
        const paso = Math.max(0.5, Math.min(2, Math.exp(-cuanto / 500)));
        ponerZoomDeMapa(mando, mando.zoom * paso, evento.clientX, evento.clientY);
    }, { passive: false });
    lienzo.addEventListener("keydown", (evento) => {
        if (evento.ctrlKey || evento.metaKey || evento.altKey) {
            return;
        }
        if (evento.key === "+" || evento.key === "=") {
            evento.preventDefault();
            moverZoomDeMapa(mando, 1);
        } else if (evento.key === "-" || evento.key === "_") {
            evento.preventDefault();
            moverZoomDeMapa(mando, -1);
        } else if (evento.key === "0") {
            evento.preventDefault();
            ponerZoomDeMapa(mando, 1);
            centrarMapa(mando);
        }
    });
    window.addEventListener("resize", () => rehacerMapa(mando));
    caja.mandoDeMapa = mando;
    caja.addEventListener("change", () => cargarLoQueHaceFaltaDeMapa(mando));
    prepararInterfazDeMapa(mando);
    prepararPantallaCompletaDeMapa(mando);
    prepararArrastreDeMapa(mando);
    prepararCapasDeMapa(caja);
    mejorarImagenDeMapa(mando);
    prepararRegionesDeMapa(caja);
    prepararFiltrosDeSitiosDeMapa(mando);
    prepararGloboDeMapa(mando);
    prepararSitiosDeMapa();
    prepararEscalaDeMapa(mando);
    prepararMedirDeMapa(mando);
    prepararLeyendaDeMapa(mando);
    prepararRutaDeMapa(mando);
    prepararBuscadorDeMapa(mando);
    fijarMigasDeMapa();
    const vistaRecordada = prepararVistasDeMapa(mando);
    mando.anchoLienzo = lienzo.clientWidth;
    ponerZoomDeMapa(mando, 1);
    centrarMapa(mando);
    if (vistaRecordada) {
        vistaRecordada();
    }
    prepararSesionesDeMapa(mando);
    prepararImagenesDeMapa(mando);
}
function prepararVistasDeMapa(mando) {
    const menu = mando.caja.querySelector("[data-mapa-mandos]");
    const cuerpo = menu && (menu.querySelector(".mapa-panel-cuerpo") || menu);
    if (!cuerpo || !cuerpo.querySelector("input")) {
        return null;
    }
    const caja = mando.caja;
    const una = (selector) => caja.querySelector(selector);
    const casillas = [...cuerpo.querySelectorAll("input[type=checkbox], input[type=radio]")];
    const deSalida = new Map(casillas.map((c) => [c, c.checked]));
    let poniendo = false;
    const poner = (casilla, si) => {
        if (casilla && casilla.type === "radio" && !si) {
            return;
        }
        if (casilla && casilla.checked !== si) {
            casilla.checked = si;
            casilla.dispatchEvent(new Event("change", { bubbles: true }));
        }
    };
    const nivel = (valor) => {
        const radio = una('[data-mapa-nivel-casilla][value="' + valor + '"]');
        poner(radio, true);
        return !!radio;
    };
    const rayas = (caminos, rios, otras) => {
        poner(una('[data-mapa-lineas="caminos"]'), caminos);
        poner(una('[data-mapa-lineas="rios"]'), rios);
        poner(una('[data-mapa-lineas="otras"]'), otras);
    };
    const tipos = (lista) => {
        cuerpo.querySelectorAll(".mapa-tipos-de-sitio input[type=checkbox]").forEach((c) => poner(c, !lista || lista.includes(c.value)));
    };
    const zonas = (deja) => {
        cuerpo.querySelectorAll("[data-mapa-zona-clase]").forEach((c) => poner(c, deja(c.getAttribute("data-mapa-zona-clase"))));
    };
    const nombres = (paises, naturales, textos) => {
        poner(una("[data-mapa-nombres-paises]"), paises);
        poner(una("[data-mapa-nombres-naturales]"), naturales);
        poner(una("[data-mapa-nombres]"), textos);
    };
    const VISTAS = {
        siempre: () => casillas.forEach((c) => poner(c, deSalida.get(c))),
        todo: () => {
            casillas.forEach((c) => c.type === "checkbox" && poner(c, true));
            if (!nivel("todo")) {
                nivel("paises");
            }
        },
        politico: () => {
            if (!nivel("paises")) {
                nivel("todo");
            }
            poner(una("[data-mapa-regiones]"), true);
            poner(una("[data-mapa-regional]"), false);
            poner(una("[data-mapa-zonas-regionales]"), false);
            poner(una("[data-mapa-pines]"), true);
            tipos(["capital", "capital-provincial", "ciudad"]);
            poner(una("[data-mapa-provincias]"), true);
            poner(una("[data-mapa-tramas]"), false);
            rayas(false, true, false);
            zonas((clase) => !ZONAS_NATURALES_DE_MAPA.includes(clase) || clase === "lago" || clase === "mar" || clase === "bahia" || clase === "estrecho");
            nombres(true, false, true);
        },
        fisico: () => {
            nivel("nada");
            poner(una("[data-mapa-regiones]"), true);
            poner(una("[data-mapa-regional]"), true);
            poner(una("[data-mapa-zonas-regionales]"), true);
            poner(una("[data-mapa-pines]"), false);
            rayas(false, true, false);
            poner(una("[data-mapa-tramas]"), true);
            poner(una("[data-mapa-provincias]"), false);
            zonas((clase) => ZONAS_NATURALES_DE_MAPA.includes(clase));
            nombres(false, true, true);
        },
        rutas: () => {
            nivel("nada");
            poner(una("[data-mapa-regiones]"), true);
            poner(una("[data-mapa-regional]"), true);
            poner(una("[data-mapa-zonas-regionales]"), false);
            poner(una("[data-mapa-pines]"), true);
            tipos(null);
            rayas(true, true, true);
            zonas((clase) => clase === "vecino");
            nombres(true, false, true);
            if (una("[data-mapa-regional]") && mando.zoom < 2) {
                ponerZoomDeMapa(mando, 2);
            }
        },
        imagen: () => {
            nivel("nada");
            casillas.forEach((c) => c.type === "checkbox" && !c.hasAttribute("data-mapa-rosa") && poner(c, false));
        },
    };
    MODOS_CON_DATOS_DE_MAPA.forEach(([valor]) => {
        VISTAS[valor] = () => {
            VISTAS.politico();
            poner(una("[data-mapa-provincias]"), false);
            zonas((clase) => clase === "otra" || clase === "vecino");
        };
    });
    const dePais = mando.dibujo.hasAttribute("data-mapa-pais");
    if (dePais) {
        VISTAS.region = () => {
            VISTAS.politico();
            poner(una("[data-mapa-provincias]"), true);
            zonas((clase) => clase === "otra" || clase === "vecino" || clase === "provincia");
            nombres(true, true, true);
        };
        VISTAS.diplomacia = () => {
            VISTAS.politico();
            poner(una("[data-mapa-provincias]"), true);
            zonas((clase) => clase === "otra" || clase === "vecino" || clase === "provincia");
        };
    }
    const conFichas = !!mando.dibujo.querySelector("[data-mapa-ficha]");
    const NOMBRES_DE_VISTA = [["siempre", "de siempre", "◎"], ["politico", "político", "⚑"], ["fisico", "físico", "⛰"],
        ["rutas", "rutas", "⇢"]]
        .concat(conFichas ? MODOS_CON_DATOS_DE_MAPA.filter(([valor]) => !dePais || valor === "region" || valor === "diplomacia")
            .map(([valor, texto, icono]) => [valor, dePais && valor === "region" ? "provincias" : texto, icono, true]) : [])
        .concat([["todo", "todo", "▦", "final"], ["imagen", "solo la imagen", "▢", "final"]]);
    const fila = document.createElement("div");
    fila.className = "mapa-modos";
    fila.setAttribute("role", "group");
    fila.setAttribute("aria-label", "Modos del mapa");
    let antes = false;
    let antesFinal = false;
    const botonesDeVista = NOMBRES_DE_VISTA.map(([valor, texto, icono, deDatos]) => {
        if (deDatos === "final" && !antesFinal) {
            antesFinal = true;
            const raya = document.createElement("span");
            raya.className = "mapa-modos-raya";
            raya.setAttribute("aria-hidden", "true");
            fila.appendChild(raya);
        } else if (deDatos === true && !antes) {
            antes = true;
            const raya = document.createElement("span");
            raya.className = "mapa-modos-raya";
            raya.setAttribute("aria-hidden", "true");
            fila.appendChild(raya);
        }
        const boton = document.createElement("button");
        boton.type = "button";
        boton.className = "mapa-modo";
        boton.value = valor;
        boton.title = "Modo " + texto;
        const dibujo = document.createElement("span");
        dibujo.className = "mapa-modo-icono";
        dibujo.setAttribute("aria-hidden", "true");
        dibujo.textContent = icono;
        const nombre = document.createElement("span");
        nombre.className = "mapa-modo-nombre";
        nombre.textContent = texto;
        boton.appendChild(dibujo);
        boton.appendChild(nombre);
        boton.setAttribute("aria-pressed", valor === "siempre" ? "true" : "false");
        fila.appendChild(boton);
        return boton;
    });
    const estado = document.createElement("span");
    estado.className = "mapa-modos-estado";
    estado.setAttribute("role", "status");
    fila.insertBefore(estado, fila.firstChild);
    const marcarVista = (cual) => {
        mando.dibujo.setAttribute("data-mapa-modo", cual);
        botonesDeVista.forEach((b) => b.setAttribute("aria-pressed", b.value === cual ? "true" : "false"));
        const suyo = NOMBRES_DE_VISTA.find(([v]) => v === cual);
        estado.textContent = cual === "personalizada" ? "a tu manera" : suyo ? suyo[1] : "";
    };
    marcarVista("siempre");
    caja.insertBefore(fila, mando.lienzo.nextSibling);
    mando.tiraDeModos = fila;
    ponerBuscarYRutaEnLaTira(mando, fila);
    const pestanas = repartirCapasEnPestanas(cuerpo);
    const clave = "mapa-vista:" + location.pathname;
    const aplicar = (cual) => {
        if (!VISTAS[cual]) {
            return;
        }
        poniendo = true;
        mando.poniendoVista = true;
        VISTAS[cual]();
        mando.poniendoVista = false;
        poniendo = false;
        cargarLoQueHaceFaltaDeMapa(mando);
        ponerDatosDeMapa(mando, cual);
        marcarVista(cual);
        try {
            localStorage.setItem(clave, cual);
        } catch (error) {
        }
    };
    botonesDeVista.forEach((b) => b.addEventListener("click", () => aplicar(b.value)));
    pestanas.addEventListener("change", () => {
        if (!poniendo) {
            ponerDatosDeMapa(mando, "");
            marcarVista("personalizada");
            try {
                localStorage.removeItem(clave);
            } catch (error) {
            }
        }
    });
    let recordada = "";
    try {
        recordada = localStorage.getItem(clave) || "";
    } catch (error) {
        recordada = "";
    }
    return recordada && recordada !== "siempre" ? () => aplicar(recordada) : null;
}
function ponerBuscarYRutaEnLaTira(mando, fila) {
    const estado = fila.querySelector(".mapa-modos-estado");
    const antesDe = estado ? estado.nextSibling : fila.firstChild;
    const hacer = (icono, texto) => {
        const boton = document.createElement("button");
        boton.type = "button";
        boton.className = "mapa-modo es-herramienta";
        boton.title = texto;
        boton.innerHTML = '<span class="mapa-modo-icono" aria-hidden="true">' + icono + '</span><span class="mapa-modo-nombre">' + texto + "</span>";
        return boton;
    };
    let puestos = 0;
    if (mando.buscador) {
        const flota = document.createElement("div");
        flota.className = "mapa-buscar-flota";
        flota.id = "mapa-buscar-flota";
        flota.hidden = true;
        flota.appendChild(mando.buscador);
        mando.caja.insertBefore(flota, fila);
        const boton = hacer("⌕", "buscar");
        boton.setAttribute("aria-controls", flota.id);
        boton.setAttribute("aria-expanded", "false");
        const poner = (abierto) => {
            flota.hidden = !abierto;
            boton.setAttribute("aria-expanded", String(abierto));
            if (abierto) {
                const campo = flota.querySelector("input");
                if (campo) {
                    campo.focus();
                }
            }
        };
        boton.addEventListener("click", () => poner(flota.hidden));
        flota.addEventListener("keydown", (evento) => {
            if (evento.key === "Escape") {
                poner(false);
                boton.focus();
            }
        });
        mando.abrirBuscador = () => poner(true);
        fila.insertBefore(boton, antesDe);
        puestos += 1;
    }
    const deRuta = mando.caja.querySelector("[data-mapa-ruta-boton]");
    if (deRuta) {
        deRuta.className = "mapa-modo es-herramienta";
        deRuta.innerHTML = '<span class="mapa-modo-icono" aria-hidden="true">⇄</span><span class="mapa-modo-nombre">ruta</span>';
        deRuta.setAttribute("aria-label", "Ruta entre dos puntos");
        deRuta.title = "Ruta entre dos puntos";
        fila.insertBefore(deRuta, antesDe);
        puestos += 1;
    }
    if (puestos) {
        const raya = document.createElement("span");
        raya.className = "mapa-modos-raya";
        raya.setAttribute("aria-hidden", "true");
        fila.insertBefore(raya, antesDe);
    }
}
function hacerLeyendaMovible(mando, caja) {
    const cabeza = document.createElement("div");
    cabeza.className = "mapa-datos-cabeza";
    const plegar = document.createElement("button");
    plegar.type = "button";
    plegar.className = "mapa-datos-plegar";
    const cuerpo = document.createElement("div");
    cuerpo.className = "mapa-datos-cuerpo";
    cuerpo.id = "mapa-datos-cuerpo";
    plegar.setAttribute("aria-controls", cuerpo.id);
    const asa = document.createElement("span");
    asa.className = "mapa-datos-asa";
    asa.setAttribute("aria-hidden", "true");
    asa.textContent = "⠿";
    cabeza.appendChild(asa);
    cabeza.appendChild(plegar);
    caja.appendChild(cabeza);
    caja.appendChild(cuerpo);
    const guardar = (clave, valor) => {
        try {
            sessionStorage.setItem("mapa-leyenda-" + clave, valor);
        } catch (error) {
        }
    };
    const leer = (clave) => {
        try {
            return sessionStorage.getItem("mapa-leyenda-" + clave);
        } catch (error) {
            return null;
        }
    };
    const ponerPlegada = (si) => {
        cuerpo.hidden = si;
        plegar.setAttribute("aria-expanded", String(!si));
        plegar.textContent = si ? "▸" : "▾";
        plegar.title = si ? "Desplegar la leyenda" : "Plegar la leyenda";
        plegar.setAttribute("aria-label", plegar.title);
        guardar("plegada", si ? "1" : "0");
    };
    plegar.addEventListener("click", () => ponerPlegada(!cuerpo.hidden));
    ponerPlegada(leer("plegada") === "1");
    const ponerSitio = (x, y) => {
        const marco = mando.lienzo.getBoundingClientRect();
        const suyo = caja.getBoundingClientRect();
        const izq = Math.max(0, Math.min(marco.width - suyo.width, x));
        const arr = Math.max(0, Math.min(marco.height - suyo.height, y));
        caja.style.left = izq + "px";
        caja.style.top = arr + "px";
        caja.style.right = "auto";
        caja.classList.add("esta-movida");
        return [izq, arr];
    };
    let inicio = null;
    cabeza.addEventListener("pointerdown", (evento) => {
        if (evento.target.closest("button") || evento.button !== 0) {
            return;
        }
        const suyo = caja.getBoundingClientRect();
        const marco = mando.lienzo.getBoundingClientRect();
        inicio = [evento.clientX - (suyo.left - marco.left), evento.clientY - (suyo.top - marco.top)];
        cabeza.setPointerCapture(evento.pointerId);
        evento.preventDefault();
    });
    cabeza.addEventListener("pointermove", (evento) => {
        if (inicio) {
            ponerSitio(evento.clientX - inicio[0], evento.clientY - inicio[1]);
        }
    });
    const soltar = () => {
        if (inicio) {
            inicio = null;
            guardar("sitio:" + location.pathname, JSON.stringify([parseFloat(caja.style.left) || 0, parseFloat(caja.style.top) || 0]));
        }
    };
    cabeza.addEventListener("pointerup", soltar);
    cabeza.addEventListener("pointercancel", soltar);
    mando.recolocarLeyenda = () => {
        let sitio = null;
        try {
            sitio = JSON.parse(leer("sitio:" + location.pathname) || "null");
        } catch (error) {
            sitio = null;
        }
        if (Array.isArray(sitio)) {
            ponerSitio(sitio[0], sitio[1]);
        }
    };
    return cuerpo;
}
function fichaDeMapa(el) {
    if (!el || !el.hasAttribute || !el.hasAttribute("data-mapa-ficha")) {
        return null;
    }
    if (!el.fichaLeida) {
        try {
            el.fichaLeida = JSON.parse(el.getAttribute("data-mapa-ficha")) || {};
        } catch (error) {
            el.fichaLeida = {};
        }
    }
    return el.fichaLeida;
}
function leyendaDeDatosDeMapa(mando) {
    if (!mando.leyendaDeDatos) {
        const caja = document.createElement("div");
        caja.className = "mapa-datos-leyenda";
        caja.setAttribute("role", "region");
        caja.setAttribute("aria-label", "Leyenda del modo");
        caja.hidden = true;
        mando.caja.insertBefore(caja, mando.lienzo.nextSibling);
        mando.leyendaCaja = caja;
        mando.leyendaDeDatos = hacerLeyendaMovible(mando, caja);
        mando.leyendaDeDatos.setAttribute("role", "status");
    }
    return mando.leyendaDeDatos;
}
function ponerDatosDeMapa(mando, modo) {
    const dibujo = mando.dibujo;
    const paises = [...dibujo.querySelectorAll(".mapa-forma[data-mapa-ficha]")];
    const esDeDatos = MODOS_CON_DATOS_DE_MAPA.some(([m]) => m === modo);
    paises.forEach((p) => {
        p.removeAttribute("data-mapa-dato");
        p.style.removeProperty("--mapa-dato");
    });
    dibujo.querySelectorAll(".mapa-bordes-de-region").forEach((g) => g.toggleAttribute("hidden", modo !== "region"));
    dibujo.classList.toggle("con-datos", esDeDatos);
    dibujo.classList.toggle("con-diplomacia", modo === "diplomacia");
    mando.modoDeDatos = esDeDatos ? modo : "";
    if (!mando.tiraDeModos) {
        return;
    }
    const leyenda = leyendaDeDatosDeMapa(mando);
    leyenda.textContent = "";
    mando.leyendaCaja.hidden = !esDeDatos;
    if (!esDeDatos) {
        return;
    }
    if (mando.recolocarLeyenda) {
        requestAnimationFrame(mando.recolocarLeyenda);
    }
    const nombre = modo === "region" && dibujo.hasAttribute("data-mapa-pais") ? "provincias"
        : MODOS_CON_DATOS_DE_MAPA.find(([m]) => m === modo)[1];
    const cabeza = mando.leyendaCaja.querySelector(".mapa-datos-cabeza");
    let titulo = cabeza.querySelector(".mapa-datos-titulo");
    if (!titulo) {
        titulo = document.createElement("p");
        titulo.className = "mapa-datos-titulo";
        cabeza.insertBefore(titulo, cabeza.querySelector(".mapa-datos-plegar"));
    }
    titulo.textContent = nombre;
    const fila = (dato, texto, cuantos) => {
        const linea = document.createElement("p");
        linea.className = "mapa-datos-fila";
        const muestra = document.createElement("span");
        muestra.className = "mapa-datos-muestra";
        muestra.setAttribute("data-mapa-dato", dato);
        if (/^\d+$/.test(dato)) {
            muestra.style.setProperty("--mapa-dato", "var(--mapa-dato-" + dato + ")");
        }
        muestra.setAttribute("aria-hidden", "true");
        linea.appendChild(muestra);
        linea.appendChild(document.createTextNode(texto + (cuantos ? " (" + cuantos + ")" : "")));
        leyenda.appendChild(linea);
    };
    if (modo === "diplomacia") {
        prepararDiplomaciaDeMapa(mando, paises);
        paises.forEach((p) => p.setAttribute("data-mapa-dato", "nada"));
        const ayuda = document.createElement("p");
        ayuda.className = "mapa-datos-ayuda";
        ayuda.textContent = "Pasa el ratón por un país.";
        leyenda.appendChild(ayuda);
        mando.ayudaDeDiplomacia = ayuda;
        if (mando.marcarDiplomacia) {
            mando.marcarDiplomacia(null);
        }
        fila("yo", "el país", 0);
        fila("aliado", "aliados", 0);
        fila("enemigo", "enemigos", 0);
        fila("union", "unión personal", 0);
        fila("vasallo", "sus vasallos", 0);
        fila("senor", "su señor", 0);
        fila("neutral", "neutrales (sin nada en su ficha)", 0);
        return;
    }
    const dePais = modo === "region" && dibujo.hasAttribute("data-mapa-pais");
    const esProvincia = (p) => p.classList.contains("es-zona-provincia");
    const valorDe = dePais
        ? (p) => (esProvincia(p) ? (fichaDeMapa(p).pagina || p.getAttribute("data-mapa-nombre") || "").trim() : "")
        : (p) => (fichaDeMapa(p)[modo] || "").trim();
    const cuenta = new Map();
    const vistos = new Set();
    paises.forEach((p) => {
        const quien = fichaDeMapa(p).pagina || p.getAttribute("data-mapa-nombre");
        const v = valorDe(p);
        if (v && !vistos.has(quien)) {
            vistos.add(quien);
            cuenta.set(v, (cuenta.get(v) || 0) + 1);
        }
    });
    const orden = [...cuenta.keys()].sort((a, b) => cuenta.get(b) - cuenta.get(a) || a.localeCompare(b, "es"));
    const color = new Map(orden.map((v, i) => [v, i < COLORES_DE_DATOS_DE_MAPA ? String(i + 1) : "otros"]));
    let sinDato = 0;
    paises.forEach((p) => {
        const v = valorDe(p);
        if (dePais && !esProvincia(p)) {
            p.setAttribute("data-mapa-dato", "nada");
            return;
        }
        const dato = v ? color.get(v) : "sin";
        if (!v) {
            sinDato += 1;
        }
        p.setAttribute("data-mapa-dato", dato);
        if (/^\d+$/.test(dato)) {
            p.style.setProperty("--mapa-dato", "var(--mapa-dato-" + dato + ")");
        }
    });
    if (modo === "region" && !dePais) {
        pintarBordesDeRegion(mando, paises, valorDe, color);
    }
    orden.slice(0, COLORES_DE_DATOS_DE_MAPA).forEach((v) => fila(color.get(v), v, cuenta.get(v)));
    if (orden.length > COLORES_DE_DATOS_DE_MAPA) {
        fila("otros", "otros", orden.slice(COLORES_DE_DATOS_DE_MAPA).reduce((n, v) => n + cuenta.get(v), 0));
    }
    if (sinDato) {
        fila("sin", "por decidir", 0);
    }
}
function pintarBordesDeRegion(mando, paises, valorDe, color) {
    const dibujo = mando.dibujo;
    if (dibujo.querySelector(".mapa-bordes-de-region") || !paises.length || !window.Path2D) {
        return;
    }
    const caja = dibujo.viewBox && dibujo.viewBox.baseVal;
    if (!caja || !caja.width) {
        return;
    }
    const escala = Math.min(4, 1600 / Math.max(caja.width, caja.height));
    const ancho = Math.ceil(caja.width * escala) + 2;
    const alto = Math.ceil(caja.height * escala) + 2;
    const porRegion = new Map();
    paises.forEach((p) => {
        const v = valorDe(p);
        if (v && !p.closest(".mapa-regiones")) {
            (porRegion.get(v) || porRegion.set(v, []).get(v)).push(p);
        }
    });
    const svgNS = "http://www.w3.org/2000/svg";
    const grupo = document.createElementNS(svgNS, "g");
    grupo.setAttribute("class", "mapa-bordes-de-region");
    grupo.setAttribute("aria-hidden", "true");
    const lienzo = document.createElement("canvas");
    lienzo.width = ancho;
    lienzo.height = alto;
    const ctx = lienzo.getContext("2d", { willReadFrequently: true });
    porRegion.forEach((suyos, v) => {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, ancho, alto);
        ctx.setTransform(escala, 0, 0, escala, 1 - caja.x * escala, 1 - caja.y * escala);
        ctx.fillStyle = "#fff";
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = Math.max(caja.width, caja.height) / 400;
        ctx.lineJoin = "round";
        suyos.forEach((p) => p.querySelectorAll("path:not(.mapa-trama)").forEach((camino) => {
            const d = camino.getAttribute("d");
            if (d) {
                const forma = new Path2D(d);
                ctx.fill(forma, "evenodd");
                ctx.stroke(forma);
            }
        }));
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        const datos = ctx.getImageData(0, 0, ancho, alto).data;
        const rejilla = new Uint8Array(ancho * alto);
        for (let k = 0; k < rejilla.length; k++) {
            rejilla[k] = datos[k * 4 + 3] >= 128 ? 1 : 0;
        }
        for (let i = 0; i < ancho; i++) {
            rejilla[i] = 0;
            rejilla[(alto - 1) * ancho + i] = 0;
        }
        for (let j = 0; j < alto; j++) {
            rejilla[j * ancho] = 0;
            rejilla[j * ancho + ancho - 1] = 0;
        }
        const minimo = 16;
        const d = contornosDeRejilla(rejilla, ancho, alto)
            .filter((lazo) => lazo.length >= minimo)
            .map((lazo) => simplificarLazo(lazo, 0.9).map((q) => [(q[0] - 1) / escala + caja.x, (q[1] - 1) / escala + caja.y]))
            .filter((lazo) => lazo.length >= 3)
            .map((lazo) => "M" + lazo.map((q) => q[0].toFixed(1) + " " + q[1].toFixed(1)).join("L") + "Z").join("");
        if (!d) {
            return;
        }
        const dato = color.get(v);
        ["es-fondo", "es-raya"].forEach((clase) => {
            const raya = document.createElementNS(svgNS, "path");
            raya.setAttribute("d", d);
            raya.setAttribute("class", "mapa-borde-de-region " + clase);
            raya.setAttribute("vector-effect", "non-scaling-stroke");
            if (clase === "es-raya" && /^\d+$/.test(dato)) {
                raya.style.setProperty("--mapa-dato", "var(--mapa-dato-" + dato + ")");
            }
            grupo.appendChild(raya);
        });
    });
    const paisesG = paises[0].closest(".mapa-formas") || paises[0].parentNode;
    paisesG.parentNode.insertBefore(grupo, paisesG.nextSibling);
}
function contornosDeRejilla(rejilla, ancho, alto) {
    const vecinos = new Map();
    const unir = (a, b) => {
        (vecinos.get(a) || vecinos.set(a, []).get(a)).push(b);
        (vecinos.get(b) || vecinos.set(b, []).get(b)).push(a);
    };
    const ancho2 = 2 * ancho + 4;
    const llave = (x, y) => y * ancho2 + x;
    const en = (i, j) => rejilla[j * ancho + i];
    for (let j = 0; j < alto - 1; j++) {
        for (let i = 0; i < ancho - 1; i++) {
            const caso = en(i, j) * 8 + en(i + 1, j) * 4 + en(i + 1, j + 1) * 2 + en(i, j + 1);
            if (caso === 0 || caso === 15) {
                continue;
            }
            const T = llave(2 * i + 2, 2 * j + 1);
            const R = llave(2 * i + 3, 2 * j + 2);
            const B = llave(2 * i + 2, 2 * j + 3);
            const L = llave(2 * i + 1, 2 * j + 2);
            switch (caso) {
            case 1: case 14: unir(L, B); break;
            case 2: case 13: unir(B, R); break;
            case 3: case 12: unir(L, R); break;
            case 4: case 11: unir(T, R); break;
            case 6: case 9: unir(T, B); break;
            case 7: case 8: unir(T, L); break;
            case 5: unir(T, R); unir(L, B); break;
            case 10: unir(T, L); unir(B, R); break;
            default: break;
            }
        }
    }
    const vistos = new Set();
    const lazos = [];
    vecinos.forEach((_, inicio) => {
        if (vistos.has(inicio)) {
            return;
        }
        const lazo = [];
        let antes = -1;
        let ahora = inicio;
        while (ahora !== undefined && !vistos.has(ahora)) {
            vistos.add(ahora);
            lazo.push([(ahora % ancho2) / 2, Math.floor(ahora / ancho2) / 2]);
            const [a, b] = vecinos.get(ahora);
            const siguiente = a !== antes && !vistos.has(a) ? a : b !== antes && !vistos.has(b) ? b : undefined;
            antes = ahora;
            ahora = siguiente;
        }
        if (lazo.length >= 3) {
            lazos.push(lazo);
        }
    });
    return lazos;
}
function simplificarLazo(puntos, tolerancia) {
    const tramo = (lista) => {
        if (lista.length < 3) {
            return lista;
        }
        const [ax, ay] = lista[0];
        const [bx, by] = lista[lista.length - 1];
        const largo = Math.hypot(bx - ax, by - ay) || 1;
        let lejos = -1;
        let cual = 0;
        for (let k = 1; k < lista.length - 1; k++) {
            const [px, py] = lista[k];
            const dist = Math.abs((bx - ax) * (ay - py) - (ax - px) * (by - ay)) / largo;
            if (dist > lejos) {
                lejos = dist;
                cual = k;
            }
        }
        if (lejos <= tolerancia) {
            return [lista[0], lista[lista.length - 1]];
        }
        return tramo(lista.slice(0, cual + 1)).slice(0, -1).concat(tramo(lista.slice(cual)));
    };
    let lejos = 0;
    let cual = 0;
    puntos.forEach((p, k) => {
        const dist = Math.hypot(p[0] - puntos[0][0], p[1] - puntos[0][1]);
        if (dist > lejos) {
            lejos = dist;
            cual = k;
        }
    });
    const ida = tramo(puntos.slice(0, cual + 1));
    const vuelta = tramo(puntos.slice(cual).concat([puntos[0]]));
    return ida.slice(0, -1).concat(vuelta.slice(0, -1));
}
function prepararDiplomaciaDeMapa(mando, paises) {
    if (mando.diplomaciaLista) {
        return;
    }
    mando.diplomaciaLista = true;
    let propia = null;
    try {
        propia = JSON.parse(mando.dibujo.getAttribute("data-mapa-pais") || "null");
    } catch (error) {
        propia = null;
    }
    const nombrePropio = propia ? propia.pagina || "" : "";
    const nombreDe = (p) => (nombrePropio && p.classList.contains("es-zona-provincia") ? nombrePropio
        : fichaDeMapa(p).pagina || p.getAttribute("data-mapa-nombre") || "");
    const relaciones = new Map();
    const anadir = (a, b, tipo) => {
        if (!relaciones.has(a)) {
            relaciones.set(a, new Map());
        }
        relaciones.get(a).set(b, tipo);
    };
    const conFicha = paises.map((p) => [nombreDe(p), fichaDeMapa(p)]).filter(([, f]) => f);
    if (propia) {
        conFicha.push([nombrePropio, propia]);
    }
    conFicha.forEach(([yo, ficha]) => {
        (ficha.aliados || []).forEach((otro) => {
            anadir(yo, otro, "aliado");
            anadir(otro, yo, "aliado");
        });
        (ficha.enemigos || []).forEach((otro) => {
            anadir(yo, otro, "enemigo");
            anadir(otro, yo, "enemigo");
        });
        (ficha.union || []).forEach((otro) => {
            anadir(yo, otro, "union");
            anadir(otro, yo, "union");
        });
        (ficha.senor || []).forEach((otro) => {
            anadir(yo, otro, "senor");
            anadir(otro, yo, "vasallo");
        });
        (ficha.vasallos || []).forEach((otro) => {
            anadir(yo, otro, "vasallo");
            anadir(otro, yo, "senor");
        });
    });
    const marcar = (pais) => {
        if (mando.modoDeDatos !== "diplomacia") {
            return;
        }
        const yo = pais ? nombreDe(pais) : nombrePropio;
        const suyas = relaciones.get(yo) || new Map();
        paises.forEach((p) => {
            const otro = nombreDe(p);
            const esPais = !p.classList.contains("es-zona-provincia") || nombreDe(p) === nombrePropio;
            p.setAttribute("data-mapa-dato", !yo ? "nada" : otro === yo ? "yo" : suyas.get(otro) || (esPais ? "neutral" : "nada"));
        });
        if (mando.ayudaDeDiplomacia) {
            const cuantos = (tipo) => [...suyas].filter(([, t]) => t === tipo).length;
            const partes = [["aliado", "aliado", "aliados"], ["enemigo", "enemigo", "enemigos"],
                ["union", "unión personal", "uniones personales"], ["vasallo", "vasallo", "vasallos"],
                ["senor", "señor", "señores"]]
                .map(([tipo, uno, varios]) => [cuantos(tipo), uno, varios]).filter(([n]) => n)
                .map(([n, uno, varios]) => n + " " + (n === 1 ? uno : varios));
            mando.ayudaDeDiplomacia.textContent = !yo ? "Pasa el ratón por un país."
                : yo + ": " + (partes.length ? partes.join(", ") + "." : "sin relaciones en su ficha.")
                + (!pais && nombrePropio ? " Pasa el ratón por un vecino para ver las suyas." : "");
        }
    };
    mando.marcarDiplomacia = marcar;
    const debajo = (evento) => (evento.target && evento.target.closest ? evento.target.closest(".mapa-forma[data-mapa-ficha]") : null);
    mando.dibujo.addEventListener("mouseover", (evento) => {
        const p = debajo(evento);
        if (p) {
            marcar(p);
        }
    });
    mando.dibujo.addEventListener("focusin", (evento) => marcar(debajo(evento)));
    mando.lienzo.addEventListener("mouseleave", () => marcar(null));
}
function pestanaDeCasilla(entrada) {
    const a = (nombre) => entrada.hasAttribute(nombre);
    if (a("data-mapa-nivel-casilla") || a("data-mapa-provincias") || a("data-mapa-nombres-paises") || a("data-mapa-regiones")) {
        return "politico";
    }
    if (a("data-mapa-tramas") || a("data-mapa-zonas-regionales") || a("data-mapa-nombres-naturales") || a("data-mapa-nombres")
        || a("data-mapa-rosa") || a("data-mapa-capa-casilla")) {
        return "fisico";
    }
    if (a("data-mapa-lineas")) {
        return entrada.getAttribute("data-mapa-lineas") === "rios" ? "fisico" : "rutas";
    }
    if (a("data-mapa-regional")) {
        return "rutas";
    }
    if (a("data-mapa-pines")) {
        return "sitios";
    }
    return "mas";
}
function repartirCapasEnPestanas(cuerpo) {
    const caja = document.createElement("div");
    caja.className = "mapa-pestanas-capas";
    const lista = document.createElement("div");
    lista.className = "mapa-pestanas-lista";
    lista.setAttribute("role", "tablist");
    lista.setAttribute("aria-label", "Qué capas");
    caja.appendChild(lista);
    const hojas = {};
    PESTANAS_DE_CAPAS.forEach(([clave]) => {
        const hoja = document.createElement("div");
        hoja.className = "mapa-pestana-hoja";
        hoja.setAttribute("role", "tabpanel");
        hoja.id = "mapa-capas-hoja-" + clave;
        hojas[clave] = hoja;
    });
    const grupos = {};
    const grupoDe = (clave, titulo) => {
        const k = clave + "|" + titulo;
        if (!grupos[k]) {
            const grupo = document.createElement("div");
            grupo.className = "mapa-pestana-grupo";
            if (titulo) {
                const h = document.createElement("p");
                h.className = "mapa-capas-titulo";
                h.textContent = titulo;
                grupo.appendChild(h);
            }
            hojas[clave].appendChild(grupo);
            grupos[k] = grupo;
        }
        return grupos[k];
    };
    cuerpo.querySelectorAll(":scope > fieldset.mapa-capas:not(.mapa-filtro-sitios):not(.mapa-sesiones)").forEach((ver) => {
        const niveles = [...ver.querySelectorAll("[data-mapa-nivel-casilla]")].map((r) => r.closest("label"));
        if (niveles.length) {
            const grupo = document.createElement("fieldset");
            grupo.className = "mapa-capas mapa-capas-niveles";
            const leyenda = document.createElement("legend");
            leyenda.className = "mapa-capas-titulo";
            leyenda.textContent = "zonas grandes";
            grupo.appendChild(leyenda);
            niveles.forEach((l) => grupo.appendChild(l));
            hojas.politico.appendChild(grupo);
        }
        [...ver.querySelectorAll(".mapa-capa-casilla")].forEach((etiqueta) => {
            const entrada = etiqueta.querySelector("input");
            if (entrada) {
                grupoDe(pestanaDeCasilla(entrada), "se ve").appendChild(etiqueta);
            }
        });
        ver.remove();
    });
    cuerpo.querySelectorAll(":scope > .mapa-filtro-sitios").forEach((g) => hojas.sitios.appendChild(g));
    cuerpo.querySelectorAll(":scope > .mapa-sesiones").forEach((g) => hojas.rutas.appendChild(g));
    cuerpo.querySelectorAll(":scope > [data-mapa-zonas]").forEach((desplegable) => {
        desplegable.querySelectorAll(".mapa-zonas-grupo").forEach((g) => {
            const clase = g.getAttribute("data-mapa-zona-grupo") || "";
            const clave = ZONAS_POLITICAS_DE_MAPA.includes(clase) ? "politico" : ZONAS_NATURALES_DE_MAPA.includes(clase) ? "fisico" : "mas";
            const sueltas = g.querySelector(".mapa-zonas-lista");
            if (sueltas) {
                const plegadas = document.createElement("details");
                plegadas.className = "mapa-zonas-sueltas";
                const resumen = document.createElement("summary");
                resumen.textContent = "una a una (" + sueltas.children.length + ")";
                plegadas.appendChild(resumen);
                plegadas.appendChild(sueltas);
                g.appendChild(plegadas);
            }
            grupoDe(clave, "zonas").appendChild(g);
        });
        desplegable.remove();
    });
    [...cuerpo.childNodes].forEach((hijo) => {
        if (hijo.nodeType === 1) {
            hojas.mas.appendChild(hijo);
        } else {
            hijo.remove();
        }
    });
    const clave = "mapa-pestana:" + location.pathname;
    const botones = [];
    PESTANAS_DE_CAPAS.forEach(([k, texto]) => {
        const hoja = hojas[k];
        if (!hoja.querySelector("input, button, select")) {
            return;
        }
        const boton = document.createElement("button");
        boton.type = "button";
        boton.className = "mapa-pestana";
        boton.id = "mapa-capas-pestana-" + k;
        boton.value = k;
        boton.setAttribute("role", "tab");
        boton.setAttribute("aria-controls", hoja.id);
        boton.textContent = texto;
        hoja.setAttribute("aria-labelledby", boton.id);
        lista.appendChild(boton);
        caja.appendChild(hoja);
        botones.push(boton);
    });
    const abrir = (k, foco) => {
        botones.forEach((b) => {
            const si = b.value === k;
            b.setAttribute("aria-selected", si ? "true" : "false");
            b.tabIndex = si ? 0 : -1;
            hojas[b.value].hidden = !si;
            if (si && foco) {
                b.focus();
            }
        });
        try {
            localStorage.setItem(clave, k);
        } catch (error) {
        }
    };
    botones.forEach((b, i) => {
        b.addEventListener("click", () => abrir(b.value));
        b.addEventListener("keydown", (evento) => {
            const paso = { ArrowRight: 1, ArrowLeft: -1 }[evento.key];
            let otro = null;
            if (paso) {
                otro = botones[(i + paso + botones.length) % botones.length];
            } else if (evento.key === "Home") {
                otro = botones[0];
            } else if (evento.key === "End") {
                otro = botones[botones.length - 1];
            }
            if (otro) {
                evento.preventDefault();
                abrir(otro.value, true);
            }
        });
    });
    let recordada = "";
    try {
        recordada = localStorage.getItem(clave) || "";
    } catch (error) {
        recordada = "";
    }
    if (botones.length) {
        abrir(botones.some((b) => b.value === recordada) ? recordada : botones[0].value);
    }
    lista.hidden = botones.length < 2;
    cuerpo.appendChild(caja);
    return caja;
}
function prepararImagenesDeMapa(mando) {
    if (!mando.dibujo.querySelector("[data-mapa-ver]") || typeof openLightbox !== "function") {
        return;
    }
    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "lightbox-trigger visually-hidden";
    boton.tabIndex = -1;
    const img = document.createElement("img");
    img.alt = "";
    boton.appendChild(img);
    mando.caja.appendChild(boton);
    mando.lienzo.addEventListener("click", (evento) => {
        const pin = evento.target.closest("[data-mapa-ver]");
        if (!pin || !mando.lienzo.contains(pin)) {
            return;
        }
        const url = banderaSeguraDeMapa(pin.getAttribute("data-mapa-ver"));
        if (!url) {
            return;
        }
        evento.preventDefault();
        const titulo = pin.getAttribute("data-mapa-ver-titulo") || "";
        img.src = url;
        img.alt = titulo;
        boton.dataset.completa = url;
        boton.dataset.pie = titulo;
        if (mando.globo) {
            mando.globo.hidden = true;
        }
        openLightbox(boton);
    });
}
function prepararSesionesDeMapa(mando) {
    const casillas = [...mando.caja.querySelectorAll("[data-mapa-sesion-casilla]")];
    if (!casillas.length) {
        return;
    }
    const rutas = [...mando.dibujo.querySelectorAll("[data-mapa-sesion]")];
    const elegir = (valor, ir) => {
        rutas.forEach((r) => r.classList.toggle("es-apagada", Boolean(valor) && r.getAttribute("data-mapa-sesion") !== valor));
        const suya = valor && rutas.find((r) => r.getAttribute("data-mapa-sesion") === valor);
        if (suya && ir) {
            irASitioDeMapa(mando, suya);
        }
    };
    casillas.forEach((casilla) => {
        casilla.addEventListener("change", () => {
            if (casilla.checked) {
                elegir(casilla.value, true);
            }
        });
    });
    let pedida = "";
    try {
        pedida = String(Number(new URLSearchParams(window.location.search).get("sesion")) || "");
    } catch (error) {
        pedida = "";
    }
    const casilla = pedida && casillas.find((c) => c.value === pedida);
    if (casilla) {
        casilla.checked = true;
        requestAnimationFrame(() => elegir(pedida, true));
    }
}
function ruedaDeMapa(evento) {
    const cuanto = evento.deltaY || 0;
    if (evento.deltaMode === 1) {
        return cuanto * 16;
    }
    if (evento.deltaMode === 2) {
        return cuanto * 400;
    }
    return cuanto;
}
function moverZoomDeMapa(mando, hacia) {
    const ahora = mando.zoom || 1;
    let destino;
    if (hacia > 0) {
        destino = ZOOMS_DE_MAPA.find((z) => z > ahora + 0.001 && z <= mando.maximo);
        if (destino === undefined) {
            destino = mando.maximo;
        }
    } else {
        const menores = ZOOMS_DE_MAPA.filter((z) => z < ahora - 0.001);
        destino = menores.length ? menores[menores.length - 1] : 1;
    }
    ponerZoomDeMapa(mando, destino);
}
function ponerZoomDeMapa(mando, quiere, anclaX, anclaY) {
    const lienzo = mando.lienzo;
    const antes = mando.zoom || 1;
    const ahora = Math.max(1, Math.min(mando.maximo || ZOOM_MAXIMO_DE_MAPA, quiere || 1));
    const caja = lienzo.getBoundingClientRect();
    const haciaX = anclaX === undefined ? lienzo.clientWidth / 2 : anclaX - caja.left;
    const haciaY = anclaY === undefined ? lienzo.clientHeight / 2 : anclaY - caja.top;
    const puntoX = lienzo.scrollLeft + haciaX;
    const puntoY = lienzo.scrollTop + haciaY;
    const antesMargen = mando.margen || { x: 0, y: 0 };
    mando.zoom = ahora;
    lienzo.style.setProperty("--mapa-zoom", ahora);
    const margen = margenDeMapa(mando);
    lienzo.classList.toggle("se-puede-arrastrar", ahora > 1.0005 || conMargenDeMapa());
    lienzo.classList.toggle("esta-cerca", ahora >= (mando.cerca || 2) - 0.005);
    lienzo.classList.toggle("esta-medio", ahora >= 1.995);
    if (Math.abs(ahora - antes) > 0.0005) {
        const cuanto = ahora / antes;
        lienzo.scrollLeft = (puntoX - antesMargen.x) * cuanto + margen.x - haciaX;
        lienzo.scrollTop = (puntoY - antesMargen.y) * cuanto + margen.y - haciaY;
    }
    escalarPinesDeMapa(mando);
    mejorarImagenDeMapa(mando);
    pintarEscalaDeMapa(mando);
    alturaDelMenuDeMapa(mando);
    if (mando.cifra) {
        mando.cifra.textContent = Math.round(ahora * 100) + "%";
    }
    const abajo = ahora <= 1.0005;
    if (mando.menos) {
        mando.menos.disabled = abajo;
    }
    if (mando.mas) {
        mando.mas.disabled = ahora >= (mando.maximo || ZOOM_MAXIMO_DE_MAPA) - 0.0005;
    }
    if (mando.ajustar) {
        mando.ajustar.disabled = abajo && !conMargenDeMapa();
    }
}
function panelesQuietos(mando, panel) {
    if (panel && panel.classList.contains("es-libre")) {
        return mando.caja.classList.contains("es-estrecha");
    }
    return mando.caja.classList.contains("es-estrecha") || mando.caja.classList.contains("es-atracada");
}
function ajustarAltoDelMapa(mando) {
    const lienzo = mando.lienzo;
    const antes = lienzo.style.getPropertyValue("--mapa-alto");
    let ahora = "";
    if (mando.caja.classList.contains("es-atracada")) {
        const pagina = mando.caja.closest(".mundo-page");
        const desde = pagina ? pagina.getBoundingClientRect().top - pagina.scrollTop : -window.scrollY;
        const arriba = lienzo.getBoundingClientRect().top - desde;
        const ventana = pagina ? pagina.clientHeight : window.innerHeight;
        const abajo = pagina ? parseFloat(getComputedStyle(pagina).paddingBottom) || 0 : 0;
        ahora = Math.max(320, Math.round(ventana - arriba - abajo - 4)) + "px";
    }
    if (ahora === antes) {
        return false;
    }
    if (ahora) {
        lienzo.style.setProperty("--mapa-alto", ahora);
    } else {
        lienzo.style.removeProperty("--mapa-alto");
    }
    return true;
}
function alturaDelMenuDeMapa(mando) {
    const menu = mando.caja.querySelector("[data-mapa-mandos]");
    if (!menu) {
        return;
    }
    if (mando.interfaz) {
        const estrecha = window.innerWidth < ANCHO_ESTRECHO_DE_MAPA && !mando.aPantalla;
        mando.caja.classList.toggle("es-estrecha", estrecha);
        mando.caja.classList.toggle("es-atracada", !estrecha && !mando.aPantalla);
        if (ajustarAltoDelMapa(mando)) {
            requestAnimationFrame(() => rehacerMapa(mando));
        }
        const pila = mando.pilaDeZoom;
        if (pila && (estrecha ? pila.nextSibling !== mando.lienzo : mando.lienzo.nextSibling !== pila)) {
            mando.caja.insertBefore(pila, estrecha ? mando.lienzo : mando.lienzo.nextSibling);
        }
        mando.caja.querySelectorAll(".mapa-panel").forEach((panel) => {
            if (panel.style.maxHeight) {
                panel.style.maxHeight = "";
            }
            if (!panelesQuietos(mando, panel) && panel.colocarEnElMapa) {
                panel.colocarEnElMapa();
            }
        });
        return;
    }
    const alLado = menu.offsetTop === mando.lienzo.offsetTop && menu.offsetLeft < mando.lienzo.offsetLeft;
    menu.style.maxHeight = alLado ? Math.max(260, mando.lienzo.offsetHeight) + "px" : "";
}
function rehacerMapa(mando) {
    mando.topeLienzo = undefined;
    mando.anchoLienzo = mando.lienzo.clientWidth;
    margenDeMapa(mando);
    alturaDelMenuDeMapa(mando);
    escalarPinesDeMapa(mando);
    mejorarImagenDeMapa(mando);
    pintarEscalaDeMapa(mando);
}
function memoriaDePanelesDeMapa() {
    try {
        const m = JSON.parse(window.localStorage.getItem(MEMORIA_DE_PANELES_DE_MAPA) || "null");
        return m && typeof m === "object" ? m : {};
    } catch (error) {
        return {};
    }
}
function apuntarPanelDeMapa(clave, sitio) {
    const m = memoriaDePanelesDeMapa();
    m[clave] = sitio;
    try {
        window.localStorage.setItem(MEMORIA_DE_PANELES_DE_MAPA, JSON.stringify(m));
    } catch (error) {
    }
}
function botonDeMapa(clase, icono, texto, soloIcono) {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = clase;
    const dibujo = document.createElement("span");
    dibujo.className = "mapa-icono";
    dibujo.setAttribute("aria-hidden", "true");
    dibujo.textContent = icono;
    boton.appendChild(dibujo);
    if (soloIcono) {
        boton.setAttribute("aria-label", texto);
        boton.title = texto;
    } else {
        boton.appendChild(document.createTextNode(texto));
    }
    return boton;
}
function hacerPanelDeMapa(mando, panel, clave, titulo, pastilla, alCambiar) {
    panel.classList.add("mapa-panel");
    panel.hidden = true;
    panel.setAttribute("role", "region");
    const cabeza = document.createElement("div");
    cabeza.className = "mapa-panel-cabeza";
    const asa = document.createElement("button");
    asa.type = "button";
    asa.className = "mapa-panel-asa";
    asa.setAttribute("aria-label", "Mover el panel «" + titulo + "» (arrástralo, o con las flechas)");
    asa.title = "Arrastra para moverlo";
    asa.textContent = "⠿";
    const nombre = document.createElement("h2");
    nombre.className = "mapa-panel-titulo";
    nombre.id = "mapa-panel-" + clave;
    nombre.textContent = titulo;
    const cerrar = document.createElement("button");
    cerrar.type = "button";
    cerrar.className = "mapa-panel-cerrar";
    cerrar.setAttribute("aria-label", "Cerrar «" + titulo + "»");
    cerrar.textContent = "×";
    cabeza.appendChild(asa);
    cabeza.appendChild(nombre);
    let plegar = null;
    if (panel.classList.contains("es-libre")) {
        plegar = document.createElement("button");
        plegar.type = "button";
        plegar.className = "mapa-panel-plegar";
        cabeza.appendChild(plegar);
    }
    cabeza.appendChild(cerrar);
    const cuerpo = document.createElement("div");
    cuerpo.className = "mapa-panel-cuerpo";
    [...panel.childNodes].forEach((hijo) => cuerpo.appendChild(hijo));
    panel.appendChild(cabeza);
    panel.appendChild(cuerpo);
    panel.setAttribute("aria-labelledby", nombre.id);
    cuerpo.querySelectorAll(":scope > .mapa-sitios-titulo").forEach((h) => h.remove());
    if (plegar) {
        cuerpo.id = cuerpo.id || "mapa-panel-cuerpo-" + clave;
        plegar.setAttribute("aria-controls", cuerpo.id);
        const ponerPlegado = (si) => {
            cuerpo.hidden = si;
            panel.classList.toggle("esta-plegado", si);
            plegar.textContent = si ? "▸" : "▾";
            plegar.setAttribute("aria-expanded", String(!si));
            plegar.setAttribute("aria-label", (si ? "Desplegar «" : "Plegar «") + titulo + "»");
            plegar.title = si ? "Desplegar" : "Plegar";
        };
        plegar.addEventListener("click", () => ponerPlegado(!cuerpo.hidden));
        ponerPlegado(false);
    }
    const recordado = memoriaDePanelesDeMapa()[clave];
    const sitio = recordado && Number.isFinite(recordado.x) && Number.isFinite(recordado.y) ? recordado : null;
    const colocar = (x, y) => {
        const lienzo = mando.lienzo;
        const maxX = Math.max(0, lienzo.offsetLeft + lienzo.clientWidth - panel.offsetWidth - 6);
        const maxY = Math.max(0, lienzo.offsetTop + lienzo.clientHeight - Math.min(panel.offsetHeight, 120));
        const nx = Math.min(Math.max(lienzo.offsetLeft + 6, x), maxX);
        const ny = Math.min(Math.max(lienzo.offsetTop + 6, y), maxY);
        panel.style.left = nx + "px";
        panel.style.top = ny + "px";
        panel.style.right = "auto";
        panel.style.maxHeight = Math.max(140, lienzo.offsetTop + lienzo.clientHeight - ny - 8) + "px";
        return { x: nx, y: ny };
    };
    panel.colocarEnElMapa = () => {
        if (panelesQuietos(mando, panel)) {
            panel.style.left = "";
            panel.style.top = "";
            panel.style.maxHeight = "";
            return;
        }
        if (panel.hidden) {
            return;
        }
        const arriba = mando.caja.querySelector(".mapa-ui-arriba");
        const salidaY = (arriba ? arriba.offsetTop + arriba.offsetHeight : mando.lienzo.offsetTop) + 8;
        const salidaX = clave === "leyenda" ? mando.lienzo.offsetLeft + mando.lienzo.clientWidth - panel.offsetWidth - 70
            : mando.lienzo.offsetLeft + 10;
        const actual = panel.dataset.x ? { x: Number(panel.dataset.x), y: Number(panel.dataset.y) } : sitio;
        const puesto = colocar(actual ? actual.x : salidaX, actual ? actual.y : (clave === "leyenda" ? 10 : salidaY));
        panel.dataset.x = puesto.x;
        panel.dataset.y = puesto.y;
    };
    let arrastre = null;
    cabeza.addEventListener("pointerdown", (evento) => {
        if (evento.button !== 0 || evento.target.closest(".mapa-panel-cerrar, .mapa-panel-plegar") || panelesQuietos(mando, panel)) {
            return;
        }
        arrastre = { id: evento.pointerId, x: evento.clientX, y: evento.clientY,
            desdeX: panel.offsetLeft, desdeY: panel.offsetTop };
        try {
            cabeza.setPointerCapture(evento.pointerId);
        } catch (error) {
        }
        panel.classList.add("se-esta-moviendo");
        evento.preventDefault();
    });
    cabeza.addEventListener("pointermove", (evento) => {
        if (!arrastre || evento.pointerId !== arrastre.id) {
            return;
        }
        const puesto = colocar(arrastre.desdeX + evento.clientX - arrastre.x, arrastre.desdeY + evento.clientY - arrastre.y);
        panel.dataset.x = puesto.x;
        panel.dataset.y = puesto.y;
    });
    const soltar = () => {
        if (arrastre) {
            arrastre = null;
            panel.classList.remove("se-esta-moviendo");
            apuntarPanelDeMapa(clave, { x: Number(panel.dataset.x), y: Number(panel.dataset.y) });
        }
    };
    cabeza.addEventListener("pointerup", soltar);
    cabeza.addEventListener("pointercancel", soltar);
    asa.addEventListener("keydown", (evento) => {
        const flechas = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
        if (!flechas[evento.key] || panelesQuietos(mando, panel)) {
            return;
        }
        evento.preventDefault();
        const paso = evento.shiftKey ? 60 : 20;
        const puesto = colocar(panel.offsetLeft + flechas[evento.key][0] * paso, panel.offsetTop + flechas[evento.key][1] * paso);
        panel.dataset.x = puesto.x;
        panel.dataset.y = puesto.y;
        apuntarPanelDeMapa(clave, puesto);
    });
    const poner = (abierto) => {
        panel.hidden = !abierto;
        const conPanel = [...mando.caja.querySelectorAll(".mapa-panel:not(.es-libre)")].some((x) => !x.hidden);
        if (mando.caja.classList.contains("con-panel") !== conPanel) {
            mando.caja.classList.toggle("con-panel", conPanel);
            if (mando.caja.classList.contains("es-atracada")) {
                requestAnimationFrame(() => {
                    rehacerMapa(mando);
                    if (mando.zoom <= 1.0005) {
                        ponerZoomDeMapa(mando, 1);
                        centrarMapa(mando);
                    }
                });
            }
        }
        if (pastilla) {
            pastilla.setAttribute("aria-expanded", abierto ? "true" : "false");
        }
        if (abierto) {
            alturaDelMenuDeMapa(mando);
            panel.colocarEnElMapa();
        }
        if (alCambiar) {
            alCambiar(abierto);
        }
    };
    if (pastilla) {
        pastilla.setAttribute("aria-controls", panel.id || (panel.id = "mapa-panel-de-" + clave));
        pastilla.setAttribute("aria-expanded", "false");
        pastilla.addEventListener("click", () => {
            poner(panel.hidden);
            if (!panel.hidden) {
                const primero = panel.querySelector("input, select, button:not(.mapa-panel-asa):not(.mapa-panel-cerrar), summary");
                (primero || cerrar).focus();
            }
        });
    }
    cerrar.addEventListener("click", () => {
        poner(false);
        if (pastilla) {
            pastilla.focus();
        }
    });
    panel.addEventListener("keydown", (evento) => {
        if (evento.key === "Escape") {
            evento.preventDefault();
            poner(false);
            if (pastilla) {
                pastilla.focus();
            }
        }
    });
    return poner;
}
function prepararDesplegableDeMapa(mando, arriba) {
    const principal = document.getElementById("main-content");
    const pagina = mando.caja.closest(".mundo-mapa-page");
    const cabecera = pagina ? pagina.querySelector(".mundo-cabecera") : null;
    if (!principal || !principal.classList.contains("es-mapa-entero") || !cabecera) {
        return;
    }
    const titulo = cabecera.querySelector(".mundo-titulo");
    const resto = Array.from(cabecera.children).filter((e) => e !== titulo && !e.classList.contains("mundo-migas"));
    cabecera.id = cabecera.id || "mapa-cabecera";
    arriba.id = arriba.id || "mapa-ui-arriba";
    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "mapa-redondo mapa-desplegar";
    boton.setAttribute("aria-controls", cabecera.id + " " + arriba.id);
    boton.innerHTML = '<span class="mapa-icono" aria-hidden="true">ⓘ</span>'
        + '<span class="visually-hidden">Título, navegación y herramientas del mapa</span>';
    const poner = (abierto, guardar) => {
        resto.forEach((e) => { e.hidden = !abierto; });
        arriba.hidden = !abierto;
        cabecera.classList.toggle("esta-plegada", !abierto);
        if (titulo) {
            titulo.classList.toggle("visually-hidden", !abierto);
        }
        boton.setAttribute("aria-expanded", String(abierto));
        boton.title = abierto ? "Esconder el título y las herramientas" : "Ver el título y las herramientas";
        mando.caja.classList.toggle("con-desplegable-abierto", abierto);
        if (guardar) {
            try {
                localStorage.setItem("mapa-desplegado", abierto ? "1" : "0");
            } catch (error) {
            }
            window.dispatchEvent(new Event("resize"));
        }
    };
    boton.addEventListener("click", () => {
        poner(arriba.hidden, true);
        if (!arriba.hidden) {
            const campo = arriba.querySelector("input");
            if (campo) {
                campo.focus();
            }
        }
    });
    mando.caja.insertBefore(boton, mando.lienzo);
    mando.desplegable = { abrir: () => poner(true, true), estaAbierto: () => !arriba.hidden };
    let abierto = false;
    try {
        abierto = localStorage.getItem("mapa-desplegado") === "1";
    } catch (error) {
        abierto = false;
    }
    poner(abierto, false);
}
function prepararInterfazDeMapa(mando) {
    const menu = mando.caja.querySelector("[data-mapa-mandos]");
    if (!menu) {
        return;
    }
    mando.interfaz = true;
    mando.caja.classList.add("con-interfaz");
    const arriba = document.createElement("div");
    arriba.className = "mapa-ui-arriba";
    const buscador = document.createElement("div");
    buscador.className = "mapa-buscador";
    buscador.setAttribute("role", "search");
    arriba.appendChild(buscador);
    const pastillas = document.createElement("div");
    pastillas.className = "mapa-pastillas";
    pastillas.setAttribute("role", "group");
    pastillas.setAttribute("aria-label", "Herramientas del mapa");
    arriba.appendChild(pastillas);
    mando.caja.insertBefore(arriba, mando.lienzo);
    mando.buscador = buscador;
    mando.pastillas = pastillas;
    prepararDesplegableDeMapa(mando, arriba);
    const pila = document.createElement("div");
    pila.className = "mapa-ui-zoom";
    pila.setAttribute("role", "group");
    pila.setAttribute("aria-label", "Zoom del mapa");
    const ajustar = mando.ajustar;
    if (ajustar) {
        ajustar.className = "mapa-redondo";
        ajustar.innerHTML = '<span class="mapa-icono" aria-hidden="true">⤢</span>';
        ajustar.setAttribute("aria-label", "Ver el mapa entero");
        ajustar.title = "Ver el mapa entero (0)";
        pila.appendChild(ajustar);
    }
    if (mando.mas) {
        mando.mas.className = "mapa-redondo es-arriba";
        mando.mas.title = "Acercar (+)";
        pila.appendChild(mando.mas);
    }
    if (mando.cifra) {
        mando.cifra.className = "mapa-zoom-cifra";
        pila.appendChild(mando.cifra);
    }
    if (mando.menos) {
        mando.menos.className = "mapa-redondo es-abajo";
        mando.menos.title = "Alejar (−)";
        pila.appendChild(mando.menos);
    }
    mando.caja.insertBefore(pila, mando.lienzo.nextSibling);
    mando.pilaDeZoom = pila;
    const zoomViejo = menu.querySelector(".mapa-zoom");
    if (zoomViejo) {
        zoomViejo.remove();
    }
    const capas = botonDeMapa("mapa-pastilla", "◧", "capas");
    pastillas.appendChild(capas);
    const deLeyenda = menu.querySelector("[data-mapa-leyenda-boton]");
    if (deLeyenda) {
        deLeyenda.className = "mapa-pastilla";
        deLeyenda.innerHTML = '<span class="mapa-icono" aria-hidden="true">≡</span>leyenda';
        pastillas.appendChild(deLeyenda);
    }
    const medir = menu.querySelector(".mapa-medir");
    if (medir) {
        medir.querySelectorAll(".mapa-boton").forEach((b) => {
            b.className = "mapa-pastilla";
        });
        const deMedir = medir.querySelector("[data-mapa-medir]");
        if (deMedir) {
            deMedir.innerHTML = '<span class="mapa-icono" aria-hidden="true">📏</span>medir';
        }
        const borrar = medir.querySelector("[data-mapa-medir-borrar]");
        if (borrar) {
            borrar.innerHTML = '<span class="mapa-icono" aria-hidden="true">⌫</span>borrar la medida';
        }
        pastillas.appendChild(medir);
    }
    const deRuta = menu.querySelector("[data-mapa-ruta-boton]");
    if (deRuta) {
        deRuta.className = "mapa-redondo mapa-boton-ruta";
        deRuta.innerHTML = '<span class="mapa-icono" aria-hidden="true">⇄</span>';
        deRuta.setAttribute("aria-label", "Ruta por los caminos");
        deRuta.title = "Ruta por los caminos";
        buscador.appendChild(deRuta);
    }
    menu.classList.add("mapa-panel-capas");
    menu.id = "mapa-panel-de-capas";
    mando.caja.insertBefore(menu, arriba.nextSibling);
    mando.abrirCapas = hacerPanelDeMapa(mando, menu, "capas", "Capas", capas);
    alturaDelMenuDeMapa(mando);
}
function prepararPantallaCompletaDeMapa(mando) {
    const zoom = mando.pilaDeZoom || mando.caja.querySelector(".mapa-zoom");
    if (!zoom) {
        return;
    }
    const boton = botonDeMapa("mapa-redondo", "⛶", "Pantalla completa", true);
    boton.setAttribute("aria-pressed", "false");
    zoom.prepend(boton);
    const poner = (si) => {
        mando.caja.classList.toggle("es-pantalla-completa", si);
        document.documentElement.classList.toggle("con-mapa-a-pantalla", si);
        boton.setAttribute("aria-pressed", si ? "true" : "false");
        boton.setAttribute("aria-label", si ? "Salir de pantalla completa (Esc)" : "Pantalla completa");
        boton.title = boton.getAttribute("aria-label");
        mando.aPantalla = si;
        const antes = mando.zoom;
        rehacerMapa(mando);
        ponerZoomDeMapa(mando, antes);
        if (antes <= 1.0005) {
            centrarMapa(mando);
            requestAnimationFrame(() => centrarMapa(mando));
        }
    };
    boton.addEventListener("click", () => poner(!mando.aPantalla));
    document.addEventListener("keydown", (evento) => {
        if (evento.key !== "Escape" || !mando.aPantalla || evento.defaultPrevented) {
            return;
        }
        poner(false);
        boton.focus();
    });
}
function conMargenDeMapa() {
    return !!(window.matchMedia && window.matchMedia("(pointer: fine)").matches);
}
function margenDeMapa(mando) {
    const lienzo = mando.lienzo;
    const lados = (mando.dibujo.getAttribute("viewBox") || "").split(/[\s,]+/);
    const ancho = parseFloat(lados[2]);
    const alto = parseFloat(lados[3]);
    const hay = mando.zoom > 1.0005 || conMargenDeMapa();
    const anchoVentana = mando.anchoLienzo || lienzo.clientWidth;
    let altoVentana = 0;
    if (mando.aPantalla) {
        lienzo.style.height = window.innerHeight + "px";
        altoVentana = window.innerHeight - (mando.barrasLienzo || 0);
    } else if (hay && ancho && alto) {
        if (mando.topeLienzo === undefined) {
            mando.topeLienzo = parseFloat(getComputedStyle(lienzo).maxHeight) || Infinity;
        }
        const tope = mando.topeLienzo;
        const quiere = Math.min(anchoVentana * alto / ancho, tope);
        if (mando.barrasLienzo === undefined) {
            lienzo.style.height = Math.round(quiere) + "px";
            mando.barrasLienzo = Math.max(0, lienzo.offsetHeight - lienzo.clientHeight);
        }
        const total = Math.round(Math.min(quiere + mando.barrasLienzo, tope));
        if (lienzo.style.height !== total + "px") {
            lienzo.style.height = total + "px";
        }
        altoVentana = total - mando.barrasLienzo;
    } else {
        lienzo.style.height = "";
    }
    const margen = hay ? { x: Math.round(anchoVentana / 3), y: Math.round((altoVentana || lienzo.clientHeight) / 3) } : { x: 0, y: 0 };
    mando.margen = margen;
    mando.dibujo.style.margin = margen.y + "px " + margen.x + "px";
    return margen;
}
function centrarMapa(mando) {
    const m = mando.margen || { x: 0, y: 0 };
    const caja = mando.dibujo.getBoundingClientRect();
    const lienzo = mando.lienzo;
    lienzo.scrollLeft = m.x + (caja.width - lienzo.clientWidth) / 2;
    lienzo.scrollTop = m.y + (caja.height - lienzo.clientHeight) / 2;
}
function prepararArrastreDeMapa(mando) {
    const lienzo = mando.lienzo;
    let arrastre = null;
    let comerElClic = false;
    lienzo.addEventListener("dragstart", (evento) => evento.preventDefault());
    lienzo.addEventListener("pointerdown", (evento) => {
        if (evento.pointerType !== "mouse" || evento.button !== 0) {
            return;
        }
        arrastre = {
            id: evento.pointerId,
            x: evento.clientX,
            y: evento.clientY,
            desdeX: lienzo.scrollLeft,
            desdeY: lienzo.scrollTop,
            movido: false,
        };
    });
    lienzo.addEventListener("pointermove", (evento) => {
        if (!arrastre || evento.pointerId !== arrastre.id) {
            return;
        }
        const vaX = evento.clientX - arrastre.x;
        const vaY = evento.clientY - arrastre.y;
        if (!arrastre.movido && Math.abs(vaX) + Math.abs(vaY) < 6) {
            return;
        }
        if (!arrastre.movido) {
            arrastre.movido = true;
            lienzo.classList.add("esta-arrastrando");
            if (mando.globo) {
                mando.globo.hidden = true;
            }
            try {
                lienzo.setPointerCapture(arrastre.id);
            } catch (error) {
            }
        }
        lienzo.scrollLeft = arrastre.desdeX - vaX;
        lienzo.scrollTop = arrastre.desdeY - vaY;
        evento.preventDefault();
    });
    const soltar = () => {
        if (arrastre && arrastre.movido) {
            comerElClic = true;
        }
        arrastre = null;
        lienzo.classList.remove("esta-arrastrando");
    };
    lienzo.addEventListener("pointerup", soltar);
    lienzo.addEventListener("pointercancel", soltar);
    window.addEventListener("blur", soltar);
    lienzo.addEventListener("click", (evento) => {
        if (comerElClic) {
            comerElClic = false;
            evento.preventDefault();
            evento.stopPropagation();
        }
    }, true);
}
function prepararCapasDeMapa(caja) {
    caja.querySelectorAll("[data-mapa-capa-casilla]").forEach((casilla) => {
        const cual = casilla.getAttribute("data-mapa-capa-casilla");
        casilla.addEventListener("change", () => {
            caja.querySelectorAll("[data-mapa-capa]").forEach((capa) => {
                if (capa.getAttribute("data-mapa-capa") === cual) {
                    capa.classList.toggle("es-apagada", !casilla.checked);
                }
            });
        });
    });
}
function prepararRegionesDeMapa(caja) {
    apagarConCasilla(caja, "[data-mapa-regiones]", ".mapa-dibujos, .mapa-formas");
    apagarConCasilla(caja, "[data-mapa-pines]", ".mapa-pines");
    caja.querySelectorAll("[data-mapa-lineas]").forEach((casilla) => {
        const grupo = casilla.getAttribute("data-mapa-lineas");
        if (/^[a-z]+$/.test(grupo)) {
            apagarConCasilla(caja, '[data-mapa-lineas="' + grupo + '"]', ".mapa-lineas.es-" + grupo);
        }
    });
    apagarConCasilla(caja, "[data-mapa-nombres]", ".mapa-textos");
    apagarConCasilla(caja, "[data-mapa-nombres-naturales]", ".mapa-nombres-naturales");
    apagarConCasilla(caja, "[data-mapa-nombres-paises]", ".mapa-nombres-paises");
    apagarConCasilla(caja, "[data-mapa-zonas-regionales]", ".mapa-zonas-regionales");
    const regional = caja.querySelector("[data-mapa-regional]");
    const dibujo = caja.querySelector(".mapa-svg");
    if (regional && dibujo) {
        regional.checked = !dibujo.classList.contains("sin-regional");
        regional.addEventListener("change", () => {
            dibujo.classList.toggle("sin-regional", !regional.checked);
        });
    }
    apagarConCasilla(caja, "[data-mapa-rosa]", ".mapa-rosa");
    prepararNivelesDeMapa(caja);
    prepararTramasYProvincias(caja);
    prepararZonasDeMapa(caja);
}
function prepararZonasDeMapa(caja) {
    const desplegable = caja.querySelector("[data-mapa-zonas]");
    const dentro = caja.querySelector("[data-mapa-zonas-dentro]");
    if (!desplegable || !dentro) {
        return;
    }
    const deTodo = (selector) => (caja.mandoDeMapa ? elementosDeMapa(caja.mandoDeMapa, selector) : [...caja.querySelectorAll(selector)]);
    const formas = deTodo(".mapa-forma[data-mapa-zona]");
    let cuantas = 0;
    CLASES_DE_ZONA_DE_MAPA.forEach(([clase, nombre]) => {
        const suyas = formas.filter((f) => f.getAttribute("data-mapa-zona") === clase);
        const dibujo = clase === "otra"
            ? [...caja.querySelectorAll(".mapa-dibujos > .mapa-dibujo:not([class*='es-zona-'])")]
            : deTodo(".mapa-dibujos > .es-zona-" + clase + ", .mapa-zonas-regionales > .es-zona-" + clase
                + ", [data-mapa-destino=zonas] > .es-zona-" + clase);
        if (!suyas.length && !dibujo.length) {
            return;
        }
        cuantas += 1;
        const grupo = document.createElement("div");
        grupo.className = "mapa-zonas-grupo";
        grupo.setAttribute("data-mapa-zona-grupo", clase);
        const todas = document.createElement("label");
        todas.className = "mapa-capa-casilla es-clase";
        const casillaClase = document.createElement("input");
        casillaClase.type = "checkbox";
        casillaClase.checked = true;
        casillaClase.setAttribute("data-mapa-zona-clase", clase);
        todas.appendChild(casillaClase);
        todas.appendChild(document.createTextNode(" " + nombre + " (" + (suyas.length + dibujo.length) + ")"));
        grupo.appendChild(todas);
        const sueltas = [];
        const porNombre = new Map();
        suyas.forEach((f) => {
            const n = f.getAttribute("data-mapa-nombre") || "";
            if (!porNombre.has(n)) {
                porNombre.set(n, []);
            }
            porNombre.get(n).push(f);
        });
        const lista = document.createElement("ul");
        lista.className = "mapa-zonas-lista";
        [...porNombre.keys()].sort((a, b) => a.localeCompare(b, "es")).forEach((n) => {
            const li = document.createElement("li");
            const etiqueta = document.createElement("label");
            etiqueta.className = "mapa-capa-casilla";
            const casilla = document.createElement("input");
            casilla.type = "checkbox";
            casilla.checked = true;
            etiqueta.appendChild(casilla);
            etiqueta.appendChild(document.createTextNode(" " + n));
            li.appendChild(etiqueta);
            lista.appendChild(li);
            sueltas.push({ casilla, formas: porNombre.get(n) });
        });
        if (sueltas.length) {
            grupo.appendChild(lista);
        }
        dentro.appendChild(grupo);
        const ponerClase = () => {
            const encendidas = sueltas.filter((s) => s.casilla.checked).length;
            casillaClase.indeterminate = sueltas.length > 0 && encendidas > 0 && encendidas < sueltas.length;
            if (sueltas.length) {
                casillaClase.checked = encendidas === sueltas.length;
            }
        };
        sueltas.forEach((s) => {
            s.casilla.addEventListener("change", () => {
                s.formas.forEach((f) => f.classList.toggle("es-oculta", !s.casilla.checked));
                ponerClase();
            });
        });
        casillaClase.addEventListener("change", () => {
            const si = casillaClase.checked;
            casillaClase.indeterminate = false;
            sueltas.forEach((s) => {
                s.casilla.checked = si;
                s.formas.forEach((f) => f.classList.toggle("es-oculta", !si));
            });
            dibujo.forEach((d) => d.classList.toggle("es-oculta", !si));
        });
    });
    desplegable.hidden = cuantas === 0;
}
function prepararNivelesDeMapa(caja) {
    const casillas = [...caja.querySelectorAll("[data-mapa-nivel-casilla]")];
    const regiones = caja.querySelector('[data-mapa-nivel="regiones"]');
    const paises = caja.querySelector('[data-mapa-nivel="paises"]');
    const dibujos = caja.querySelector(".mapa-dibujos");
    if (!casillas.length || !regiones || !paises) {
        return;
    }
    const aplicar = () => {
        const marcada = casillas.find((c) => c.checked);
        const cual = marcada ? marcada.value : "paises";
        regiones.classList.toggle("es-apagada", cual !== "regiones" && cual !== "todo");
        paises.classList.toggle("es-apagada", cual === "nada");
        paises.classList.toggle("es-solo-sueltos", cual === "regiones");
        if (dibujos) {
            dibujos.classList.toggle("es-apagada", cual === "nada");
        }
    };
    casillas.forEach((casilla) => casilla.addEventListener("change", aplicar));
    aplicar();
}
function prepararTramasYProvincias(caja) {
    const dibujo = caja.querySelector(".mapa-svg");
    if (!dibujo) {
        return;
    }
    [["[data-mapa-tramas]", "con-tramas"], ["[data-mapa-provincias]", "con-provincias"]].forEach(([selector, clase]) => {
        const casilla = caja.querySelector(selector);
        dibujo.classList.toggle(clase, !casilla || casilla.checked);
        if (casilla) {
            casilla.addEventListener("change", () => dibujo.classList.toggle(clase, casilla.checked));
        }
    });
}
function apagarConCasilla(caja, cual, selector) {
    const casilla = caja.querySelector(cual);
    if (!casilla) {
        return;
    }
    const capas = [...caja.querySelectorAll(selector)];
    casilla.addEventListener("change", () => {
        capas.forEach((capa) => capa.classList.toggle("es-apagada", !casilla.checked));
    });
}
function tipoDePinDeMapa(pin) {
    const tipo = TIPOS_DE_SITIO_DE_MAPA.find(([clave]) => clave && pin.classList.contains("es-" + clave));
    return tipo ? tipo[0] : "";
}
function prepararFiltrosDeSitiosDeMapa(mando) {
    const menu = mando.caja.querySelector("[data-mapa-mandos]");
    const todosLosPines = () => elementosDeMapa(mando, ".mapa-pin");
    const pines = todosLosPines();
    if (!menu || !pines.length) {
        return;
    }
    const lienzo = mando.lienzo;
    const grupo = document.createElement("fieldset");
    grupo.className = "mapa-capas mapa-filtro-sitios";
    const leyenda = document.createElement("legend");
    leyenda.className = "mapa-capas-titulo";
    leyenda.textContent = "sitios";
    grupo.appendChild(leyenda);
    const casilla = (tipo, nombre, valor, marcada, texto) => {
        const etiqueta = document.createElement("label");
        etiqueta.className = "mapa-capa-casilla";
        const entrada = document.createElement("input");
        entrada.type = tipo;
        if (nombre) {
            entrada.name = nombre;
        }
        entrada.value = valor;
        entrada.checked = marcada;
        etiqueta.appendChild(entrada);
        etiqueta.appendChild(document.createTextNode(" " + texto));
        return { etiqueta, entrada };
    };
    const como = [["ambos", "símbolo y nombre"], ["simbolo", "solo el símbolo"], ["nombre", "solo el nombre"]]
        .map(([valor, texto], i) => casilla("radio", "mapa-pines-como", valor, i === 0, texto));
    como.forEach(({ etiqueta, entrada }) => {
        grupo.appendChild(etiqueta);
        entrada.addEventListener("change", () => {
            lienzo.classList.toggle("pines-solo-simbolo", entrada.value === "simbolo" && entrada.checked);
            lienzo.classList.toggle("pines-solo-nombre", entrada.value === "nombre" && entrada.checked);
        });
    });
    const porTipo = new Map();
    pines.forEach((pin) => {
        const tipo = tipoDePinDeMapa(pin);
        porTipo.set(tipo, (porTipo.get(tipo) || 0) + 1);
    });
    const tipos = TIPOS_DE_SITIO_DE_MAPA.filter(([clave]) => porTipo.has(clave));
    const casillasDeTipo = [];
    const aplicar = () => {
        const fuera = new Set(casillasDeTipo.filter((c) => !c.checked).map((c) => c.value));
        todosLosPines().forEach((pin) => pin.classList.toggle("es-filtrada", fuera.has(tipoDePinDeMapa(pin))));
    };
    if (tipos.length > 1) {
        const desplegable = document.createElement("details");
        desplegable.className = "mapa-zonas mapa-tipos-de-sitio";
        const resumen = document.createElement("summary");
        resumen.className = "mapa-capas-titulo";
        resumen.textContent = "tipos de sitio";
        desplegable.appendChild(resumen);
        const dentro = document.createElement("div");
        dentro.className = "mapa-zonas-dentro";
        tipos.forEach(([clave, plural]) => {
            const { etiqueta, entrada } = casilla("checkbox", "", clave, true, plural + " (" + porTipo.get(clave) + ")");
            entrada.addEventListener("change", aplicar);
            casillasDeTipo.push(entrada);
            dentro.appendChild(etiqueta);
        });
        desplegable.appendChild(dentro);
        grupo.appendChild(desplegable);
    }
    if (porTipo.has("capital") && casillasDeTipo.length) {
        const atajo = document.createElement("button");
        atajo.type = "button";
        atajo.className = "mapa-boton mapa-boton-ancho";
        atajo.setAttribute("aria-pressed", "false");
        atajo.textContent = "solo países y capitales";
        atajo.addEventListener("click", () => {
            const si = atajo.getAttribute("aria-pressed") !== "true";
            atajo.setAttribute("aria-pressed", si ? "true" : "false");
            casillasDeTipo.forEach((c) => {
                c.checked = !si || c.value === "capital";
            });
            aplicar();
            const paises = mando.caja.querySelector('[data-mapa-nivel-casilla][value="paises"]');
            if (si && paises && !paises.checked) {
                paises.checked = true;
                paises.dispatchEvent(new Event("change"));
            }
        });
        grupo.appendChild(atajo);
    }
    const ver = menu.querySelector(".mapa-capas");
    if (ver) {
        ver.after(grupo);
    } else {
        menu.appendChild(grupo);
    }
}
function escalarPinesDeMapa(mando) {
    const dibujo = mando.caja.querySelector(".mapa-svg");
    if (!dibujo) {
        return;
    }
    const grupo = mando.caja.querySelector(".mapa-pines");
    const radio = parseFloat(dibujo.getAttribute("data-mapa-radio")
        || (grupo && grupo.getAttribute("data-mapa-radio"))) || 0;
    const caja = dibujo.getBoundingClientRect();
    const lados = (dibujo.getAttribute("viewBox") || "").split(/[\s,]+/);
    const ancho = parseFloat(lados[2]);
    const alto = parseFloat(lados[3]);
    mando.porUnidad = ancho && alto && caja.width ? Math.min(caja.width, caja.height * (ancho / alto)) / ancho : 0;
    if (!radio || !ancho || !alto || !caja.width) {
        return;
    }
    const anchoReal = Math.min(caja.width, caja.height * (ancho / alto));
    const porUnidad = anchoReal / ancho;
    const cuanto = Math.max(0.05, Math.min(8, (mando.pin || PIN_EN_PANTALLA) / (radio * porUnidad)));
    dibujo.querySelectorAll("[data-mapa-xy]").forEach((pin) => {
        const sitio = pin.getAttribute("data-mapa-xy");
        const giro = pin.getAttribute("data-mapa-giro");
        pin.setAttribute("transform", "translate(" + sitio + ")" + (giro ? " rotate(" + giro + ")" : "")
            + " scale(" + cuanto.toFixed(3) + ")");
    });
}
function prepararGloboDeMapa(mando) {
    const dibujo = mando.caja.querySelector(".mapa-svg");
    if (!dibujo) {
        return;
    }
    dibujo.querySelectorAll("title").forEach((viejo) => viejo.remove());
    const globo = document.createElement("div");
    globo.className = "mapa-globo";
    globo.setAttribute("aria-hidden", "true");
    globo.hidden = true;
    mando.caja.appendChild(globo);
    mando.globo = globo;
    const quien = (evento) => {
        const donde = evento.target;
        return donde && donde.closest ? donde.closest("[data-mapa-sitio]") : null;
    };
    dibujo.addEventListener("mouseover", (evento) => {
        const sitio = quien(evento);
        if (!sitio) {
            return;
        }
        llenarGloboDeMapa(globo, sitio);
        globo.hidden = false;
        moverGloboDeMapa(mando, evento.clientX, evento.clientY);
    });
    dibujo.addEventListener("mousemove", (evento) => {
        if (!globo.hidden) {
            moverGloboDeMapa(mando, evento.clientX, evento.clientY);
        }
    });
    dibujo.addEventListener("mouseout", (evento) => {
        const va = evento.relatedTarget;
        if (va && va.closest && va.closest("[data-mapa-sitio]") === quien(evento)) {
            return;
        }
        globo.hidden = true;
    });
    mando.lienzo.addEventListener("mouseleave", () => { globo.hidden = true; });
    mando.lienzo.addEventListener("wheel", () => { globo.hidden = true; }, { passive: true });
    window.addEventListener("scroll", () => { globo.hidden = true; }, { passive: true });
}
function llenarGloboDeMapa(globo, sitio) {
    globo.textContent = "";
    const bandera = banderaSeguraDeMapa(sitio.getAttribute("data-mapa-bandera"));
    if (bandera) {
        const img = document.createElement("img");
        img.className = "mapa-globo-bandera";
        img.src = bandera;
        img.alt = "";
        img.width = 120;
        img.height = 80;
        globo.appendChild(img);
    }
    const icono = sitio.getAttribute("data-mapa-icono");
    if (icono) {
        const trozo = document.createElement("span");
        trozo.className = "mapa-globo-icono";
        trozo.textContent = icono;
        globo.appendChild(trozo);
    }
    const nombre = document.createElement("strong");
    nombre.className = "mapa-globo-nombre";
    nombre.textContent = sitio.getAttribute("data-mapa-nombre") || "";
    globo.appendChild(nombre);
    const que = sitio.hasAttribute("data-mapa-ficha") ? "" : sitio.getAttribute("data-mapa-que");
    if (que) {
        const linea = document.createElement("span");
        linea.className = "mapa-globo-que";
        linea.textContent = que;
        globo.appendChild(linea);
    }
}
function banderaSeguraDeMapa(url) {
    const limpia = (url || "").toString().trim();
    return /^\/(?!\/)/.test(limpia) ? limpia : "";
}
function moverGloboDeMapa(mando, x, y) {
    const globo = mando.globo;
    const caja = mando.caja.getBoundingClientRect();
    const suyo = globo.getBoundingClientRect();
    let izquierda = x - caja.left + 16;
    let arriba = y - caja.top + 18;
    if (izquierda + suyo.width > caja.width - 6) {
        izquierda = Math.max(6, x - caja.left - suyo.width - 12);
    }
    if (arriba + suyo.height > caja.height - 6) {
        arriba = Math.max(6, y - caja.top - suyo.height - 12);
    }
    globo.style.left = Math.round(izquierda) + "px";
    globo.style.top = Math.round(arriba) + "px";
}
function prepararSitiosDeMapa() {
    const lista = document.querySelector(".mapa-sitios");
    const dibujo = document.querySelector(".mapa-svg");
    if (!lista || !dibujo) {
        return;
    }
    const mirar = (evento, si) => {
        const fila = evento.target.closest ? evento.target.closest("[data-mapa-sitio]") : null;
        if (!fila) {
            return;
        }
        const cual = fila.getAttribute("data-mapa-sitio");
        dibujo.querySelectorAll("[data-mapa-sitio]").forEach((forma) => {
            if (forma.getAttribute("data-mapa-sitio") === cual) {
                forma.classList.toggle("esta-mirado", si);
            }
        });
    };
    lista.addEventListener("mouseover", (evento) => mirar(evento, true));
    lista.addEventListener("mouseout", (evento) => mirar(evento, false));
    lista.addEventListener("focusin", (evento) => mirar(evento, true));
    lista.addEventListener("focusout", (evento) => mirar(evento, false));
}
function mejorarImagenDeMapa(mando) {
    const pide = (mando.anchoLienzo || mando.lienzo.clientWidth) * (mando.zoom || 1) * (window.devicePixelRatio || 1);
    mando.lienzo.querySelectorAll(".mapa-capa-img").forEach((imagen) => {
        if (imagen.dataset.mapaCambiando) {
            return;
        }
        let cual = "";
        if (imagen.hasAttribute("data-mapa-grande") && pide > 1280 * 1.15) {
            cual = "data-mapa-grande";
        } else if (!imagen.hasAttribute("data-mapa-grande") && imagen.hasAttribute("data-mapa-maxima")
            && pide > 2560 * 1.15) {
            cual = "data-mapa-maxima";
        }
        const otra = cual ? banderaSeguraDeMapa(imagen.getAttribute(cual)) : "";
        if (!otra) {
            return;
        }
        imagen.dataset.mapaCambiando = "1";
        const antes = new Image();
        antes.onload = () => {
            imagen.setAttribute("href", otra);
            imagen.removeAttribute(cual);
            delete imagen.dataset.mapaCambiando;
            mejorarImagenDeMapa(mando);
        };
        antes.onerror = () => {
            delete imagen.dataset.mapaCambiando;
        };
        antes.src = otra;
    });
}
function escalaDelMapa(mando) {
    const d = mando.dibujo;
    const px = parseFloat(d.getAttribute("data-mapa-escala-px"));
    const distancia = parseFloat(d.getAttribute("data-mapa-escala-distancia"));
    if (!px || !distancia) {
        return null;
    }
    let viaje = {};
    try {
        viaje = JSON.parse(d.getAttribute("data-mapa-viaje") || "{}") || {};
    } catch (error) {
        viaje = {};
    }
    return { porPixel: distancia / px, unidad: d.getAttribute("data-mapa-escala-unidad") || "", viaje };
}
function cifraDeMapa(n) {
    return Number(n).toLocaleString("es-ES", { maximumFractionDigits: 1 });
}
function pantallaPorUnidadDeMapa(mando) {
    const d = mando.dibujo;
    const caja = d.getBoundingClientRect();
    const lados = (d.getAttribute("viewBox") || "").split(/[\s,]+/);
    const ancho = parseFloat(lados[2]);
    const alto = parseFloat(lados[3]);
    if (!ancho || !alto || !caja.width) {
        return 0;
    }
    return Math.min(caja.width, caja.height * (ancho / alto)) / ancho;
}
function svgDeMapa(etiqueta, atributos) {
    const el = document.createElementNS("http://www.w3.org/2000/svg", etiqueta);
    Object.keys(atributos || {}).forEach((k) => el.setAttribute(k, String(atributos[k])));
    return el;
}
function prepararEscalaDeMapa(mando) {
    mando.escala = escalaDelMapa(mando);
    if (!mando.escala) {
        return;
    }
    mando.caja.classList.add("tiene-escala-viva");
    const barra = document.createElement("div");
    barra.className = "mapa-escala-viva";
    barra.setAttribute("aria-hidden", "true");
    mando.caja.appendChild(barra);
    mando.barraDeEscala = barra;
}
function pintarEscalaDeMapa(mando) {
    const barra = mando.barraDeEscala;
    const escala = mando.escala;
    if (!barra || !escala) {
        return;
    }
    const porUnidad = mando.porUnidad || pantallaPorUnidadDeMapa(mando);
    if (!porUnidad) {
        return;
    }
    const porPantalla = escala.porPixel / porUnidad;
    const deseado = 180 * porPantalla;
    const potencia = Math.pow(10, Math.floor(Math.log10(deseado)));
    const valor = [5, 2, 1].map((m) => m * potencia).find((v) => v <= deseado);
    const largo = valor / porPantalla;
    const margen = 12;
    const unidad = escala.unidad ? " " + escala.unidad : "";
    const ancho = largo + margen * 2 + 10 + unidad.length * 8;
    const svg = svgDeMapa("svg", { width: Math.ceil(ancho), height: 52, viewBox: "0 0 " + Math.ceil(ancho) + " 52" });
    const y = 30;
    const alto = 8;
    for (let i = 0; i < 4; i++) {
        svg.appendChild(svgDeMapa("rect", {
            x: margen + largo * i / 4, y, width: largo / 4, height: alto,
            class: i % 2 ? "mapa-escala-tramo es-oscuro" : "mapa-escala-tramo",
        }));
    }
    svg.appendChild(svgDeMapa("rect", { x: margen, y, width: largo, height: alto, class: "mapa-escala-borde" }));
    [0, 1, 2, 3, 4].forEach((i) => {
        const x = margen + largo * i / 4;
        const larga = i % 2 === 0;
        svg.appendChild(svgDeMapa("line", {
            x1: x, x2: x, y1: y - (larga ? 8 : 4), y2: y + alto, class: "mapa-escala-raya",
        }));
    });
    [[0, "0"], [2, cifraDeMapa(valor / 2)], [4, cifraDeMapa(valor)]].forEach(([i, texto]) => {
        const letrero = svgDeMapa("text", {
            x: margen + largo * i / 4, y: y - 11, class: "mapa-escala-letra", "text-anchor": "middle",
        });
        letrero.textContent = texto;
        svg.appendChild(letrero);
    });
    if (unidad) {
        const letrero = svgDeMapa("text", { x: margen + largo + 8, y: y + alto, class: "mapa-escala-letra" });
        letrero.textContent = unidad.trim();
        svg.appendChild(letrero);
    }
    barra.replaceChildren(svg);
}
function diasDeViajeDeMapa(distancia, porDia) {
    const dias = distancia / porDia;
    if (dias < 1) {
        const horas = Math.max(1, Math.round(dias * 8));
        return horas === 1 ? "una hora" : "unas " + horas + " horas";
    }
    const medios = Math.round(dias * 2) / 2;
    const enteros = Math.floor(medios);
    const conMedio = medios !== enteros;
    if (enteros === 1) {
        return conMedio ? "un día y medio" : "un día";
    }
    return enteros + (conMedio ? " días y medio" : " días");
}
function prepararMedirDeMapa(mando) {
    const boton = mando.caja.querySelector("[data-mapa-medir]");
    const borrar = mando.caja.querySelector("[data-mapa-medir-borrar]");
    const salida = mando.caja.querySelector("[data-mapa-medida]");
    if (!boton || !mando.escala) {
        return;
    }
    boton.hidden = false;
    borrar.hidden = !!mando.interfaz;
    mando.caja.appendChild(salida);
    salida.classList.add("es-encima");
    const medida = { activa: false, puntos: [], grupo: null };
    const radio = parseFloat(mando.dibujo.getAttribute("data-mapa-radio")) || 10;
    const pintar = () => {
        if (medida.grupo) {
            medida.grupo.remove();
            medida.grupo = null;
        }
        borrar.disabled = !medida.puntos.length;
        if (!medida.puntos.length) {
            salida.textContent = medida.activa ? "Pulsa en el mapa de un sitio a otro." : "";
            return;
        }
        const grupo = svgDeMapa("g", { class: "mapa-medida-dibujo" });
        const d = medida.puntos.map((p, i) => (i ? "L" : "M") + p.x.toFixed(1) + " " + p.y.toFixed(1)).join("");
        grupo.appendChild(svgDeMapa("path", { d, class: "mapa-medida-borde" }));
        grupo.appendChild(svgDeMapa("path", { d, class: "mapa-medida-raya" }));
        medida.puntos.forEach((p) => {
            const xy = p.x.toFixed(1) + "," + p.y.toFixed(1);
            const punto = svgDeMapa("circle", { r: (radio * 0.4).toFixed(1), class: "mapa-medida-punto",
                "data-mapa-xy": xy, transform: "translate(" + xy + ")" });
            grupo.appendChild(punto);
        });
        mando.dibujo.appendChild(grupo);
        medida.grupo = grupo;
        escalarPinesDeMapa(mando);
        let pixeles = 0;
        for (let i = 1; i < medida.puntos.length; i++) {
            pixeles += Math.hypot(medida.puntos[i].x - medida.puntos[i - 1].x, medida.puntos[i].y - medida.puntos[i - 1].y);
        }
        if (medida.puntos.length < 2) {
            salida.textContent = "Ahora pulsa en el siguiente punto.";
            return;
        }
        const e = mando.escala;
        const distancia = pixeles * e.porPixel;
        let texto = "Distancia: " + cifraDeMapa(distancia) + (e.unidad ? " " + e.unidad : "");
        const viaje = Object.keys(e.viaje).filter((como) => e.viaje[como] > 0);
        if (viaje.length) {
            texto += ". " + viaje.map((como) => como.charAt(0).toUpperCase() + como.slice(1) + ": "
                + diasDeViajeDeMapa(distancia, e.viaje[como])).join(" · ");
        }
        salida.textContent = texto + ".";
    };
    const activar = (si) => {
        medida.activa = si;
        boton.setAttribute("aria-pressed", si ? "true" : "false");
        mando.lienzo.classList.toggle("esta-midiendo", si);
        if (mando.interfaz) {
            borrar.hidden = !si && !medida.puntos.length;
        }
        if (mando.globo) {
            mando.globo.hidden = true;
        }
        pintar();
    };
    boton.addEventListener("click", () => activar(!medida.activa));
    borrar.addEventListener("click", () => {
        medida.puntos = [];
        pintar();
    });
    mando.lienzo.addEventListener("click", (evento) => {
        if (!medida.activa) {
            return;
        }
        evento.preventDefault();
        evento.stopPropagation();
        const matriz = mando.dibujo.getScreenCTM();
        if (!matriz) {
            return;
        }
        const punto = mando.dibujo.createSVGPoint();
        punto.x = evento.clientX;
        punto.y = evento.clientY;
        const p = punto.matrixTransform(matriz.inverse());
        medida.puntos.push({ x: p.x, y: p.y });
        pintar();
    }, true);
    mando.lienzo.addEventListener("keydown", (evento) => {
        if (evento.key === "Escape" && medida.activa) {
            activar(false);
        }
    });
}
function prepararLeyendaDeMapa(mando) {
    const boton = mando.caja.querySelector("[data-mapa-leyenda-boton]");
    const panel = mando.caja.querySelector("[data-mapa-leyenda]");
    if (!boton || !panel) {
        return;
    }
    boton.hidden = false;
    panel.classList.add("es-flotante");
    panel.tabIndex = 0;
    if (mando.interfaz) {
        mando.caja.insertBefore(panel, mando.lienzo);
        panel.classList.add("es-libre");
        hacerPanelDeMapa(mando, panel, "leyenda", "Leyenda", boton);
        return;
    }
    panel.hidden = true;
    const poner = (abierta) => {
        panel.hidden = !abierta;
        boton.setAttribute("aria-expanded", abierta ? "true" : "false");
    };
    boton.addEventListener("click", () => poner(panel.hidden));
}
function leerRedDeMapa(dibujo) {
    try {
        const red = JSON.parse(dibujo.getAttribute("data-mapa-red") || "null");
        if (!red || !Array.isArray(red.p) || !Array.isArray(red.a) || !Array.isArray(red.s)) {
            return null;
        }
        const cuantos = Math.floor(red.p.length / 2);
        const vecinos = Array.from({ length: cuantos }, () => []);
        for (let i = 0; i + 1 < red.a.length; i += 2) {
            const a = red.a[i];
            const b = red.a[i + 1];
            const clase = CLASES_DE_RED_DE_MAPA[Array.isArray(red.t) ? red.t[i / 2] : 0] || "camino";
            if (a < cuantos && b < cuantos) {
                const largo = Math.hypot(red.p[2 * a] - red.p[2 * b], red.p[2 * a + 1] - red.p[2 * b + 1]);
                vecinos[a].push([b, largo, clase]);
                vecinos[b].push([a, largo, clase]);
            }
        }
        return { p: red.p, vecinos, sitios: red.s.filter((s) => Array.isArray(s) && s[0] < cuantos) };
    } catch (error) {
        return null;
    }
}
function costeDeRayaDeMapa(clase) {
    return COSTE_DE_RAYA_DE_MAPA[clase] || 1;
}
function caminoMasCortoDeMapa(red, desde, hasta) {
    const lejos = new Array(red.vecinos.length).fill(Infinity);
    const antes = new Array(red.vecinos.length).fill(-1);
    const hecho = new Array(red.vecinos.length).fill(false);
    lejos[desde] = 0;
    const monton = [[0, desde]];
    const subir = () => {
        let i = monton.length - 1;
        while (i > 0) {
            const padre = (i - 1) >> 1;
            if (monton[padre][0] <= monton[i][0]) {
                break;
            }
            [monton[padre], monton[i]] = [monton[i], monton[padre]];
            i = padre;
        }
    };
    const sacar = () => {
        const primero = monton[0];
        const ultimo = monton.pop();
        if (monton.length) {
            monton[0] = ultimo;
            let i = 0;
            for (;;) {
                const a = 2 * i + 1;
                const b = a + 1;
                let menor = i;
                if (a < monton.length && monton[a][0] < monton[menor][0]) {
                    menor = a;
                }
                if (b < monton.length && monton[b][0] < monton[menor][0]) {
                    menor = b;
                }
                if (menor === i) {
                    break;
                }
                [monton[menor], monton[i]] = [monton[i], monton[menor]];
                i = menor;
            }
        }
        return primero;
    };
    while (monton.length) {
        const [d, n] = sacar();
        if (hecho[n]) {
            continue;
        }
        hecho[n] = true;
        if (n === hasta) {
            break;
        }
        red.vecinos[n].forEach(([m, largo, clase]) => {
            const coste = d + largo * costeDeRayaDeMapa(clase);
            if (coste < lejos[m]) {
                lejos[m] = coste;
                antes[m] = n;
                monton.push([coste, m]);
                subir();
            }
        });
    }
    if (!Number.isFinite(lejos[hasta])) {
        return null;
    }
    const puntos = [];
    for (let n = hasta; n !== -1; n = antes[n]) {
        puntos.unshift(n);
    }
    return { puntos, coste: lejos[hasta] };
}
function leerTerrenoDeMapa(dibujo) {
    let crudo;
    try {
        crudo = JSON.parse(dibujo.getAttribute("data-mapa-terreno") || "[]");
    } catch (error) {
        return [];
    }
    return (Array.isArray(crudo) ? crudo : []).filter((z) => z && Array.isArray(z.p) && z.p.length >= 6).map((z) => {
        const xs = [];
        const ys = [];
        for (let i = 0; i + 1 < z.p.length; i += 2) {
            xs.push(z.p[i]);
            ys.push(z.p[i + 1]);
        }
        return {
            f: Number(z.f) || COSTE_CAMPO_DE_MAPA, n: String(z.n || ""), xs, ys,
            caja: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)],
        };
    });
}
function dentroDeZonaDeMapa(zona, x, y) {
    const c = zona.caja;
    if (x < c[0] || x > c[2] || y < c[1] || y > c[3]) {
        return false;
    }
    let dentro = false;
    for (let i = 0, j = zona.xs.length - 1; i < zona.xs.length; j = i++) {
        if ((zona.ys[i] > y) !== (zona.ys[j] > y)
            && x < (zona.xs[j] - zona.xs[i]) * (y - zona.ys[i]) / (zona.ys[j] - zona.ys[i]) + zona.xs[i]) {
            dentro = !dentro;
        }
    }
    return dentro;
}
function desgloseVacioDeMapa() {
    return { largo: 0, coste: 0, clases: { camino: 0, ruta: 0, maritima: 0, sendero: 0, campo: 0 },
        zonas: new Map(), cerradas: new Set() };
}
function sumarDesgloseDeMapa(a, b) {
    a.largo += b.largo;
    a.coste += b.coste;
    Object.keys(b.clases).forEach((k) => {
        a.clases[k] += b.clases[k];
    });
    b.zonas.forEach((largo, nombre) => a.zonas.set(nombre, (a.zonas.get(nombre) || 0) + largo));
    b.cerradas.forEach((nombre) => a.cerradas.add(nombre));
    return a;
}
function anadirRayaAlDesgloseDeMapa(dg, largo, clase) {
    dg.largo += largo;
    dg.coste += largo * costeDeRayaDeMapa(clase);
    dg.clases[clase] = (dg.clases[clase] || 0) + largo;
}
function campoATravesDeMapa(terreno, paso, ax, ay, bx, by) {
    const dg = desgloseVacioDeMapa();
    const largo = Math.hypot(bx - ax, by - ay);
    if (!largo) {
        return dg;
    }
    const trozos = Math.min(400, Math.max(1, Math.ceil(largo / paso)));
    const cada = largo / trozos;
    for (let i = 0; i < trozos; i++) {
        const t = (i + 0.5) / trozos;
        const zona = terreno.find((z) => dentroDeZonaDeMapa(z, ax + (bx - ax) * t, ay + (by - ay) * t));
        let f = zona ? zona.f : COSTE_CAMPO_DE_MAPA;
        if (f < 0) {
            dg.cerradas.add(zona.n || "una zona que no se cruza a pie");
            f = COSTE_CAMPO_DE_MAPA;
        }
        dg.largo += cada;
        dg.coste += cada * f;
        dg.clases.campo += cada;
        if (zona && zona.n) {
            dg.zonas.set(zona.n, (dg.zonas.get(zona.n) || 0) + cada);
        }
    }
    return dg;
}
function desgloseDeLaRedDeMapa(red, puntos) {
    const dg = desgloseVacioDeMapa();
    for (let i = 1; i < puntos.length; i++) {
        let mejor = null;
        red.vecinos[puntos[i - 1]].forEach(([m, largo, clase]) => {
            if (m === puntos[i] && (!mejor || largo * costeDeRayaDeMapa(clase) < mejor[0] * costeDeRayaDeMapa(mejor[1]))) {
                mejor = [largo, clase];
            }
        });
        if (mejor) {
            anadirRayaAlDesgloseDeMapa(dg, mejor[0], mejor[1]);
        }
    }
    return dg;
}
function prepararBuscadorDeMapa(mando) {
    const caja = mando.buscador;
    if (!caja) {
        return;
    }
    const porNombre = new Map();
    elementosDeMapa(mando, "[data-mapa-sitio][data-mapa-nombre]").forEach((el) => {
        const nombre = (el.getAttribute("data-mapa-nombre") || "").trim();
        if (nombre && !porNombre.has(nombre.toLowerCase())) {
            porNombre.set(nombre.toLowerCase(), { nombre, el });
        }
    });
    const lupa = document.createElement("span");
    lupa.className = "mapa-icono mapa-buscador-lupa";
    lupa.setAttribute("aria-hidden", "true");
    lupa.textContent = "⌕";
    const etiqueta = document.createElement("label");
    etiqueta.className = "visually-hidden";
    etiqueta.htmlFor = "mapa-buscar";
    etiqueta.textContent = "Buscar en el mapa";
    const entrada = document.createElement("input");
    entrada.id = "mapa-buscar";
    entrada.type = "search";
    entrada.placeholder = "Buscar en el mapa";
    entrada.autocomplete = "off";
    entrada.spellcheck = false;
    const lista = document.createElement("datalist");
    lista.id = "mapa-buscar-lista";
    [...porNombre.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, "es")).forEach(({ nombre }) => {
        const opcion = document.createElement("option");
        opcion.value = nombre;
        lista.appendChild(opcion);
    });
    entrada.setAttribute("list", lista.id);
    const aviso = document.createElement("p");
    aviso.className = "visually-hidden";
    aviso.setAttribute("role", "status");
    caja.prepend(lista);
    caja.prepend(entrada);
    caja.prepend(etiqueta);
    caja.prepend(lupa);
    caja.appendChild(aviso);
    if (!porNombre.size) {
        caja.hidden = true;
        return;
    }
    const ir = () => {
        const hallado = porNombre.get(entrada.value.trim().toLowerCase());
        if (!hallado) {
            return false;
        }
        irASitioDeMapa(mando, hallado.el);
        aviso.textContent = hallado.nombre + ", en el centro del mapa.";
        return true;
    };
    entrada.addEventListener("change", ir);
    entrada.addEventListener("keydown", (evento) => {
        if (evento.key === "Enter") {
            evento.preventDefault();
            if (!ir()) {
                aviso.textContent = "No hay nada que se llame así: elige uno de la lista.";
            }
        }
    });
}
function irASitioDeMapa(mando, el) {
    if (!mando.dibujo.contains(el)) {
        const grupo = el.closest("[data-mapa-destino]");
        cargarLoQueEsperaDeMapa(mando, grupo ? [grupo.getAttribute("data-mapa-destino")] : null);
    }
    if (el.closest(".es-regional, .mapa-zonas-regionales") && mando.dibujo.classList.contains("sin-regional")) {
        const casilla = mando.caja.querySelector("[data-mapa-regional]");
        mando.dibujo.classList.remove("sin-regional");
        if (casilla) {
            casilla.checked = true;
        }
    }
    const zonas = el.closest(".mapa-zonas-regionales.es-apagada");
    if (zonas) {
        const casilla = mando.caja.querySelector("[data-mapa-zonas-regionales]");
        zonas.classList.remove("es-apagada");
        if (casilla) {
            casilla.checked = true;
        }
    }
    cargarLoQueHaceFaltaDeMapa(mando);
    const lados = (mando.dibujo.getAttribute("viewBox") || "").split(/[\s,]+/).map(parseFloat);
    let x;
    let y;
    let zoom;
    const xy = el.getAttribute("data-mapa-xy");
    if (xy) {
        [x, y] = xy.split(",").map(parseFloat);
        const regional = el.classList.contains("es-regional");
        const importante = el.classList.contains("es-capital") || el.classList.contains("es-capital-provincial")
            || el.classList.contains("es-ciudad");
        zoom = regional ? (importante ? 3 : Math.max(mando.cerca || 2, 4)) : Math.max(mando.zoom, 2);
    } else {
        let caja;
        try {
            caja = el.getBBox();
        } catch (error) {
            return;
        }
        x = caja.x + caja.width / 2;
        y = caja.y + caja.height / 2;
        const cabe = Math.min(lados[2] / Math.max(caja.width, 1), lados[3] / Math.max(caja.height, 1));
        zoom = Math.max(1, cabe * 0.6);
    }
    ponerZoomDeMapa(mando, Math.min(zoom, mando.maximo || ZOOM_MAXIMO_DE_MAPA));
    escalarPinesDeMapa(mando);
    const matriz = mando.dibujo.getScreenCTM && mando.dibujo.getScreenCTM();
    if (matriz) {
        const punto = mando.dibujo.createSVGPoint();
        punto.x = x;
        punto.y = y;
        const enPantalla = punto.matrixTransform(matriz);
        const ventana = mando.lienzo.getBoundingClientRect();
        mando.lienzo.scrollLeft += enPantalla.x - (ventana.left + ventana.width / 2);
        mando.lienzo.scrollTop += enPantalla.y - (ventana.top + ventana.height / 2);
    }
    const todos = mando.dibujo.querySelectorAll('[data-mapa-sitio="' + el.getAttribute("data-mapa-sitio") + '"]');
    todos.forEach((uno) => uno.classList.add("esta-mirado"));
    setTimeout(() => todos.forEach((uno) => uno.classList.remove("esta-mirado")), 2500);
}
function puntoDelMapaDeMapa(mando, evento) {
    const svg = mando.dibujo;
    const matriz = svg.getScreenCTM && svg.getScreenCTM();
    if (!matriz) {
        return null;
    }
    const punto = svg.createSVGPoint();
    punto.x = evento.clientX;
    punto.y = evento.clientY;
    const p = punto.matrixTransform(matriz.inverse());
    return { x: p.x, y: p.y };
}
function tramoMasCercanoDeMapa(red, x, y) {
    let mejor = null;
    for (let n = 0; n < red.vecinos.length; n++) {
        const ax = red.p[2 * n];
        const ay = red.p[2 * n + 1];
        red.vecinos[n].forEach(([m, , clase]) => {
            if (m < n) {
                return;
            }
            const bx = red.p[2 * m];
            const by = red.p[2 * m + 1];
            const dx = bx - ax;
            const dy = by - ay;
            const largo = dx * dx + dy * dy;
            const s = largo ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / largo)) : 0;
            const px = ax + dx * s;
            const py = ay + dy * s;
            const lejos = Math.hypot(px - x, py - y);
            if (!mejor || lejos < mejor.lejos) {
                mejor = { px, py, lejos, opciones: [{ nodo: n, extra: Math.hypot(px - ax, py - ay), clase },
                    { nodo: m, extra: Math.hypot(px - bx, py - by), clase }] };
            }
        });
    }
    return mejor;
}
function tramoPorLosCaminosDeMapa(red, terreno, paso, a, b) {
    let mejor = null;
    a.opciones.forEach((oa) => {
        b.opciones.forEach((ob) => {
            const c = oa.nodo === ob.nodo ? { puntos: [oa.nodo], coste: 0 } : caminoMasCortoDeMapa(red, oa.nodo, ob.nodo);
            if (!c) {
                return;
            }
            const coste = oa.extra * costeDeRayaDeMapa(oa.clase) + c.coste + ob.extra * costeDeRayaDeMapa(ob.clase);
            if (!mejor || coste < mejor.coste) {
                mejor = { oa, ob, puntos: c.puntos, coste };
            }
        });
    });
    if (!mejor) {
        return null;
    }
    const dg = desgloseVacioDeMapa();
    const campos = [];
    [a, b].forEach((x) => {
        if (x.campo > 0) {
            sumarDesgloseDeMapa(dg, campoATravesDeMapa(terreno, paso, x.x, x.y, x.px, x.py));
            campos.push([[x.x, x.y], [x.px, x.py]]);
        }
    });
    [mejor.oa, mejor.ob].forEach((o) => {
        if (o.extra) {
            anadirRayaAlDesgloseDeMapa(dg, o.extra, o.clase || "camino");
        }
    });
    sumarDesgloseDeMapa(dg, desgloseDeLaRedDeMapa(red, mejor.puntos));
    const linea = [[a.px, a.py], ...mejor.puntos.map((n) => [red.p[2 * n], red.p[2 * n + 1]]), [b.px, b.py]];
    const puntas = [mejor.puntos[0], mejor.puntos[mejor.puntos.length - 1]];
    const enMedio = new Map();
    red.sitios.forEach((s) => {
        const esUnExtremo = (s[0] === puntas[0] && !a.campo) || (s[0] === puntas[1] && !b.campo);
        if (!esUnExtremo && !enMedio.has(s[0])) {
            enMedio.set(s[0], s[1]);
        }
    });
    const pasa = mejor.puntos.filter((n) => enMedio.has(n)).map((n) => enMedio.get(n))
        .filter((nombre) => nombre !== a.nombre && nombre !== b.nombre);
    return { modo: "caminos", linea, campos, dg, paso: pasa };
}
function tramoCampoATravesDeMapa(terreno, paso, a, b) {
    return { modo: "campo", linea: null, campos: [[[a.x, a.y], [b.x, b.y]]],
        dg: campoATravesDeMapa(terreno, paso, a.x, a.y, b.x, b.y), paso: [] };
}
function tramoMasRapidoDeMapa(red, terreno, paso, a, b) {
    const porCaminos = tramoPorLosCaminosDeMapa(red, terreno, paso, a, b);
    const campo = tramoCampoATravesDeMapa(terreno, paso, a, b);
    if (!porCaminos) {
        return campo;
    }
    if (campo.dg.cerradas.size && !porCaminos.dg.cerradas.size) {
        return porCaminos;
    }
    return campo.dg.coste < porCaminos.dg.coste ? campo : porCaminos;
}
function prepararRutaDeMapa(mando) {
    const boton = mando.caja.querySelector("[data-mapa-ruta-boton]");
    const red = leerRedDeMapa(mando.dibujo);
    if (!boton || !red || red.sitios.length < 2) {
        return;
    }
    boton.hidden = false;
    const radio = parseFloat(mando.dibujo.getAttribute("data-mapa-radio")) || 10;
    const terreno = leerTerrenoDeMapa(mando.dibujo);
    const lados = (mando.dibujo.getAttribute("viewBox") || "").split(/[\s,]+/).map(parseFloat);
    const paso = Math.max(lados[2] || 1000, lados[3] || 1000) / 400;
    const panel = document.createElement("section");
    panel.className = "mapa-ruta";
    panel.id = "mapa-ruta";
    panel.hidden = true;
    panel.setAttribute("aria-labelledby", "mapa-ruta-titulo");
    const titulo = document.createElement("h2");
    titulo.className = "mapa-sitios-titulo";
    titulo.id = "mapa-ruta-titulo";
    titulo.textContent = "Ruta";
    panel.appendChild(titulo);
    const elegir = (nombre, leyenda, opciones, parte) => {
        const grupo = document.createElement("fieldset");
        grupo.className = "mapa-ruta-modos";
        const titulo = document.createElement("legend");
        titulo.textContent = leyenda;
        grupo.appendChild(titulo);
        const botones = opciones.map(([valor, texto], i) => {
            const etiqueta = document.createElement("label");
            etiqueta.className = "mapa-capa-casilla";
            const entrada = document.createElement("input");
            entrada.type = "radio";
            entrada.name = nombre;
            entrada.value = valor;
            entrada.checked = i === 0;
            etiqueta.appendChild(entrada);
            etiqueta.appendChild(document.createTextNode(" " + texto));
            grupo.appendChild(etiqueta);
            return entrada;
        });
        parte.appendChild(grupo);
        return () => (botones.find((b) => b.checked) || botones[0]).value;
    };
    const modo = elegir("mapa-ruta-modo", "Cómo", [["rapida", "la más rápida de un sitio a otro"],
        ["mia", "dibujarla yo, parada a parada"]], panel);
    const plano = (texto) => String(texto).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
    const nombres = new Map();
    red.sitios.forEach((s) => {
        if (!nombres.has(plano(s[1]))) {
            nombres.set(plano(s[1]), s);
        }
    });
    const opciones = document.createElement("datalist");
    opciones.id = "mapa-ruta-sitios";
    [...nombres.values()].sort((a, b) => a[1].localeCompare(b[1], "es")).forEach((s) => {
        const opcion = document.createElement("option");
        opcion.value = s[1];
        opciones.appendChild(opcion);
    });
    panel.appendChild(opciones);
    const buscador = (texto, id, parte) => {
        const etiqueta = document.createElement("label");
        etiqueta.className = "mapa-ruta-campo";
        etiqueta.htmlFor = id;
        etiqueta.textContent = texto;
        const entrada = document.createElement("input");
        entrada.id = id;
        entrada.type = "search";
        entrada.setAttribute("list", opciones.id);
        entrada.autocomplete = "off";
        entrada.spellcheck = false;
        entrada.placeholder = "escribe un sitio…";
        etiqueta.appendChild(entrada);
        parte.appendChild(etiqueta);
        return entrada;
    };
    const botonDeRuta = (texto, parte) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "mapa-boton mapa-boton-ancho";
        b.textContent = texto;
        parte.appendChild(b);
        return b;
    };
    const ayudaDeDias = mando.escala
        ? " Los días cuentan que por un sendero se va algo más despacio, campo a través el doble, y por un bosque,"
            + " un monte o un pantano, lo que cueste cada uno."
        : "";
    const parteRapida = document.createElement("div");
    const ayuda = document.createElement("p");
    ayuda.className = "mapa-ruta-salida";
    ayuda.textContent = "Escribe de dónde a dónde (sale la lista de sitios), o pulsa dos puntos en el mapa:"
        + " un sitio o cualquier sitio." + ayudaDeDias;
    parteRapida.appendChild(ayuda);
    const desde = buscador("Desde", "mapa-ruta-desde", parteRapida);
    const hasta = buscador("Hasta", "mapa-ruta-hasta", parteRapida);
    const botones = document.createElement("div");
    botones.className = "mapa-ruta-botones";
    const alReves = botonDeRuta("⇅ al revés", botones);
    const quitar = botonDeRuta("quitar la ruta", botones);
    parteRapida.appendChild(botones);
    panel.appendChild(parteRapida);
    const parteMia = document.createElement("div");
    parteMia.hidden = true;
    const ayudaMia = document.createElement("p");
    ayudaMia.className = "mapa-ruta-salida";
    ayudaMia.textContent = "Pulsa en el mapa para ir poniendo paradas (un sitio o cualquier punto), o escríbelas"
        + " aquí. Cada tramo puede ir por los caminos o campo a través." + ayudaDeDias;
    parteMia.appendChild(ayudaMia);
    const modoNuevo = elegir("mapa-ruta-tramos", "Los tramos nuevos van", [["caminos", "por los caminos"],
        ["campo", "campo a través"]], parteMia);
    const parada = buscador("Añadir una parada", "mapa-ruta-parada", parteMia);
    const botonesMia = document.createElement("div");
    botonesMia.className = "mapa-ruta-botones";
    const anadir = botonDeRuta("añadir", botonesMia);
    const quitarUltima = botonDeRuta("quitar la última", botonesMia);
    const quitarMia = botonDeRuta("quitar la ruta", botonesMia);
    parteMia.appendChild(botonesMia);
    panel.appendChild(parteMia);
    const salida = document.createElement("p");
    salida.className = "mapa-ruta-salida";
    salida.setAttribute("role", "status");
    panel.appendChild(salida);
    const lista = document.createElement("ol");
    lista.className = "mapa-ruta-tramos";
    panel.appendChild(lista);
    if (mando.interfaz) {
        mando.caja.insertBefore(panel, mando.lienzo);
    } else {
        boton.after(panel);
    }
    const extremos = { desde: null, hasta: null };
    const deSitio = (s) => ({ nombre: s[1], x: red.p[2 * s[0]], y: red.p[2 * s[0] + 1], px: red.p[2 * s[0]],
        py: red.p[2 * s[0] + 1], campo: 0, opciones: [{ nodo: s[0], extra: 0, clase: "camino" }] });
    const cercaDe = (x, y) => {
        let mejor = null;
        red.sitios.forEach((s) => {
            const d = Math.hypot(red.p[2 * s[0]] - x, red.p[2 * s[0] + 1] - y);
            if (!mejor || d < mejor.d) {
                mejor = { d, nombre: s[1] };
            }
        });
        return mejor ? mejor.nombre : "";
    };
    const deUnPunto = (x, y) => {
        const cerca = tramoMasCercanoDeMapa(red, x, y);
        if (!cerca) {
            return null;
        }
        const junto = cercaDe(x, y);
        return { nombre: "un punto del mapa" + (junto ? " (cerca de " + junto + ")" : ""), x, y, px: cerca.px,
            py: cerca.py, campo: cerca.lejos, opciones: cerca.opciones };
    };
    const leerBuscador = (entrada, cual) => {
        const valor = plano(entrada.value);
        if (!valor) {
            extremos[cual] = null;
            return;
        }
        const s = nombres.get(valor);
        if (s) {
            extremos[cual] = deSitio(s);
        } else if (!(extremos[cual] && plano(extremos[cual].nombre) === valor)) {
            extremos[cual] = null;
        }
    };
    let paradas = [];
    let dibujoDeRuta = null;
    const borrarDibujo = () => {
        if (dibujoDeRuta) {
            dibujoDeRuta.remove();
            dibujoDeRuta = null;
        }
    };
    const trazo = (puntos) => puntos.map((p, i) => (i ? "L" : "M") + p[0] + " " + p[1]).join("");
    const dibujar = (tramos, puntos) => {
        borrarDibujo();
        const g = svgDeMapa("g", { class: "mapa-ruta-dibujo" });
        tramos.forEach((t) => {
            if (t.linea) {
                const d = trazo(t.linea);
                g.appendChild(svgDeMapa("path", { d, class: "mapa-ruta-borde" }));
                g.appendChild(svgDeMapa("path", { d, class: "mapa-ruta-raya" }));
            }
            t.campos.forEach((c) => g.appendChild(svgDeMapa("path", { d: trazo(c), class: "mapa-ruta-campo" })));
        });
        puntos.forEach((x, i) => {
            const xy = x.x + "," + x.y;
            const clase = i === puntos.length - 1 && i > 0 ? " es-final" : "";
            g.appendChild(svgDeMapa("circle", { r: (radio * 0.5).toFixed(1), class: "mapa-ruta-punto" + clase,
                "data-mapa-xy": xy, transform: "translate(" + xy + ")" }));
        });
        const pines = mando.dibujo.querySelector(".mapa-pines");
        mando.dibujo.insertBefore(g, pines || null);
        dibujoDeRuta = g;
        escalarPinesDeMapa(mando);
    };
    const distanciaEscrita = (pixeles) => {
        const e = mando.escala;
        return e ? cifraDeMapa(pixeles * e.porPixel) + (e.unidad ? " " + e.unidad : "") : "";
    };
    const textoDeDesglose = (dg) => {
        if (!mando.escala) {
            return "";
        }
        const poco = dg.largo * 0.01;
        const partes = [["camino", "por caminos principales"], ["ruta", "por rutas de viaje"], ["maritima", "por mar"],
            ["sendero", "por senderos"]].filter(([k]) => dg.clases[k] > poco)
            .map(([k, texto]) => distanciaEscrita(dg.clases[k]) + " " + texto);
        if (dg.clases.campo > poco) {
            const zonas = [...dg.zonas].filter(([, largo]) => largo > poco)
                .map(([nombre, largo]) => distanciaEscrita(largo) + " por " + nombre);
            partes.push(distanciaEscrita(dg.clases.campo) + " campo a través" + (zonas.length ? ", de ellos " + zonas.join(", ") : ""));
        }
        return distanciaEscrita(dg.largo) + (partes.length > 1 || dg.clases.campo > poco ? " (" + partes.join("; ") + ")" : "");
    };
    const textoDeDias = (dg) => {
        const e = mando.escala;
        if (!e) {
            return "";
        }
        const viaje = Object.keys(e.viaje).filter((como) => e.viaje[como] > 0);
        return viaje.map((como) => como.charAt(0).toUpperCase() + como.slice(1) + ": "
            + diasDeViajeDeMapa(dg.coste * e.porPixel, e.viaje[como])).join(" · ");
    };
    const textoDeCerradas = (dg) => (dg.cerradas.size
        ? " Ojo: cruza " + [...dg.cerradas].join(", ") + ", que a pie no se cruza (hará falta barca, o rodearlo)." : "");
    const frase = (inicio, dg) => {
        const cuanto = textoDeDesglose(dg);
        const dias = textoDeDias(dg);
        return inicio + (cuanto ? ": " + cuanto : "") + "." + (dias ? " " + dias + "." : "") + textoDeCerradas(dg);
    };
    const pintarRapida = () => {
        lista.replaceChildren();
        const a = extremos.desde;
        const b = extremos.hasta;
        quitar.disabled = !a && !b && !desde.value && !hasta.value;
        alReves.disabled = !a || !b;
        if (!a || !b) {
            borrarDibujo();
            const escrito = (desde.value.trim() && !a) || (hasta.value.trim() && !b);
            salida.textContent = escrito ? "No encuentro ese sitio: elige uno de la lista que sale al escribir."
                : (a || b ? "Ahora el otro extremo." : "");
            return;
        }
        if (!a.campo && !b.campo && a.opciones[0].nodo === b.opciones[0].nodo) {
            borrarDibujo();
            salida.textContent = "Elige dos sitios distintos.";
            return;
        }
        const t = tramoMasRapidoDeMapa(red, terreno, paso, a, b);
        dibujar([t], [a, b]);
        let texto = frase("De " + a.nombre + " a " + b.nombre + (t.modo === "campo"
            ? ", campo a través en línea recta (es más rápido que por los caminos)" : " por los caminos"), t.dg);
        if (t.modo === "caminos") {
            texto += t.paso.length ? " Se pasa por " + t.paso.join(", ") + "." : " Sin pasar por ningún otro sitio.";
        }
        salida.textContent = texto;
    };
    const pintarMia = () => {
        lista.replaceChildren();
        quitarUltima.disabled = !paradas.length;
        quitarMia.disabled = !paradas.length;
        if (!paradas.length) {
            borrarDibujo();
            salida.textContent = "";
            return;
        }
        const tramos = [];
        for (let i = 1; i < paradas.length; i++) {
            const a = paradas[i - 1].extremo;
            const b = paradas[i].extremo;
            let t = paradas[i].modo === "caminos" ? tramoPorLosCaminosDeMapa(red, terreno, paso, a, b) : null;
            const sinCamino = paradas[i].modo === "caminos" && !t;
            if (!t) {
                t = tramoCampoATravesDeMapa(terreno, paso, a, b);
            }
            t.sinCamino = sinCamino;
            tramos.push(t);
        }
        dibujar(tramos, paradas.map((p) => p.extremo));
        if (paradas.length < 2) {
            salida.textContent = "Empieza en " + paradas[0].extremo.nombre + ". Ahora la siguiente parada.";
            return;
        }
        const total = tramos.reduce((dg, t) => sumarDesgloseDeMapa(dg, t.dg), desgloseVacioDeMapa());
        salida.textContent = frase("Tu ruta, de " + paradas[0].extremo.nombre + " a "
            + paradas[paradas.length - 1].extremo.nombre + " en " + tramos.length
            + (tramos.length === 1 ? " tramo" : " tramos"), total);
        tramos.forEach((t, i) => {
            const li = document.createElement("li");
            const a = paradas[i].extremo;
            const b = paradas[i + 1].extremo;
            const texto = document.createElement("span");
            let dicho = frase("De " + a.nombre + " a " + b.nombre + (t.modo === "campo" ? ", campo a través" : ", por los caminos"), t.dg);
            if (t.sinCamino) {
                dicho += " (No hay camino entre los dos: va campo a través.)";
            }
            if (t.paso.length) {
                dicho += " Pasa por " + t.paso.join(", ") + ".";
            }
            texto.textContent = dicho;
            li.appendChild(texto);
            const cambiar = document.createElement("button");
            cambiar.type = "button";
            cambiar.className = "mapa-boton mapa-boton-ancho";
            cambiar.textContent = paradas[i + 1].modo === "campo" ? "ir por los caminos" : "ir campo a través";
            cambiar.setAttribute("aria-label", cambiar.textContent + ": tramo " + (i + 1));
            cambiar.addEventListener("click", () => {
                paradas[i + 1].modo = paradas[i + 1].modo === "campo" ? "caminos" : "campo";
                pintarMia();
                const otro = lista.querySelectorAll("button")[i];
                if (otro) {
                    otro.focus();
                }
            });
            li.appendChild(cambiar);
            lista.appendChild(li);
        });
    };
    const ponerParada = (extremo) => {
        paradas.push({ extremo, modo: modoNuevo() });
        pintarMia();
    };
    const pintar = () => (modo() === "mia" ? pintarMia() : pintarRapida());
    panel.querySelectorAll('input[name="mapa-ruta-modo"]').forEach((r) => r.addEventListener("change", () => {
        const mia = modo() === "mia";
        parteRapida.hidden = mia;
        parteMia.hidden = !mia;
        pintar();
    }));
    const medir = mando.caja.querySelector("[data-mapa-medir]");
    const alCambiar = (si) => {
        boton.setAttribute("aria-pressed", si ? "true" : "false");
        mando.lienzo.classList.toggle("esta-trazando-ruta", si);
        if (dibujoDeRuta) {
            dibujoDeRuta.classList.toggle("es-apagada", !si);
        }
        if (si && medir && medir.getAttribute("aria-pressed") === "true") {
            medir.click();
        }
    };
    let abrir;
    if (mando.interfaz) {
        abrir = hacerPanelDeMapa(mando, panel, "ruta", "Ruta", boton, alCambiar);
    } else {
        abrir = (si) => {
            panel.hidden = !si;
            alCambiar(si);
        };
        boton.addEventListener("click", () => {
            abrir(panel.hidden);
            if (!panel.hidden) {
                desde.focus();
            }
        });
    }
    if (medir) {
        medir.addEventListener("click", () => {
            if (medir.getAttribute("aria-pressed") === "true" && !panel.hidden) {
                abrir(false);
            }
        });
    }
    [[desde, "desde"], [hasta, "hasta"]].forEach(([entrada, cual]) => {
        entrada.addEventListener("input", () => {
            leerBuscador(entrada, cual);
            if (extremos[cual] || !entrada.value) {
                pintarRapida();
            }
        });
        entrada.addEventListener("change", () => {
            leerBuscador(entrada, cual);
            pintarRapida();
        });
    });
    alReves.addEventListener("click", () => {
        [extremos.desde, extremos.hasta] = [extremos.hasta, extremos.desde];
        [desde.value, hasta.value] = [hasta.value, desde.value];
        pintarRapida();
    });
    quitar.addEventListener("click", () => {
        extremos.desde = null;
        extremos.hasta = null;
        desde.value = "";
        hasta.value = "";
        pintarRapida();
        desde.focus();
    });
    const anadirEscrita = () => {
        const s = nombres.get(plano(parada.value));
        if (!s) {
            salida.textContent = "No encuentro ese sitio: elige uno de la lista que sale al escribir.";
            return;
        }
        parada.value = "";
        ponerParada(deSitio(s));
    };
    anadir.addEventListener("click", anadirEscrita);
    parada.addEventListener("keydown", (evento) => {
        if (evento.key === "Enter") {
            evento.preventDefault();
            anadirEscrita();
        }
    });
    quitarUltima.addEventListener("click", () => {
        paradas.pop();
        pintarMia();
    });
    quitarMia.addEventListener("click", () => {
        paradas = [];
        pintarMia();
        parada.focus();
    });
    mando.lienzo.addEventListener("click", (evento) => {
        if (panel.hidden || evento.defaultPrevented) {
            return;
        }
        const sitio = evento.target.closest ? evento.target.closest("[data-mapa-sitio]") : null;
        const cual = sitio ? sitio.getAttribute("data-mapa-sitio") : "";
        const enLaRed = cual ? red.sitios.find((s) => s[2] === cual) : null;
        let extremo = enLaRed ? deSitio(enLaRed) : null;
        if (!extremo) {
            const p = puntoDelMapaDeMapa(mando, evento);
            extremo = p ? deUnPunto(p.x, p.y) : null;
        }
        if (!extremo) {
            return;
        }
        evento.preventDefault();
        evento.stopPropagation();
        if (modo() === "mia") {
            ponerParada(extremo);
            return;
        }
        if (!extremos.desde || extremos.hasta) {
            extremos.desde = extremo;
            extremos.hasta = null;
            desde.value = extremo.nombre;
            hasta.value = "";
        } else {
            extremos.hasta = extremo;
            hasta.value = extremo.nombre;
        }
        pintarRapida();
    }, true);
    pintar();
}
function fijarMigasDeMapa() {
    const migas = document.querySelector(".mundo-migas");
    if (!migas) {
        return;
    }
    const home = migas.closest(".home");
    const hueco = document.createElement("div");
    hueco.className = "mundo-migas-hueco";
    migas.before(hueco);
    hueco.appendChild(migas);
    const colocar = () => {
        const seDesplaza = home && home.scrollHeight > home.clientHeight + 1
            && /(auto|scroll)/.test(getComputedStyle(home).overflowY);
        const arriba = seDesplaza ? Math.max(0, home.getBoundingClientRect().top) : 0;
        const sitio = hueco.getBoundingClientRect();
        const fija = sitio.top < arriba;
        if (fija) {
            hueco.style.minHeight = migas.offsetHeight + "px";
            migas.classList.add("es-fija");
            migas.style.top = arriba + "px";
            migas.style.left = sitio.left + "px";
            const caja = home ? home.getBoundingClientRect() : { left: 0, right: window.innerWidth };
            const margen = Math.max(0, sitio.left - caja.left);
            migas.style.width = Math.max(sitio.width, caja.right - caja.left - 2 * margen) + "px";
        } else {
            migas.classList.remove("es-fija");
            hueco.style.minHeight = "";
            migas.style.top = "";
            migas.style.left = "";
            migas.style.width = "";
        }
    };
    if (home) {
        home.addEventListener("scroll", colocar, { passive: true });
    }
    window.addEventListener("scroll", colocar, { passive: true });
    window.addEventListener("resize", colocar);
    colocar();
}
