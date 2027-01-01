// =========================================
// ESTANTERÍA
// =========================================
// Todo lo que leo, veo y juego, con su nota de una a cinco estrellas
// (con medias, a lo Letterboxd). Sale de datos/mi_rincon/estanteria.json
// y lo pinta entero este archivo: arriba lo que tengo entre manos, luego
// el año en números y debajo la estantería, por meses, con un buscador y
// los botones de qué es.
//
// DOS CLASES DE PÁGINA
// --------------------
// · estanteria.html: el año de ahora, con lo que está en curso arriba y,
//   debajo de los números, enlaces a los años anteriores.
// · <año>.html (el histórico, uno por año): las escribe
//   generar-estanteria.py, con data-estanteria-anyo="2026" en la caja. Solo
//   enseñan ese año (y lo en curso, si es el de ahora).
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
//     recomendado       true: sale también en la página de recomendaciones
//                       (la pinta scripts/paginas/recomendaciones.js)
//     como              cómo está en la balda: «lomo» (de canto), «portada»
//                       (de frente) o «tumbado» (en un montón). Vacío: de
//                       frente lo que tiene portada y es de 4,5 o más o lo
//                       recomiendo; lo demás, de canto.
//
// Y APARTE DE LAS COSAS, "adornos": [{imagen, alt, alto}], lo que va
// entre los libros (una planta, una figurita, un gif). alto es cuánto
// ocupa de la balda, en %. Sin ninguno, salen los adornos de serie
// (dibujos sencillos en SVG: velas, un tintero, un reloj de arena…).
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
    busca: "",
    caja: null,
    adornos: [],
};

initializeEstanteria();

