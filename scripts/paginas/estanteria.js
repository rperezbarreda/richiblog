// =========================================
// ESTANTERÍA
// =========================================
// Todo lo que leo, veo y juego, con su nota de una a cinco estrellas
// (con medias, a lo Letterboxd). Sale de datos/mi_rincon/estanteria.json
// y lo pinta entero este archivo: arriba lo que tengo entre manos, luego
// el año en números y debajo la estantería, por meses, con sus filtros.
// Cada portada abre su ficha (la reseña) en la ventana modal de siempre,
// scripts/componentes/ventana-modal.js.
//
// No es lo mismo que las recomendaciones: aquí va TODO, lo bueno y lo
// malo, según lo voy terminando. Lo que de verdad recomiendo sigue en su
// página.
//
// CADA COSA DEL JSON
// ------------------
//     titulo, de        el título y de quién es (autor, estudio...)
//     tipo              libro, cómic, serie, peli, anime, juego o música
//     estado            terminado, en curso, abandonado o pendiente
//     empezado,         fechas en dd-mm-aaaa (las dos opcionales; la que
//     terminado         manda para colocarla en su mes es «terminado»)
//     nota              de 0.5 a 5, de media en media (vacía: sin nota)
//     progreso          0-100, para lo que está en curso (vacío: sin barra)
//     resena            lo que cuento; una línea en blanco separa párrafos
//     portada, alt      imagen del propio sitio y lo que se ve en ella
//     enlace,           a dónde lleva el enlace de la ficha, y su texto
//     enlaceTexto
//     idioma            «en», «ja»... si el título no está en español
//
// OJO CON LOS NOMBRES: todos los scripts comparten el mismo ámbito
// global, de ahí que todo lo de aquí empiece por «est».

const EST_URL = "/datos/mi_rincon/estanteria.json";

const EST_TIPOS = [
    // clave, plural para el filtro, emoji, verbo de "en curso"
    ["libro", "libros", "📖", "leyendo"],
    ["cómic", "cómics", "💬", "leyendo"],
    ["serie", "series", "📺", "viendo"],
    ["peli", "pelis", "🎬", "viendo"],
    ["anime", "anime", "🌸", "viendo"],
    ["juego", "juegos", "🎮", "jugando"],
    ["música", "música", "🎧", "escuchando"],
];

const EST_ESTADOS = ["terminado", "en curso", "abandonado", "pendiente"];

