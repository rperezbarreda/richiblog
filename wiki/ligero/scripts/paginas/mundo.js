/* Copia sin comentarios. La escribe actualizar-cabeceras.py: no se edita.
   fuente: /wiki/scripts/paginas/mundo.js
*/
initializeMundo();
async function initializeMundo() {
    const caja = document.querySelector("[data-mundo-indice]");
    if (!caja || typeof window.pedirDatos !== "function") {
        return;
    }
    pintarRegionesMundo();
    pintarPortadaMundo(caja);
    const pedidas = leerCategoriasMundo(caja);
    const fuente = (caja.getAttribute("data-mundo-datos") || "").trim();
    if (!fuente) {
        return;
    }
    let fichas = null;
    try {
        const respuesta = await window.pedirDatos(fuente);
        if (!respuesta.ok) {
            throw new Error("La respuesta no fue correcta");
        }
        fichas = await respuesta.json();
    } catch (error) {
        caja.innerHTML =
            '<p class="entries-error">No se ha podido cargar el mundo ahora mismo.</p>';
        return;
    }
    pintarElMundo(caja, Array.isArray(fichas) ? fichas : [], await pedidas);
}
async function leerCategoriasMundo(caja) {
    const fuente = (caja.getAttribute("data-mundo-categorias") || "").trim();
    if (!fuente) {
        return [];
    }
    try {
        const respuesta = await window.pedirDatos(fuente);
        if (!respuesta.ok) {
            return [];
        }
        const lista = await respuesta.json();
        return Array.isArray(lista) ? lista.filter((c) => c && (c.nombre || "").toString().trim()) : [];
    } catch (error) {
        return [];
    }
}
function pintarElMundo(caja, fichas, categorias) {
    const buenas = fichas.filter((f) => f && (f.titulo || "").toString().trim());
    caja.textContent = "";
    if (!buenas.length) {
        const vacio = document.createElement("p");
        vacio.className = "entries-empty";
        vacio.textContent = "Todavía no hay nada escrito del mundo.";
        caja.appendChild(vacio);
        return;
    }
    const orden = [];
    const porGrupo = new Map();
    buenas.forEach((ficha) => {
        const grupo = (ficha.grupo || "").toString().trim() || "lo demás";
        if (!porGrupo.has(grupo)) {
            porGrupo.set(grupo, []);
            orden.push(grupo);
        }
        porGrupo.get(grupo).push(ficha);
    });
    const botones = document.createElement("ul");
    botones.className = "mundo-secciones";
    botones.setAttribute("data-mundo-secciones", "");
    const iconos = new Map((categorias || []).map((c) => [c.nombre.toString().trim(),
        (c.icono || "").toString().trim()]));
    const secciones = [...iconos.keys()];
    orden.forEach((grupo) => {
        if (!secciones.includes(grupo)) {
            secciones.push(grupo);
        }
    });
    secciones.forEach((grupo) => {
        if (grupo === "mapas") {
            return;
        }
        const fichas = porGrupo.get(grupo) || [];
        const li = document.createElement("li");
        const boton = document.createElement("button");
        boton.type = "button";
        boton.className = fichas.length ? "mundo-seccion" : "mundo-seccion es-vacia";
        boton.setAttribute("aria-haspopup", "dialog");
        if (iconos.get(grupo)) {
            const icono = document.createElement("span");
            icono.className = "mundo-seccion-icono";
            icono.setAttribute("aria-hidden", "true");
            icono.textContent = iconos.get(grupo);
            boton.appendChild(icono);
        }
        const nombre = document.createElement("span");
        nombre.className = "mundo-seccion-nombre";
        nombre.textContent = grupo;
        boton.appendChild(nombre);
        const cuenta = document.createElement("span");
        cuenta.className = "mundo-seccion-cuenta";
        const n = new Set(fichas.map((f) => f.url)).size;
        cuenta.textContent = !n ? "todavía vacía"
            : (n === 1 ? "1 página" : n + " páginas");
        boton.appendChild(cuenta);
        boton.addEventListener("click", () => abrirSeccionMundo(grupo, fichas, boton));
        li.appendChild(boton);
        botones.appendChild(li);
    });
    caja.appendChild(botones);
    MUNDO_SECCIONES.porGrupo = porGrupo;
    MUNDO_SECCIONES.botones = botones;
    const resultados = document.createElement("div");
    resultados.className = "mundo-resultados";
    resultados.setAttribute("data-mundo-resultados", "");
    resultados.hidden = true;
    orden.forEach((grupo) => {
        resultados.appendChild(bloqueDeGrupoMundo(grupo, porGrupo.get(grupo)));
    });
    caja.appendChild(resultados);
    pintarLosMapasDelMundo(buenas);
    pintarDestacadoMundo(buenas);
    prepararAzarMundo(buenas);
    abrirDesdeLaDireccionMundo();
    window.addEventListener("hashchange", abrirDesdeLaDireccionMundo);
    document.dispatchEvent(new CustomEvent("filtros:actualizar"));
}
function bloqueDeGrupoMundo(grupo, fichas) {
    const bloque = document.createElement("details");
    bloque.className = "mundo-grupo";
    bloque.setAttribute("data-mundo-grupo", grupo);
    bloque.open = !MUNDO_CERRADOS.has(grupo);
    bloque.addEventListener("toggle", () => recordarGrupoMundo(bloque));
    const titulo = document.createElement("summary");
    titulo.className = "mundo-grupo-titulo";
    const flecha = document.createElement("span");
    flecha.className = "mundo-grupo-flecha";
    flecha.setAttribute("aria-hidden", "true");
    flecha.textContent = "▾";
    titulo.appendChild(flecha);
    const nombre = document.createElement("span");
    nombre.textContent = grupo;
    titulo.appendChild(nombre);
    const cuenta = document.createElement("span");
    cuenta.className = "mundo-grupo-cuenta";
    cuenta.setAttribute("data-mundo-cuenta", "");
    titulo.appendChild(cuenta);
    bloque.appendChild(titulo);
    const sueltas = fichas.filter((f) => !etiquetasDeReparto(f).length);
    if (sueltas.length) {
        bloque.appendChild(listaDeFichasMundo(sueltas));
    }
    const porEtiqueta = new Map();
    fichas.forEach((ficha) => {
        etiquetasDeReparto(ficha).forEach((e) => {
            if (!porEtiqueta.has(e)) {
                porEtiqueta.set(e, []);
            }
            porEtiqueta.get(e).push(ficha);
        });
    });
    [...porEtiqueta.keys()].forEach((e) => {
        bloque.appendChild(subapartadoMundo(grupo, e, porEtiqueta.get(e)));
    });
    return bloque;
}
function subapartadoMundo(grupo, nombre, fichas) {
    const clave = grupo + "/" + nombre;
    const sub = document.createElement("details");
    sub.className = "mundo-sub";
    sub.setAttribute("data-mundo-sub", nombre);
    sub.setAttribute("data-mundo-clave", clave);
    sub.id = idDeSubMundo(nombre);
    sub.open = !MUNDO_CERRADOS.has(clave);
    sub.addEventListener("toggle", () => recordarPlegadoMundo(sub, clave));
    const cabecera = document.createElement("summary");
    cabecera.className = "mundo-sub-cabecera";
    const flecha = document.createElement("span");
    flecha.className = "mundo-sub-flecha";
    flecha.setAttribute("aria-hidden", "true");
    flecha.textContent = "▾";
    cabecera.appendChild(flecha);
    const suyo = document.createElement("h3");
    suyo.className = "mundo-sub-titulo";
    suyo.textContent = nombre;
    cabecera.appendChild(suyo);
    const cuenta = document.createElement("span");
    cuenta.className = "mundo-grupo-cuenta";
    cuenta.setAttribute("data-mundo-sub-cuenta", "");
    cabecera.appendChild(cuenta);
    sub.appendChild(cabecera);
    if (fichas.some((f) => (f.region || "").toString().trim())) {
        sub.appendChild(porRegionesMundo(nombre, fichas));
    } else {
        sub.appendChild(listaDeFichasMundo(fichas));
    }
    return sub;
}
function idDeSubMundo(nombre) {
    return "mundo-" + (nombre || "").toString()
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
        .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
function porRegionesMundo(parte, fichas, soloPaises) {
    const llano = (texto) => (texto || "").toString().trim().toLowerCase();
    const deParte = llano(parte);
    const regiones = new Map();
    fichas.forEach((f) => {
        const suya = llano(f.region);
        if (suya && suya !== deParte) {
            regiones.set(suya, (f.region || "").toString().trim());
        }
    });
    const caja = document.createElement("div");
    caja.className = "mundo-por-regiones";
    const directas = fichas
        .filter((f) => !regiones.has(llano(f.region)) && !regiones.has(llano(f.titulo)))
        .filter((f) => !soloPaises || llano(f.titulo) !== deParte)
        .sort((a, b) => (llano(a.titulo) === deParte ? -1 : 0) - (llano(b.titulo) === deParte ? -1 : 0));
    if (directas.length && soloPaises && regiones.size) {
        const bloque = document.createElement("div");
        bloque.className = "mundo-region";
        const titulo = document.createElement("h4");
        titulo.className = "mundo-region-titulo";
        titulo.textContent = "Independientes ";
        const cuenta = document.createElement("span");
        cuenta.className = "mundo-grupo-cuenta";
        cuenta.setAttribute("data-mundo-region-cuenta", "");
        cuenta.textContent = String(directas.length);
        titulo.appendChild(cuenta);
        bloque.appendChild(titulo);
        bloque.appendChild(listaDeFichasMundo(directas, true));
        caja.appendChild(bloque);
    } else if (directas.length) {
        caja.appendChild(listaDeFichasMundo(directas, true));
    }
    const madreDe = (llave) => {
        const propia = fichas.find((f) => llano(f.titulo) === llave);
        const suya = propia ? llano(propia.region) : "";
        return regiones.has(suya) ? suya : "";
    };
    const porNombre = (a, b) => a.localeCompare(b, "es");
    const enOrden = [];
    [...regiones.keys()].filter((k) => !madreDe(k)).sort(porNombre).forEach((llave) => {
        enOrden.push(llave);
        [...regiones.keys()].filter((k) => madreDe(k) === llave).sort(porNombre)
            .forEach((hija) => enOrden.push(hija));
    });
    [...regiones.keys()].forEach((k) => {
        if (!enOrden.includes(k)) {
            enOrden.push(k);
        }
    });
    enOrden.forEach((llave) => {
        const propia = fichas.find((f) => llano(f.titulo) === llave);
        const hijas = fichas.filter((f) => llano(f.region) === llave && !regiones.has(llano(f.titulo)));
        const madre = madreDe(llave);
        const bloque = document.createElement("div");
        bloque.className = madre ? "mundo-region es-dentro" : "mundo-region";
        const titulo = document.createElement("h4");
        titulo.className = "mundo-region-titulo";
        titulo.textContent = propia ? propia.titulo : regiones.get(llave);
        if (madre) {
            const dentro = document.createElement("span");
            dentro.className = "mundo-region-dentro";
            dentro.textContent = " · en " + regiones.get(madre);
            titulo.appendChild(dentro);
        }
        const cuenta = document.createElement("span");
        cuenta.className = "mundo-grupo-cuenta";
        cuenta.setAttribute("data-mundo-region-cuenta", "");
        titulo.appendChild(document.createTextNode(" "));
        titulo.appendChild(cuenta);
        bloque.appendChild(titulo);
        const suyas = propia && !soloPaises ? [propia, ...hijas] : hijas;
        if (soloPaises) {
            cuenta.textContent = String(suyas.length);
        }
        bloque.appendChild(listaDeFichasMundo(suyas, true));
        caja.appendChild(bloque);
    });
    return caja;
}
const MUNDO_CERRADOS = leerCerradosMundo();
function leerCerradosMundo() {
    try {
        const crudo = window.localStorage.getItem("richi-mundo-cerrados");
        return new Set(crudo ? JSON.parse(crudo) : []);
    } catch (error) {
        return new Set();
    }
}
function recordarGrupoMundo(bloque) {
    recordarPlegadoMundo(bloque, bloque.getAttribute("data-mundo-grupo"));
}
function recordarPlegadoMundo(bloque, grupo) {
    if (bloque.hasAttribute("data-mundo-forzado")) {
        return;
    }
    if (bloque.open) {
        MUNDO_CERRADOS.delete(grupo);
    } else {
        MUNDO_CERRADOS.add(grupo);
    }
    try {
        window.localStorage.setItem("richi-mundo-cerrados", JSON.stringify([...MUNDO_CERRADOS]));
    } catch (error) {
    }
}
function pintarLosMapasDelMundo(fichas) {
    const caja = document.querySelector("[data-mundo-vistas]");
    if (!caja) {
        return;
    }
    const mapas = fichas.filter((f) => (f.vista || "").toString().trim() ||
        (f.mini && Array.isArray(f.mini.cosas)));
    caja.hidden = !mapas.length && !MUNDO_CALENDARIO.tarjeta;
    caja.querySelectorAll("[data-vistas-bloque='mapa'], [data-vistas-bloque='linea']")
        .forEach((viejo) => viejo.remove());
    const soloMapas = mapas.filter((f) => !f.mini);
    const lineas = mapas.filter((f) => f.mini);
    if (soloMapas.length) {
        const bloque = bloqueDeVistasMundo("mapa", soloMapas.length === 1 ? "mapamundi" : "mapas");
        soloMapas.forEach((ficha) => bloque.appendChild(tarjetaDeMapaMundo(ficha)));
        caja.insertBefore(bloque, caja.firstChild);
    }
    if (lineas.length) {
        const bloque = bloqueDeVistasMundo("linea", "línea de tiempo");
        lineas.forEach((ficha) => bloque.appendChild(tarjetaDeLineaMundo(ficha)));
        caja.appendChild(bloque);
    }
    colocarCalendarioMundo();
    caja.querySelectorAll(".mundo-mini-lista").forEach(colocarLineaEnPequenoMundo);
}
function bloqueDeVistasMundo(cual, titulo) {
    const bloque = document.createElement("div");
    bloque.className = "mundo-vistas-bloque";
    bloque.setAttribute("data-vistas-bloque", cual);
    const cabeza = document.createElement("h2");
    cabeza.className = "mundo-vistas-titulo";
    cabeza.textContent = titulo;
    bloque.appendChild(cabeza);
    return bloque;
}
const MINI_PX_POR_REM = 6;
const MINI_ARRIBA = 14;
const MINI_ABAJO = 44;
function tarjetaDeLineaMundo(ficha) {
    const caja = document.createElement("div");
    caja.className = "mundo-vista mundo-vista-linea";
    const marco = document.createElement("div");
    marco.className = "mundo-mini";
    const mini = ficha.mini || {};
    const alto = Number(mini.alto) || 0;
    const lista = document.createElement("ol");
    lista.className = "mundo-mini-lista";
    lista.setAttribute("aria-label", "La línea de tiempo, en pequeño");
    lista.style.height = Math.round(MINI_ARRIBA + alto * MINI_PX_POR_REM + MINI_ABAJO) + "px";
    const eje = document.createElement("span");
    eje.className = "mundo-mini-eje";
    eje.setAttribute("aria-hidden", "true");
    eje.style.top = MINI_ARRIBA + "px";
    eje.style.height = Math.round(alto * MINI_PX_POR_REM) + "px";
    lista.appendChild(eje);
    (Array.isArray(mini.cosas) ? mini.cosas : []).forEach((cosa) => {
        const y = MINI_ARRIBA + (Number(cosa.y) || 0) * MINI_PX_POR_REM;
        const hasta = MINI_ARRIBA + (Number(cosa.hasta) || 0) * MINI_PX_POR_REM;
        let item = null;
        if (cosa.tipo === "era") {
            item = eraEnPequenoMundo(cosa);
            item.dataset.hasta = String(hasta);
        } else if (cosa.tipo === "evento") {
            item = eventoEnPequenoMundo(cosa);
        } else if (cosa.tipo === "hoy") {
            item = document.createElement("li");
            item.className = "mundo-mini-hoy";
            item.textContent = (cosa.texto || "").toString().trim();
        } else if (cosa.tipo === "corte") {
            item = document.createElement("li");
            item.className = "mundo-mini-corte";
            item.setAttribute("aria-hidden", "true");
            item.textContent = "≈";
        }
        if (item) {
            item.dataset.y = String(y);
            item.style.top = Math.round(y) + "px";
            lista.appendChild(item);
        }
    });
    marco.appendChild(lista);
    caja.appendChild(marco);
    const enlace = document.createElement("a");
    enlace.className = "mundo-vista-titulo mundo-mini-titulo";
    enlace.href = rutaSeguraMundo(ficha.url);
    enlace.textContent = (ficha.titulo || "").toString().trim();
    caja.appendChild(enlace);
    const que = document.createElement("span");
    que.className = "mundo-vista-que";
    que.textContent = (ficha.que || "").toString().trim();
    caja.appendChild(que);
    return caja;
}
function eraEnPequenoMundo(cosa) {
    const item = document.createElement("li");
    item.className = "mundo-mini-era" + (cosa.par === false ? " es-impar" : "");
    const color = (cosa.color || "").toString().trim();
    if (/^#[0-9a-fA-F]{6}$/.test(color)) {
        item.style.setProperty("--era-color", color);
    }
    const enlace = document.createElement("a");
    enlace.className = "mundo-mini-era-nombre";
    enlace.href = rutaSeguraMundo(cosa.url);
    enlace.textContent = (cosa.nombre || "").toString().trim();
    const fechas = (cosa.fechas || "").toString().trim();
    if (fechas) {
        enlace.title = fechas;
        const oculto = document.createElement("span");
        oculto.className = "visually-hidden";
        oculto.textContent = ", era, " + fechas;
        enlace.appendChild(oculto);
    }
    item.appendChild(enlace);
    return item;
}
function eventoEnPequenoMundo(cosa) {
    const item = document.createElement("li");
    item.className = "mundo-mini-evento es-" + (cosa.lado === "derecha" ? "derecha" : "izquierda");
    const enlace = document.createElement("a");
    enlace.className = "mundo-mini-recuadro";
    enlace.href = rutaSeguraMundo(cosa.url);
    const fecha = document.createElement("span");
    fecha.className = "mundo-mini-fecha";
    fecha.textContent = (cosa.fecha || "").toString().trim();
    const nombre = document.createElement("span");
    nombre.className = "mundo-mini-nombre";
    nombre.textContent = (cosa.nombre || "").toString().trim();
    enlace.appendChild(fecha);
    enlace.appendChild(nombre);
    item.appendChild(enlace);
    return item;
}
const MINI_HOLGURA = 5;
function colocarLineaEnPequenoMundo(lista) {
    const items = Array.from(lista.children).filter((e) => e.dataset && e.dataset.y);
    let extra = 0;
    const fondo = { izquierda: -Infinity, derecha: -Infinity, centro: -Infinity };
    const mudanzas = [];
    items.forEach((item) => {
        const base = Number(item.dataset.y) || 0;
        let y = base + extra;
        if (item.classList.contains("mundo-mini-evento")) {
            const caja = item.querySelector(".mundo-mini-recuadro");
            const alto = caja ? caja.offsetHeight : 0;
            const lado = item.classList.contains("es-derecha") ? "derecha" : "izquierda";
            const arriba = y - 9;
            const tope = Math.max(fondo[lado], fondo.centro) + MINI_HOLGURA;
            if (arriba < tope) {
                extra += tope - arriba;
                y = base + extra;
            }
            fondo[lado] = y - 9 + alto;
        } else if (item.classList.contains("mundo-mini-era") ||
                   item.classList.contains("mundo-mini-hoy")) {
            const rotulo = item.querySelector(".mundo-mini-era-nombre") || item;
            const alto = rotulo.offsetHeight + 3;
            const tope = Math.max(fondo.izquierda, fondo.derecha, fondo.centro) + MINI_HOLGURA;
            if (y < tope) {
                extra += tope - y;
                y = base + extra;
            }
            fondo.centro = y + alto;
        }
        mudanzas.push([base, extra]);
        item.style.top = Math.round(y) + "px";
    });
    const final = (yEscala) => {
        let bajado = 0;
        mudanzas.forEach(([base, extraAhi]) => {
            if (base <= yEscala) {
                bajado = extraAhi;
            }
        });
        return yEscala + bajado;
    };
    items.forEach((item) => {
        if (item.classList.contains("mundo-mini-era")) {
            const desde = parseFloat(item.style.top) || 0;
            const hasta = final(Number(item.dataset.hasta) || 0);
            item.style.height = Math.max(Math.round(hasta - desde), 2) + "px";
        }
    });
    const ultimo = Math.max(fondo.izquierda, fondo.derecha, fondo.centro, 0);
    const eje = lista.querySelector(".mundo-mini-eje");
    const ultimoPunto = items.filter((e) => e.classList.contains("mundo-mini-evento")).pop();
    const hoy = items.find((e) => e.classList.contains("mundo-mini-hoy"));
    const finEje = Math.max(ultimoPunto ? parseFloat(ultimoPunto.style.top) : 0,
        hoy ? parseFloat(hoy.style.top) : 0,
        ...items.filter((e) => e.classList.contains("mundo-mini-era"))
            .map((e) => (parseFloat(e.style.top) || 0) + (parseFloat(e.style.height) || 0)));
    if (eje) {
        eje.style.height = Math.max(Math.round(finEje - MINI_ARRIBA), 0) + "px";
    }
    lista.style.height = Math.round(Math.max(ultimo, finEje) + 12) + "px";
    if (!lista.dataset.vigilada && typeof ResizeObserver === "function") {
        lista.dataset.vigilada = "1";
        let anchos = "";
        const vigia = new ResizeObserver(() => {
            const ahora = Array.from(lista.querySelectorAll(".mundo-mini-recuadro"))
                .map((e) => e.offsetWidth + "x" + e.offsetHeight).join(",");
            if (ahora !== anchos) {
                anchos = ahora;
                colocarLineaEnPequenoMundo(lista);
            }
        });
        lista.querySelectorAll(".mundo-mini-recuadro").forEach((e) => vigia.observe(e));
    }
}
function tarjetaDeMapaMundo(ficha) {
    const enlace = document.createElement("a");
    enlace.className = "mundo-vista";
    enlace.href = rutaSeguraMundo(ficha.url);
    const marco = document.createElement("span");
    marco.className = "mundo-vista-marco";
    const dibujo = document.createElement("img");
    dibujo.className = "mundo-vista-img";
    dibujo.src = rutaSeguraMundo(ficha.vista);
    dibujo.alt = "";
    dibujo.setAttribute("loading", "lazy");
    dibujo.setAttribute("decoding", "async");
    marco.appendChild(dibujo);
    enlace.appendChild(marco);
    const nombre = document.createElement("strong");
    nombre.className = "mundo-vista-titulo";
    nombre.textContent = (ficha.titulo || "").toString().trim();
    enlace.appendChild(nombre);
    const que = document.createElement("span");
    que.className = "mundo-vista-que";
    que.textContent = (ficha.que || "mapa interactivo").toString().trim();
    enlace.appendChild(que);
    return enlace;
}
function etiquetasDeReparto(ficha) {
    return (Array.isArray(ficha.sub) ? ficha.sub : [])
        .map((e) => (e || "").toString().trim())
        .filter(Boolean);
}
function listaDeFichasMundo(fichas, corta) {
    const lista = document.createElement("ul");
    lista.className = corta ? "mundo-items es-corta" : "mundo-items";
    fichas.forEach((ficha) => lista.appendChild(itemDelMundo(ficha, corta)));
    return lista;
}
function itemDelMundo(ficha, corto) {
    const item = document.createElement("li");
    item.className = "mundo-ficha-item";
    const etiquetas = (Array.isArray(ficha.etiquetas) ? ficha.etiquetas : [])
        .map((e) => (e || "").toString().trim())
        .filter(Boolean);
    item.setAttribute("data-categoria", etiquetas.join(", "));
    item.setAttribute("data-mundo-url", (ficha.url || "").toString());
    const enlace = document.createElement("a");
    enlace.className = "mundo-item";
    enlace.href = rutaSeguraMundo(ficha.url);
    if (corto) {
        const bandera = rutaSeguraMundo(ficha.bandera || ficha.miniatura);
        if (bandera !== "#") {
            const img = document.createElement("img");
            img.className = "mundo-item-bandera";
            img.src = rutaSeguraMundo(bandera);
            img.alt = "";
            img.width = 150;
            img.height = 100;
            img.setAttribute("loading", "lazy");
            img.setAttribute("decoding", "async");
            enlace.appendChild(img);
        } else {
            const hueco = document.createElement("span");
            hueco.className = "mundo-item-bandera es-hueco";
            hueco.setAttribute("aria-hidden", "true");
            enlace.appendChild(hueco);
        }
    }
    const titulo = document.createElement("strong");
    titulo.className = "mundo-item-titulo";
    titulo.textContent = ficha.titulo.toString().trim();
    enlace.appendChild(titulo);
    if (corto) {
        item.appendChild(enlace);
        return item;
    }
    const que = (ficha.que || "").toString().trim();
    if (que) {
        const linea = document.createElement("span");
        linea.className = "mundo-item-que";
        linea.textContent = que;
        enlace.appendChild(linea);
    }
    const resumen = (ficha.resumen || "").toString().trim();
    if (resumen) {
        const linea = document.createElement("span");
        linea.className = "mundo-item-resumen";
        linea.textContent = resumen;
        enlace.appendChild(linea);
    }
    item.appendChild(enlace);
    return item;
}
function rutaSeguraMundo(url) {
    const limpia = (url || "").toString().trim();
    if (/^\/(?!\/)/.test(limpia) || /^(https?:\/\/|mailto:|#)/i.test(limpia)) {
        return limpia;
    }
    return "#";
}
document.addEventListener("filtros:cambiado", repasarGruposMundo);
document.addEventListener("filtros:actualizar", repasarGruposMundo);
document.addEventListener("buscar:cambiado", () => {
    if (!window.buscador) {
        return;
    }
    document.querySelectorAll("[data-mundo-indice] .mundo-ficha-item").forEach((item) => {
        item.hidden = !window.buscador.pasa(item);
    });
    const regiones = document.querySelector("[data-mundo-regiones]");
    if (regiones && regiones.hasAttribute("data-mundo-cargado")) {
        regiones.hidden = !!window.buscador.texto;
    }
    const buscando = !!window.buscador.texto;
    document.querySelectorAll("[data-mundo-destacado], [data-mundo-cambios]").forEach((bloque) => {
        if (bloque.hasAttribute("data-mundo-cargado")) {
            bloque.hidden = buscando;
        }
    });
    const resultados = document.querySelector("[data-mundo-resultados]");
    const secciones = document.querySelector("[data-mundo-secciones]");
    if (resultados) {
        resultados.hidden = !buscando;
    }
    if (secciones) {
        secciones.hidden = buscando;
    }
    repasarGruposMundo();
});
function repasarGruposMundo() {
    const rebuscandoSub = !!(window.buscador && window.buscador.texto);
    document.querySelectorAll(".mundo-region").forEach((region) => {
        const vivos = [...region.querySelectorAll(".mundo-ficha-item")]
            .filter((item) => !item.hidden).length;
        region.hidden = vivos === 0;
        const cuenta = region.querySelector("[data-mundo-region-cuenta]");
        if (cuenta) {
            cuenta.textContent = String(vivos);
        }
    });
    document.querySelectorAll(".mundo-sub").forEach((sub) => {
        const vivos = [...sub.querySelectorAll(".mundo-ficha-item")]
            .filter((item) => !item.hidden).length;
        sub.hidden = vivos === 0;
        const cuenta = sub.querySelector("[data-mundo-sub-cuenta]");
        if (cuenta) {
            cuenta.textContent = vivos === 1 ? "1" : String(vivos);
        }
        if (rebuscandoSub && vivos && !sub.open) {
            sub.setAttribute("data-mundo-forzado", "");
            sub.open = true;
        } else if (!rebuscandoSub && sub.hasAttribute("data-mundo-forzado")) {
            sub.open = false;
            sub.removeAttribute("data-mundo-forzado");
        }
    });
    const rebuscando = !!(window.buscador && window.buscador.texto)
        || [...document.querySelectorAll(".filtro-btn")]
            .some((b) => b.getAttribute("aria-pressed") === "true"
                && b.getAttribute("data-categoria") !== "todas");
    document.querySelectorAll(".mundo-grupo").forEach((grupo) => {
        const items = [...grupo.querySelectorAll(".mundo-ficha-item")]
            .filter((item) => !item.hidden);
        const vivos = new Set(items.map((item) => item.getAttribute("data-mundo-url"))).size;
        grupo.hidden = vivos === 0;
        const cuenta = grupo.querySelector("[data-mundo-cuenta]");
        if (cuenta) {
            const nombre = grupo.getAttribute("data-mundo-grupo") === "mapas"
                ? ["1 mapa", " mapas"]
                : ["1 página", " páginas"];
            cuenta.textContent = vivos === 1 ? nombre[0] : vivos + nombre[1];
        }
        if (rebuscando && vivos && !grupo.open) {
            grupo.setAttribute("data-mundo-forzado", "");
            grupo.open = true;
        } else if (!rebuscando && grupo.hasAttribute("data-mundo-forzado")) {
            grupo.open = false;
            grupo.removeAttribute("data-mundo-forzado");
        }
    });
}
document.addEventListener("click", (evento) => {
    const tapado = evento.target.closest(".mundo-spoiler");
    if (tapado) {
        destaparMundo(tapado);
    }
});
document.addEventListener("keydown", (evento) => {
    if (evento.key !== "Enter" && evento.key !== " ") {
        return;
    }
    const tapado = document.activeElement
        && document.activeElement.classList
        && document.activeElement.classList.contains("mundo-spoiler")
        ? document.activeElement
        : null;
    if (tapado) {
        evento.preventDefault();
        destaparMundo(tapado);
    }
});
function destaparMundo(tapado) {
    if (tapado.classList.contains("esta-abierto")) {
        return;
    }
    tapado.classList.add("esta-abierto");
    tapado.removeAttribute("role");
    tapado.removeAttribute("tabindex");
}
prepararEmblemasMundo();
prepararAmpliarMundo();
function prepararAmpliarMundo() {
    if (!window.lupa) {
        return;
    }
    const imagenes = document.querySelectorAll(
        ".mundo-articulo img, .mundo-ficha img"
    );
    imagenes.forEach((img) => {
        if (img.closest("a, button, .mundo-spoiler")) {
            return;
        }
        const nombre = (img.getAttribute("alt") || "").trim();
        const boton = document.createElement("button");
        boton.type = "button";
        boton.className = "mundo-ampliar";
        boton.setAttribute(
            "aria-label",
            nombre ? "Ver en grande: " + nombre : "Ver la imagen en grande"
        );
        img.parentNode.insertBefore(boton, img);
        boton.appendChild(img);
        boton.addEventListener("click", () => {
            const pulsar = img.closest("[data-mundo-pulsar]");
            if (pulsar) {
                abrirMapaParaPulsarMundo(boton, img, pulsar.getAttribute("data-mundo-pulsar"));
            } else {
                abrirAmpliadaMundo(boton, img);
            }
        });
    });
}
async function abrirMapaParaPulsarMundo(boton, img, fuente) {
    let datos = null;
    try {
        const respuesta = await window.pedirDatos(rutaSeguraMundo(fuente));
        datos = respuesta.ok ? await respuesta.json() : null;
    } catch (error) {
        datos = null;
    }
    const vista = datos && Array.isArray(datos.vista) && datos.vista.length === 4
        && datos.vista.every((n) => Number.isFinite(n)) ? datos.vista : null;
    const vecinos = datos && Array.isArray(datos.vecinos) ? datos.vecinos : [];
    if (!vista || !vecinos.length) {
        abrirAmpliadaMundo(boton, img);
        return;
    }
    const SVG = "http://www.w3.org/2000/svg";
    const caminoMundo = (formas) => (Array.isArray(formas) ? formas : []).map((plano) => {
        if (!Array.isArray(plano) || plano.length < 6) {
            return "";
        }
        let d = "";
        for (let i = 0; i + 1 < plano.length; i += 2) {
            const x = Number(plano[i]);
            const y = Number(plano[i + 1]);
            if (!Number.isFinite(x) || !Number.isFinite(y)) {
                return "";
            }
            d += (i ? "L" : "M") + x + " " + y;
        }
        return d + "Z";
    }).join("");
    const yo = (datos.yo && datos.yo.titulo || "").toString();
    const marco = document.createElement("div");
    marco.className = "lupa-mapa";
    const svg = document.createElementNS(SVG, "svg");
    svg.setAttribute("class", "lupa-mapa-svg");
    svg.setAttribute("viewBox", vista.join(" "));
    svg.setAttribute("preserveAspectRatio", "none");
    svg.setAttribute("role", "group");
    svg.setAttribute("aria-label", "Mapa de situación de " + yo + ": pulsa un país vecino para ir a su página");
    const fondo = document.createElementNS(SVG, "image");
    fondo.setAttribute("href", rutaSeguraMundo(img.getAttribute("src")));
    fondo.setAttribute("x", vista[0]);
    fondo.setAttribute("y", vista[1]);
    fondo.setAttribute("width", vista[2]);
    fondo.setAttribute("height", vista[3]);
    fondo.setAttribute("preserveAspectRatio", "none");
    svg.appendChild(fondo);
    const globo = document.createElement("div");
    globo.className = "lupa-mapa-globo";
    globo.setAttribute("aria-hidden", "true");
    globo.hidden = true;
    const lista = document.createElement("ul");
    lista.className = "lupa-mapa-lista";
    const enMapa = new Map();
    const banderaDe = (v) => {
        const ruta = rutaSeguraMundo(v && v.bandera);
        return ruta !== "#" && ruta.startsWith("/") ? ruta : "";
    };
    const colocarGlobo = (x, y) => {
        const caja = marco.getBoundingClientRect();
        const suyo = globo.getBoundingClientRect();
        let izquierda = x - caja.left + 16;
        let arriba = y - caja.top + 18;
        if (izquierda + suyo.width > caja.width - 6) {
            izquierda = Math.max(6, x - caja.left - suyo.width - 12);
        }
        if (arriba + suyo.height > caja.height - 6) {
            arriba = Math.max(6, y - caja.top - suyo.height - 12);
        }
        globo.style.left = Math.round(Math.max(6, Math.min(izquierda, caja.width - suyo.width - 6))) + "px";
        globo.style.top = Math.round(Math.max(6, arriba)) + "px";
    };
    const llenarGlobo = (v) => {
        globo.textContent = "";
        const bandera = banderaDe(v);
        if (bandera) {
            const img = document.createElement("img");
            img.className = "lupa-mapa-globo-bandera";
            img.src = rutaSeguraMundo(bandera);
            img.alt = "";
            img.width = 120;
            img.height = 80;
            globo.appendChild(img);
        }
        const n = document.createElement("strong");
        n.className = "lupa-mapa-globo-nombre";
        n.textContent = (v.titulo || "").toString();
        globo.appendChild(n);
        if ((v.que || "").toString().trim()) {
            const q = document.createElement("span");
            q.className = "lupa-mapa-globo-que";
            q.textContent = v.que.toString();
            globo.appendChild(q);
        }
        globo.hidden = false;
    };
    const resaltar = (url, si, evento) => {
        const forma = enMapa.get(url);
        if (forma) {
            forma.classList.toggle("es-resaltado", si);
        }
        const v = vecinos.find((x) => rutaSeguraMundo(x.url) === url);
        if (!si || !v) {
            globo.hidden = true;
            return;
        }
        llenarGlobo(v);
        if (evento && evento.clientX !== undefined && evento.type !== "focus") {
            colocarGlobo(evento.clientX, evento.clientY);
        } else if (forma) {
            const caja = forma.getBoundingClientRect();
            colocarGlobo(caja.left + caja.width / 2, caja.top + caja.height / 2);
        }
    };
    vecinos.forEach((v) => {
        const url = rutaSeguraMundo(v.url);
        const d = caminoMundo(v.formas);
        if (url === "#" || !d) {
            return;
        }
        const titulo = (v.titulo || "").toString();
        const enlace = document.createElementNS(SVG, "a");
        enlace.setAttribute("href", rutaSeguraMundo(url));
        enlace.setAttribute("class", "lupa-mapa-vecino");
        enlace.setAttribute("aria-label", titulo);
        const camino = document.createElementNS(SVG, "path");
        camino.setAttribute("d", d);
        camino.setAttribute("vector-effect", "non-scaling-stroke");
        enlace.appendChild(camino);
        enlace.setAttribute("tabindex", "-1");
        enlace.addEventListener("mouseenter", (e) => resaltar(url, true, e));
        enlace.addEventListener("mousemove", (e) => {
            if (!globo.hidden) {
                colocarGlobo(e.clientX, e.clientY);
            }
        });
        enlace.addEventListener("mouseleave", () => resaltar(url, false));
        svg.appendChild(enlace);
        enMapa.set(url, enlace);
        const li = document.createElement("li");
        const a = document.createElement("a");
        a.href = rutaSeguraMundo(url);
        const bandera = banderaDe(v);
        if (bandera) {
            const img = document.createElement("img");
            img.className = "lupa-mapa-lista-bandera";
            img.src = rutaSeguraMundo(bandera);
            img.alt = "";
            img.width = 30;
            img.height = 20;
            img.loading = "lazy";
            a.appendChild(img);
        }
        a.appendChild(document.createTextNode(titulo));
        ["mouseenter", "focus"].forEach((t) => a.addEventListener(t, () => resaltar(url, true)));
        ["mouseleave", "blur"].forEach((t) => a.addEventListener(t, () => resaltar(url, false)));
        li.appendChild(a);
        lista.appendChild(li);
    });
    const suyo = caminoMundo(datos.yo && datos.yo.formas);
    if (suyo) {
        const camino = document.createElementNS(SVG, "path");
        camino.setAttribute("d", suyo);
        camino.setAttribute("class", "lupa-mapa-yo");
        camino.setAttribute("vector-effect", "non-scaling-stroke");
        camino.setAttribute("aria-hidden", "true");
        svg.appendChild(camino);
    }
    marco.appendChild(svg);
    marco.appendChild(globo);
    const debajo = document.createElement("nav");
    debajo.className = "lupa-mapa-vecinos";
    debajo.setAttribute("aria-label", "Países que se ven en el mapa");
    const titulo = document.createElement("p");
    titulo.className = "lupa-mapa-titulo";
    titulo.textContent = "Pulsa un país en el mapa, o elige uno:";
    debajo.appendChild(titulo);
    debajo.appendChild(lista);
    window.lupa.abrir({
        ruta: img.currentSrc || img.getAttribute("src"),
        texto: (img.getAttribute("alt") || "").trim(),
        que: "",
        dibujo: marco,
        debajo,
        devolverA: boton,
    });
}
function abrirAmpliadaMundo(boton, img) {
    const figura = boton.closest("figure");
    const pie = figura && !boton.closest(".mundo-emblema")
        ? figura.querySelector("figcaption") : null;
    const nombre = (img.getAttribute("alt") || "").trim();
    window.lupa.abrir({
        ruta: img.currentSrc || img.getAttribute("src"),
        texto: pie ? pie.textContent.trim() : nombre,
        que: "",
        alt: nombre,
        devolverA: boton,
    });
}
async function pintarRegionesMundo() {
    const caja = document.querySelector("[data-mundo-regiones]");
    if (!caja) {
        return;
    }
    const fuente = (caja.getAttribute("data-mundo-regiones-datos") || "").trim();
    let partes = null;
    try {
        const respuesta = await window.pedirDatos(fuente);
        if (!respuesta.ok) {
            throw new Error("La respuesta no fue correcta");
        }
        partes = await respuesta.json();
    } catch (error) {
        return;
    }
    if (!Array.isArray(partes) || !partes.length) {
        return;
    }
    const lista = document.createElement("ul");
    lista.className = "mundo-partes";
    partes.forEach((parte) => {
        if (!parte || !(parte.nombre || "").toString().trim()) {
            return;
        }
        const item = document.createElement("li");
        item.className = "mundo-parte";
        item.appendChild(teselaDeRegionMundo(parte, "mundo-parte-enlace"));
        lista.appendChild(item);
    });
    caja.appendChild(lista);
    caja.setAttribute("data-mundo-cargado", "");
    caja.hidden = !!(window.buscador && window.buscador.texto);
}
function teselaDeRegionMundo(cosa, clase) {
    const nombre = (cosa.nombre || "").toString().trim();
    const enlace = document.createElement("a");
    enlace.className = clase;
    const url = (cosa.url || "").toString().trim();
    enlace.href = url ? rutaSeguraMundo(url) : "#" + idDeSubMundo(nombre);
    if (!url) {
        enlace.addEventListener("click", () => {
            if (decodeURIComponent(window.location.hash.slice(1)) === idDeSubMundo(nombre)) {
                abrirDesdeLaDireccionMundo();
            }
        });
    }
    const imagen = rutaSeguraMundo(cosa.imagen);
    if (imagen !== "#") {
        const img = document.createElement("img");
        img.className = clase + "-img";
        img.src = imagen;
        img.alt = "";
        img.width = 360;
        img.height = 240;
        img.setAttribute("loading", "lazy");
        img.setAttribute("decoding", "async");
        enlace.appendChild(img);
    }
    const texto = document.createElement("span");
    texto.className = clase + "-texto";
    const fuerte = document.createElement("strong");
    fuerte.className = clase + "-nombre";
    fuerte.textContent = nombre;
    texto.appendChild(fuerte);
    const n = Number(cosa.cuenta) || 0;
    if (n) {
        const cuenta = document.createElement("span");
        cuenta.className = clase + "-cuenta";
        cuenta.textContent = n === 1 ? "1 página" : n + " páginas";
        texto.appendChild(cuenta);
    }
    enlace.appendChild(texto);
    return enlace;
}
function prepararEmblemasMundo() {
    document.querySelectorAll("[data-mundo-emblemas]").forEach((caja) => {
        const cuales = [...caja.querySelectorAll("[data-mundo-emblema]")];
        if (cuales.length < 2) {
            return;
        }
        caja.setAttribute("role", "group");
        caja.setAttribute("aria-roledescription", "carrusel");
        caja.setAttribute("aria-label", "Bandera, blasón y mapa");
        const mandos = document.createElement("div");
        mandos.className = "mundo-carrusel";
        const flecha = (texto, nombre) => {
            const boton = document.createElement("button");
            boton.type = "button";
            boton.className = "mundo-carrusel-flecha";
            boton.setAttribute("aria-label", nombre);
            const dibujo = document.createElement("span");
            dibujo.setAttribute("aria-hidden", "true");
            dibujo.textContent = texto;
            boton.appendChild(dibujo);
            return boton;
        };
        const antes = flecha("‹", "Anterior");
        const despues = flecha("›", "Siguiente");
        const cual = document.createElement("p");
        cual.className = "mundo-carrusel-cual";
        cual.setAttribute("aria-live", "polite");
        let ahora = 0;
        const enseñar = (n) => {
            ahora = (n + cuales.length) % cuales.length;
            cuales.forEach((li, k) => {
                li.hidden = k !== ahora;
            });
            cual.textContent = (cuales[ahora].getAttribute("data-mundo-emblema") || "")
                + " · " + (ahora + 1) + " de " + cuales.length;
        };
        antes.addEventListener("click", () => enseñar(ahora - 1));
        despues.addEventListener("click", () => enseñar(ahora + 1));
        mandos.appendChild(antes);
        mandos.appendChild(cual);
        mandos.appendChild(despues);
        caja.appendChild(mandos);
        caja.classList.add("con-botones");
        enseñar(0);
    });
}
const MUNDO_SECCIONES = { porGrupo: null, botones: null };
function abrirSeccionMundo(grupo, fichas, boton, irA) {
    if (!window.ventanaModal) {
        return;
    }
    window.ventanaModal.abrir({
        titulo: grupo.toString().toLowerCase().replace(/\s+/g, "_") + ".lst",
        clase: "modal-mundo",
        devolverA: boton,
        llenar: (cuerpo) => {
            cuerpo.appendChild(contenidoDeSeccionMundo(grupo, fichas, irA));
            if (irA) {
                const destino = cuerpo.querySelector("#" + irA);
                if (destino) {
                    requestAnimationFrame(() => destino.scrollIntoView({ block: "start" }));
                    return destino;
                }
            }
            return null;
        },
    });
}
function contenidoDeSeccionMundo(grupo, fichas, irA) {
    const caja = document.createElement("div");
    caja.className = "mundo-seccion-contenido";
    if (!fichas.length) {
        const vacia = document.createElement("p");
        vacia.className = "mundo-seccion-vacia";
        vacia.textContent = "Todavía no hay ninguna página aquí. Sale en cuanto una "
            + "página lleve una de las etiquetas de «" + grupo + "».";
        caja.appendChild(vacia);
        return caja;
    }
    if ((grupo || "").toString().trim().toLowerCase() === "lugares") {
        caja.appendChild(lugaresPorCarpetasMundo(fichas));
        filtrosDeSeccionMundo(caja, fichas, grupo);
        return caja;
    }
    const sueltas = fichas.filter((f) => !etiquetasDeReparto(f).length);
    if (sueltas.length) {
        caja.appendChild(listaDeFichasMundo(sueltas));
    }
    const porEtiqueta = new Map();
    fichas.forEach((ficha) => {
        etiquetasDeReparto(ficha).forEach((e) => {
            if (!porEtiqueta.has(e)) {
                porEtiqueta.set(e, []);
            }
            porEtiqueta.get(e).push(ficha);
        });
    });
    const llano = (texto) => (texto || "").toString().trim().toLowerCase();
    [...porEtiqueta.keys()].forEach((nombre) => {
        const suyas = porEtiqueta.get(nombre);
        const conRegion = suyas.some((f) => llano(f.region));
        const regiones = new Set(suyas.map((f) => llano(f.region)).filter(Boolean));
        const conSubregiones = [...regiones].some((r) => r !== llano(nombre));
        const subrazas = suyas.filter((f) => llano(f.subraza_de));
        const lista = conRegion
            ? suyas.filter((f) => !regiones.has(llano(f.titulo)) && llano(f.titulo) !== llano(nombre))
                .sort((a, b) => a.titulo.localeCompare(b.titulo, "es"))
            : (subrazas.length
                ? suyas.slice().sort((a, b) => (llano(b.titulo) === llano(nombre)) - (llano(a.titulo) === llano(nombre))
                    || a.titulo.localeCompare(b.titulo, "es"))
                : suyas);
        const parte = document.createElement("details");
        parte.className = "mundo-seccion-parte";
        const id = "ventana-" + idDeSubMundo(nombre);
        parte.open = true;
        const cabecera = document.createElement("summary");
        cabecera.className = "mundo-seccion-parte-cabecera";
        cabecera.id = id;
        const flecha = document.createElement("span");
        flecha.className = "mundo-sub-flecha";
        flecha.setAttribute("aria-hidden", "true");
        flecha.textContent = "▾";
        cabecera.appendChild(flecha);
        const titulo = document.createElement("h3");
        titulo.className = "mundo-seccion-parte-titulo";
        titulo.textContent = nombre;
        cabecera.appendChild(titulo);
        const cuenta = document.createElement("span");
        cuenta.className = "mundo-grupo-cuenta";
        const n = new Set(lista.map((f) => f.url)).size;
        const nSub = new Set(subrazas.map((f) => f.url)).size;
        cuenta.textContent = conRegion
            ? (n === 1 ? "1 país" : n + " países")
            : (nSub ? (nSub === 1 ? "1 subraza" : nSub + " subrazas")
                : (n === 1 ? "1 página" : n + " páginas"));
        cabecera.appendChild(cuenta);
        parte.appendChild(cabecera);
        parte.appendChild(conSubregiones
            ? porRegionesMundo(nombre, suyas, true)
            : listaDeFichasMundo(lista, conRegion));
        caja.appendChild(parte);
    });
    filtrosDeSeccionMundo(caja, fichas, grupo);
    return caja;
}
function lugaresPorCarpetasMundo(fichas) {
    const raiz = { hijos: new Map(), fichas: [] };
    fichas.forEach((f) => {
        const partes = (f.carpeta || "").toString().split("/").filter(Boolean);
        if (partes.length && partes[0].toLowerCase() === "lugares") {
            partes.shift();
        }
        let nodo = raiz;
        partes.slice(0, 2).forEach((p) => {
            if (!nodo.hijos.has(p)) {
                nodo.hijos.set(p, { hijos: new Map(), fichas: [] });
            }
            nodo = nodo.hijos.get(p);
        });
        nodo.fichas.push(f);
    });
    const queEs = (f) => ((f.que || (Array.isArray(f.sub) && f.sub[0]) || "Otros") + "").trim() || "Otros";
    const porClase = (lista) => {
        const caja = document.createDocumentFragment();
        const clases = new Map();
        lista.forEach((f) => {
            const q = queEs(f);
            if (!clases.has(q)) {
                clases.set(q, []);
            }
            clases.get(q).push(f);
        });
        [...clases.keys()].sort((a, b) => a.localeCompare(b, "es")).forEach((q) => {
            const titulo = document.createElement("h5");
            titulo.className = "mundo-lugares-clase";
            titulo.textContent = q + " (" + clases.get(q).length + ")";
            caja.appendChild(titulo);
            caja.appendChild(listaDeFichasMundo(clases.get(q).sort((a, b) => a.titulo.localeCompare(b.titulo, "es")), true));
        });
        return caja;
    };
    const cuantas = (nodo) => nodo.fichas.length + [...nodo.hijos.values()].reduce((n, h) => n + cuantas(h), 0);
    const parte = (nombre, nodo, nivel) => {
        const det = document.createElement("details");
        det.className = "mundo-seccion-parte" + (nivel > 1 ? " es-pais" : "");
        det.open = nivel === 1;
        const cabecera = document.createElement("summary");
        cabecera.className = "mundo-seccion-parte-cabecera";
        cabecera.id = "ventana-" + idDeSubMundo(nombre);
        const flecha = document.createElement("span");
        flecha.className = "mundo-sub-flecha";
        flecha.setAttribute("aria-hidden", "true");
        flecha.textContent = "▾";
        cabecera.appendChild(flecha);
        const titulo = document.createElement(nivel === 1 ? "h3" : "h4");
        titulo.className = "mundo-seccion-parte-titulo";
        titulo.textContent = nombre;
        cabecera.appendChild(titulo);
        const cuenta = document.createElement("span");
        cuenta.className = "mundo-grupo-cuenta";
        const n = cuantas(nodo);
        cuenta.textContent = n === 1 ? "1 lugar" : n + " lugares";
        cabecera.appendChild(cuenta);
        det.appendChild(cabecera);
        if (nodo.fichas.length) {
            det.appendChild(porClase(nodo.fichas));
        }
        [...nodo.hijos.keys()].sort((a, b) => a.localeCompare(b, "es")).forEach((k) => det.appendChild(parte(k, nodo.hijos.get(k), nivel + 1)));
        return det;
    };
    const salida = document.createElement("div");
    salida.className = "mundo-lugares";
    if (raiz.fichas.length) {
        salida.appendChild(porClase(raiz.fichas));
    }
    [...raiz.hijos.keys()].sort((a, b) => a.localeCompare(b, "es")).forEach((k) => salida.appendChild(parte(k, raiz.hijos.get(k), 1)));
    return salida;
}
function filtrosDeSeccionMundo(caja, fichas, grupo) {
    if ((grupo || "").toString().toLowerCase() === "mapamundi") {
        return;
    }
    const porUrl = new Map();
    fichas.forEach((f) => porUrl.set((f.url || "").toString(), f.filtros || {}));
    const valores = new Map();
    porUrl.forEach((filtros) => {
        Object.entries(filtros).forEach(([campo, valor]) => {
            if (!valores.has(campo)) {
                valores.set(campo, new Set());
            }
            valores.get(campo).add(valor.toString());
        });
    });
    const campos = [...valores.keys()].filter((c) => valores.get(c).size >= 2);
    if (!campos.length) {
        return;
    }
    const barra = document.createElement("div");
    barra.className = "mundo-filtros";
    barra.setAttribute("role", "group");
    barra.setAttribute("aria-label", "Filtrar esta sección");
    const cuenta = document.createElement("p");
    cuenta.className = "mundo-filtros-cuenta";
    cuenta.setAttribute("aria-live", "polite");
    const selects = new Map();
    campos.forEach((campo) => {
        const opciones = [["", "todo"]].concat([...valores.get(campo)].sort((a, b) => a.localeCompare(b, "es"))
            .map((v) => [v, v]));
        const select = selectMundo(opciones, "");
        selects.set(campo, select);
        barra.appendChild(campoDeFormularioMundo(campo, select));
        select.addEventListener("change", aplicar);
    });
    barra.appendChild(cuenta);
    caja.insertBefore(barra, caja.firstChild);
    function aplicar() {
        const pedidos = [...selects].filter(([, s]) => s.value).map(([c, s]) => [c, s.value]);
        const vistas = new Set();
        caja.querySelectorAll(".mundo-ficha-item").forEach((item) => {
            const suyos = porUrl.get(item.getAttribute("data-mundo-url") || "") || {};
            const pasa = pedidos.every(([c, v]) => (suyos[c] || "") === v);
            item.hidden = !pasa;
            if (pasa) {
                vistas.add(item.getAttribute("data-mundo-url"));
            }
        });
        caja.querySelectorAll(".mundo-seccion-parte").forEach((parte) => {
            parte.hidden = !parte.querySelector(".mundo-ficha-item:not([hidden])");
        });
        cuenta.textContent = pedidos.length
            ? (vistas.size === 1 ? "1 página" : vistas.size + " páginas") + " con eso."
            : "";
    }
}
function abrirDesdeLaDireccionMundo() {
    const hash = decodeURIComponent((window.location.hash || "").slice(1));
    if (!MUNDO_SECCIONES.porGrupo) {
        return;
    }
    if (/^seccion-[a-z0-9-]+$/.test(hash)) {
        for (const [grupo, fichas] of MUNDO_SECCIONES.porGrupo) {
            if (idDeSubMundo(grupo) === "mundo-" + hash.slice("seccion-".length)) {
                const boton = [...MUNDO_SECCIONES.botones.querySelectorAll(".mundo-seccion")]
                    .find((b) => b.querySelector(".mundo-seccion-nombre").textContent === grupo);
                olvidarLaDireccionMundo();
                abrirSeccionMundo(grupo, fichas, boton || null);
                return;
            }
        }
        return;
    }
    if (!/^mundo-[a-z0-9-]+$/.test(hash)) {
        return;
    }
    for (const [grupo, fichas] of MUNDO_SECCIONES.porGrupo) {
        const tiene = fichas.some((f) => etiquetasDeReparto(f)
            .some((e) => idDeSubMundo(e) === hash));
        if (tiene) {
            const boton = [...MUNDO_SECCIONES.botones.querySelectorAll(".mundo-seccion")]
                .find((b) => b.querySelector(".mundo-seccion-nombre").textContent === grupo);
            olvidarLaDireccionMundo();
            abrirSeccionMundo(grupo, fichas, boton || null, "ventana-" + hash);
            return;
        }
    }
}
function olvidarLaDireccionMundo() {
    try {
        history.replaceState(null, "", window.location.pathname + window.location.search);
    } catch (error) {
    }
}
const CONTENIDO_GUARDADO = "richi-contenido-plegado";
prepararContenidoMundo();
prepararMigasFijasMundo();
function prepararMigasFijasMundo() {
    const migas = document.querySelector(".mundo-migas");
    const seccion = migas ? migas.closest("main > section") : null;
    if (!migas || !seccion) {
        return;
    }
    const hueco = document.createElement("div");
    hueco.className = "mundo-migas-hueco";
    hueco.hidden = true;
    hueco.setAttribute("aria-hidden", "true");
    migas.parentNode.insertBefore(hueco, migas);
    const soltar = () => {
        migas.classList.remove("es-fija");
        migas.style.top = migas.style.left = migas.style.width = migas.style.paddingLeft =
            migas.style.paddingRight = migas.style.backgroundColor = "";
        hueco.hidden = true;
    };
    const ajustar = () => {
        const caja = seccion.getBoundingClientRect();
        const estilo = getComputedStyle(seccion);
        const arriba = caja.top + (parseFloat(estilo.borderTopWidth) || 0);
        const fija = migas.classList.contains("es-fija");
        const donde = (fija ? hueco : migas).getBoundingClientRect();
        if (donde.top >= arriba) {
            if (fija) {
                soltar();
            }
            return;
        }
        if (!fija) {
            hueco.style.height = migas.offsetHeight + "px";
            hueco.hidden = false;
            migas.classList.add("es-fija");
        }
        migas.style.top = Math.round(arriba) + "px";
        migas.style.left = Math.round(caja.left + (parseFloat(estilo.borderLeftWidth) || 0)) + "px";
        migas.style.width = seccion.clientWidth + "px";
        migas.style.backgroundColor = estilo.backgroundColor && !/rgba\([^)]*,\s*0\)|transparent/.test(estilo.backgroundColor)
            ? estilo.backgroundColor : "";
        migas.style.paddingLeft = estilo.paddingLeft;
        migas.style.paddingRight = estilo.paddingRight;
    };
    seccion.addEventListener("scroll", ajustar, { passive: true });
    window.addEventListener("resize", () => {
        soltar();
        ajustar();
    });
    ajustar();
}
function prepararContenidoMundo() {
    const plegable = document.querySelector("[data-mundo-contenido]");
    if (!plegable) {
        return;
    }
    try {
        if (localStorage.getItem(CONTENIDO_GUARDADO) === "si") {
            plegable.open = false;
        }
    } catch (error) {
    }
    ajustarContenidoMundo(plegable);
    plegable.addEventListener("toggle", () => {
        if (plegable.dataset.automatico) {
            delete plegable.dataset.automatico;
            return;
        }
        plegable.dataset.tocado = "1";
        try {
            if (plegable.open) {
                localStorage.removeItem(CONTENIDO_GUARDADO);
            } else {
                localStorage.setItem(CONTENIDO_GUARDADO, "si");
            }
        } catch (error) {
        }
    });
}
function paginasConTextoMundo(fichas) {
    const deRelleno = /\b(está en|es una región)\b/i;
    return fichas.filter((f) => !f.relleno && f.grupo !== "mapas"
        && (f.resumen || "").toString().trim().length > 60
        && !deRelleno.test((f.resumen || "").toString())
        && !(Array.isArray(f.etiquetas) && f.etiquetas.some((e) => (e || "").toString().toLowerCase() === "ejemplo")));
}
async function pintarPortadaMundo(caja) {
    const fuente = (caja.getAttribute("data-mundo-portada") || "").trim();
    if (!fuente) {
        return;
    }
    let datos = null;
    try {
        const respuesta = await window.pedirDatos(fuente);
        if (!respuesta.ok) {
            return;
        }
        datos = await respuesta.json();
    } catch (error) {
        return;
    }
    const hoy = document.querySelector("[data-mundo-hoy]");
    if (hoy && datos && datos.hoy && datos.hoy.anyo) {
        hoy.textContent = "";
        hoy.appendChild(document.createTextNode("Hoy en Cralëa: año " + datos.hoy.anyo));
        if (datos.hoy.era) {
            hoy.appendChild(document.createTextNode(", en la "));
            const era = document.createElement("a");
            era.href = rutaSeguraMundo(datos.hoy.url);
            era.textContent = datos.hoy.era;
            hoy.appendChild(era);
        }
        hoy.appendChild(document.createTextNode("."));
        hoy.hidden = false;
    }
    pintarProgresoMundo(datos && datos.progreso);
    const cambios = document.querySelector("[data-mundo-cambios]");
    const lista = datos && Array.isArray(datos.cambios) ? datos.cambios : [];
    if (cambios && lista.length) {
        const ul = document.createElement("ul");
        ul.className = "mundo-cambios-lista";
        lista.forEach((cambio) => {
            const li = document.createElement("li");
            const enlace = document.createElement("a");
            enlace.href = rutaSeguraMundo(cambio.url);
            enlace.textContent = (cambio.titulo || "").toString();
            li.appendChild(enlace);
            const fecha = (cambio.fecha || "").toString();
            if (/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
                const cuando = document.createElement("time");
                cuando.className = "mundo-cambios-fecha";
                cuando.dateTime = fecha;
                cuando.textContent = new Date(fecha + "T12:00:00").toLocaleDateString("es-ES",
                    { day: "numeric", month: "short", year: "numeric" });
                li.appendChild(cuando);
            }
            ul.appendChild(li);
        });
        cambios.appendChild(ul);
        cambios.setAttribute("data-mundo-cargado", "");
        cambios.hidden = !!(window.buscador && window.buscador.texto);
    }
}
function pintarDestacadoMundo(fichas) {
    const caja = document.querySelector("[data-mundo-destacado]");
    const buenas = paginasConTextoMundo(fichas);
    if (!caja || !buenas.length) {
        return;
    }
    caja.textContent = "";
    const dia = Math.floor(Date.now() / 86400000);
    const destacada = buenas[dia % buenas.length];
    const tarjeta = document.createElement("div");
    tarjeta.className = "mundo-destacada";
    const titulo = document.createElement("h2");
    titulo.className = "mundo-regiones-titulo";
    titulo.textContent = "página destacada";
    tarjeta.appendChild(titulo);
    const nombre = document.createElement("a");
    nombre.className = "mundo-destacada-nombre";
    nombre.href = rutaSeguraMundo(destacada.url);
    nombre.textContent = destacada.titulo;
    tarjeta.appendChild(nombre);
    if ((destacada.que || "").toString().trim()) {
        const que = document.createElement("p");
        que.className = "mundo-destacada-que";
        que.textContent = destacada.que;
        tarjeta.appendChild(que);
    }
    const resumen = document.createElement("p");
    resumen.className = "mundo-destacada-resumen";
    resumen.textContent = destacada.resumen;
    tarjeta.appendChild(resumen);
    caja.appendChild(tarjeta);
    const otras = buenas.filter((f) => f !== destacada);
    if (otras.length) {
        const sabias = document.createElement("div");
        sabias.className = "mundo-sabias";
        const suyo = document.createElement("h2");
        suyo.className = "mundo-regiones-titulo";
        suyo.textContent = "¿sabías que…?";
        sabias.appendChild(suyo);
        const ul = document.createElement("ul");
        ul.className = "mundo-sabias-lista";
        const mezcla = otras.slice();
        for (let i = mezcla.length - 1; i > 0; i -= 1) {
            const j = Math.floor(Math.random() * (i + 1));
            [mezcla[i], mezcla[j]] = [mezcla[j], mezcla[i]];
        }
        mezcla.slice(0, 3).forEach((f) => {
            const li = document.createElement("li");
            const frase = (f.resumen || "").toString().split(/(?<=[.!?])\s/)[0];
            li.appendChild(document.createTextNode(frase + " "));
            const enlace = document.createElement("a");
            enlace.href = rutaSeguraMundo(f.url);
            enlace.textContent = "(" + f.titulo + ")";
            li.appendChild(enlace);
            ul.appendChild(li);
        });
        sabias.appendChild(ul);
        caja.appendChild(sabias);
    }
    caja.setAttribute("data-mundo-cargado", "");
    caja.hidden = !!(window.buscador && window.buscador.texto);
}
function prepararAzarMundo(fichas) {
    const boton = document.querySelector("[data-mundo-azar]");
    const todas = fichas.filter((f) => f.grupo !== "mapas" && rutaSeguraMundo(f.url) !== "#");
    if (!boton) {
        return;
    }
    boton.removeAttribute("data-por-ver");
    if (!todas.length) {
        boton.hidden = true;
        return;
    }
    boton.hidden = false;
    boton.addEventListener("click", () => {
        const una = todas[Math.floor(Math.random() * todas.length)];
        window.location.href = rutaSeguraMundo(una.url);
    });
}
function ajustarContenidoMundo(plegable) {
    const caja = plegable.closest(".mundo-contenido");
    const ficha = document.querySelector(".mundo-ficha");
    if (!caja) {
        return;
    }
    const ajustar = () => {
        if (getComputedStyle(caja).position !== "fixed") {
            caja.style.maxHeight = "";
            return;
        }
        const abajo = parseFloat(getComputedStyle(caja).bottom) || 0;
        let tope = 16;
        if (ficha) {
            const suya = ficha.getBoundingClientRect();
            if (suya.bottom > 0) {
                tope = Math.max(tope, suya.bottom + 16);
            }
        }
        const libre = window.innerHeight - abajo - tope;
        caja.style.maxHeight = Math.round(Math.min(Math.max(libre, 150), window.innerHeight * 0.6)) + "px";
        const apretado = libre < 150;
        if (apretado && plegable.open && !plegable.dataset.tocado && !plegable.dataset.plegadoSolo) {
            plegable.dataset.plegadoSolo = "1";
            plegable.dataset.automatico = "1";
            plegable.open = false;
        } else if (!apretado) {
            if (plegable.dataset.plegadoSolo && !plegable.open && !plegable.dataset.tocado) {
                plegable.dataset.automatico = "1";
                plegable.open = true;
            }
            delete plegable.dataset.plegadoSolo;
            delete plegable.dataset.tocado;
        }
    };
    ajustar();
    document.addEventListener("scroll", ajustar, { capture: true, passive: true });
    window.addEventListener("resize", ajustar);
}
const MUNDO_CALENDARIO = { datos: null, tarjeta: null, globo: null, mes: 1 };
const CALENDARIO_DIAS_MES = 28;
pintarCalendarioMundo();
async function pintarCalendarioMundo() {
    const caja = document.querySelector("[data-mundo-indice]");
    const fuente = caja ? (caja.getAttribute("data-mundo-calendario") || "").trim() : "";
    if (!fuente || !document.querySelector("[data-mundo-vistas]") ||
        typeof window.pedirDatos !== "function") {
        return;
    }
    let datos = null;
    try {
        const respuesta = await window.pedirDatos(fuente);
        if (!respuesta.ok) {
            return;
        }
        datos = await respuesta.json();
    } catch (error) {
        return;
    }
    const limpios = limpiarCalendarioMundo(datos);
    if (!limpios) {
        return;
    }
    MUNDO_CALENDARIO.datos = limpios;
    MUNDO_CALENDARIO.mes = limpios.hoy ? limpios.hoy.mes : 1;
    MUNDO_CALENDARIO.tarjeta = tarjetaDeCalendarioMundo(limpios);
    pintarMesDelCalendarioMundo();
    colocarCalendarioMundo();
}
function limpiarCalendarioMundo(datos) {
    if (!datos || !Array.isArray(datos.meses) || !datos.meses.length) {
        return null;
    }
    const texto = (v) => (v === null || v === undefined ? "" : v.toString().trim());
    const meses = datos.meses.map((m) => ({
        nombre: texto(m && m.nombre), icono: texto(m && m.icono), heraldo: texto(m && m.heraldo),
        estacion: texto(m && m.estacion), momento: texto(m && m.momento), ancla: texto(m && m.ancla),
    })).filter((m) => m.nombre);
    const fin = datos.fin && Array.isArray(datos.fin.dias) && datos.fin.dias.length ? {
        nombre: texto(datos.fin.nombre) || "Fin del Ciclo", icono: texto(datos.fin.icono),
        heraldo: texto(datos.fin.heraldo), ancla: texto(datos.fin.ancla),
        dias: datos.fin.dias.map((d) => ({ nombre: texto(d && d.nombre), icono: texto(d && d.icono),
            heraldo: texto(d && d.heraldo), ancla: texto(d && d.ancla) })).filter((d) => d.nombre),
    } : null;
    const total = meses.length + (fin ? 1 : 0);
    const diasDe = (mes) => (mes <= meses.length ? CALENDARIO_DIAS_MES : (fin ? fin.dias.length : 0));
    const eventos = (Array.isArray(datos.eventos) ? datos.eventos : []).map((e) => ({
        nombre: texto(e && e.nombre), mes: Number(e && e.mes), dia: Number(e && e.dia),
        tipo: texto(e && e.tipo) === "evento" ? "evento" : "festividad",
        anyo: texto(e && e.anyo), resumen: texto(e && e.resumen), enlace: texto(e && e.enlace),
    })).filter((e) => e.nombre && Number.isInteger(e.mes) && e.mes >= 1 && e.mes <= total &&
        Number.isInteger(e.dia) && e.dia >= 1 && e.dia <= diasDe(e.mes));
    let hoy = null;
    if (datos.hoy && Number.isInteger(Number(datos.hoy.mes)) && Number.isInteger(Number(datos.hoy.dia))) {
        const mes = Number(datos.hoy.mes);
        const dia = Number(datos.hoy.dia);
        if (mes >= 1 && mes <= total && dia >= 1 && dia <= diasDe(mes)) {
            hoy = { mes, dia };
        }
    }
    const semana = (Array.isArray(datos.semana) ? datos.semana : [])
        .map((d) => ({ nombre: texto(d && d.nombre), icono: texto(d && d.icono),
            titulo: texto(d && d.titulo), representa: texto(d && d.representa) }))
        .filter((d) => d.nombre);
    const estaciones = datos.estaciones && typeof datos.estaciones === "object" ? datos.estaciones : {};
    const luna = datos.luna && typeof datos.luna === "object" ? datos.luna : {};
    const fases = (Array.isArray(luna.fases) ? luna.fases : []).map((f) => ({
        dia: Number(f && f.dia), nombre: texto(f && f.nombre), icono: texto(f && f.icono),
        efecto: texto(f && f.efecto),
    })).filter((f) => f.nombre && Number.isInteger(f.dia) && f.dia >= 1 && f.dia <= CALENDARIO_DIAS_MES);
    (Array.isArray(luna.eclipses) ? luna.eclipses : []).forEach((e) => {
        const mes = Number(e && e.mes);
        const dia = Number(e && e.dia);
        if (Number.isInteger(mes) && mes >= 1 && mes <= meses.length &&
            Number.isInteger(dia) && dia >= 1 && dia <= CALENDARIO_DIAS_MES && !texto(e && e.anyo)) {
            eventos.push({ nombre: texto(e && e.nombre) || "Eclipse", mes, dia, tipo: "eclipse",
                anyo: "", resumen: texto(e && e.efecto) || texto(luna.efecto_eclipse),
                enlace: texto(luna.enlace) });
        }
    });
    const ciclo = luna.ciclo_de_eclipses && typeof luna.ciclo_de_eclipses === "object" ? luna.ciclo_de_eclipses : null;
    const tiposEclipse = ciclo && Array.isArray(ciclo.tipos) ? ciclo.tipos.filter((t) => t && texto(t.nombre)) : [];
    const diasAnyo = meses.length * CALENDARIO_DIAS_MES + (fin ? fin.dias.length : 0);
    const cada = ciclo ? Number(ciclo.cada) : 0;
    if (tiposEclipse.length && Number.isInteger(cada) && cada > 0) {
        let n = 0;
        for (let d = Number(ciclo.primero) || cada; d <= diasAnyo; d += cada, n++) {
            const mes = d <= meses.length * CALENDARIO_DIAS_MES ? Math.floor((d - 1) / CALENDARIO_DIAS_MES) + 1 : total;
            const dia = mes <= meses.length ? ((d - 1) % CALENDARIO_DIAS_MES) + 1 : d - meses.length * CALENDARIO_DIAS_MES;
            const tipo = tiposEclipse[n % tiposEclipse.length];
            eventos.push({ nombre: texto(tipo.nombre), mes, dia, tipo: "eclipse", anyo: "",
                resumen: texto(tipo.efecto) || texto(luna.efecto_eclipse), enlace: texto(luna.enlace) });
        }
    }
    return { nombre: texto(datos.nombre) || "El calendario", url: texto(datos.url),
        meses, fin, total, semana: semana.length === 7 ? semana : null, estaciones, eventos, hoy,
        fases, nombreLuna: texto(luna.nombre) || "la Luna" };
}
function faseDeLunaMundo(mes, dia) {
    const datos = MUNDO_CALENDARIO.datos;
    if (!datos || mes > datos.meses.length) {
        return null;
    }
    return datos.fases.find((f) => f.dia === dia) || null;
}
function colocarCalendarioMundo() {
    const columna = document.querySelector("[data-mundo-vistas]");
    const tarjeta = MUNDO_CALENDARIO.tarjeta;
    if (!columna || !tarjeta) {
        return;
    }
    let bloque = tarjeta.parentElement;
    if (!bloque || !bloque.matches("[data-vistas-bloque='calendario']")) {
        bloque = bloqueDeVistasMundo("calendario", "calendario");
        bloque.appendChild(tarjeta);
    }
    const linea = columna.querySelector("[data-vistas-bloque='linea']");
    if (linea) {
        columna.insertBefore(bloque, linea);
    } else {
        columna.appendChild(bloque);
    }
    columna.hidden = false;
}
function tarjetaDeCalendarioMundo(datos) {
    const caja = document.createElement("div");
    caja.className = "mundo-vista mundo-vista-calendario";
    caja.setAttribute("role", "group");
    caja.setAttribute("aria-label", "Calendario: " + datos.nombre);
    const cabeza = document.createElement("div");
    cabeza.className = "mundo-cal-cabeza";
    const flecha = (texto, paso, simbolo) => {
        const boton = document.createElement("button");
        boton.type = "button";
        boton.className = "mundo-cal-flecha";
        boton.setAttribute("aria-label", texto);
        boton.title = texto;
        boton.textContent = simbolo;
        boton.addEventListener("click", () => moverCalendarioMundo(paso));
        return boton;
    };
    cabeza.appendChild(flecha("Mes anterior", -1, "‹"));
    const mes = document.createElement("div");
    mes.className = "mundo-cal-mes";
    mes.setAttribute("aria-live", "polite");
    mes.setAttribute("data-cal-mes", "");
    cabeza.appendChild(mes);
    cabeza.appendChild(flecha("Mes siguiente", 1, "›"));
    caja.appendChild(cabeza);
    cabeza.addEventListener("keydown", (evento) => {
        if (evento.key === "ArrowLeft" || evento.key === "ArrowRight") {
            evento.preventDefault();
            moverCalendarioMundo(evento.key === "ArrowLeft" ? -1 : 1);
        }
    });
    const rejilla = document.createElement("div");
    rejilla.className = "mundo-cal-rejilla";
    rejilla.setAttribute("data-cal-rejilla", "");
    caja.appendChild(rejilla);
    const pie = document.createElement("p");
    pie.className = "mundo-cal-pie";
    pie.setAttribute("data-cal-pie", "");
    caja.appendChild(pie);
    const enlace = document.createElement("a");
    enlace.className = "mundo-vista-titulo mundo-cal-titulo";
    enlace.href = rutaSeguraMundo(datos.url);
    enlace.textContent = datos.nombre;
    caja.appendChild(enlace);
    const que = document.createElement("span");
    que.className = "mundo-vista-que";
    que.textContent = "calendario · " + datos.meses.length + " meses de " + CALENDARIO_DIAS_MES +
        " días" + (datos.fin ? " y " + datos.fin.dias.length + " del " + datos.fin.nombre : "");
    caja.appendChild(que);
    const globo = document.createElement("div");
    globo.className = "mundo-cal-globo";
    globo.setAttribute("aria-hidden", "true");
    globo.hidden = true;
    caja.appendChild(globo);
    MUNDO_CALENDARIO.globo = globo;
    caja.addEventListener("keydown", (evento) => {
        if (evento.key === "Escape" && !globo.hidden) {
            soltarGloboDelCalendarioMundo();
        }
    });
    return caja;
}
function moverCalendarioMundo(paso) {
    const datos = MUNDO_CALENDARIO.datos;
    if (!datos) {
        return;
    }
    soltarGloboDelCalendarioMundo();
    MUNDO_CALENDARIO.mes = ((MUNDO_CALENDARIO.mes - 1 + paso + datos.total) % datos.total) + 1;
    pintarMesDelCalendarioMundo();
}
function eventosDelCalendarioMundo(mes, dia) {
    return MUNDO_CALENDARIO.datos.eventos.filter((e) => e.mes === mes &&
        (dia === undefined || e.dia === dia));
}
function estacionDelMesMundo(mes) {
    if (!mes.estacion) {
        return "";
    }
    const de = mes.estacion === "primavera" ? "de la " : "del ";
    const icono = (MUNDO_CALENDARIO.datos.estaciones[mes.estacion] || "").toString();
    const texto = mes.momento === "principio" ? "principio " + de + mes.estacion
        : (mes.momento === "fin" ? "fin " + de + mes.estacion : mes.estacion);
    return (icono ? icono + " " : "") + texto;
}
function pintarMesDelCalendarioMundo() {
    const datos = MUNDO_CALENDARIO.datos;
    const tarjeta = MUNDO_CALENDARIO.tarjeta;
    if (!datos || !tarjeta) {
        return;
    }
    const numero = MUNDO_CALENDARIO.mes;
    const esFin = numero > datos.meses.length;
    const mes = esFin ? datos.fin : datos.meses[numero - 1];
    const cabeza = tarjeta.querySelector("[data-cal-mes]");
    cabeza.textContent = "";
    const nombre = document.createElement("p");
    nombre.className = "mundo-cal-nombre";
    if (mes.icono) {
        const icono = document.createElement("span");
        icono.setAttribute("aria-hidden", "true");
        icono.textContent = mes.icono + " ";
        nombre.appendChild(icono);
    }
    nombre.appendChild(document.createTextNode(mes.nombre));
    cabeza.appendChild(nombre);
    const quien = document.createElement("p");
    quien.className = "mundo-cal-heraldo";
    quien.textContent = esFin ? datos.fin.dias.length + " días sagrados" : estacionDelMesMundo(mes);
    cabeza.appendChild(quien);
    const cuenta = eventosDelCalendarioMundo(numero).length;
    const oculto = document.createElement("span");
    oculto.className = "visually-hidden";
    oculto.textContent = (esFin ? "" : "Mes " + numero + " de " + datos.meses.length + ". ") +
        (cuenta === 0 ? "Nada marcado." : (cuenta === 1 ? "Una cosa marcada." : cuenta + " cosas marcadas."));
    cabeza.appendChild(oculto);
    const rejilla = tarjeta.querySelector("[data-cal-rejilla]");
    rejilla.textContent = "";
    rejilla.appendChild(esFin ? listaDelFinMundo(datos) : tablaDelMesMundo(datos, numero, mes));
    if (!esFin && datos.hoy && datos.hoy.mes === numero) {
        const leyenda = document.createElement("p");
        leyenda.className = "mundo-cal-leyenda";
        leyenda.setAttribute("aria-hidden", "true");
        const marca = document.createElement("span");
        marca.className = "mundo-cal-leyenda-hoy";
        leyenda.appendChild(marca);
        leyenda.appendChild(document.createTextNode("hoy"));
        rejilla.appendChild(leyenda);
    }
    const pie = tarjeta.querySelector("[data-cal-pie]");
    pie.textContent = "";
    if (datos.url && mes.ancla && /^[a-z0-9_-]+$/i.test(mes.ancla)) {
        const mas = document.createElement("a");
        mas.className = "mundo-cal-mas";
        mas.href = rutaSeguraMundo(datos.url + "#" + mes.ancla);
        mas.textContent = esFin ? "leer sobre el Fin del Ciclo" : "leer sobre este mes";
        pie.appendChild(mas);
    }
}
function tablaDelMesMundo(datos, numero, mes) {
    const tabla = document.createElement("table");
    tabla.className = "mundo-cal-tabla";
    const titulo = document.createElement("caption");
    titulo.className = "visually-hidden";
    titulo.textContent = mes.nombre;
    tabla.appendChild(titulo);
    if (datos.semana) {
        const cabeza = document.createElement("thead");
        const fila = document.createElement("tr");
        datos.semana.forEach((dia) => {
            const celda = document.createElement("th");
            celda.scope = "col";
            celda.title = (dia.titulo || dia.nombre) + (dia.representa ? ": " + dia.representa : "");
            const icono = document.createElement("span");
            icono.setAttribute("aria-hidden", "true");
            icono.textContent = dia.icono || dia.nombre.charAt(0);
            celda.appendChild(icono);
            const nombre = document.createElement("span");
            nombre.className = "visually-hidden";
            nombre.textContent = dia.titulo || dia.nombre;
            celda.appendChild(nombre);
            fila.appendChild(celda);
        });
        cabeza.appendChild(fila);
        tabla.appendChild(cabeza);
    }
    const cuerpo = document.createElement("tbody");
    for (let semana = 0; semana < CALENDARIO_DIAS_MES / 7; semana++) {
        const fila = document.createElement("tr");
        for (let d = 1; d <= 7; d++) {
            const dia = semana * 7 + d;
            const celda = document.createElement("td");
            celda.appendChild(diaDelCalendarioMundo(numero, dia, String(dia), null));
            fila.appendChild(celda);
        }
        cuerpo.appendChild(fila);
    }
    tabla.appendChild(cuerpo);
    return tabla;
}
function listaDelFinMundo(datos) {
    const lista = document.createElement("ol");
    lista.className = "mundo-cal-fin";
    datos.fin.dias.forEach((dia, i) => {
        const item = document.createElement("li");
        item.appendChild(diaDelCalendarioMundo(datos.total, i + 1,
            (dia.icono ? dia.icono + " " : "") + dia.nombre, dia));
        lista.appendChild(item);
    });
    return lista;
}
function diaDelCalendarioMundo(mes, dia, rotulo, delFin) {
    const datos = MUNDO_CALENDARIO.datos;
    const suyos = eventosDelCalendarioMundo(mes, dia);
    const esHoy = Boolean(datos.hoy && datos.hoy.mes === mes && datos.hoy.dia === dia);
    const fase = faseDeLunaMundo(mes, dia);
    const conLuna = (caja) => {
        if (fase && fase.icono) {
            const icono = document.createElement("span");
            icono.className = "mundo-cal-luna";
            icono.setAttribute("aria-hidden", "true");
            icono.textContent = fase.icono;
            caja.appendChild(icono);
        }
    };
    if (!suyos.length && !delFin) {
        const numero = document.createElement("span");
        numero.className = "mundo-cal-dia" + (esHoy ? " es-hoy" : "") + (fase ? " es-luna" : "");
        numero.textContent = rotulo;
        conLuna(numero);
        if (fase) {
            numero.title = fase.nombre + (fase.efecto ? ": " + fase.efecto : "");
        }
        if (esHoy || fase) {
            const oculto = document.createElement("span");
            oculto.className = "visually-hidden";
            oculto.textContent = (esHoy ? ", hoy" : "") + (fase ? ", " + fase.nombre.toLowerCase() : "");
            numero.appendChild(oculto);
        }
        return numero;
    }
    const enlace = document.createElement("a");
    enlace.className = "mundo-cal-dia es-pulsable" + (suyos.length ? " es-marcado" : "") +
        (esHoy ? " es-hoy" : "");
    const conPagina = suyos.find((e) => e.enlace);
    const ancla = (delFin && delFin.ancla) || (datos.meses[mes - 1] || datos.fin || {}).ancla || "";
    enlace.href = conPagina ? rutaSeguraMundo(conPagina.enlace)
        : rutaSeguraMundo(datos.url + (/^[a-z0-9_-]+$/i.test(ancla) ? "#" + ancla : ""));
    const numero = document.createElement("span");
    numero.className = "mundo-cal-numero";
    numero.textContent = rotulo;
    enlace.appendChild(numero);
    conLuna(enlace);
    if (suyos.length) {
        const marca = document.createElement("span");
        marca.className = "mundo-cal-marca";
        marca.setAttribute("aria-hidden", "true");
        enlace.appendChild(marca);
    }
    const oculto = document.createElement("span");
    oculto.className = "visually-hidden";
    oculto.textContent = (esHoy ? ", hoy" : "") + (fase ? ", " + fase.nombre.toLowerCase() : "") +
        (suyos.length ? ": " + suyos.map((e) => e.nombre).join(", ") : "");
    enlace.appendChild(oculto);
    const ensenar = () => abrirGloboDelCalendarioMundo(enlace, mes, dia, delFin, esHoy);
    enlace.addEventListener("mouseenter", ensenar);
    enlace.addEventListener("focus", ensenar);
    enlace.addEventListener("mouseleave", soltarGloboDelCalendarioMundo);
    enlace.addEventListener("blur", soltarGloboDelCalendarioMundo);
    return enlace;
}
function abrirGloboDelCalendarioMundo(boton, mes, dia, delFin, esHoy) {
    const datos = MUNDO_CALENDARIO.datos;
    const globo = MUNDO_CALENDARIO.globo;
    globo.textContent = "";
    const cuando = document.createElement("p");
    cuando.className = "mundo-cal-globo-cuando";
    cuando.textContent = (delFin ? delFin.nombre : "Día " + dia + " · " + datos.meses[mes - 1].nombre) +
        (esHoy ? " · hoy" : "");
    globo.appendChild(cuando);
    const fase = faseDeLunaMundo(mes, dia);
    if (fase) {
        const luna = document.createElement("p");
        luna.className = "mundo-cal-globo-tipo";
        luna.textContent = (fase.icono ? fase.icono + " " : "") + fase.nombre +
            (fase.efecto ? ": " + fase.efecto : "");
        globo.appendChild(luna);
    }
    eventosDelCalendarioMundo(mes, dia).forEach((evento) => {
        const bloque = document.createElement("div");
        bloque.className = "mundo-cal-globo-evento";
        const nombre = document.createElement("p");
        nombre.className = "mundo-cal-globo-nombre";
        const icono = document.createElement("span");
        icono.setAttribute("aria-hidden", "true");
        icono.textContent = (evento.tipo === "evento" ? "📌" : (evento.tipo === "eclipse" ? "🌘" : "🎉")) + " ";
        nombre.appendChild(icono);
        nombre.appendChild(document.createTextNode(evento.nombre));
        bloque.appendChild(nombre);
        const tipo = document.createElement("p");
        tipo.className = "mundo-cal-globo-tipo";
        tipo.textContent = evento.tipo + (evento.anyo ? " · año " + evento.anyo : "");
        bloque.appendChild(tipo);
        if (evento.resumen) {
            const resumen = document.createElement("p");
            resumen.className = "mundo-cal-globo-texto";
            resumen.textContent = evento.resumen;
            bloque.appendChild(resumen);
        }
        globo.appendChild(bloque);
    });
    globo.hidden = false;
    colocarGloboDelCalendarioMundo(boton);
}
function colocarGloboDelCalendarioMundo(boton) {
    const globo = MUNDO_CALENDARIO.globo;
    const tarjeta = MUNDO_CALENDARIO.tarjeta.getBoundingClientRect();
    const dia = boton.getBoundingClientRect();
    const suyo = globo.getBoundingClientRect();
    let izquierda = dia.left - tarjeta.left + dia.width / 2 - suyo.width / 2;
    izquierda = Math.max(6, Math.min(izquierda, tarjeta.width - suyo.width - 6));
    let arriba = dia.bottom - tarjeta.top + 6;
    if (dia.bottom + 6 + suyo.height > window.innerHeight && dia.top - suyo.height - 6 > 0) {
        arriba = dia.top - tarjeta.top - suyo.height - 6;
    }
    globo.style.left = Math.round(izquierda) + "px";
    globo.style.top = Math.round(arriba) + "px";
}
function soltarGloboDelCalendarioMundo() {
    if (MUNDO_CALENDARIO.globo) {
        MUNDO_CALENDARIO.globo.hidden = true;
    }
}
prepararConversorMundo();
prepararNombresMundo();
prepararDiccionarioMundo();
async function pedirJsonMundo(ruta) {
    const limpia = rutaSeguraMundo(ruta);
    if (limpia === "#" || typeof window.pedirDatos !== "function") {
        return null;
    }
    try {
        const respuesta = await window.pedirDatos(limpia);
        return respuesta.ok ? await respuesta.json() : null;
    } catch (error) {
        return null;
    }
}
function campoDeFormularioMundo(texto, control) {
    const caja = document.createElement("label");
    caja.className = "mundo-pieza-campo";
    const nombre = document.createElement("span");
    nombre.className = "mundo-pieza-etiqueta";
    nombre.textContent = texto;
    caja.appendChild(nombre);
    caja.appendChild(control);
    return caja;
}
function selectMundo(opciones, elegida) {
    const select = document.createElement("select");
    select.className = "mundo-pieza-control";
    opciones.forEach(([valor, texto]) => {
        const opcion = document.createElement("option");
        opcion.value = String(valor);
        opcion.textContent = texto;
        if (String(valor) === String(elegida)) {
            opcion.selected = true;
        }
        select.appendChild(opcion);
    });
    return select;
}
function milesMundo(n) {
    return Math.round(n).toLocaleString("es-ES");
}
async function prepararConversorMundo() {
    const caja = document.querySelector("[data-mundo-conversor]");
    if (!caja) {
        return;
    }
    const [conversor, calendarioCrudo] = await Promise.all([
        pedirJsonMundo(caja.getAttribute("data-conversor-datos")),
        pedirJsonMundo(caja.getAttribute("data-calendario-datos")),
    ]);
    const calendario = limpiarCalendarioMundo(calendarioCrudo);
    if (!conversor || !calendario) {
        return;
    }
    MUNDO_CALENDARIO.datos = MUNDO_CALENDARIO.datos || calendario;
    const antes = (conversor.antes || "").toString();
    const despues = (conversor.despues || "").toString();
    const base = Number(conversor.base_antes) || -1e10;
    const hoyAnyo = Number.isFinite(Number(conversor.hoy)) ? Number(conversor.hoy) : null;
    const diasAnyo = calendario.meses.length * CALENDARIO_DIAS_MES + (calendario.fin ? calendario.fin.dias.length : 0);
    caja.textContent = "";
    const form = document.createElement("form");
    form.className = "mundo-pieza-form";
    form.addEventListener("submit", (evento) => evento.preventDefault());
    const anyo = document.createElement("input");
    anyo.type = "number";
    anyo.min = "0";
    anyo.step = "1";
    anyo.inputMode = "numeric";
    anyo.className = "mundo-pieza-control";
    anyo.value = hoyAnyo !== null && hoyAnyo >= 0 ? String(hoyAnyo) : "1";
    const era = selectMundo([[despues, despues || "después"], [antes, antes || "antes"]], despues);
    const meses = calendario.meses.map((m, i) => [i + 1, m.nombre]);
    if (calendario.fin) {
        meses.push([calendario.total, calendario.fin.nombre]);
    }
    const mesInicial = calendario.hoy ? calendario.hoy.mes : 1;
    const mes = selectMundo(meses, mesInicial);
    const dia = selectMundo([], 1);
    const llenarDias = (elegido) => {
        const n = Number(mes.value);
        const opciones = n > calendario.meses.length
            ? calendario.fin.dias.map((d, i) => [i + 1, d.nombre])
            : Array.from({ length: CALENDARIO_DIAS_MES }, (_, i) => [i + 1, String(i + 1)]);
        dia.textContent = "";
        opciones.forEach(([v, t]) => {
            const o = document.createElement("option");
            o.value = String(v);
            o.textContent = t;
            dia.appendChild(o);
        });
        dia.value = String(Math.min(Number(elegido) || 1, opciones.length));
    };
    llenarDias(calendario.hoy ? calendario.hoy.dia : 1);
    form.appendChild(campoDeFormularioMundo("Año", anyo));
    form.appendChild(campoDeFormularioMundo("Antes o después", era));
    form.appendChild(campoDeFormularioMundo("Mes", mes));
    form.appendChild(campoDeFormularioMundo("Día", dia));
    caja.appendChild(form);
    const salida = document.createElement("div");
    salida.className = "mundo-pieza-salida";
    salida.setAttribute("aria-live", "polite");
    caja.appendChild(salida);
    const linea = (texto, clase) => {
        const p = document.createElement("p");
        p.className = clase || "mundo-pieza-linea";
        p.textContent = texto;
        salida.appendChild(p);
        return p;
    };
    const calcular = () => {
        salida.textContent = "";
        const y = Math.max(0, Math.floor(Number(anyo.value) || 0));
        const esAntes = era.value === antes && antes;
        const numero = esAntes ? base - y : y;
        const m = Number(mes.value);
        const d = Number(dia.value);
        const esFin = m > calendario.meses.length;
        const nombreMes = esFin ? calendario.fin.nombre : calendario.meses[m - 1].nombre;
        const etiquetaAnyo = milesMundo(y) + " " + (esAntes ? antes : despues);
        let cuando;
        if (esFin) {
            cuando = calendario.fin.dias[d - 1].nombre + ", en el " + calendario.fin.nombre +
                " (fuera de la semana)";
        } else {
            const semana = calendario.semana ? calendario.semana[(d - 1) % 7] : null;
            cuando = (semana ? (semana.titulo || semana.nombre) + ", " : "") + d + " del " + nombreMes;
        }
        linea(cuando + ", año " + etiquetaAnyo + ".", "mundo-pieza-titular");
        const suya = (Array.isArray(conversor.eras) ? conversor.eras : []).filter((e) =>
            Number(e.desde) <= numero && (e.fin === null || e.fin === undefined || numero < Number(e.fin))).pop();
        if (suya) {
            const p = linea("En la ");
            const a = document.createElement("a");
            a.className = "mundo-enlace";
            a.href = rutaSeguraMundo(suya.url);
            a.textContent = suya.nombre;
            p.appendChild(a);
            p.appendChild(document.createTextNode("."));
        }
        const fase = esFin ? null : calendario.fases.find((f) => f.dia === d);
        if (fase) {
            linea((fase.icono ? fase.icono + " " : "") + fase.nombre + (fase.efecto ? ": " + fase.efecto : "") + ".");
        }
        const normal = (t) => (t || "").toString().replace(/[.\s]/g, "").toLowerCase();
        const deEseDia = calendario.eventos.filter((e) => e.mes === m && e.dia === d &&
            (!e.anyo || normal(e.anyo) === normal(etiquetaAnyo)));
        (Array.isArray(calendarioCrudo.luna && calendarioCrudo.luna.eclipses) ? calendarioCrudo.luna.eclipses : [])
            .filter((e) => Number(e.mes) === m && Number(e.dia) === d && e.anyo &&
                normal(e.anyo) === normal(etiquetaAnyo))
            .forEach((e) => deEseDia.push({ nombre: e.nombre || "Eclipse", tipo: "eclipse" }));
        deEseDia.forEach((e) => {
            linea((e.tipo === "evento" ? "📌 " : (e.tipo === "eclipse" ? "🌘 " : "🎉 ")) + e.nombre +
                (e.tipo === "festividad" ? " (festividad)" : "") + ".");
        });
        const diaDelAnyo = (esFin ? calendario.meses.length * CALENDARIO_DIAS_MES : (m - 1) * CALENDARIO_DIAS_MES) + d;
        linea("Es el día " + diaDelAnyo + " de los " + diasAnyo + " del año.");
        if (hoyAnyo !== null) {
            const hoyTexto = milesMundo(hoyAnyo) + " " + despues;
            if (esAntes) {
                linea("Hoy en Cralëa es el año " + hoyTexto + ": eso fue hace más de " +
                    milesMundo(y + hoyAnyo) + " años (sin contar lo que duró la " +
                    "época entre " + antes + " y " + despues + ", que nadie midió).");
            } else if (calendario.hoy) {
                const hoyDia = (calendario.hoy.mes > calendario.meses.length
                    ? calendario.meses.length * CALENDARIO_DIAS_MES : (calendario.hoy.mes - 1) * CALENDARIO_DIAS_MES) + calendario.hoy.dia;
                const dif = (y * diasAnyo + diaDelAnyo) - (hoyAnyo * diasAnyo + hoyDia);
                const anyos = Math.floor(Math.abs(dif) / diasAnyo);
                const dias = Math.abs(dif) % diasAnyo;
                const cuanto = (anyos ? milesMundo(anyos) + (anyos === 1 ? " año" : " años") : "") +
                    (anyos && dias ? " y " : "") + (dias ? dias + (dias === 1 ? " día" : " días") : "");
                linea(dif === 0 ? "Es hoy en Cralëa." : (dif < 0 ? "Fue hace " + cuanto + "." : "Será dentro de " + cuanto + "."));
            } else {
                const dif = y - hoyAnyo;
                linea(dif === 0 ? "Es este mismo año (hoy en Cralëa es " + hoyTexto + ")."
                    : (dif < 0 ? "Fue hace " + milesMundo(-dif) + (dif === -1 ? " año" : " años")
                        : "Será dentro de " + milesMundo(dif) + (dif === 1 ? " año" : " años")) +
                      " (hoy en Cralëa es " + hoyTexto + ").");
            }
        }
    };
    mes.addEventListener("change", () => { llenarDias(dia.value); calcular(); });
    [anyo, era, dia].forEach((c) => c.addEventListener("input", calcular));
    calcular();
}
async function prepararNombresMundo() {
    const caja = document.querySelector("[data-mundo-nombres]");
    if (!caja) {
        return;
    }
    const datos = await pedirJsonMundo(caja.getAttribute("data-nombres-datos"));
    const estilos = (datos && Array.isArray(datos.estilos) ? datos.estilos : [])
        .filter((e) => e && e.nombre && Array.isArray(e.ejemplos) && e.ejemplos.length >= 4);
    if (!estilos.length) {
        return;
    }
    caja.textContent = "";
    const form = document.createElement("form");
    form.className = "mundo-pieza-form";
    const estilo = selectMundo(estilos.map((e, i) => [i, e.nombre + " (" + e.ejemplos.length + " de ejemplo)"]), 0);
    form.appendChild(campoDeFormularioMundo("Que suenen a", estilo));
    const boton = document.createElement("button");
    boton.type = "submit";
    boton.className = "mundo-pieza-boton";
    boton.textContent = "Dame nombres";
    form.appendChild(boton);
    caja.appendChild(form);
    const ejemplos = document.createElement("p");
    ejemplos.className = "mundo-pieza-linea mundo-pieza-ejemplos";
    caja.appendChild(ejemplos);
    const lista = document.createElement("ul");
    lista.className = "mundo-nombres-lista";
    lista.setAttribute("aria-live", "polite");
    lista.setAttribute("aria-label", "Nombres inventados");
    caja.appendChild(lista);
    const pintar = () => {
        const elegido = estilos[Number(estilo.value)] || estilos[0];
        ejemplos.textContent = "Aprendidos de: " + elegido.ejemplos.slice(0, 12).join(", ") +
            (elegido.ejemplos.length > 12 ? "…" : "") + ".";
        lista.textContent = "";
        inventarNombresMundo(elegido.ejemplos, 10).forEach((nombre) => {
            const li = document.createElement("li");
            li.textContent = nombre;
            lista.appendChild(li);
        });
    };
    form.addEventListener("submit", (evento) => {
        evento.preventDefault();
        pintar();
    });
    estilo.addEventListener("change", pintar);
    pintar();
}
function inventarNombresMundo(ejemplos, cuantos) {
    const limpios = ejemplos.map((e) => e.toString().trim()).filter((e) => e.length >= 2);
    const conocidos = new Set(limpios.map((e) => e.toLowerCase()));
    const orden = 2;
    const cadena = new Map();
    let largoMin = Infinity;
    let largoMax = 0;
    limpios.forEach((nombre) => {
        const palabra = "^".repeat(orden) + nombre.toLowerCase() + "$";
        largoMin = Math.min(largoMin, nombre.length);
        largoMax = Math.max(largoMax, nombre.length);
        for (let i = orden; i < palabra.length; i++) {
            const clave = palabra.slice(i - orden, i);
            if (!cadena.has(clave)) {
                cadena.set(clave, []);
            }
            cadena.get(clave).push(palabra[i]);
        }
    });
    const salida = new Set();
    let intentos = 0;
    while (salida.size < cuantos && intentos < 4000) {
        intentos++;
        let actual = "^".repeat(orden);
        let nombre = "";
        while (nombre.length < largoMax + 3) {
            const opciones = cadena.get(actual.slice(-orden));
            if (!opciones) {
                break;
            }
            const letra = opciones[Math.floor(Math.random() * opciones.length)];
            if (letra === "$") {
                break;
            }
            nombre += letra;
            actual += letra;
        }
        if (nombre.length < Math.max(3, largoMin - 1) || nombre.length > largoMax + 2 ||
            conocidos.has(nombre) || /['\-]$|^['\-]/.test(nombre)) {
            continue;
        }
        const bonito = nombre.charAt(0).toUpperCase() + nombre.slice(1).replace(/'(.)/g, (_, c) => "'" + c.toUpperCase());
        salida.add(bonito);
    }
    return [...salida];
}
function prepararDiccionarioMundo() {
    const caja = document.querySelector("[data-mundo-diccionario]");
    const tabla = caja ? caja.querySelector("table") : null;
    if (!tabla) {
        return;
    }
    const filas = Array.from(tabla.querySelectorAll("[data-diccionario-fila]"));
    const campo = document.createElement("input");
    campo.type = "search";
    campo.className = "mundo-pieza-control";
    campo.placeholder = "una palabra, un idioma, un significado…";
    const cuenta = document.createElement("p");
    cuenta.className = "mundo-pieza-linea";
    cuenta.setAttribute("aria-live", "polite");
    const form = document.createElement("form");
    form.className = "mundo-pieza-form";
    form.setAttribute("role", "search");
    form.addEventListener("submit", (evento) => evento.preventDefault());
    form.appendChild(campoDeFormularioMundo("Buscar en el diccionario", campo));
    const idiomas = [...new Set(filas.map((f) => f.getAttribute("data-idioma") || "").filter(Boolean))]
        .sort((a, b) => a.localeCompare(b, "es"));
    const idioma = selectMundo([["", "Todos"]].concat(idiomas.map((i) => [i, i])), "");
    if (idiomas.length) {
        form.appendChild(campoDeFormularioMundo("Idioma", idioma));
    }
    const antesDe = tabla.closest(".mundo-tabla") || tabla;
    antesDe.parentNode.insertBefore(cuenta, antesDe);
    antesDe.parentNode.insertBefore(form, cuenta);
    const llanoDic = (t) => (t || "").toString().normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    const filtrar = () => {
        const buscado = llanoDic(campo.value.trim());
        let vistas = 0;
        const suyo = idioma.value;
        filas.forEach((fila) => {
            const pasa = (!buscado || llanoDic(fila.textContent).includes(buscado)) &&
                (!suyo || fila.getAttribute("data-idioma") === suyo);
            fila.hidden = !pasa;
            vistas += pasa ? 1 : 0;
        });
        cuenta.textContent = (vistas === 1 ? "1 palabra" : vistas + " palabras") +
            (suyo ? " en " + suyo : "") + (buscado ? " con «" + campo.value.trim() + "»" : "") + ".";
    };
    campo.addEventListener("input", filtrar);
    idioma.addEventListener("change", filtrar);
    filtrar();
}
function pintarProgresoMundo(progreso) {
    const caja = document.querySelector("[data-mundo-progreso]");
    if (!caja || !progreso || !(progreso.paginas > 0)) {
        return;
    }
    const filas = [
        ["páginas con texto", progreso.escritas, progreso.paginas],
        ["campos de las fichas decididos", progreso.decididos, progreso.campos],
    ];
    const lista = document.createElement("ul");
    lista.className = "mundo-progreso-lista";
    filas.forEach(([que, hecho, total], i) => {
        if (!(total > 0)) {
            return;
        }
        const li = document.createElement("li");
        const id = "mundo-progreso-" + i;
        const etiqueta = document.createElement("label");
        etiqueta.className = "mundo-progreso-que";
        etiqueta.htmlFor = id;
        const tanto = Math.round(100 * hecho / total);
        etiqueta.textContent = que + ": " + hecho + " de " + total + " (" + tanto + " %)";
        const barra = document.createElement("progress");
        barra.className = "mundo-progreso-barra";
        barra.id = id;
        barra.max = total;
        barra.value = hecho;
        barra.textContent = tanto + " %";
        li.appendChild(etiqueta);
        li.appendChild(barra);
        lista.appendChild(li);
    });
    const falta = document.createElement("p");
    falta.className = "mundo-progreso-falta";
    falta.textContent = "Faltan " + Math.max(0, progreso.paginas - progreso.escritas) + " páginas por escribir y "
        + Math.max(0, progreso.campos - progreso.decididos) + " campos por decidir.";
    caja.appendChild(lista);
    caja.appendChild(falta);
    caja.hidden = false;
}
prepararGloboMundo();
function prepararGloboMundo() {
    const articulo = document.querySelector(".mundo-migas, .mundo-articulo");
    if (!articulo) {
        return;
    }
    const globo = document.createElement("div");
    globo.className = "mundo-globo";
    globo.setAttribute("aria-hidden", "true");
    globo.hidden = true;
    document.body.appendChild(globo);
    let fichasGlobo = null;
    let dueno = null;
    let espera = 0;
    const fichas = async () => {
        if (fichasGlobo) {
            return fichasGlobo;
        }
        fichasGlobo = new Map();
        if (typeof window.pedirDatos !== "function") {
            return fichasGlobo;
        }
        try {
            const respuesta = await window.pedirDatos("/wiki/datos/mundo.json");
            const lista = respuesta.ok ? await respuesta.json() : [];
            (Array.isArray(lista) ? lista : []).forEach((f) => {
                if (f && f.url) {
                    fichasGlobo.set(f.url.toString(), f);
                }
            });
        } catch (error) {
        }
        return fichasGlobo;
    };
    const colocar = (junto) => {
        const caja = junto.getBoundingClientRect();
        globo.style.left = "0px";
        globo.style.top = "0px";
        const ancho = globo.offsetWidth;
        const alto = globo.offsetHeight;
        const margen = 8;
        let x = Math.min(Math.max(margen, caja.left), window.innerWidth - ancho - margen);
        let y = caja.bottom + margen;
        if (y + alto > window.innerHeight - margen && caja.top - alto - margen > margen) {
            y = caja.top - alto - margen;
        }
        globo.style.left = Math.round(Math.max(margen, x)) + "px";
        globo.style.top = Math.round(y) + "px";
    };
    const cerrar = () => {
        clearTimeout(espera);
        dueno = null;
        globo.hidden = true;
        globo.textContent = "";
        globo.className = "mundo-globo";
    };
    const abrirGlosario = (boton) => {
        const definicion = document.getElementById(boton.getAttribute("aria-describedby") || "");
        const texto = definicion ? definicion.textContent : "";
        if (!texto.trim()) {
            return;
        }
        dueno = boton;
        globo.textContent = "";
        globo.className = "mundo-globo es-glosario";
        const palabra = document.createElement("strong");
        palabra.className = "mundo-globo-titulo";
        palabra.textContent = boton.textContent;
        const que = document.createElement("span");
        que.className = "mundo-globo-resumen";
        que.textContent = texto;
        globo.appendChild(palabra);
        globo.appendChild(que);
        globo.hidden = false;
        colocar(boton);
    };
    const abrirEnlace = async (enlace) => {
        dueno = enlace;
        const url = new URL(enlace.href, location.href);
        const mapa = await fichas();
        if (dueno !== enlace) {
            return;
        }
        const f = mapa.get(url.pathname);
        if (!f) {
            return;
        }
        globo.textContent = "";
        globo.className = "mundo-globo es-enlace";
        const imagen = (f.bandera || f.miniatura || "").toString();
        if (imagen && rutaSeguraMundo(imagen) !== "#") {
            const img = document.createElement("img");
            img.className = "mundo-globo-imagen";
            img.src = rutaSeguraMundo(imagen);
            img.alt = "";
            img.loading = "lazy";
            globo.appendChild(img);
        }
        const texto = document.createElement("div");
        texto.className = "mundo-globo-texto";
        const titulo = document.createElement("strong");
        titulo.className = "mundo-globo-titulo";
        titulo.textContent = (f.titulo || "").toString();
        texto.appendChild(titulo);
        if ((f.que || "").toString().trim()) {
            const que = document.createElement("span");
            que.className = "mundo-globo-que";
            que.textContent = f.que.toString();
            texto.appendChild(que);
        }
        let resumen = (f.resumen || "").toString().trim();
        if (resumen.length > 220) {
            resumen = resumen.slice(0, 220).replace(/\s+\S*$/, "") + "…";
        }
        if (resumen) {
            const r = document.createElement("span");
            r.className = "mundo-globo-resumen";
            r.textContent = resumen;
            texto.appendChild(r);
        }
        globo.appendChild(texto);
        globo.hidden = false;
        colocar(enlace);
        const img = globo.querySelector("img");
        if (img && !img.complete) {
            img.addEventListener("load", () => {
                if (dueno === enlace) {
                    colocar(enlace);
                }
            }, { once: true });
        }
    };
    const deLaWiki = (enlace) => {
        if (!enlace || enlace.closest(".mundo-migas, .mundo-globo")) {
            return false;
        }
        let url = null;
        try {
            url = new URL(enlace.href, location.href);
        } catch (error) {
            return false;
        }
        return url.origin === location.origin && url.pathname.startsWith("/wiki/")
            && url.pathname !== location.pathname && !/index_wiki\.html$/.test(url.pathname);
    };
    const entrar = (evento) => {
        const objetivo = evento.target instanceof Element ? evento.target : null;
        const glosario = objetivo ? objetivo.closest(".mundo-glosario") : null;
        const enlace = objetivo ? objetivo.closest("main a[href]") : null;
        if (glosario) {
            clearTimeout(espera);
            abrirGlosario(glosario);
        } else if (enlace && deLaWiki(enlace) && enlace !== dueno) {
            clearTimeout(espera);
            espera = setTimeout(() => abrirEnlace(enlace), evento.type === "focusin" ? 0 : 350);
        }
    };
    const salir = (evento) => {
        const hacia = evento.relatedTarget instanceof Element ? evento.relatedTarget : null;
        if (dueno && hacia && dueno.contains(hacia)) {
            return;
        }
        if (evento.type === "mouseout" && dueno && document.activeElement === dueno) {
            return;
        }
        const objetivo = evento.target instanceof Element ? evento.target : null;
        if (objetivo && objetivo.closest(".mundo-glosario, main a[href]")) {
            cerrar();
        }
    };
    document.addEventListener("mouseover", entrar);
    document.addEventListener("focusin", entrar);
    document.addEventListener("mouseout", salir);
    document.addEventListener("focusout", salir);
    document.addEventListener("click", (evento) => {
        const glosario = evento.target instanceof Element ? evento.target.closest(".mundo-glosario") : null;
        if (glosario) {
            abrirGlosario(glosario);
        } else if (!globo.hidden) {
            cerrar();
        }
    });
    document.addEventListener("keydown", (evento) => {
        if (evento.key === "Escape" && !globo.hidden) {
            cerrar();
        }
    });
    const seccion = document.querySelector("main > section");
    if (seccion) {
        seccion.addEventListener("scroll", cerrar, { passive: true });
    }
    window.addEventListener("resize", cerrar);
}