async function initializeEstanteria() {
    EST.caja = document.querySelector("[data-estanteria]");
    if (!EST.caja) {
        return;
    }
    const fijo = (EST.caja.dataset.estanteriaAnyo || "").trim();
    if (/^\d{4}$/.test(fijo)) {
        EST.anyo = fijo;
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
        EST.adornos = ((datos && datos.adornos) || [])
            .filter((a) => a && rutaDeImagenEst(a.imagen));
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
    const ahora = String(new Date().getFullYear());
    const enCurso = EST.anyo === ahora ? EST.cosas.filter((c) => c.estado === "en curso") : [];
    const otros = anyosDeEst().filter((a) => a !== EST.anyo);
    const historico = otros.length
        ? '<p class="est-historico"><span class="est-historico-nombre">otros años:</span> ' +
          otros.map((a) => `<a href="/web/estanteria/${a}.html">${a}</a>`).join(" · ") + "</p>"
        : "";

    EST.caja.innerHTML =
        (enCurso.length ? ventanaEst("ahora_mismo.log", "est-ahora", ahoraDeEst(enCurso)) : "") +
        ventanaEst("resumen_" + EST.anyo + ".dat", "est-resumen",
            '<div class="est-numeros" data-est-numeros></div>' + historico) +
        '<div class="est-mandos">' +
        '<label class="est-busca"><span class="visually-hidden">Buscar en la estantería</span>' +
        '<span class="est-busca-lupa" aria-hidden="true">⌕</span>' +
        '<input type="search" data-est-busca placeholder="buscar…" autocomplete="off"></label>' +
        '<div class="est-tipos" role="group" aria-label="Qué es">' +
        `<button class="est-tipo" type="button" data-est-tipo="" aria-pressed="true">todo</button>` +
        EST_TIPOS.filter((t) => EST.cosas.some((c) => c.tipo === t[0])).map((t) =>
            `<button class="est-tipo" type="button" data-est-tipo="${escapeEst(t[0])}" aria-pressed="false">` +
            `<span aria-hidden="true">${t[2]}</span> ${escapeEst(t[1])}</button>`).join("") +
        "</div>" +
        "</div>" +
        '<p class="est-cuenta visually-hidden" data-est-cuenta role="status"></p>' +
        '<div class="est-baldas" data-est-baldas></div>';

    // Los −■✕ de las ventanitas (scripts/componentes/botones-ventana.js).
    document.dispatchEvent(new CustomEvent("ventanas:actualizar"));

    EST.caja.addEventListener("click", alPulsarEst);
    EST.caja.querySelector("[data-est-busca]").addEventListener("input", (evento) => {
        EST.busca = quitarTildesEst(evento.target.value);
        pintarEst();
    });

    pintarEst();
}

function alPulsarEst(evento) {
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
// aunque todavía esté vacío (el 1 de enero también es un año). Son los
// mismos que escribe generar-estanteria.py en el histórico.
function anyosDeEst() {
    const anyos = new Set([String(new Date().getFullYear())]);
    EST.cosas.forEach((c) => {
        if (c.fecha) {
            anyos.add(String(c.fecha.getFullYear()));
        }
    });
    return [...anyos].sort().reverse();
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

    // Por meses, de lo último a lo primero.
    const grupos = [];
    for (const c of lista) {
        const nombre = c.fecha
            ? EST_MESES[c.fecha.getMonth()]
            : "sin fecha";
        const ultimo = grupos[grupos.length - 1];
        if (ultimo && ultimo.nombre === nombre) {
            ultimo.cosas.push(c);
        } else {
            grupos.push({ nombre, cosas: [c] });
        }
    }

    baldas.innerHTML = grupos.map(baldaDeEst).join("");
    quietosSiHaceFaltaEst(baldas);
}

// Una balda: el mes (si va por fecha) y sus libros en la repisa.
function baldaDeEst(g, numero) {
    return (
        '<section class="est-balda">' +
        (g.nombre ? `<h2 class="est-balda-titulo">${escapeEst(g.nombre)}` +
            ` <span class="est-balda-cuantas">${g.cosas.length}</span></h2>` : "") +
        `<ul class="est-repisa">${repisaDeEst(g.cosas, numero || 0)}</ul>` +
        "</section>"
    );
}

// =========================================
// LA REPISA: LOMOS, PORTADAS, MONTONES Y ADORNOS
// =========================================
// Como una estantería de verdad: la mayoría de canto (el lomo, con el
// título en vertical), algunos de frente (la portada), los «tumbados»
// en un montón, y entre medias algún adorno. Todo sale siempre igual para
// cada cosa (el ancho y el alto de cada lomo salen de su título), así que
// la balda no baila al recargar.

function comoEstaEst(c) {
    const pedido = (c.original.como || "").toString().trim();
    if (["lomo", "portada", "tumbado"].includes(pedido)) {
        return pedido;
    }
    const tienePortada = Boolean(rutaDeImagenEst(c.original.portada));
    return tienePortada && (c.nota >= 4.5 || c.original.recomendado) ? "portada" : "lomo";
}

// Un número que sale siempre igual de un texto (para variar sin azar).
function huellaEst(texto) {
    let h = 2166136261;
    for (const letra of String(texto)) {
        h = Math.imul(h ^ letra.charCodeAt(0), 16777619);
    }
    return Math.abs(h);
}

function repisaDeEst(cosas, numero) {
    const trozos = [];
    let monton = [];
    const soltarMonton = () => {
        if (monton.length) {
            trozos.push('<li class="est-hueco est-hueco-monton"><ul class="est-monton">' +
                monton.map(tumbadoDeEst).join("") + "</ul></li>");
            monton = [];
        }
    };
    cosas.forEach((c, i) => {
        const como = comoEstaEst(c);
        if (como === "tumbado") {
            monton.push(c);
            return;
        }
        soltarMonton();
        trozos.push(como === "portada" ? deFrenteDeEst(c) : lomoDeEst(c));
        // Un adorno cada cinco, y otro al final si la balda es larga.
        if (i % 5 === 3 || (i === cosas.length - 1 && cosas.length >= 7)) {
            trozos.push(adornoDeEst(numero * 7 + i));
        }
    });
    soltarMonton();
    return trozos.join("");
}

// Lo que se lee en voz alta de cada libro: el título en vertical no se
// oye bien, así que el botón lleva su nombre entero.
function nombreParaLeerEst(c) {
    return [
        c.titulo + (c.de ? ", de " + c.de : ""),
        c.nota ? String(c.nota).replace(".", ",") + " de 5 estrellas" : "",
        c.estado === "terminado" ? "" : c.estado,
        c.original.recomendado ? "lo recomiendo" : "",
    ].filter(Boolean).join(". ");
}

// Las portadas solo se usan de fondo si la ruta es limpia (letras,
// números, barras, puntos y guiones): va dentro de un style="".
function fondoSeguroEst(ruta) {
    return /^\/[\w./-]+$/.test(ruta) ? ruta : "";
}

function lomoDeEst(c) {
    const h = huellaEst(c.titulo + c.de);
    const ancho = 28 + (h % 19);          // 28-46 px
    const alto = 76 + ((h >> 5) % 25);    // 76-100 % de la balda
    const tono = (h >> 10) % 6;           // seis pieles
    const adorno = (h >> 13) % 3;         // y tres dibujos de lomo
    const apoyado = (h >> 17) % 9 === 0;  // uno de cada nueve, inclinado
    const fondo = fondoSeguroEst(rutaDeImagenEst(c.original.portada));
    const estilo = `width:${ancho}px;height:${alto}%` +
        (fondo ? `;background-image:url('${escapeEst(fondo)}')` : "");
    return (
        '<li class="est-hueco">' +
        `<button class="est-libro est-lomo-libro est-tono-${tono} est-dibujo-${adorno}${fondo ? " con-portada" : ""}` +
        `${apoyado ? " est-apoyado" : ""}"` +
        ` type="button" data-est-ficha="${c.indice}" style="${estilo}"` +
        ` aria-label="${escapeEst(nombreParaLeerEst(c))}" title="${escapeEst(c.titulo)}">` +
        (c.estado === "en curso" ? '<span class="est-cinta" aria-hidden="true"></span>' : "") +
        `<span class="est-lomo-texto" aria-hidden="true"${idiomaDeEst(c)}>${escapeEst(c.titulo)}</span>` +
        (c.original.recomendado ? '<span class="est-lomo-reco" aria-hidden="true">♥</span>' : "") +
        "</button></li>"
    );
}

function deFrenteDeEst(c) {
    const h = huellaEst(c.titulo);
    const alto = 84 + (h % 17);
    return (
        '<li class="est-hueco">' +
        `<button class="est-libro est-de-frente" type="button" data-est-ficha="${c.indice}"` +
        ` style="height:${alto}%" aria-label="${escapeEst(nombreParaLeerEst(c))}" title="${escapeEst(c.titulo)}">` +
        portadaDeEst(c, "est-de-frente-portada") +
        (c.estado === "en curso" ? '<span class="est-cinta" aria-hidden="true"></span>' : "") +
        "</button></li>"
    );
}

function tumbadoDeEst(c) {
    const h = huellaEst(c.titulo + "tumbado");
    return (
        "<li>" +
        `<button class="est-libro est-tumbado est-tono-${h % 6}" type="button" data-est-ficha="${c.indice}"` +
        ` style="width:${92 + (h % 38)}px;height:${20 + ((h >> 6) % 9)}px"` +
        ` aria-label="${escapeEst(nombreParaLeerEst(c))}" title="${escapeEst(c.titulo)}">` +
        `<span class="est-tumbado-texto" aria-hidden="true">${escapeEst(c.titulo)}</span>` +
        "</button></li>"
    );
}

// Los adornos: los del JSON si hay; si no, los de serie. Son decoración:
// el lector de pantalla se los salta, salvo que tengan su alt escrito.
function adornoDeEst(n) {
    if (EST.adornos.length) {
        const a = EST.adornos[n % EST.adornos.length];
        const alto = Math.max(15, Math.min(100, parseInt(a.alto, 10) || 45));
        const alt = (a.alt || "").toString().trim();
        return (
            `<li class="est-hueco est-hueco-adorno"${alt ? "" : ' aria-hidden="true"'}>` +
            `<img class="est-adorno" src="${escapeEst(rutaDeImagenEst(a.imagen))}" alt="${escapeEst(alt)}"` +
            ` style="height:${alto}%" loading="lazy" decoding="async" data-est-adorno>` +
            "</li>"
        );
    }
    const dibujo = EST_ADORNOS_DE_SERIE[n % EST_ADORNOS_DE_SERIE.length];
    return `<li class="est-hueco est-hueco-adorno" aria-hidden="true">${dibujo}</li>`;
}

// Dibujos sencillos, hechos aquí, de librería antigua: con los colores
// del mueble (el oro, la cera, la llama), que son variables de la hoja.
const EST_ADORNOS_DE_SERIE = [
    // Dos velas en su palmatoria.
    '<svg class="est-adorno est-adorno-serie" viewBox="0 0 70 100" style="height:48%">' +
    '<ellipse cx="35" cy="26" rx="20" ry="22" fill="var(--llama)" opacity=".12"/>' +
    '<g class="est-llama"><path d="M24 8 C29 16 29 22 24 26 C19 22 19 16 24 8Z" fill="var(--llama)"/></g>' +
    '<g class="est-llama"><path d="M46 20 C50 26 50 31 46 34 C42 31 42 26 46 20Z" fill="var(--llama)"/></g>' +
    '<rect x="18" y="27" width="12" height="58" rx="2" fill="var(--cera)"/>' +
    '<rect x="40" y="35" width="12" height="50" rx="2" fill="var(--cera)"/>' +
    '<path d="M8 86 H62 L56 94 H14 Z" fill="var(--oro)"/>' +
    '<path d="M28 94 H42 V98 H28 Z" fill="var(--oro-oscuro)"/></svg>',
    // Un tintero con su pluma.
    '<svg class="est-adorno est-adorno-serie" viewBox="0 0 70 90" style="height:40%">' +
    '<path d="M38 70 C44 40 52 18 66 4 C64 24 56 46 42 70 Z" fill="var(--cera)" opacity=".9"/>' +
    '<path d="M40 70 L62 10" stroke="var(--oro-oscuro)" stroke-width="1.5"/>' +
    '<path d="M14 58 H46 L50 86 H10 Z" fill="var(--piel-4)" stroke="var(--oro)" stroke-width="2"/>' +
    '<rect x="20" y="50" width="20" height="9" rx="2" fill="var(--oro)"/></svg>',
    // Un reloj de arena.
    '<svg class="est-adorno est-adorno-serie" viewBox="0 0 50 90" style="height:38%">' +
    '<rect x="4" y="2" width="42" height="7" rx="2" fill="var(--oro)"/>' +
    '<rect x="4" y="81" width="42" height="7" rx="2" fill="var(--oro)"/>' +
    '<path d="M11 9 C11 30 22 38 25 45 C28 38 39 30 39 9 Z M11 81 C11 60 22 52 25 45 C28 52 39 60 39 81 Z"' +
    ' fill="none" stroke="var(--oro-claro)" stroke-width="2"/>' +
    '<path d="M15 81 C17 70 22 66 25 64 C28 66 33 70 35 81 Z M19 22 H31 C30 30 27 34 25 38 C23 34 20 30 19 22Z"' +
    ' fill="var(--oro)"/>' +
    '<path d="M8 9 V81 M42 9 V81" stroke="var(--oro-oscuro)" stroke-width="3"/></svg>',
    // Una bola del mundo antigua.
    '<svg class="est-adorno est-adorno-serie" viewBox="0 0 70 100" style="height:46%">' +
    '<circle cx="35" cy="40" r="26" fill="var(--piel-1)" stroke="var(--oro)" stroke-width="2"/>' +
    '<path d="M22 28 C30 24 34 34 42 30 C48 28 50 38 44 44 C38 48 30 44 26 50 C20 46 18 34 22 28Z"' +
    ' fill="var(--oro-oscuro)" opacity=".8"/>' +
    '<path d="M9 40 A26 26 0 0 0 61 40" fill="none" stroke="var(--oro)" stroke-width="3"/>' +
    '<path d="M35 66 V86 M20 90 H50" stroke="var(--oro)" stroke-width="4" stroke-linecap="round"/></svg>',
];

// Lo más reciente arriba; lo que no tiene fecha, al final, y entre
// iguales, lo que se apuntó después primero.
function ordenarEst(lista) {
    return lista.slice().sort((a, b) => {
        if (!a.fecha !== !b.fecha) {
            return a.fecha ? -1 : 1;
        }
        const dif = (b.fecha ? b.fecha.getTime() : 0) - (a.fecha ? a.fecha.getTime() : 0);
        return dif || a.indice - b.indice;
    });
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
            ? `<p class="est-numeros-vacio">En ${escapeEst(EST.anyo)} todavía no he terminado nada.</p>`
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
                (c.original.recomendado
                    ? '<p class="est-ficha-reco"><span aria-hidden="true">♥</span> Lo recomiendo: está también en ' +
                      '<a href="/web/recomendaciones/recomendaciones.html">recomendaciones</a>.</p>'
                    : "") +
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

// Quien pide menos movimiento no ve gifs moviéndose: cada adorno del
// JSON se pinta en un lienzo con su primer fotograma y se queda quieto.
function quietosSiHaceFaltaEst(caja) {
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        return;
    }
    caja.querySelectorAll("img[data-est-adorno]").forEach((img) => {
        const congelar = () => {
            try {
                const lienzo = document.createElement("canvas");
                lienzo.width = img.naturalWidth;
                lienzo.height = img.naturalHeight;
                lienzo.getContext("2d").drawImage(img, 0, 0);
                lienzo.className = img.className;
                lienzo.style.height = img.style.height;
                if (img.alt) {
                    lienzo.setAttribute("role", "img");
                    lienzo.setAttribute("aria-label", img.alt);
                }
                img.replaceWith(lienzo);
            } catch (error) {
                img.hidden = true;
            }
        };
        if (img.complete && img.naturalWidth) {
            congelar();
        } else {
            img.loading = "eager";
            img.addEventListener("load", congelar, { once: true });
        }
    });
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