const EST_MESES = [
    "enero", "febrero", "marzo", "abril", "mayo", "junio", "julio",
    "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

const EST = {
    cosas: [],
    anyo: String(new Date().getFullYear()),
    tipo: "",
    estado: "",
    orden: "recientes",
    busca: "",
    caja: null,
};

initializeEstanteria();

async function initializeEstanteria() {
    EST.caja = document.querySelector("[data-estanteria]");
    if (!EST.caja) {
        return;
    }
    try {
        const respuesta = await window.pedirDatos(EST_URL);
        if (!respuesta.ok) {
            throw new Error("La respuesta no fue correcta");
        }
        const datos = await respuesta.json();
        const lista = Array.isArray(datos) ? datos : (datos && datos.cosas) || [];
        EST.cosas = lista
            .filter((cosa) => cosa && (cosa.titulo || "").toString().trim())
            .map(prepararCosaEst);
    } catch (error) {
        EST.caja.innerHTML =
            '<p class="entries-error">No se ha podido cargar la estantería ahora mismo.</p>';
        return;
    }

    if (EST.cosas.length === 0) {
        EST.caja.innerHTML = '<p class="entries-empty">La estantería todavía está vacía.</p>';
        return;
    }

    montarEstanteria();
}

// Deja cada cosa con lo que hace falta ya calculado: la fecha que manda,
// la nota en número y el texto por el que se busca.
function prepararCosaEst(cosa, indice) {
    const empezado = leerFechaEst(cosa.empezado);
    const terminado = leerFechaEst(cosa.terminado);
    const nota = parseFloat(String(cosa.nota === null || cosa.nota === undefined ? "" : cosa.nota).replace(",", "."));
    const progreso = parseFloat(cosa.progreso);
    const tipo = EST_TIPOS.some((t) => t[0] === cosa.tipo) ? cosa.tipo : "libro";
    const estado = EST_ESTADOS.includes(cosa.estado) ? cosa.estado : "terminado";
    return {
        original: cosa,
        indice,
        titulo: String(cosa.titulo).trim(),
        de: String(cosa.de || "").trim(),
        tipo,
        estado,
        empezado,
        terminado,
        fecha: terminado || empezado,
        nota: Number.isFinite(nota) && nota > 0 ? Math.min(5, Math.round(nota * 2) / 2) : 0,
        progreso: Number.isFinite(progreso) ? Math.max(0, Math.min(100, progreso)) : null,
        busca: quitarTildesEst([cosa.titulo, cosa.de, cosa.resena].join(" ")),
    };
}

// =========================================
// EL ESQUELETO
// =========================================
// Se monta una vez; luego, al tocar un filtro, solo se repintan la
// estantería y los números del año.

function montarEstanteria() {
    const enCurso = EST.cosas.filter((c) => c.estado === "en curso");
    const anyos = anyosDeEst();
    if (!anyos.includes(EST.anyo)) {
        EST.anyo = anyos[0];
    }

    EST.caja.innerHTML =
        (enCurso.length ? ventanaEst("ahora_mismo.log", "est-ahora", ahoraDeEst(enCurso)) : "") +
        ventanaEst("resumen.dat", "est-resumen",
            '<div class="est-anyos" role="group" aria-label="Año">' +
            anyos.map((a) =>
                `<button class="est-anyo" type="button" data-est-anyo="${a}" aria-pressed="${a === EST.anyo}">` +
                `${a === "todos" ? "todos" : a}</button>`).join("") +
            "</div>" +
            '<div class="est-numeros" data-est-numeros></div>') +
        '<div class="est-mandos">' +
        '<label class="est-busca"><span class="est-mandos-label">buscar:</span>' +
        '<input type="search" data-est-busca placeholder="título, autor o lo que cuento" autocomplete="off"></label>' +
        '<div class="est-tipos" role="group" aria-label="Qué es">' +
        `<button class="est-tipo" type="button" data-est-tipo="" aria-pressed="true">todo</button>` +
        EST_TIPOS.filter((t) => EST.cosas.some((c) => c.tipo === t[0])).map((t) =>
            `<button class="est-tipo" type="button" data-est-tipo="${escapeEst(t[0])}" aria-pressed="false">` +
            `<span aria-hidden="true">${t[2]}</span> ${escapeEst(t[1])}</button>`).join("") +
        "</div>" +
        '<div class="est-selects">' +
        '<label><span class="est-mandos-label">estado:</span><select data-est-estado>' +
        '<option value="">todos</option>' +
        EST_ESTADOS.map((e) => `<option value="${e}">${e}</option>`).join("") +
        "</select></label>" +
        '<label><span class="est-mandos-label">orden:</span><select data-est-orden>' +
        '<option value="recientes">lo último primero</option>' +
        '<option value="nota">mejor nota</option>' +
        '<option value="titulo">por título</option>' +
        "</select></label>" +
        "</div>" +
        "</div>" +
        '<p class="est-cuenta" data-est-cuenta role="status"></p>' +
        '<div class="est-baldas" data-est-baldas></div>';

    // Los −■✕ de las ventanitas (scripts/componentes/botones-ventana.js).
    document.dispatchEvent(new CustomEvent("ventanas:actualizar"));

    EST.caja.addEventListener("click", alPulsarEst);
    EST.caja.querySelector("[data-est-busca]").addEventListener("input", (evento) => {
        EST.busca = quitarTildesEst(evento.target.value);
        pintarEst();
    });
    EST.caja.querySelector("[data-est-estado]").addEventListener("change", (evento) => {
        EST.estado = evento.target.value;
        pintarEst();
    });
    EST.caja.querySelector("[data-est-orden]").addEventListener("change", (evento) => {
        EST.orden = evento.target.value;
        pintarEst();
    });

    pintarEst();
}

function alPulsarEst(evento) {
    const anyo = evento.target.closest("[data-est-anyo]");
    if (anyo) {
        EST.anyo = anyo.dataset.estAnyo;
        marcarEst("[data-est-anyo]", anyo);
        pintarEst();
        return;
    }
    const tipo = evento.target.closest("[data-est-tipo]");
    if (tipo) {
        EST.tipo = tipo.dataset.estTipo;
        marcarEst("[data-est-tipo]", tipo);
        pintarEst();
        return;
    }
    const ficha = evento.target.closest("[data-est-ficha]");
    if (ficha) {
        abrirFichaEst(EST.cosas[Number(ficha.dataset.estFicha)], ficha);
    }
}

function marcarEst(selector, elegido) {
    EST.caja.querySelectorAll(selector).forEach((boton) => {
        boton.setAttribute("aria-pressed", String(boton === elegido));
    });
}

// Los años que tienen algo, del más nuevo al más viejo, y el de ahora
// aunque todavía esté vacío (el 1 de enero también es un año).
function anyosDeEst() {
    const anyos = new Set([String(new Date().getFullYear())]);
    EST.cosas.forEach((c) => {
        if (c.fecha) {
            anyos.add(String(c.fecha.getFullYear()));
        }
    });
    return [...anyos].sort().reverse().concat(["todos"]);
}

// =========================================
// LO QUE TENGO ENTRE MANOS
// =========================================

function ahoraDeEst(lista) {
    return (
        '<ul class="est-ahora-lista">' +
        lista.map((c) => {
            const tipo = tipoDeEst(c.tipo);
            const barra = c.progreso === null
                ? ""
                : '<span class="est-barra" aria-hidden="true">' +
                  `<span class="est-barra-llena" style="width:${c.progreso}%"></span></span>` +
                  `<span class="est-barra-texto">${Math.round(c.progreso)}%</span>`;
            return (
                '<li class="est-ahora-item">' +
                `<button class="est-ahora-boton" type="button" data-est-ficha="${c.indice}">` +
                portadaDeEst(c, "est-ahora-portada") +
                '<span class="est-ahora-datos">' +
                `<span class="est-ahora-que">${escapeEst(tipo[3])}</span>` +
                `<span class="est-ahora-titulo"${idiomaDeEst(c)}>${escapeEst(c.titulo)}</span>` +
                (c.de ? `<span class="est-ahora-de">${escapeEst(c.de)}</span>` : "") +
                (barra ? `<span class="est-ahora-barra">${barra}</span>` : "") +
                "</span>" +
                "</button>" +
                "</li>"
            );
        }).join("") +
        "</ul>"
    );
}

// =========================================
// PINTAR LA ESTANTERÍA
// =========================================

function delAnyoEst(c) {
    if (EST.anyo === "todos") {
        return true;
    }
    if (!c.fecha) {
        // Lo que no tiene fecha (lo pendiente, lo recién empezado sin
        // apuntar el día) es del presente: sale en el año de ahora.
        return EST.anyo === String(new Date().getFullYear());
    }
    return String(c.fecha.getFullYear()) === EST.anyo;
}

function pintarEst() {
    const delAnyo = EST.cosas.filter(delAnyoEst);
    pintarNumerosEst(delAnyo);

    let lista = delAnyo.filter((c) =>
        (!EST.tipo || c.tipo === EST.tipo) &&
        (!EST.estado || c.estado === EST.estado) &&
        (!EST.busca || EST.busca.split(/\s+/).every((p) => c.busca.includes(p)))
    );

    lista = ordenarEst(lista);

    const cuenta = EST.caja.querySelector("[data-est-cuenta]");
    cuenta.textContent = lista.length === 1 ? "1 cosa" : `${lista.length} cosas`;

    const baldas = EST.caja.querySelector("[data-est-baldas]");
    if (lista.length === 0) {
        baldas.innerHTML = '<p class="entries-empty">Nada por aquí con esos filtros.</p>';
        return;
    }

    // Por meses cuando va por fecha; si no, todo en una balda.
    const grupos = [];
    if (EST.orden === "recientes") {
        for (const c of lista) {
            const nombre = c.fecha
                ? EST_MESES[c.fecha.getMonth()] + (EST.anyo === "todos" ? " " + c.fecha.getFullYear() : "")
                : "sin fecha";
            const ultimo = grupos[grupos.length - 1];
            if (ultimo && ultimo.nombre === nombre) {
                ultimo.cosas.push(c);
            } else {
                grupos.push({ nombre, cosas: [c] });
            }
        }
    } else {
        grupos.push({ nombre: "", cosas: lista });
    }

    baldas.innerHTML = grupos.map(baldaDeEst).join("");
}

// Una balda: el mes (si va por fecha) y sus portadas.
function baldaDeEst(g) {
    return (
        '<section class="est-balda">' +
        (g.nombre ? `<h2 class="est-balda-titulo">${escapeEst(g.nombre)}` +
            ` <span class="est-balda-cuantas">${g.cosas.length}</span></h2>` : "") +
        `<ul class="est-rejilla">${g.cosas.map(tarjetaDeEst).join("")}</ul>` +
        "</section>"
    );
}

function ordenarEst(lista) {
    const copia = lista.slice();
    if (EST.orden === "nota") {
        copia.sort((a, b) => b.nota - a.nota || a.titulo.localeCompare(b.titulo, "es"));
    } else if (EST.orden === "titulo") {
        copia.sort((a, b) => a.titulo.localeCompare(b.titulo, "es"));
    } else {
        // Lo más reciente arriba; lo que no tiene fecha, al final, y entre
        // iguales, lo que se apuntó después primero.
        copia.sort((a, b) => {
            if (!a.fecha !== !b.fecha) {
                return a.fecha ? -1 : 1;
            }
            const dif = (b.fecha ? b.fecha.getTime() : 0) - (a.fecha ? a.fecha.getTime() : 0);
            return dif || a.indice - b.indice;
        });
    }
    return copia;
}

function tarjetaDeEst(c) {
    const etiqueta = c.estado === "terminado"
        ? ""
        : `<span class="est-estado${c.estado === "en curso" ? " est-estado-en-curso" : ""}">${escapeEst(c.estado)}</span>`;
    return (
        '<li class="est-tarjeta">' +
        `<button class="est-tarjeta-boton" type="button" data-est-ficha="${c.indice}">` +
        portadaDeEst(c, "est-portada") +
        `<span class="est-titulo"${idiomaDeEst(c)}>${escapeEst(c.titulo)}</span>` +
        (c.de ? `<span class="est-de">${escapeEst(c.de)}</span>` : "") +
        '<span class="est-pie">' +
        (c.nota ? estrellasDeEst(c.nota) : "") +
        etiqueta +
        "</span>" +
        "</button>" +
        "</li>"
    );
}

// La portada, o, si no hay, un lomo con el dibujo de lo que es y el
// título: así la rejilla no se queda con huecos vacíos.
function portadaDeEst(c, clase) {
    const ruta = rutaDeImagenEst(c.original.portada);
    const tipo = tipoDeEst(c.tipo);
    if (!ruta) {
        return (
            `<span class="${clase} est-lomo" aria-hidden="true">` +
            `<span class="est-lomo-dibujo">${tipo[2]}</span>` +
            `<span class="est-lomo-titulo">${escapeEst(c.titulo)}</span>` +
            "</span>"
        );
    }
    // El alt va vacío si no lo hay escrito: el título ya está al lado.
    const alt = escapeEst((c.original.alt || "").toString().trim());
    return `<img class="${clase}" src="${escapeEst(ruta)}" alt="${alt}" loading="lazy" decoding="async">`;
}

// Las estrellas: cinco vacías y, encima, cinco llenas recortadas a lo que
// toque. Lo que se lee en voz alta es el número.
function estrellasDeEst(nota, grande) {
    const texto = String(nota).replace(".", ",");
    return (
        `<span class="est-estrellas${grande ? " est-estrellas-grandes" : ""}" role="img"` +
        ` aria-label="${texto} de 5 estrellas">` +
        '<span class="est-estrellas-fondo" aria-hidden="true">★★★★★</span>' +
        `<span class="est-estrellas-llenas" aria-hidden="true" style="width:${(nota / 5) * 100}%">★★★★★</span>` +
        "</span>"
    );
}

// =========================================
// EL AÑO EN NÚMEROS
// =========================================

function pintarNumerosEst(delAnyo) {
    const caja = EST.caja.querySelector("[data-est-numeros]");
    const hechas = delAnyo.filter((c) => c.estado === "terminado");
    const conNota = hechas.filter((c) => c.nota);
    const media = conNota.length
        ? (conNota.reduce((suma, c) => suma + c.nota, 0) / conNota.length)
        : 0;

    const porTipo = EST_TIPOS
        .map((t) => [t, hechas.filter((c) => c.tipo === t[0]).length])
        .filter((par) => par[1] > 0);

    const cuadro = (numero, nombre, extra) =>
        `<li class="est-numero${extra || ""}"><span class="est-numero-cifra">${numero}</span>` +
        `<span class="est-numero-nombre">${nombre}</span></li>`;

    caja.innerHTML =
        '<ul class="est-numeros-lista">' +
        cuadro(hechas.length, hechas.length === 1 ? "terminada" : "terminadas", " est-numero-total") +
        porTipo.map((par) => cuadro(par[1], `<span aria-hidden="true">${par[0][2]}</span> ${escapeEst(par[0][1])}`)).join("") +
        (media
            ? `<li class="est-numero"><span class="est-numero-cifra">${media.toFixed(1).replace(".", ",")}</span>` +
              `<span class="est-numero-nombre">nota media ${estrellasDeEst(Math.round(media * 2) / 2)}</span></li>`
            : "") +
        "</ul>" +
        (hechas.length === 0
            ? `<p class="est-numeros-vacio">${EST.anyo === "todos" ? "Todavía" : "En " + escapeEst(EST.anyo) + " todavía"} no he terminado nada.</p>`
            : "");
}

// =========================================
// LA FICHA
// =========================================

function abrirFichaEst(c, boton) {
    if (!c || !window.ventanaModal) {
        return;
    }
    const tipo = tipoDeEst(c.tipo);
    window.ventanaModal.abrir({
        titulo: nombreDeArchivoEst(c.titulo) + ".txt",
        clase: "modal-estanteria",
        devolverA: boton,
        llenar: (cuerpo) => {
            const resena = (c.original.resena || "").toString().trim();
            const parrafos = resena
                ? resena.split(/\n\s*\n/).map((p) => `<p>${escapeEst(p.trim()).replace(/\n/g, "<br>")}</p>`).join("")
                : '<p class="est-ficha-sin">Sin reseña (todavía).</p>';
            const fechas = fechasDeEst(c);
            const enlace = enlaceDeEst(c.original);
            cuerpo.innerHTML =
                '<article class="est-ficha">' +
                portadaDeEst(c, "est-ficha-portada") +
                '<div class="est-ficha-datos">' +
                `<p class="est-ficha-tipo"><span aria-hidden="true">${tipo[2]}</span> ${escapeEst(c.tipo)} · ${escapeEst(c.estado)}</p>` +
                `<h2 class="est-ficha-titulo"${idiomaDeEst(c)}>${escapeEst(c.titulo)}</h2>` +
                (c.de ? `<p class="est-ficha-de">${escapeEst(c.de)}</p>` : "") +
                (c.nota ? `<p class="est-ficha-nota">${estrellasDeEst(c.nota, true)}</p>` : "") +
                (fechas ? `<p class="est-ficha-fechas">${fechas}</p>` : "") +
                (c.progreso !== null && c.estado === "en curso"
                    ? '<p class="est-ficha-progreso"><span class="est-barra" aria-hidden="true">' +
                      `<span class="est-barra-llena" style="width:${c.progreso}%"></span></span>` +
                      `<span>${tipo[3]}: ${Math.round(c.progreso)}%</span></p>`
                    : "") +
                "</div>" +
                `<div class="est-ficha-resena">${parrafos}${enlace}</div>` +
                "</article>";
        },
    });
}

function fechasDeEst(c) {
    const trozos = [];
    if (c.empezado) {
        trozos.push("empezado el " + fechaLargaEst(c.empezado));
    }
    if (c.terminado) {
        trozos.push((c.estado === "abandonado" ? "dejado el " : "terminado el ") + fechaLargaEst(c.terminado));
    }
    if (c.empezado && c.terminado && c.terminado >= c.empezado) {
        const dias = Math.round((c.terminado - c.empezado) / 86400000) + 1;
        trozos.push(dias === 1 ? "en un día" : `en ${dias} días`);
    }
    return trozos.map(escapeEst).join(" · ");
}

function enlaceDeEst(cosa) {
    const ruta = rutaSeguraEst(cosa.enlace);
    if (!ruta) {
        return "";
    }
    const fuera = /^https?:\/\//i.test(ruta);
    const nombre = escapeEst((cosa.enlaceTexto || "").toString().trim() || "más información");
    return (
        `<p class="est-ficha-enlace"><a href="${escapeEst(ruta)}"` +
        (fuera ? ' target="_blank" rel="noopener noreferrer"' : "") +
        `>${nombre}` +
        (fuera ? '<span class="visually-hidden"> (se abre en otra pestaña)</span>' : "") +
        ' <span aria-hidden="true">→</span></a></p>'
    );
}

// =========================================
// LO DE SIEMPRE
// =========================================

function tipoDeEst(clave) {
    return EST_TIPOS.find((t) => t[0] === clave) || EST_TIPOS[0];
}

function idiomaDeEst(c) {
    const idioma = (c.original.idioma || "").toString().trim();
    return /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(idioma) ? ` lang="${idioma}"` : "";
}

function leerFechaEst(texto) {
    const m = /^(\d{1,2})-(\d{1,2})-(\d{4})$/.exec((texto || "").toString().trim());
    if (!m) {
        return null;
    }
    const fecha = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
    return Number.isNaN(fecha.getTime()) ? null : fecha;
}

function fechaLargaEst(fecha) {
    return `${fecha.getDate()} de ${EST_MESES[fecha.getMonth()]} de ${fecha.getFullYear()}`;
}

function nombreDeArchivoEst(titulo) {
    return quitarTildesEst(titulo).replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 32) || "ficha";
}

function quitarTildesEst(texto) {
    return (texto === null || texto === undefined ? "" : texto.toString())
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();
}

function escapeEst(texto) {
    return (texto === null || texto === undefined ? "" : texto.toString())
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

// Solo rutas del propio sitio o http(s): nada de «javascript:».
function rutaSeguraEst(url) {
    const limpia = (url === null || url === undefined ? "" : url.toString()).trim();
    if (/^\/(?!\/)/.test(limpia) || /^https?:\/\//i.test(limpia)) {
        return limpia;
    }
    return "";
}

// Las portadas, solo del propio sitio (igual que en las recomendaciones).
function rutaDeImagenEst(url) {
    const limpia = (url === null || url === undefined ? "" : url.toString()).trim();
    return /^\/(?!\/)/.test(limpia) ? limpia : "";
}

function ventanaEst(nombre, clase, dentro) {
    return (
        `<section class="est-ventana ${clase}">` +
        '<div class="recent-entries-header">' +
        `<h2>${escapeEst(nombre)}</h2>` +
        '<div class="window-controls window-controls-small" data-window-controls aria-hidden="true"></div>' +
        "</div>" +
        `<div class="est-ventana-cuerpo">${dentro}</div>` +
        "</section>"
    );
}
