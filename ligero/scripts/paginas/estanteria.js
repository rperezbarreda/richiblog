/* Copia sin comentarios. La escribe actualizar-cabeceras.py: no se edita.
   fuente: /scripts/paginas/estanteria.js
*/
const EST_URL = "/datos/mi_rincon/estanteria.json";
const EST_REC_URL = "/datos/mi_rincon/recomendaciones.json";
const EST_TIPO_DE_CATEGORIA = {
    libros: "libro", comics: "cómic", "cómics": "cómic", series: "serie", pelis: "peli",
    anime: "anime", juegos: "juego", musica: "música", "música": "música",
};
const EST_CATEGORIA_DE_TIPO = {
    libro: "libros", "cómic": "libros", serie: "series", peli: "pelis",
    anime: "anime", juego: "juegos", "música": "musica",
};
const EST_TIPOS = [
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
    temporadas: true,
    mezclarAdornos: false,
    recomendaciones: false,
    retos: [],
};
const EST_MADERAS = ["negra", "nogal", "roble", "cerezo", "blanca", "rosa", "salvia"];
const EST_TEMPORADAS = ["nieve", "corazones", "flores", "flores", "flores", "luciernagas",
    "luciernagas", "luciernagas", "hojas", "telaranas", "hojas", "navidad"];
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
    EST.recomendaciones = EST.caja.dataset.estanteriaModo === "recomendaciones";
    try {
        const respuesta = await window.pedirDatos(EST_URL);
        if (!respuesta.ok) {
            throw new Error("La respuesta no fue correcta");
        }
        const datos = await respuesta.json();
        let lista = Array.isArray(datos) ? datos : (datos && datos.cosas) || [];
        if (EST.recomendaciones) {
            lista = await recomendadasEst(lista);
        }
        EST.cosas = lista
            .filter((cosa) => cosa && (cosa.titulo || "").toString().trim())
            .map(prepararCosaEst);
        EST.adornos = ((datos && datos.adornos) || [])
            .filter((a) => a && rutaDeImagenEst(a.imagen));
        EST.temporadas = !(datos && datos.sinTemporadas);
        EST.mezclarAdornos = Boolean(datos && datos.mezclarAdornos);
        EST.retos = ((datos && datos.retos) || []).filter((r) => r && Number(r.meta) > 0 && r.anyo);
        const madera = ((datos && datos.madera) || "").toString().trim();
        if (EST_MADERAS.includes(madera)) {
            document.documentElement.dataset.estMadera = madera;
        }
    } catch (error) {
        EST.caja.innerHTML = EST.recomendaciones
            ? '<p class="entries-error">No se han podido cargar las recomendaciones ahora mismo.</p>'
            : '<p class="entries-error">No se ha podido cargar la estantería ahora mismo.</p>';
        return;
    }
    if (EST.cosas.length === 0) {
        EST.caja.innerHTML = EST.recomendaciones
            ? '<p class="entries-empty">Todavía no hay nada aquí.</p>'
            : '<p class="entries-empty">La estantería todavía está vacía.</p>';
        return;
    }
    montarEstanteria();
}
async function recomendadasEst(deLaEstanteria) {
    const respuesta = await window.pedirDatos(EST_REC_URL);
    if (!respuesta.ok) {
        throw new Error("La respuesta no fue correcta");
    }
    const bloques = await respuesta.json();
    const cosas = [];
    (Array.isArray(bloques) ? bloques : []).forEach((bloque) => {
        if (!bloque) {
            return;
        }
        const categoria = ((bloque.clave || "").toString().trim() ||
            (bloque.nombre || "").toString().trim().replace(/\.[^.]*$/, "")).toLowerCase();
        (bloque.cosas || []).forEach((r) => {
            if (!r || !(r.titulo || "").toString().trim()) {
                return;
            }
            cosas.push({
                titulo: r.titulo,
                de: r.autor || "",
                anyo: r.anyo || "",
                tipo: EST_TIPO_DE_CATEGORIA[categoria] || "libro",
                categoria,
                resena: r.texto || "",
                sinopsis: r.sinopsis || "",
                portada: r.imagen || "",
                alt: r.alt || "",
                enlace: r.enlace || "",
                enlaceTexto: /^enlace a /i.test(r.enlaceTexto || "") ? "" : r.enlaceTexto || "",
                entrada: r.entrada || "",
                idioma: r.idioma || "",
                imprescindible: Boolean(r.imprescindible),
                como: r.como || "",
                plataforma: r.plataforma || "",
            });
        });
    });
    const yaEsta = (titulo) => cosas.some((c) => c.titulo.toString().trim().toLowerCase() === titulo);
    deLaEstanteria.filter((c) => c && c.recomendado && (c.titulo || "").toString().trim()).forEach((c) => {
        const titulo = c.titulo.toString().trim().toLowerCase();
        if (!yaEsta(titulo)) {
            cosas.push(Object.assign({}, c, {
                categoria: EST_CATEGORIA_DE_TIPO[c.tipo] || "libros",
                imprescindible: Number(String(c.nota || "").replace(",", ".")) >= 5,
            }));
        }
    });
    return cosas;
}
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
        busca: quitarTildesEst([cosa.titulo, cosa.de, cosa.sinopsis, cosa.resena].join(" ")),
    };
}
function montarEstanteria() {
    const ahora = String(new Date().getFullYear());
    const enCurso = EST.anyo === ahora ? EST.cosas.filter((c) => c.estado === "en curso") : [];
    const atajos = EST.recomendaciones
        ? ""
        : '<div class="est-atajos" role="navigation" aria-label="Más de la estantería">' +
          '<a class="est-atajo" href="/web/en_lo_que_ando/en_lo_que_ando.html">' +
          '<span aria-hidden="true">⏳</span> en lo que ando</a>' +
          '<button class="est-atajo" type="button" data-est-azar hidden>' +
          '<span aria-hidden="true">🎲</span> ¿qué empiezo ahora?</button>' +
          '<span class="est-atajos-anyos"><span class="est-atajos-nombre" id="est-atajos-anyos">histórico:</span>' +
          '<span class="est-atajos-lista" role="group" aria-labelledby="est-atajos-anyos">' +
          anyosDeEst().map((a) =>
              `<a class="est-atajo" href="/web/estanteria/${a === ahora ? "estanteria" : a}.html"` +
              `${a === EST.anyo ? ' aria-current="page"' : ""}>${a}</a>`).join("") +
          "</span></span></div>";
    const lateral = EST.recomendaciones
        ? ""
        : '<aside class="est-lateral" aria-label="El año">' +
          (enCurso.length ? ventanaEst("ahora_mismo.log", "est-ahora", ahoraDeEst(enCurso)) : "") +
          ventanaEst("resumen_" + EST.anyo + ".dat", "est-resumen",
              '<div class="est-numeros" data-est-numeros></div>') +
          "</aside>";
    EST.caja.innerHTML =
        atajos +
        `<div class="est-columnas${lateral ? " con-lateral" : ""}">` +
        lateral +
        '<div class="est-principal">' +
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
        '<div class="est-baldas" data-est-baldas></div>' +
        "</div>" +
        "</div>";
    document.dispatchEvent(new CustomEvent("ventanas:actualizar"));
    EST.caja.addEventListener("click", alPulsarEst);
    EST.caja.querySelector("[data-est-busca]").addEventListener("input", (evento) => {
        EST.busca = quitarTildesEst(evento.target.value);
        pintarEst();
    });
    pintarEst();
}
function queEmpiezoEst() {
    const libros = [...EST.caja.querySelectorAll("#est-pendientes [data-est-ficha]")];
    if (!libros.length) {
        return;
    }
    const elegido = libros[Math.floor(Math.random() * libros.length)];
    EST.caja.querySelectorAll(".est-elegido-azar").forEach((x) => x.classList.remove("est-elegido-azar"));
    elegido.classList.add("est-elegido-azar");
    const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    elegido.scrollIntoView({ block: "center", behavior: quieto ? "auto" : "smooth" });
    setTimeout(() => abrirFichaEst(EST.cosas[Number(elegido.dataset.estFicha)], elegido), quieto ? 0 : 700);
}
function alPulsarEst(evento) {
    if (evento.target.closest("[data-est-azar]")) {
        queEmpiezoEst();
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
function anyosDeEst() {
    const anyos = new Set([String(new Date().getFullYear())]);
    EST.cosas.forEach((c) => {
        if (c.fecha) {
            anyos.add(String(c.fecha.getFullYear()));
        }
    });
    return [...anyos].sort().reverse();
}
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
function delAnyoEst(c) {
    if (!c.fecha) {
        return EST.anyo === String(new Date().getFullYear());
    }
    return String(c.fecha.getFullYear()) === EST.anyo;
}
function pintarEst() {
    const delAnyo = EST.recomendaciones ? EST.cosas : EST.cosas.filter(delAnyoEst);
    if (!EST.recomendaciones) {
        pintarNumerosEst(delAnyo);
    }
    let lista = delAnyo.filter((c) =>
        (!EST.tipo || c.tipo === EST.tipo) &&
        (!EST.busca || EST.busca.split(/\s+/).every((p) => c.busca.includes(p)))
    );
    let pendientes = [];
    if (!EST.recomendaciones) {
        lista = ordenarEst(lista);
        pendientes = lista.filter((c) => c.estado === "pendiente");
        lista = lista.filter((c) => c.estado !== "pendiente");
        if (EST.anyo !== String(new Date().getFullYear())) {
            pendientes = [];
        }
    }
    const azar = EST.caja.querySelector("[data-est-azar]");
    if (azar) {
        azar.hidden = pendientes.length < 2;
    }
    const cuenta = EST.caja.querySelector("[data-est-cuenta]");
    const total = lista.length + pendientes.length;
    cuenta.textContent = total === 1 ? "1 cosa" : `${total} cosas`;
    const baldas = EST.caja.querySelector("[data-est-baldas]");
    if (total === 0) {
        baldas.innerHTML = '<p class="entries-empty">Nada por aquí con esos filtros.</p>';
        return;
    }
    const grupos = [];
    if (EST.recomendaciones) {
        lista.forEach((c) => {
            const grupo = grupos.find((g) => g.nombre === c.original.categoria);
            if (grupo) {
                grupo.cosas.push(c);
            } else {
                grupos.push({ nombre: c.original.categoria, mes: -1, cosas: [c] });
            }
        });
    }
    for (const c of EST.recomendaciones ? [] : lista) {
        const nombre = c.fecha
            ? EST_MESES[c.fecha.getMonth()]
            : "sin fecha";
        const ultimo = grupos[grupos.length - 1];
        if (ultimo && ultimo.nombre === nombre) {
            ultimo.cosas.push(c);
        } else {
            grupos.push({ nombre, mes: c.fecha ? c.fecha.getMonth() : -1, cosas: [c] });
        }
    }
    if (pendientes.length) {
        grupos.push({ nombre: "por empezar", mes: -1, cosas: pendientes, pendientes: true });
    }
    baldas.innerHTML = grupos.map(baldaDeEst).join("");
    quietosSiHaceFaltaEst(baldas);
}
function baldaDeEst(g, numero) {
    const temporada = EST.temporadas && g.mes >= 0 ? EST_TEMPORADAS[g.mes] : "";
    return (
        `<section class="est-balda${temporada ? " est-temporada-" + temporada : ""}` +
        `${g.pendientes ? ' est-balda-pendientes" id="est-pendientes' : ""}">` +
        (g.nombre ? `<h2 class="est-balda-titulo">${escapeEst({ musica: "música", comics: "cómics" }[g.nombre] || g.nombre)}` +
            ` <span class="est-balda-cuantas">${g.cosas.length}</span></h2>` : "") +
        `<ul class="est-repisa">${temporadaDeEst(temporada)}${repisaDeEst(g.cosas, numero || 0, g.mes)}</ul>` +
        "</section>"
    );
}
function temporadaDeEst(temporada) {
    if (!temporada) {
        return "";
    }
    const dentro = EST_DIBUJOS_TEMPORADA[temporada] ? EST_DIBUJOS_TEMPORADA[temporada]() : "";
    return `<li class="est-temporada" aria-hidden="true">${dentro}</li>`;
}
function caenEst(clase, cuantas, dibujo) {
    let html = "";
    for (let i = 0; i < cuantas; i++) {
        const izquierda = (i * 37 + 11) % 97;
        const retraso = -((i * 2.3) % 11).toFixed(1);
        const duracion = 9 + (i * 1.7) % 6;
        const tam = 10 + (i * 5) % 9;
        html += `<span class="${clase}" style="left:${izquierda}%;top:${(i * 29) % 80}%;` +
            `animation-delay:${retraso}s;animation-duration:${duracion.toFixed(1)}s;width:${tam}px;height:${tam}px">` +
            dibujo(i) + "</span>";
    }
    return html;
}
const EST_COPO = '<svg viewBox="0 0 20 20"><g stroke="var(--nieve)" stroke-width="1.6" stroke-linecap="round">' +
    '<path d="M10 1V19M2.2 5.5L17.8 14.5M2.2 14.5L17.8 5.5"/>' +
    '<path d="M7.5 2.5L10 4.5L12.5 2.5M7.5 17.5L10 15.5L12.5 17.5"/></g></svg>';
const EST_HOJA = (i) => `<svg viewBox="0 0 20 20"><path d="M3 17C3 8 9 3 18 2C17 11 12 17 3 17Z"` +
    ` fill="var(--otono-${i % 3})" stroke="var(--linea)" stroke-width="1"/>` +
    '<path d="M3 17L13 7" stroke="var(--linea)" stroke-width="1"/></svg>';
const EST_TELARANA = '<svg viewBox="0 0 100 100"><g fill="none" stroke="var(--telarana)" stroke-width="1.1">' +
    '<path d="M0 0L100 0M0 0L96 30M0 0L80 62M0 0L54 88M0 0L22 100M0 0L0 100"/>' +
    '<path d="M28 0Q24 7 27 8Q22 15 24 19Q16 22 15 27Q8 27 6 29Q3 29 0 28"/>' +
    '<path d="M56 0Q49 13 53 16Q44 29 48 38Q33 43 31 53Q17 53 12 58Q6 57 0 56"/>' +
    '<path d="M84 0Q75 20 80 25Q66 45 72 57Q50 65 46 80Q26 80 18 87Q9 85 0 84"/></g></svg>';
const EST_ARANA = '<svg viewBox="0 0 30 60"><path d="M15 0V34" stroke="var(--telarana)" stroke-width="1"/>' +
    '<g stroke="var(--linea)" stroke-width="1.6" fill="none" stroke-linecap="round">' +
    '<path d="M11 40L3 34M11 43L2 43M11 46L3 52M19 40L27 34M19 43L28 43M19 46L27 52"/></g>' +
    '<ellipse cx="15" cy="44" rx="6" ry="7" fill="var(--linea)"/><circle cx="15" cy="36" r="4" fill="var(--linea)"/>' +
    '<circle cx="13.5" cy="35.5" r="1" fill="var(--pocion)"/><circle cx="16.5" cy="35.5" r="1" fill="var(--pocion)"/></svg>';
const EST_ENREDADERA = '<svg viewBox="0 0 80 220"><path d="M6 0C22 30 4 60 20 90C34 118 10 150 24 180C30 196 22 208 26 220"' +
    ' fill="none" stroke="var(--hoja-oscura)" stroke-width="2.5"/>' +
    '<g fill="var(--hoja)" stroke="var(--linea)" stroke-width="1">' +
    '<path d="M14 22C26 16 34 22 34 30C24 32 16 28 14 22Z"/><path d="M12 52C2 46 -2 54 2 60C8 62 12 58 12 52Z"/>' +
    '<path d="M20 86C32 80 40 86 40 94C30 96 22 92 20 86Z"/><path d="M18 122C6 118 4 126 8 132C14 134 18 130 18 122Z"/>' +
    '<path d="M22 158C34 152 42 158 42 166C32 168 24 164 22 158Z"/><path d="M24 196C14 192 12 200 16 206C22 208 24 204 24 196Z"/></g>' +
    '<g fill="var(--cristal)" stroke="var(--linea)" stroke-width="1">' +
    '<circle cx="36" cy="36" r="5"/><circle cx="4" cy="70" r="4.5"/><circle cx="42" cy="104" r="5"/><circle cx="30" cy="176" r="4.5"/></g>' +
    '<g fill="var(--oro)"><circle cx="36" cy="36" r="1.8"/><circle cx="4" cy="70" r="1.6"/>' +
    '<circle cx="42" cy="104" r="1.8"/><circle cx="30" cy="176" r="1.6"/></g></svg>';
function guirnaldaEst(cosa) {
    let cosas = "";
    for (let i = 0; i < 9; i++) {
        const x = 20 + i * 45;
        const y = 8 + Math.sin((i / 8) * Math.PI) * 26;
        cosas += cosa(x, y, i);
    }
    return '<svg class="est-guirnalda" viewBox="0 0 400 50">' +
        '<path d="M0 4Q200 66 400 4" fill="none" stroke="var(--linea)" stroke-width="1.5"/>' + cosas + "</svg>";
}
const EST_DIBUJOS_TEMPORADA = {
    nieve: () => '<span class="est-nieve-baldas"></span>' + caenEst("est-cae est-copo", 14, () => EST_COPO),
    navidad: () => '<span class="est-nieve-baldas"></span>' +
        guirnaldaEst((x, y, i) => `<path d="M${x} ${y} v4" stroke="var(--linea)" stroke-width="2"/>` +
            `<ellipse class="est-bombilla" cx="${x}" cy="${y + 10}" rx="4.5" ry="6.5" fill="var(--luz-${i % 4})"` +
            ` stroke="var(--linea)" stroke-width="1" style="animation-delay:${-(i % 4) * 0.5}s"/>`) +
        caenEst("est-cae est-copo", 8, () => EST_COPO),
    corazones: () => guirnaldaEst((x, y) =>
        `<path d="M${x} ${y + 14}C${x - 9} ${y + 7} ${x - 7} ${y - 2} ${x} ${y + 3}` +
        `C${x + 7} ${y - 2} ${x + 9} ${y + 7} ${x} ${y + 14}Z" fill="var(--pocion)" stroke="var(--linea)" stroke-width="1"/>`),
    flores: () => `<span class="est-enredadera est-enredadera-izq">${EST_ENREDADERA}</span>` +
        `<span class="est-enredadera est-enredadera-der">${EST_ENREDADERA}</span>`,
    luciernagas: () => caenEst("est-luciernaga", 12, () => ""),
    hojas: () => caenEst("est-cae est-hoja", 12, EST_HOJA),
    telaranas: () => `<span class="est-telarana est-telarana-izq">${EST_TELARANA}</span>` +
        `<span class="est-telarana est-telarana-der">${EST_TELARANA}</span>` +
        `<span class="est-arana">${EST_ARANA}</span>`,
};
function comoEstaEst(c) {
    const pedido = (c.original.como || "").toString().trim();
    if (["lomo", "portada", "tumbado", "inclinado"].includes(pedido)) {
        return pedido;
    }
    const tienePortada = Boolean(rutaDeImagenEst(c.original.portada));
    if (EST.recomendaciones) {
        return tienePortada && c.original.imprescindible ? "portada" : "lomo";
    }
    return tienePortada && (c.nota >= 4.5 || c.original.recomendado) ? "portada" : "lomo";
}
function huellaEst(texto) {
    let h = 2166136261;
    for (const letra of String(texto)) {
        h = Math.imul(h ^ letra.charCodeAt(0), 16777619);
    }
    return Math.abs(h);
}
function repisaDeEst(cosas, numero, mes) {
    const trozos = [];
    let adornos = 0;
    let visto = 0;
    gruposDeSagaEst(cosas).forEach((grupo) => {
        if (grupo.saga) {
            trozos.push(
                `<li class="est-hueco est-hueco-saga" role="group" aria-label="Saga ${escapeEst(grupo.saga)}">` +
                `<ul class="est-saga">${librosDeEst(grupo.cosas).join("")}</ul>` +
                `<span class="est-saga-cartel" aria-hidden="true">${escapeEst(grupo.saga)}</span></li>`
            );
        } else {
            trozos.push(...librosDeEst(grupo.cosas));
        }
        grupo.cosas.forEach(() => {
            const i = visto++;
            if (i % 5 === 3 || (i === cosas.length - 1 && cosas.length >= 7)) {
                trozos.push(adornoDeEst(numero * 7 + i, mes, adornos === 0));
                adornos++;
            }
        });
    });
    if (!adornos && cosas.length >= 2) {
        trozos.push(adornoDeEst(numero * 7, mes, true));
    }
    return trozos.join("");
}
function librosDeEst(cosas) {
    const trozos = [];
    let monton = [];
    const soltarMonton = () => {
        if (monton.length) {
            trozos.push('<li class="est-hueco est-hueco-monton"><ul class="est-monton">' +
                monton.map(tumbadoDeEst).join("") + "</ul></li>");
            monton = [];
        }
    };
    cosas.forEach((c) => {
        const como = comoEstaEst(c);
        if (como === "tumbado") {
            monton.push(c);
            return;
        }
        soltarMonton();
        trozos.push(como === "portada" ? deFrenteDeEst(c) : lomoDeEst(c, como === "inclinado"));
    });
    soltarMonton();
    return trozos;
}
function sagaDeEst(c) {
    return (c.original.saga || "").toString().trim();
}
function gruposDeSagaEst(cosas) {
    const cuantos = {};
    cosas.forEach((c) => {
        const s = sagaDeEst(c).toLowerCase();
        if (s) {
            cuantos[s] = (cuantos[s] || 0) + 1;
        }
    });
    const grupos = [];
    const vistas = {};
    cosas.forEach((c) => {
        const saga = sagaDeEst(c);
        const clave = saga.toLowerCase();
        if (!saga || cuantos[clave] < 2) {
            const ultimo = grupos[grupos.length - 1];
            if (ultimo && !ultimo.saga) {
                ultimo.cosas.push(c);
            } else {
                grupos.push({ saga: "", cosas: [c] });
            }
            return;
        }
        if (!vistas[clave]) {
            vistas[clave] = { saga, cosas: [] };
            grupos.push(vistas[clave]);
        }
        vistas[clave].cosas.push(c);
    });
    grupos.forEach((g) => {
        if (g.saga) {
            g.cosas.sort((a, b) => (Number(a.original.tomo) || 999) - (Number(b.original.tomo) || 999));
        }
    });
    return grupos;
}
function nombreParaLeerEst(c) {
    return [
        c.titulo + (c.de ? ", de " + c.de : "") +
            (plataformaDeEst(c) ? ", en " + EST_PLATAFORMAS[plataformaDeEst(c)] : ""),
        c.nota ? String(c.nota).replace(".", ",") + " de 5 estrellas" : "",
        c.estado === "terminado" ? "" : c.estado,
        c.original.recomendado ? "lo recomiendo" : "",
    ].filter(Boolean).join(". ");
}
function fondoSeguroEst(ruta) {
    return /^\/[\w./-]+$/.test(ruta) ? ruta : "";
}
const EST_FORMATO_DE_TIPO = {
    libro: "libro", "cómic": "libro",
    peli: "caja", serie: "caja", anime: "caja",
    juego: "juego",
    "música": "vinilo",
};
const EST_PLATAFORMAS = {
    switch: "Nintendo Switch",
    playstation: "PlayStation",
    xbox: "Xbox",
    pc: "PC",
    retro: "Retro",
};
function formatoDeEst(c) {
    return EST_FORMATO_DE_TIPO[c.tipo] || "libro";
}
function bandaDeEst(c) {
    if (c.tipo === "juego") {
        return EST_PLATAFORMAS[plataformaDeEst(c)] || "Videojuego";
    }
    return { peli: "Película", serie: "Serie", anime: "Anime" }[c.tipo] || "";
}
function plataformaDeEst(c) {
    const p = (c.original.plataforma || "").toString().trim().toLowerCase();
    return Object.prototype.hasOwnProperty.call(EST_PLATAFORMAS, p) ? p : "";
}
function clasesDeFormatoEst(c) {
    const formato = formatoDeEst(c);
    const plataforma = plataformaDeEst(c);
    return ` est-formato-${formato} est-tipo-${c.tipo === "música" ? "musica" : c.tipo === "cómic" ? "comic" : c.tipo}` + (formato === "juego" && plataforma ? ` est-plataforma-${plataforma}` : "");
}
function lomoDeEst(c, inclinado) {
    const h = huellaEst(c.titulo + c.de);
    const formato = formatoDeEst(c);
    const [ancho, alto] = {
        libro: [28 + (h % 19), 76 + ((h >> 5) % 25)],
        caja: [18 + (h % 5), 84 + ((h >> 5) % 5)],
        juego: [18 + (h % 4), 80 + ((h >> 5) % 4)],
        vinilo: [10 + (h % 4), 94],
    }[formato];
    const tono = (h >> 10) % 6;
    const adorno = (h >> 13) % 5;
    const apoyado = !inclinado && formato === "libro" && (h >> 17) % 9 === 0;
    const fondo = fondoSeguroEst(rutaDeImagenEst(c.original.portada));
    const estilo = `width:${ancho}px;height:${alto}%` +
        (fondo ? `;--portada:url('${escapeEst(fondo)}');--tira:${20 + (h % 61)}%` : "");
    const clases = (formato === "libro" && !fondo ? ` est-tono-${tono} est-dibujo-${adorno}` : "") +
        (fondo ? " con-portada" : "") + (apoyado ? " est-apoyado" : "") + (inclinado ? " est-inclinado" : "");
    const tipo = tipoDeEst(c.tipo);
    return (
        '<li class="est-hueco">' +
        `<button class="est-libro est-lomo-libro${clasesDeFormatoEst(c)}${clases}"` +
        ` type="button" data-est-ficha="${c.indice}" style="${estilo}"` +
        ` aria-label="${escapeEst(nombreParaLeerEst(c))}" title="${escapeEst(c.titulo)}">` +
        (formato === "caja" || formato === "juego"
            ? `<span class="est-banda" aria-hidden="true">${tipo[2]}</span>` : "") +
        (c.estado === "en curso" ? '<span class="est-cinta" aria-hidden="true"></span>' : "") +
        `<span class="est-lomo-texto" aria-hidden="true"${idiomaDeEst(c)}>${escapeEst(c.titulo)}</span>` +
        (c.original.recomendado ? '<span class="est-lomo-reco" aria-hidden="true">♥</span>' : "") +
        "</button></li>"
    );
}
function deFrenteDeEst(c) {
    const h = huellaEst(c.titulo);
    const formato = formatoDeEst(c);
    const alto = { libro: 84 + (h % 17), caja: 86 + (h % 5), juego: 82 + (h % 4), vinilo: 72 + (h % 6) }[formato];
    const banda = bandaDeEst(c);
    return (
        '<li class="est-hueco">' +
        `<button class="est-libro est-de-frente${clasesDeFormatoEst(c)}" type="button" data-est-ficha="${c.indice}"` +
        ` style="height:${alto}%" aria-label="${escapeEst(nombreParaLeerEst(c))}" title="${escapeEst(c.titulo)}">` +
        (formato === "vinilo" ? '<span class="est-disco" aria-hidden="true"></span>' : "") +
        portadaDeEst(c, "est-de-frente-portada") +
        (banda && formato !== "libro" && formato !== "vinilo"
            ? `<span class="est-banda-frente" aria-hidden="true">${escapeEst(banda)}</span>` : "") +
        (c.estado === "en curso" ? '<span class="est-cinta" aria-hidden="true"></span>' : "") +
        "</button></li>"
    );
}
function tumbadoDeEst(c) {
    const h = huellaEst(c.titulo + "tumbado");
    const formato = formatoDeEst(c);
    const fondo = fondoSeguroEst(rutaDeImagenEst(c.original.portada));
    const [ancho, alto] = formato === "libro" ? [92 + (h % 38), 20 + ((h >> 6) % 9)]
        : formato === "vinilo" ? [150, 10] : [122, 17];
    return (
        "<li>" +
        `<button class="est-libro est-tumbado${clasesDeFormatoEst(c)}` +
        `${fondo ? " con-portada" : formato === "libro" ? " est-tono-" + (h % 6) : ""}"` +
        ` type="button" data-est-ficha="${c.indice}"` +
        ` style="width:${ancho}px;height:${alto}px` +
        `${fondo ? `;--portada:url('${escapeEst(fondo)}');--tira:${20 + (h % 61)}%` : ""}"` +
        ` aria-label="${escapeEst(nombreParaLeerEst(c))}" title="${escapeEst(c.titulo)}">` +
        `<span class="est-tumbado-texto" aria-hidden="true">${escapeEst(c.titulo)}</span>` +
        "</button></li>"
    );
}
function adornoDeEst(n, mes, primero) {
    const mios = EST.adornos.filter((a) => !a.mes || Number(a.mes) === mes + 1);
    const delMes = mios.filter((a) => a.mes);
    if (primero && delMes.length) {
        return adornoMioEst(delMes[n % delMes.length]);
    }
    if (mios.length && !(EST.mezclarAdornos && n % 2)) {
        return adornoMioEst(mios[Math.floor(EST.mezclarAdornos ? n / 2 : n) % mios.length]);
    }
    const dibujo = EST_ADORNOS_DE_SERIE[n % EST_ADORNOS_DE_SERIE.length];
    return `<li class="est-hueco est-hueco-adorno" aria-hidden="true">${dibujo}</li>`;
}
function adornoMioEst(a) {
    const alto = Math.max(15, Math.min(100, parseInt(a.alto, 10) || 45));
    const alt = (a.alt || "").toString().trim();
    return (
        `<li class="est-hueco est-hueco-adorno"${alt ? "" : ' aria-hidden="true"'}>` +
        `<img class="est-adorno" src="${escapeEst(rutaDeImagenEst(a.imagen))}" alt="${escapeEst(alt)}"` +
        ` style="height:${alto}%" loading="lazy" decoding="async" data-est-adorno>` +
        "</li>"
    );
}
const EST_ADORNOS_DE_SERIE = [
    '<svg class="est-adorno est-adorno-serie" viewBox="0 0 70 100" style="height:56%">' +
    '<rect x="8" y="88" width="54" height="9" rx="2" fill="var(--piel-3)" stroke="var(--linea)" stroke-width="1.5"/>' +
    '<path d="M35 86 V50" stroke="var(--hoja-oscura)" stroke-width="2.5"/>' +
    '<path d="M35 68 C24 66 18 56 20 48 C30 50 35 58 35 68Z" fill="var(--hoja)" stroke="var(--linea)" stroke-width="1.2"/>' +
    '<path d="M35 62 C46 60 52 50 50 42 C40 44 35 52 35 62Z" fill="var(--hoja)" stroke="var(--linea)" stroke-width="1.2"/>' +
    '<path d="M35 52 C30 46 30 38 35 32 C40 38 40 46 35 52Z" fill="var(--hoja-oscura)" stroke="var(--linea)" stroke-width="1.2"/>' +
    '<ellipse cx="35" cy="86" rx="16" ry="3" fill="var(--hoja-oscura)"/>' +
    '<path d="M12 88 V40 C12 22 22 12 35 12 C48 12 58 22 58 40 V88" fill="var(--cristal)" fill-opacity=".35"' +
    ' stroke="var(--cristal-oscuro)" stroke-width="2"/>' +
    '<circle cx="35" cy="9" r="4" fill="var(--cristal)" stroke="var(--cristal-oscuro)" stroke-width="1.5"/>' +
    '<path d="M19 42 C19 30 25 22 31 20" stroke="var(--perla)" stroke-width="2.5" fill="none" opacity=".7"' +
    ' stroke-linecap="round"/></svg>',
    '<svg class="est-adorno est-adorno-serie" viewBox="0 0 80 60" style="height:26%">' +
    '<path d="M6 44 C14 58 66 58 74 44 C60 50 20 50 6 44Z" fill="var(--cristal-oscuro)" stroke="var(--linea)" stroke-width="1.5"/>' +
    '<path d="M6 40 C6 16 22 4 40 4 C58 4 74 16 74 40 C62 34 18 34 6 40Z" fill="var(--hueso)" stroke="var(--linea)" stroke-width="1.5"/>' +
    '<path d="M40 7 V34 M28 9 L22 35 M52 9 L58 35 M18 15 L11 37 M62 15 L69 37" stroke="var(--oro-oscuro)" stroke-width="1.2"/>' +
    '<circle cx="40" cy="45" r="7" fill="var(--perla)" stroke="var(--linea)" stroke-width="1.2"/>' +
    '<circle cx="37.5" cy="42.5" r="2" fill="#fff"/></svg>',
    '<svg class="est-adorno est-adorno-serie" viewBox="0 0 70 80" style="height:38%">' +
    '<path d="M22 78 L18 30 L28 14 L36 30 L34 78Z" fill="var(--cristal)" stroke="var(--linea)" stroke-width="1.5"/>' +
    '<path d="M28 15 V78" stroke="var(--cristal-oscuro)" stroke-width="1.2"/>' +
    '<path d="M36 78 L36 40 L46 26 L54 40 L52 78Z" fill="var(--cristal)" stroke="var(--linea)" stroke-width="1.5"/>' +
    '<path d="M46 27 V78" stroke="var(--cristal-oscuro)" stroke-width="1.2"/>' +
    '<path d="M6 78 L8 54 L15 46 L22 56 L22 78Z" fill="var(--cristal-oscuro)" stroke="var(--linea)" stroke-width="1.5"/>' +
    '<path d="M52 78 L54 60 L60 54 L66 62 L64 78Z" fill="var(--cristal-oscuro)" stroke="var(--linea)" stroke-width="1.5"/></svg>',
    '<svg class="est-adorno est-adorno-serie" viewBox="0 0 60 90" style="height:40%">' +
    '<path d="M22 40 V30 H38 V40 C50 44 56 54 56 64 C56 80 44 88 30 88 C16 88 4 80 4 64 C4 54 10 44 22 40Z"' +
    ' fill="var(--perla)" fill-opacity=".5" stroke="var(--linea)" stroke-width="1.5"/>' +
    '<path d="M6 64 C12 60 20 66 30 62 C40 58 48 64 54 62 C55 78 44 86 30 86 C16 86 6 78 6 64Z" fill="var(--pocion)"/>' +
    '<rect x="20" y="24" width="20" height="7" rx="2" fill="var(--piel-3)" stroke="var(--linea)" stroke-width="1.2"/>' +
    '<path d="M30 22 C26 14 16 16 18 8 C20 2 28 4 30 9 C32 4 40 2 42 8 C44 16 34 14 30 22Z" fill="var(--pocion)"' +
    ' stroke="var(--linea)" stroke-width="1.2"/>' +
    '<path d="M12 56 C14 50 18 47 22 46" stroke="#fff" stroke-width="2.5" fill="none" opacity=".7" stroke-linecap="round"/></svg>',
    '<svg class="est-adorno est-adorno-serie" viewBox="0 0 60 80" style="height:34%">' +
    '<ellipse cx="30" cy="22" rx="18" ry="20" fill="var(--llama)" opacity=".15"/>' +
    '<g class="est-llama"><path d="M30 8 C35 16 35 22 30 27 C25 22 25 16 30 8Z" fill="var(--llama)"/>' +
    '<path d="M30 16 C32 20 32 23 30 25 C28 23 28 20 30 16Z" fill="#fff3c4"/></g>' +
    '<path d="M30 27 V34" stroke="var(--linea)" stroke-width="1.5"/>' +
    '<path d="M8 34 H52 L49 76 H11Z" fill="var(--pocion)" stroke="var(--linea)" stroke-width="1.5"/>' +
    '<path d="M9 35 H51 L50 46 H10Z" fill="var(--perla)" fill-opacity=".55"/>' +
    '<ellipse cx="30" cy="34" rx="22" ry="3" fill="var(--cera)" stroke="var(--linea)" stroke-width="1.2"/>' +
    '<path d="M15 42 V70" stroke="#fff" stroke-width="2.5" opacity=".5" stroke-linecap="round"/></svg>',
    '<svg class="est-adorno est-adorno-serie" viewBox="0 0 90 50" style="height:22%">' +
    '<path d="M8 38 C6 22 18 10 34 12 C44 13 50 20 56 24 L86 36 C70 40 60 42 52 40 C44 46 20 48 8 38Z"' +
    ' fill="var(--hueso)" stroke="var(--linea)" stroke-width="1.5"/>' +
    '<circle cx="30" cy="26" r="7" fill="var(--linea)"/>' +
    '<path d="M52 40 L80 37" stroke="var(--linea)" stroke-width="1.2"/>' +
    '<path d="M14 40 C18 44 26 46 34 45" stroke="var(--oro-oscuro)" stroke-width="1" fill="none"/></svg>',
    '<svg class="est-adorno est-adorno-serie" viewBox="0 0 50 100" style="height:52%">' +
    '<path d="M25 30 C24 50 27 66 25 80" stroke="var(--hoja-oscura)" stroke-width="2" fill="none"/>' +
    '<path d="M25 55 C16 54 12 46 14 40 C22 42 25 48 25 55Z" fill="var(--hoja)" stroke="var(--linea)" stroke-width="1.2"/>' +
    '<path d="M26 64 C34 62 38 54 36 48 C29 50 26 56 26 64Z" fill="var(--hoja)" stroke="var(--linea)" stroke-width="1.2"/>' +
    '<circle cx="25" cy="20" r="14" fill="var(--pocion)" stroke="var(--linea)" stroke-width="1.5"/>' +
    '<path d="M25 11 C31 11 33 17 29 21 C26 24 20 22 20 18 C20 15 23 14 25 16" stroke="var(--linea)" stroke-width="1.2" fill="none"/>' +
    '<path d="M13 24 C17 30 22 32 28 31 M37 22 C35 28 32 31 28 31" stroke="var(--linea)" stroke-width="1.1" fill="none"/>' +
    '<path d="M14 76 H36 L33 98 H17Z" fill="var(--cristal)" fill-opacity=".5" stroke="var(--linea)" stroke-width="1.5"/></svg>',
    '<svg class="est-adorno est-adorno-serie" viewBox="0 0 70 80" style="height:40%">' +
    '<rect x="3" y="3" width="64" height="74" rx="3" fill="var(--oro)" stroke="var(--linea)" stroke-width="1.5"/>' +
    '<rect x="11" y="11" width="48" height="58" fill="var(--hueso)" stroke="var(--oro-oscuro)" stroke-width="1.5"/>' +
    '<path d="M35 26 C28 16 14 18 16 30 C17 36 24 38 33 38 C24 40 20 48 24 54 C28 58 33 52 35 44' +
    ' C37 52 42 58 46 54 C50 48 46 40 37 38 C46 38 53 36 54 30 C56 18 42 16 35 26Z"' +
    ' fill="var(--piel-2)" stroke="var(--linea)" stroke-width="1.2"/>' +
    '<path d="M35 24 V50" stroke="var(--linea)" stroke-width="2.5" stroke-linecap="round"/></svg>',
];
function ordenarEst(lista) {
    const mes = (d) => d ? d.getFullYear() * 12 + d.getMonth() : 0;
    return lista.slice().sort((a, b) => {
        if (!a.fecha !== !b.fecha) {
            return a.fecha ? -1 : 1;
        }
        if (mes(a.fecha) !== mes(b.fecha)) {
            return mes(b.fecha) - mes(a.fecha);
        }
        const oa = Number(a.original.orden) || 0;
        const ob = Number(b.original.orden) || 0;
        if (!oa !== !ob) {
            return oa ? 1 : -1;
        }
        if (oa && ob && oa !== ob) {
            return oa - ob;
        }
        const dif = (b.fecha ? b.fecha.getTime() : 0) - (a.fecha ? a.fecha.getTime() : 0);
        return dif || a.indice - b.indice;
    });
}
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
    const alt = escapeEst((c.original.alt || "").toString().trim());
    return `<img class="${clase}" src="${escapeEst(ruta)}" alt="${alt}" loading="lazy" decoding="async">`;
}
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
function pintarNumerosEst(delAnyo) {
    const caja = EST.caja.querySelector("[data-est-numeros]");
    const hechas = delAnyo.filter((c) => c.estado === "terminado");
    const media = (lista) => {
        const conNota = lista.filter((c) => c.nota);
        return conNota.length ? conNota.reduce((suma, c) => suma + c.nota, 0) / conNota.length : 0;
    };
    const coma = (n) => n.toFixed(1).replace(".", ",");
    const total = media(hechas);
    const filas = EST_TIPOS.map((t) => {
        const suyas = hechas.filter((c) => c.tipo === t[0]);
        const enCurso = delAnyo.filter((c) => c.tipo === t[0] && c.estado === "en curso").length;
        if (!suyas.length && !enCurso) {
            return "";
        }
        const suMedia = media(suyas);
        return (
            '<li class="est-categoria">' +
            `<span class="est-categoria-nombre"><span aria-hidden="true">${t[2]}</span> ${escapeEst(t[1])}</span>` +
            `<span class="est-categoria-cuenta">${suyas.length}</span>` +
            '<span class="est-categoria-extra">' +
            (suMedia ? `<span class="visually-hidden">nota media </span><span aria-hidden="true">★</span> ${coma(suMedia)}` : "") +
            (enCurso ? `<span class="est-categoria-curso">${enCurso} ${escapeEst(t[3])}</span>` : "") +
            "</span></li>"
        );
    }).join("");
    caja.innerHTML =
        retosDeEst(hechas) +
        '<ul class="est-numeros-lista">' +
        `<li class="est-numero est-numero-total"><span class="est-numero-cifra">${hechas.length}</span>` +
        `<span class="est-numero-nombre">${hechas.length === 1 ? "terminada" : "terminadas"}</span></li>` +
        (total
            ? `<li class="est-numero"><span class="est-numero-cifra">${coma(total)}</span>` +
              `<span class="est-numero-nombre">nota media ${estrellasDeEst(Math.round(total * 2) / 2)}</span></li>`
            : "") +
        "</ul>" +
        (filas ? `<ul class="est-categorias" aria-label="Por categorías">${filas}</ul>` : "") +
        (hechas.length === 0
            ? `<p class="est-numeros-vacio">En ${escapeEst(EST.anyo)} todavía no he terminado nada.</p>`
            : "");
}
function retosDeEst(hechas) {
    const retos = EST.retos.filter((r) => String(r.anyo).trim() === EST.anyo);
    if (!retos.length) {
        return "";
    }
    return (
        '<ul class="est-retos">' +
        retos.map((r) => {
            const meta = Math.round(Number(r.meta));
            const tipo = EST_TIPOS.find((t) => t[0] === r.tipo);
            const llevo = hechas.filter((c) => !tipo || c.tipo === tipo[0]).length;
            const que = tipo ? tipo[1] : "cosas";
            const hecho = llevo >= meta;
            const por = Math.min(100, Math.round((llevo / meta) * 100));
            return (
                `<li class="est-reto${hecho ? " est-reto-hecho" : ""}">` +
                `<span class="est-reto-titulo"><span aria-hidden="true">${tipo ? tipo[2] : "🏁"}</span> ` +
                `reto ${escapeEst(EST.anyo)}: ${meta} ${escapeEst(que)}</span>` +
                '<span class="est-reto-barra" aria-hidden="true">' +
                `<span class="est-reto-lleno" style="width:${por}%"></span></span>` +
                `<span class="est-reto-cuenta">${llevo} de ${meta}` +
                (hecho ? " · ¡conseguido! ✨" : ` · ${por}%`) + "</span>" +
                "</li>"
            );
        }).join("") +
        "</ul>"
    );
}
function abrirFichaEst(c, boton) {
    if (!c || !window.ventanaModal) {
        return;
    }
    window.ventanaModal.abrir({
        titulo: nombreDeArchivoEst(c.titulo) + ".txt",
        clase: "modal-estanteria",
        devolverA: boton,
        llenar: (cuerpo) => {
            cuerpo.innerHTML = fichaDeEst(c);
        },
    });
}
function fichaDeEst(c) {
    const tipo = tipoDeEst(c.tipo);
    const fechas = fechasDeEst(c);
    const plataforma = formatoDeEst(c) === "juego" ? plataformaDeEst(c) : "";
    const sinopsis = textoEnParrafosEst(c.original.sinopsis);
    const resena = textoEnParrafosEst(c.original.resena);
    const botones = botonInfoEst(c.original) + botonEntradaEst(c.original);
    return (
        `<article class="est-ficha${clasesDeFormatoEst(c)}">` +
        '<div class="est-ficha-cabecera">' +
        `<div class="est-ficha-marco">${portadaDeEst(c, "est-ficha-portada")}</div>` +
        '<div class="est-ficha-datos">' +
        `<p class="est-ficha-tipo"><span aria-hidden="true">${tipo[2]}</span> ${escapeEst(c.tipo)}` +
        (plataforma ? ` · ${escapeEst(EST_PLATAFORMAS[plataforma])}` : "") +
        (EST.recomendaciones
            ? (c.original.imprescindible ? " · ★ imprescindible" : " · recomendado")
            : ` · ${escapeEst(c.estado)}`) + "</p>" +
        `<h2 class="est-ficha-titulo"${idiomaDeEst(c)}>${escapeEst(c.titulo)}</h2>` +
        (c.de || c.original.anyo
            ? `<p class="est-ficha-de">${escapeEst([c.de, c.original.anyo].filter(Boolean).join(" · "))}</p>`
            : "") +
        (sagaDeEst(c)
            ? `<p class="est-ficha-saga"><span aria-hidden="true">📚</span> ${escapeEst(sagaDeEst(c))}` +
              (Number(c.original.tomo) ? ` · tomo ${escapeEst(String(c.original.tomo))}` : "") + "</p>"
            : "") +
        notaDeFichaEst(c) +
        (fechas ? `<p class="est-ficha-fechas">${fechas}</p>` : "") +
        progresoDeFichaEst(c, tipo) +
        (c.original.recomendado && !EST.recomendaciones
            ? '<p class="est-ficha-reco"><span aria-hidden="true">♥</span> Lo recomiendo: está también en ' +
              '<a href="/web/recomendaciones/recomendaciones.html">recomendaciones</a>.</p>'
            : "") +
        (botones ? `<div class="est-ficha-botones">${botones}</div>` : "") +
        "</div>" +
        "</div>" +
        (sinopsis ? apartadoDeFichaEst("est-ficha-sinopsis", "De qué va", sinopsis) : "") +
        apartadoDeFichaEst("est-ficha-resena", EST.recomendaciones ? "Por qué lo recomiendo" : "Lo que pienso",
            resena || '<p class="est-ficha-sin">Sin reseña (todavía).</p>') +
        "</article>"
    );
}
function apartadoDeFichaEst(clase, titulo, dentro) {
    return (
        `<section class="est-ficha-apartado ${clase}">` +
        `<h3 class="est-ficha-apartado-titulo"><span aria-hidden="true">❧</span> ${escapeEst(titulo)}</h3>` +
        dentro +
        "</section>"
    );
}
function textoEnParrafosEst(texto) {
    const limpio = (texto === null || texto === undefined ? "" : texto.toString()).trim();
    return limpio
        ? limpio.split(/\n\s*\n/).map((p) => `<p>${escapeEst(p.trim()).replace(/\n/g, "<br>")}</p>`).join("")
        : "";
}
function notaDeFichaEst(c) {
    if (!c.nota) {
        return "";
    }
    const cifra = escapeEst(String(c.nota).replace(".", ","));
    return (
        '<div class="est-ficha-nota">' +
        '<span class="est-ficha-nota-titulo">mi nota</span>' +
        estrellasDeEst(c.nota, true) +
        `<span class="est-ficha-nota-cifra" aria-hidden="true">${cifra}<small>/5</small></span>` +
        "</div>"
    );
}
function progresoDeFichaEst(c, tipo) {
    if (c.progreso === null || c.estado !== "en curso") {
        return "";
    }
    return (
        '<p class="est-ficha-progreso"><span class="est-barra" aria-hidden="true">' +
        `<span class="est-barra-llena" style="width:${c.progreso}%"></span></span>` +
        `<span>${escapeEst(tipo[3])}: ${Math.round(c.progreso)}%</span></p>`
    );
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
const EST_WEBS = [
    ["imdb.com", "IMDb"], ["filmaffinity.com", "FilmAffinity"], ["letterboxd.com", "Letterboxd"],
    ["themoviedb.org", "TMDB"], ["justwatch.com", "JustWatch"], ["goodreads.com", "Goodreads"],
    ["storygraph", "StoryGraph"], ["casadellibro.com", "Casa del Libro"], ["tebeosfera.com", "Tebeosfera"],
    ["steampowered.com", "Steam"], ["gog.com", "GOG"], ["itch.io", "itch.io"], ["nintendo.", "Nintendo eShop"],
    ["playstation.com", "PlayStation Store"], ["xbox.com", "Xbox"], ["backloggd.com", "Backloggd"],
    ["howlongtobeat.com", "HowLongToBeat"], ["myanimelist.net", "MyAnimeList"], ["anilist.co", "AniList"],
    ["spotify.com", "Spotify"], ["bandcamp.com", "Bandcamp"], ["discogs.com", "Discogs"],
    ["wikipedia.org", "Wikipedia"],
];
function botonInfoEst(cosa) {
    const ruta = rutaSeguraEst(cosa.enlace);
    if (!/^https?:\/\//i.test(ruta)) {
        return "";
    }
    let nombre = (cosa.enlaceTexto || "").toString().trim();
    if (!nombre) {
        let sitio = "";
        try {
            sitio = new URL(ruta).hostname.replace(/^www\./, "");
        } catch (error) {
            return "";
        }
        const conocida = EST_WEBS.find((web) => sitio.includes(web[0]));
        nombre = "Ver en " + (conocida ? conocida[1] : sitio);
    }
    return (
        `<a class="est-ficha-boton est-ficha-boton-info" href="${escapeEst(ruta)}" target="_blank" rel="noopener noreferrer">` +
        `${escapeEst(nombre)}</a>`
    );
}
function botonEntradaEst(cosa) {
    let ruta = rutaSeguraEst(cosa.entrada);
    if (!/^\/(?!\/)/.test(ruta)) {
        const viejo = rutaSeguraEst(cosa.enlace);
        ruta = /^\/(?!\/)/.test(viejo) ? viejo : "";
    }
    if (!ruta) {
        return "";
    }
    return (
        `<a class="est-ficha-boton est-ficha-boton-entrada" href="${escapeEst(ruta)}">` +
        '<span aria-hidden="true">✒</span> Leer mi opinión en el blog</a>'
    );
}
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
function rutaSeguraEst(url) {
    const limpia = (url === null || url === undefined ? "" : url.toString()).trim();
    if (/^\/(?!\/)/.test(limpia) || /^https?:\/\//i.test(limpia)) {
        return limpia;
    }
    return "";
}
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
