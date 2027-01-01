// =========================================
// EL EDITOR DE LA WEB — las fichas
// =========================================
// Lo que vive en un JSON de datos/ y llevaban las herramientas de
// 1-publicar con preguntas: los recursos de rol, los NPC y el botín, las
// recomendaciones, «en lo que ando», las palabras del reto y las fotos de
// los gatos. Cada una es una COLECCIÓN (las describe
// editor_web.colecciones: sus partes, sus casillas y de qué tipo es cada
// una), y aquí se pinta igual para todas:
// la lista de fichas, y al elegir una, sus casillas debajo.
//
// Lo que se cambia se queda aquí hasta «Guardar», que manda la colección
// entera; el servidor la mezcla con lo que había (lo que no tiene casilla
// se respeta), la escribe y pasa lo que toque (el buscador, la línea de
// tiempo…), con su barra de progreso.
//
// También la vista de LAS IMÁGENES Y REPASAR: traer una imagen, repasar el
// sitio y volver a generarlo.

const estadoFichas = { colecciones: [], campanas: [], sitios: [], col: null, id: "", campana: "", elegidas: {},
    cambiado: false, guardando: false, filtros: {}, grupos: {}, pestanas: {}, paginas: {},
    // Los filtros de la estantería (año, tipo, estado): con muchas cosas,
    // para no tener que pasar páginas y páginas.
    estFiltros: null };

// El emoji de cada colección en su botón grande (solo de adorno: el lector
// lee el título). Una nueva sin emoji aquí sale con 📋.
const EMOJIS_DE_COLECCIONES = {
    rol: "🎒", npcs: "👥", campana: "📜", misiones: "📌", botin: "🗡️", dinero: "💰", "imagenes-campana": "🖼️", "documentos-campana": "📃", personajes: "🧙",
    recomendaciones: "⭐", estanteria: "📚", "en-lo-que-ando": "📝", gatos: "🐱", reto: "🗓️", recetas: "🍳",
    "compendio-conjuros": "✨", "compendio-objetos": "🎁", "compendio-rasgos": "🧬",
    "compendio-acciones": "⚔️", "reglas-dnd": "📚",
};

async function cargarColeccionesWeb() {
    const datos = await pedirEditor("/api/web/colecciones");
    if (datos.error) {
        avisarEditor(datos.error, true);
        return;
    }
    estadoFichas.colecciones = datos.colecciones;
    estadoFichas.campanas = datos.campanas;
    estadoFichas.sitios = datos.sitios;
    // Un botón grande por colección, en su apartado (Rol, Mi rincón,
    // escribir).
    // Detrás de los botones que ya trae la rejilla (los de escribir una
    // entrada, crear una página…): esos no se tocan.
    document.querySelectorAll("[data-fichas-de]").forEach((caja) => {
        // Uno o varios apartados («rol personajes»), en ese orden.
        const apartados = caja.getAttribute("data-fichas-de").split(/\s+/);
        caja.querySelectorAll(".es-coleccion").forEach((b) => b.remove());
        apartados.flatMap((a) => datos.colecciones.filter((c) => c.apartado === a)).forEach((c) => {
            const b = crearEditor("button", "grande es-coleccion");
            b.type = "button";
            const titulo = crearEditor("span", "grande-titulo");
            const emoji = crearEditor("span", "grande-emoji", EMOJIS_DE_COLECCIONES[c.id] || "📋");
            emoji.setAttribute("aria-hidden", "true");
            titulo.appendChild(emoji);
            titulo.appendChild(document.createTextNode(c.titulo));
            b.appendChild(titulo);
            // En el botón, lo corto; lo largo sale dentro, debajo del título.
            b.appendChild(crearEditor("span", "grande-que", c.corto || c.ayuda));
            b.addEventListener("click", () => abrirFichasWeb(c.id));
            caja.appendChild(b);
        });
    });
    pintarTraerImagenWeb();
}

async function abrirFichasWeb(id, campana) {
    if (estadoFichas.cambiado && estadoFichas.id !== id
        && !window.confirm("Hay cambios sin guardar en " + estadoFichas.col.titulo + ". ¿Salir igualmente?")) {
        return;
    }
    const meta = estadoFichas.colecciones.find((c) => c.id === id);
    let clave = campana || "";
    if (meta && meta.por_campana && !clave) {
        clave = estadoFichas.campana || (estadoFichas.campanas[0] || {}).clave || "";
    }
    const col = await pedirEditor("/api/web/coleccion?id=" + encodeURIComponent(id) + "&campana=" + encodeURIComponent(clave));
    if (col.error) {
        avisarEditor(col.error, true);
        return;
    }
    estadoFichas.cambiado = false;
    ponerFichasWeb(col, true);
    irAEditor("fichas");
}

function ponerFichasWeb(col, deCero) {
    const antes = estadoFichas.id;
    estadoFichas.col = col;
    estadoFichas.id = col.id;
    estadoFichas.campana = col.campana || "";
    if (deCero || antes !== col.id) {
        estadoFichas.elegidas = {};
        estadoFichas.filtros = {};
        estadoFichas.grupos = {};
        estadoFichas.pestanas = {};
    }
    $("[data-fichas-titulo]").textContent = col.titulo;
    $("[data-fichas-ayuda]").textContent = col.ayuda + " (En " + col.archivo + ".)";
    const campana = $("#fichas-campana");
    $("[data-fichas-campana-caja]").hidden = !col.por_campana;
    if (col.por_campana) {
        campana.textContent = "";
        estadoFichas.campanas.forEach((c) => {
            const o = document.createElement("option");
            o.value = c.clave;
            o.textContent = c.nombre;
            campana.appendChild(o);
        });
        campana.value = col.campana;
    }
    const gatos = $("[data-fichas-gatos]");
    gatos.hidden = !col.santuarios;
    if (col.santuarios) {
        const elegir = $("#gatos-santuario");
        elegir.textContent = "";
        col.santuarios.forEach((s) => {
            const o = document.createElement("option");
            o.value = s;
            o.textContent = s;
            elegir.appendChild(o);
        });
    }
    pintarPartesWeb();
}

function pintarPartesWeb(enfocar) {
    const col = estadoFichas.col;
    const caja = $("[data-fichas-partes]");
    caja.textContent = "";
    col.partes_def.forEach((parte) => {
        // Las partes que van DENTRO de otra (la gente, las imágenes y las
        // criaturas de cada personaje) salen en su pestaña de la ficha de
        // ese, no sueltas.
        if (parte.dentro_de && col.partes_def.some((x) => x.id === parte.dentro_de)) {
            return;
        }
        const sec = crearEditor("section", "bloque");
        const idT = "t-parte-" + parte.id;
        sec.setAttribute("aria-labelledby", idT);
        const h2 = crearEditor("h2", "", parte.titulo);
        h2.id = idT;
        sec.appendChild(h2);
        if (parte.ayuda) {
            sec.appendChild(crearEditor("p", "ayuda", parte.ayuda));
        }
        if (parte.tipo === "objeto") {
            const objeto = col.partes[parte.id];
            parte.campos.forEach((c) => casillaDeFichaWeb(sec, objeto, c, "o-" + parte.id, parte, null));
        } else if (parte.vista === "estanteria") {
            pintarEstanteriaWeb(sec, parte);
        } else if (parte.vista === "recomendaciones") {
            pintarRecomendacionesWeb(sec, parte);
        } else {
            pintarListaDeFichasWeb(sec, parte);
        }
        caja.appendChild(sec);
    });
    if (enfocar && document.getElementById(enfocar)) {
        document.getElementById(enfocar).focus();
    }
}

function nombreDeFichaWeb(parte, f) {
    const nombre = String(f[parte.nombre_de] === undefined || f[parte.nombre_de] === null ? "" : f[parte.nombre_de]).trim();
    const opciones = estadoFichas.col.opciones || {};
    const detalle = (parte.detalle || []).map((k) => {
        const v = f[k];
        if (v === undefined || v === null || v === "") {
            return "";
        }
        // Lo que se elige de una lista (el mes, la sesión), con su nombre
        // (las opciones de la colección o las de la propia casilla).
        const casilla = (parte.campos || []).find((c) => c.clave === k);
        const op = (opciones[k] || (casilla && casilla.opciones) || []).find((x) => String(x[0]) === String(v));
        return op ? op[1] : String(v);
    }).filter(Boolean);
    if (f._grupo !== undefined && parte.agrupada) {
        const op = (opciones._grupo || []).find((x) => x[0] === f._grupo);
        detalle.unshift(op ? op[1] : f._grupo);
    }
    // Sin nombre pero con foto (un adorno sin describir): el nombre del archivo.
    const archivo = parte.foto_de && f[parte.foto_de]
        ? String(f[parte.foto_de]).split("/").pop().replace(/\.[^.]+$/, "") : "";
    return { nombre: nombre || archivo || "(sin nombre)", detalle: detalle.join(" · ") };
}

// «soloDe»: solo las de ese grupo (la gente de un personaje, en la
// pestaña de su ficha); y lo que se añada, de ese grupo.
function pintarListaDeFichasWeb(sec, parte, soloDe) {
    const col = estadoFichas.col;
    const fichas = col.partes[parte.id];
    const elegida = estadoFichas.elegidas[parte.id];
    const deAqui = (f) => soloDe === undefined || f._grupo === soloDe;
    const cuantas = fichas.filter(deAqui).length;
    const cuenta = crearEditor("p", "ayuda", cuantas === 1 ? "1 ficha." : cuantas + " fichas.");
    sec.appendChild(cuenta);
    if (parte.subir_varias) {
        subirVariasWeb(sec, parte, fichas);
    }
    let filtro = estadoFichas.filtros[parte.id] || "";
    if (fichas.length > 10) {
        const caja = crearEditor("div", "campo");
        const l = crearEditor("label", "", "Buscar");
        l.htmlFor = "filtro-" + parte.id;
        const i = document.createElement("input");
        i.id = "filtro-" + parte.id;
        i.value = filtro;
        i.autocomplete = "off";
        caja.appendChild(l);
        caja.appendChild(i);
        sec.appendChild(caja);
        i.addEventListener("input", () => {
            estadoFichas.filtros[parte.id] = i.value;
            pintarPartesWeb("filtro-" + parte.id);
            const nuevo = document.getElementById("filtro-" + parte.id);
            if (nuevo) {
                nuevo.setSelectionRange(nuevo.value.length, nuevo.value.length);
            }
        });
        filtro = sinTildesWeb(filtro);
    }
    // Por grupos (los NPC: la caravana, Sirevia…): un desplegable para ver
    // solo los de uno y, con «todos», la lista partida por grupos, como en
    // la página (quien está en dos sale en los dos).
    const porGrupos = parte.por_grupos;
    const gruposDe = (f) => String(f[porGrupos] || "").split(",").map((g) => g.trim()).filter(Boolean);
    let grupo = "";
    let grupos = [];
    if (porGrupos) {
        grupos = ((col.opciones || {})[porGrupos] || []).map((x) => String(x[0]));
        fichas.forEach((f) => gruposDe(f).forEach((g) => {
            if (!grupos.includes(g)) {
                grupos.push(g);
            }
        }));
        grupo = estadoFichas.grupos[parte.id] || "";
        if (grupo && !grupos.includes(grupo)) {
            grupo = "";
        }
        const caja = crearEditor("div", "campo");
        const l = crearEditor("label", "", "Qué grupo");
        l.htmlFor = "grupo-" + parte.id;
        const elegir = document.createElement("select");
        elegir.id = "grupo-" + parte.id;
        [["", "Todos, por grupos"]].concat(grupos.map((g) => {
            const cuantos = fichas.filter((f) => gruposDe(f).includes(g)).length;
            return [g, g + " (" + cuantos + ")"];
        })).concat(fichas.some((f) => !gruposDe(f).length) ? [["-", "Sin grupo"]] : []).forEach(([v, t]) => {
            const o = document.createElement("option");
            o.value = v;
            o.textContent = t;
            elegir.appendChild(o);
        });
        elegir.value = estadoFichas.grupos[parte.id] === "-" ? "-" : grupo;
        grupo = elegir.value;
        caja.appendChild(l);
        caja.appendChild(elegir);
        sec.appendChild(caja);
        elegir.addEventListener("change", () => {
            estadoFichas.grupos[parte.id] = elegir.value;
            pintarPartesWeb("grupo-" + parte.id);
        });
    }
    const vistos = new Set();
    const ul = crearEditor("ul", "fichas-lista" + (parte.foto_de ? " fichas-galeria" : ""));
    const pintarUna = (f, i, lista) => {
        if (!deAqui(f)) {
            return;
        }
        const { nombre, detalle } = nombreDeFichaWeb(parte, f);
        if (filtro && !sinTildesWeb(nombre + " " + detalle).includes(filtro)) {
            return;
        }
        const li = document.createElement("li");
        const b = crearEditor("button", "ficha-boton");
        b.type = "button";
        // La misma ficha en dos grupos: el id, solo la primera vez.
        if (!vistos.has(i)) {
            b.id = "ficha-" + parte.id + "-" + i;
            vistos.add(i);
        }
        b.setAttribute("aria-pressed", elegida === i ? "true" : "false");
        const foto = f._foto || (parte.foto_de && f[parte.foto_de]);
        if (foto) {
            const img = document.createElement("img");
            img.src = foto;
            img.alt = "";
            img.loading = "lazy";
            b.appendChild(img);
        }
        b.appendChild(crearEditor("span", "ficha-nombre", nombre));
        if (detalle) {
            b.appendChild(crearEditor("span", "ficha-detalle", detalle));
        }
        b.addEventListener("click", () => {
            estadoFichas.elegidas[parte.id] = elegida === i ? undefined : i;
            pintarPartesWeb(elegida === i ? "ficha-" + parte.id + "-" + i : "ficha-editor-" + parte.id);
        });
        li.appendChild(b);
        lista.appendChild(li);
    };
    if (porGrupos && !grupo) {
        // Todos, partidos por grupo: un título y su lista cada uno.
        grupos.concat([""]).forEach((g) => {
            const suyas = fichas.map((f, i) => [f, i]).filter(([f]) => (g ? gruposDe(f).includes(g) : !gruposDe(f).length));
            if (!suyas.length) {
                return;
            }
            const h = crearEditor("h3", "fichas-grupo", (g || "Sin grupo") + " (" + suyas.length + ")");
            const lista = crearEditor("ul", "fichas-lista");
            suyas.forEach(([f, i]) => pintarUna(f, i, lista));
            if (lista.children.length) {
                sec.appendChild(h);
                sec.appendChild(lista);
            }
        });
    } else if (parte.por_estado) {
        // Por cómo van (las misiones): arriba lo pendiente (sin estado) y
        // debajo el histórico (completadas y fallidas), cada uno con su
        // título y su lista.
        const clave = parte.por_estado;
        const todas = fichas.map((f, i) => [f, i]);
        [["Pendientes", todas.filter(([f]) => !f[clave])],
            ["El histórico: completadas y fallidas", todas.filter(([f]) => f[clave])]].forEach(([titulo, suyas]) => {
            sec.appendChild(crearEditor("h3", "fichas-grupo", titulo + " (" + suyas.length + ")"));
            if (!suyas.length) {
                sec.appendChild(crearEditor("p", "ayuda", "Nada todavía."));
                return;
            }
            const lista = crearEditor("ul", "fichas-lista");
            suyas.forEach(([f, i]) => pintarUna(f, i, lista));
            sec.appendChild(lista);
        });
    } else {
        fichas.forEach((f, i) => {
            if (porGrupos && (grupo === "-" ? gruposDe(f).length : !gruposDe(f).includes(grupo))) {
                return;
            }
            pintarUna(f, i, ul);
        });
        sec.appendChild(ul);
    }
    if (!parte.fijas) {
        const anadir = crearEditor("button", "", "Añadir");
        anadir.type = "button";
        anadir.setAttribute("aria-label", "Añadir a «" + parte.titulo + "»");
        anadir.addEventListener("click", () => {
            const nueva = {};
            parte.campos.forEach((c) => {
                nueva[c.clave] = c.tipo === "si-no" ? false : (c.hoy ? estadoFichas.hoy || "" : "");
                if (c.tipo === "elegir" && !c.libre && c.obligatorio) {
                    const op = (estadoFichas.col.opciones[c.clave] || c.opciones || [])[0];
                    nueva[c.clave] = op ? op[0] : "";
                }
            });
            if (parte.agrupada) {
                nueva._grupo = soloDe !== undefined ? soloDe : ((estadoFichas.col.opciones._grupo || [])[0] || [""])[0];
            }
            if (parte.nuevas_arriba) {
                fichas.unshift(nueva);
                estadoFichas.elegidas[parte.id] = 0;
            } else {
                fichas.push(nueva);
                estadoFichas.elegidas[parte.id] = fichas.length - 1;
            }
            estadoFichas.cambiado = true;
            estadoFichas.filtros[parte.id] = "";
            pintarPartesWeb("ficha-editor-" + parte.id);
        });
        sec.appendChild(anadir);
    }
    if (elegida !== undefined && fichas[elegida] && deAqui(fichas[elegida])) {
        pintarFichaWeb(sec, parte, fichas, elegida);
        // Partida por grupos (o por cómo van), la ficha se abre debajo de
        // su grupo (el primero en el que sale), no al final de todo.
        const suyo = (porGrupos && !grupo) || parte.por_estado
            ? sec.querySelector("#ficha-" + parte.id + "-" + elegida) : null;
        const editor = sec.querySelector(".ficha-editor");
        if (suyo && editor) {
            suyo.closest("ul").after(editor);
        }
    }
}

// Subir varias imágenes de una vez (parte.subir_varias: {campo, sitio}):
// cada una, una ficha nueva con su imagen; lo demás se rellena después.
function subirVariasWeb(sec, parte, fichas) {
    const caja = crearEditor("div", "subir subir-varias");
    const archivo = document.createElement("input");
    archivo.type = "file";
    archivo.accept = "image/*";
    archivo.multiple = true;
    archivo.id = "subir-varias-" + parte.id;
    const l = crearEditor("label", "boton", "＋ Subir imágenes (puedes elegir varias)");
    l.htmlFor = archivo.id;
    caja.appendChild(archivo);
    caja.appendChild(l);
    sec.appendChild(caja);
    archivo.addEventListener("change", async () => {
        const elegidos = Array.from(archivo.files || []);
        archivo.value = "";
        let bien = 0;
        for (const [n, elegido] of elegidos.entries()) {
            avisarEditor("Trayendo la imagen " + (n + 1) + " de " + elegidos.length + "…");
            const hecha = await subirImagenWeb({ files: [elegido] }, parte.subir_varias.sitio, {},
                elegido.name.replace(/\.[^.]+$/, ""));
            if (!hecha || hecha.error) {
                avisarEditor((hecha && hecha.error) || "No se pudo traer " + elegido.name, true);
                continue;
            }
            const nueva = {};
            parte.campos.forEach((c) => {
                nueva[c.clave] = c.tipo === "si-no" ? false : "";
            });
            nueva[parte.subir_varias.campo] = hecha.ruta;
            fichas.push(nueva);
            bien++;
        }
        if (!bien) {
            return;
        }
        estadoFichas.cambiado = true;
        estadoFichas.elegidas[parte.id] = fichas.length - 1;
        pintarPartesWeb("ficha-editor-" + parte.id);
        avisarEditor(bien === 1 ? "Imagen lista. Se apunta al guardar." : bien + " imágenes listas. Se apuntan al guardar.");
    });
}

function pintarFichaWeb(sec, parte, fichas, i) {
    const f = fichas[i];
    const caja = crearEditor("fieldset", "ficha-editor");
    const leyenda = crearEditor("legend", "", nombreDeFichaWeb(parte, f).nombre);
    leyenda.id = "ficha-editor-" + parte.id;
    leyenda.tabIndex = -1;
    caja.appendChild(leyenda);
    const foto = f._foto || (parte.foto_de && f[parte.foto_de]);
    if (foto) {
        const img = document.createElement("img");
        img.src = foto;
        img.alt = "";
        img.className = "ficha-foto";
        caja.appendChild(img);
    }
    // Las casillas que solo valen para unas fichas (c.si: {"tipo":
    // ["pergaminos"]}, lo de un pergamino en el botín) salen y se esconden
    // según lo elegido; lo escrito en ellas se queda.
    const condicionadas = [];
    const cumple = (si) => Object.entries(si).every(([k, valores]) => valores.includes(String(f[k] || "")));
    const mirarCondiciones = () => condicionadas.forEach(([sitio, c]) => {
        sitio.hidden = !cumple(c.si);
    });
    // POR PESTAÑAS (parte.pestanas): las casillas de «siempre» arriba y,
    // debajo, una pestaña por cosa; solo se pintan las casillas de la
    // elegida (lo escrito en las demás se queda en la ficha).
    let campos = parte.campos;
    let panel = caja;
    let pestana = null;
    // Las pestañas que solo valen para unas fichas (p.si: las de D&D, solo
    // con D&D; la «hoja», con los demás sistemas).
    const pestanas = (parte.pestanas || []).filter((p) => !p.si || cumple(p.si));
    if (pestanas.length) {
        const siempre = parte.siempre || [];
        const repartidas = new Set(parte.pestanas.flatMap((p) => p.campos || []).concat(siempre));
        const ids = pestanas.map((p) => p.id);
        const activa = ids.includes(estadoFichas.pestanas[parte.id]) ? estadoFichas.pestanas[parte.id] : ids[0];
        pestana = pestanas.find((p) => p.id === activa);
        const suyas = new Set(pestana.campos || []);
        parte.campos.filter((c) => siempre.includes(c.clave) && (!c.si || cumple(c.si)))
            .forEach((c) => casillaDeFichaWeb(caja, f, c, "f-" + parte.id + "-" + i, parte, null));
        const lista = crearEditor("div", "ficha-pestanas");
        lista.setAttribute("role", "tablist");
        lista.setAttribute("aria-label", "Partes de la ficha de " + nombreDeFichaWeb(parte, f).nombre);
        const botones = pestanas.map((p, n) => {
            const b = crearEditor("button", "ficha-pestana");
            b.type = "button";
            b.id = "pestana-" + parte.id + "-" + p.id;
            b.setAttribute("role", "tab");
            b.setAttribute("aria-controls", "panel-" + parte.id);
            b.setAttribute("aria-selected", p.id === activa ? "true" : "false");
            b.tabIndex = p.id === activa ? 0 : -1;
            const emoji = crearEditor("span", "ficha-pestana-emoji", p.emoji || "");
            emoji.setAttribute("aria-hidden", "true");
            b.appendChild(emoji);
            b.appendChild(document.createTextNode(p.texto));
            const ir = (cual) => {
                estadoFichas.pestanas[parte.id] = pestanas[cual].id;
                pintarPartesWeb("pestana-" + parte.id + "-" + pestanas[cual].id);
            };
            b.addEventListener("click", () => ir(n));
            b.addEventListener("keydown", (e) => {
                const ultimo = pestanas.length - 1;
                const a = { ArrowRight: n === ultimo ? 0 : n + 1, ArrowLeft: n === 0 ? ultimo : n - 1, Home: 0,
                    End: ultimo }[e.key];
                if (a !== undefined) {
                    e.preventDefault();
                    ir(a);
                }
            });
            lista.appendChild(b);
            return b;
        });
        caja.appendChild(lista);
        panel = crearEditor("div", "ficha-panel");
        panel.id = "panel-" + parte.id;
        panel.setAttribute("role", "tabpanel");
        panel.setAttribute("aria-labelledby", botones[ids.indexOf(activa)].id);
        caja.appendChild(panel);
        campos = parte.campos.filter((c) => suyas.has(c.clave) || (activa === ids[0] && !repartidas.has(c.clave)));
    }
    campos.forEach((c) => {
        let dentro = panel;
        if (c.si) {
            dentro = crearEditor("div", "");
            condicionadas.push([dentro, c]);
            panel.appendChild(dentro);
        }
        const antes = c.clave === "sistema" ? String(f.sistema || "") : null;
        casillaDeFichaWeb(dentro, f, c, "f-" + parte.id + "-" + i, parte, () => {
        mirarCondiciones();
        // Otro sistema de juego: lo vacío, con su plantilla, y las
        // pestañas que le tocan (el foco se queda en el sistema).
        if (antes !== null && String(f.sistema || "") !== antes) {
            const plantilla = (parte.plantillas || {})[f.sistema] || {};
            Object.entries(plantilla).forEach(([k, v]) => {
                if (!String(f[k] || "").trim()) {
                    f[k] = v;
                }
            });
            pintarPartesWeb("f-" + parte.id + "-" + i + "-sistema");
            return;
        }
        leyenda.textContent = nombreDeFichaWeb(parte, f).nombre;
        const boton = document.getElementById("ficha-" + parte.id + "-" + i);
        if (boton) {
            const { nombre, detalle } = nombreDeFichaWeb(parte, f);
            boton.querySelector(".ficha-nombre").textContent = nombre;
            const d = boton.querySelector(".ficha-detalle");
            if (d) {
                d.textContent = detalle;
            }
        }
    });
    });
    mirarCondiciones();
    // Una pestaña con otra parte dentro (la gente, las fotos, las
    // criaturas de este personaje): su lista, solo con las suyas.
    if (pestana && pestana.parte) {
        const hija = estadoFichas.col.partes_def.find((x) => x.id === pestana.parte);
        if (hija) {
            const grupo = personajeDeFichaWeb(f);
            const guardado = ((estadoFichas.col.opciones || {})._grupo || []).some((x) => x[0] === grupo);
            const zona = crearEditor("div", "ficha-hija");
            zona.appendChild(crearEditor("h3", "fichas-grupo", hija.titulo));
            if (hija.ayuda) {
                zona.appendChild(crearEditor("p", "ayuda", hija.ayuda));
            }
            if (guardado) {
                pintarListaDeFichasWeb(zona, hija, grupo);
            } else {
                zona.appendChild(crearEditor("p", "ayuda", "Guarda primero el personaje (Ctrl+S) para poder"
                    + " añadirle esto."));
            }
            panel.appendChild(zona);
        }
    }
    const fila = crearEditor("div", "fila");
    const boton = (texto, ayuda, alPulsar) => {
        const b = crearEditor("button", "", texto);
        b.type = "button";
        b.setAttribute("aria-label", ayuda);
        b.addEventListener("click", alPulsar);
        fila.appendChild(b);
    };
    const nombre = nombreDeFichaWeb(parte, f).nombre;
    boton("↑ Subir", "Subir «" + nombre + "» en la lista", () => {
        if (i > 0) {
            [fichas[i - 1], fichas[i]] = [fichas[i], fichas[i - 1]];
            estadoFichas.elegidas[parte.id] = i - 1;
            estadoFichas.cambiado = true;
            pintarPartesWeb("ficha-editor-" + parte.id);
        }
    });
    boton("↓ Bajar", "Bajar «" + nombre + "» en la lista", () => {
        if (i < fichas.length - 1) {
            [fichas[i + 1], fichas[i]] = [fichas[i], fichas[i + 1]];
            estadoFichas.elegidas[parte.id] = i + 1;
            estadoFichas.cambiado = true;
            pintarPartesWeb("ficha-editor-" + parte.id);
        }
    });
    if (!parte.fijas) {
        boton("Quitar", "Quitar «" + nombre + "»", () => {
            if (!window.confirm("¿Quitar «" + nombre + "»? (No se borra de verdad hasta que guardes.)")) {
                return;
            }
            fichas.splice(i, 1);
            estadoFichas.elegidas[parte.id] = undefined;
            estadoFichas.cambiado = true;
            pintarPartesWeb("t-parte-" + parte.id);
        });
    }
    boton("Cerrar", "Cerrar la ficha de «" + nombre + "»", () => {
        estadoFichas.elegidas[parte.id] = undefined;
        pintarPartesWeb("ficha-" + parte.id + "-" + i);
    });
    caja.appendChild(fila);
    sec.appendChild(caja);
}

// UNA CASILLA, según su tipo. Lo que se escribe va derecho a la ficha.
function casillaDeFichaWeb(dentro, f, c, base, parte, alCambiar) {
    const id = base + "-" + c.clave.replace(/\W/g, "");
    const opciones = (estadoFichas.col.opciones || {})[c.clave] || c.opciones || [];
    const cambiar = (valor) => {
        f[c.clave] = valor;
        estadoFichas.cambiado = true;
        if (alCambiar) {
            alCambiar();
        }
    };
    const valor = f[c.clave] === undefined || f[c.clave] === null ? "" : f[c.clave];
    const ayuda = c.ayuda || "";
    if (c.tipo === "ver") {
        if (c.foto) {
            return;
        }
        const p = crearEditor("p", "ficha-ver");
        p.appendChild(crearEditor("strong", "", c.nombre + ": "));
        p.appendChild(document.createTextNode(String(valor || "—")));
        dentro.appendChild(p);
        return;
    }
    if (c.tipo === "si-no") {
        const l = crearEditor("label", "opcion campo-si-no");
        const casilla = document.createElement("input");
        casilla.type = "checkbox";
        casilla.id = id;
        casilla.checked = !!valor;
        casilla.addEventListener("change", () => cambiar(casilla.checked));
        l.appendChild(casilla);
        l.appendChild(document.createTextNode(" " + c.nombre));
        dentro.appendChild(l);
        return;
    }
    if (c.tipo === "varios") {
        // Varias casillas (las opciones), y el valor es la lista de las
        // marcadas: «Lo que NO se enseña» de uno de mis personajes.
        const grupo = crearEditor("fieldset", "opciones campo campo-varios");
        grupo.appendChild(crearEditor("legend", "", c.nombre));
        if (ayuda) {
            const p = crearEditor("p", "ayuda", ayuda);
            p.id = id + "-ayuda";
            grupo.setAttribute("aria-describedby", p.id);
            grupo.appendChild(p);
        }
        const marcadas = new Set((Array.isArray(valor) ? valor : []).map(String));
        const casillas = [];
        opciones.forEach(([clave, texto], n) => {
            const l = crearEditor("label", "opcion" + (/^\s/.test(String(texto)) ? " es-dentro" : ""));
            const casilla = document.createElement("input");
            casilla.type = "checkbox";
            casilla.id = id + "-" + n;
            casilla.value = String(clave);
            casilla.checked = marcadas.has(String(clave));
            casilla.addEventListener("change", () => cambiar(casillas.filter((x) => x.checked).map((x) => x.value)));
            casillas.push(casilla);
            l.appendChild(casilla);
            l.appendChild(document.createTextNode(" " + String(texto).trim()));
            grupo.appendChild(l);
        });
        dentro.appendChild(grupo);
        return;
    }
    const nombre = c.nombre;
    if (c.tipo === "accion") {
        // Un botón que hace algo con la ficha (ACCIONES_DE_FICHA), no una
        // casilla: no guarda nada en ella.
        const caja = crearEditor("div", "campo");
        const b = crearEditor("button", "", c.nombre);
        b.type = "button";
        b.id = id;
        b.addEventListener("click", () => (ACCIONES_DE_FICHA[c.accion] || (() => {}))(f, b));
        caja.appendChild(b);
        if (c.ayuda) {
            const p = crearEditor("p", "ayuda", c.ayuda);
            p.id = id + "-ayuda";
            b.setAttribute("aria-describedby", p.id);
            caja.appendChild(p);
        }
        dentro.appendChild(caja);
        return;
    }
    if (c.tipo === "elegir" && !c.libre) {
        const lista = (c.obligatorio ? [] : [["", c.ninguno || "— ninguno —"]]).concat(opciones);
        const el = campoWeb(dentro, id, nombre, { tipo: "elegir", opciones: lista, ayuda, opcional: !c.obligatorio });
        el.value = String(valor);
        if (el.value !== String(valor) && valor !== "") {
            // Un valor que no está en la lista (escrito a mano): se enseña igual.
            const o = document.createElement("option");
            o.value = String(valor);
            o.textContent = String(valor);
            el.appendChild(o);
            el.value = String(valor);
        }
        el.addEventListener("change", () => cambiar(el.value));
        return;
    }
    if (c.tipo === "elegir") {
        const idLista = "lista-" + id;
        datalistWeb(idLista, opciones.map((x) => String(x[0])));
        const el = campoWeb(dentro, id, nombre, { lista: idLista, valor, ayuda, opcional: !c.obligatorio });
        el.addEventListener("input", () => cambiar(el.value));
        return;
    }
    if (c.tipo === "pdf") {
        // Un PDF (la ficha de uno de mis personajes): se sube tal cual a
        // su carpeta y aquí se apunta su ruta, con un enlace para verlo.
        const caja = crearEditor("div", "campo");
        const l = crearEditor("label", "", c.nombre);
        l.htmlFor = id;
        caja.appendChild(l);
        if (ayuda) {
            caja.appendChild(crearEditor("p", "ayuda", ayuda));
        }
        const texto = document.createElement("input");
        texto.id = id;
        texto.value = valor;
        texto.autocomplete = "off";
        texto.spellcheck = false;
        texto.placeholder = "/imagenes/personajes/…/ficha-….pdf";
        caja.appendChild(texto);
        const ver = crearEditor("a", "", "Ver el PDF");
        ver.target = "_blank";
        ver.rel = "noopener";
        const pintarVer = () => {
            ver.hidden = !texto.value.trim();
            ver.href = texto.value.trim() || "#";
        };
        pintarVer();
        texto.addEventListener("input", () => {
            cambiar(texto.value.trim());
            pintarVer();
        });
        const subir = crearEditor("div", "subir");
        const archivo = document.createElement("input");
        archivo.type = "file";
        archivo.accept = "application/pdf,.pdf";
        archivo.id = id + "-subir";
        const ls = crearEditor("label", "boton", "Subir el PDF");
        ls.htmlFor = archivo.id;
        subir.appendChild(archivo);
        subir.appendChild(ls);
        subir.appendChild(ver);
        caja.appendChild(subir);
        archivo.addEventListener("change", async () => {
            const elegido = archivo.files && archivo.files[0];
            if (!elegido) {
                return;
            }
            avisarEditor("Subiendo el PDF…");
            const datos = await new Promise((r) => {
                const lector = new FileReader();
                lector.onload = () => r(lector.result);
                lector.onerror = () => r("");
                lector.readAsDataURL(elegido);
            });
            archivo.value = "";
            const hecho = await pedirEditor("/api/web/personaje/pdf", { personaje: personajeDeFichaWeb(f), datos });
            if (!hecho || hecho.error) {
                avisarEditor((hecho && hecho.error) || "No he podido subirlo.", true);
                return;
            }
            texto.value = hecho.ruta;
            cambiar(hecho.ruta);
            pintarVer();
            avisarEditor("PDF listo: " + hecho.ruta + " (" + hecho.aviso + "). Se apunta al guardar.");
        });
        dentro.appendChild(caja);
        return;
    }
    if (c.tipo === "imagen") {
        const caja = crearEditor("div", "campo");
        const l = crearEditor("label", "", c.nombre);
        l.htmlFor = id;
        caja.appendChild(l);
        if (ayuda) {
            caja.appendChild(crearEditor("p", "ayuda", ayuda));
        }
        const vista = crearEditor("div", "dato-imagen");
        const img = document.createElement("img");
        img.alt = "";
        const pintarVista = () => {
            img.hidden = !f[c.clave];
            if (f[c.clave]) {
                img.src = f[c.clave];
            }
        };
        pintarVista();
        vista.appendChild(img);
        const texto = document.createElement("input");
        texto.id = id;
        texto.value = valor;
        texto.autocomplete = "off";
        texto.spellcheck = false;
        texto.placeholder = "/imagenes/…";
        texto.addEventListener("input", () => {
            cambiar(texto.value.trim());
            pintarVista();
        });
        vista.appendChild(texto);
        const subir = crearEditor("div", "subir");
        const archivo = document.createElement("input");
        archivo.type = "file";
        archivo.accept = "image/*";
        archivo.id = id + "-subir";
        const ls = crearEditor("label", "boton", "Subir una");
        ls.htmlFor = archivo.id;
        subir.appendChild(archivo);
        subir.appendChild(ls);
        vista.appendChild(subir);
        archivo.addEventListener("change", async () => {
            avisarEditor("Trayendo la imagen…");
            const hecha = await subirImagenWeb(archivo, c.sitio, { campana: estadoFichas.campana,
                personaje: personajeDeFichaWeb(f) },
                String(f[parte.nombre_de] || c.nombre));
            archivo.value = "";
            if (!hecha) {
                return;
            }
            if (hecha.error) {
                avisarEditor(hecha.error, true);
                return;
            }
            texto.value = hecha.ruta;
            cambiar(hecha.ruta);
            pintarVista();
            avisarEditor("Imagen lista: " + hecha.ruta + " (" + hecha.aviso + "). Se apunta al guardar.");
        });
        caja.appendChild(vista);
        if (c.buscar_portada) {
            buscarPortadaWeb(caja, f, c, id, parte, (ruta) => {
                texto.value = ruta;
                cambiar(ruta);
                pintarVista();
                // Para que la vista de arriba y la balda la pinten ya.
                texto.dispatchEvent(new Event("change", { bubbles: true }));
            });
        }
        dentro.appendChild(caja);
        return;
    }
    const tipos = { largo: "largo", lineas: "largo", numero: "number", color: "color", texto: "text", enlace: "url",
        fecha: "text" };
    const el = campoWeb(dentro, id, nombre, { tipo: tipos[c.tipo] || "text", valor, ayuda: c.tipo === "fecha"
        ? (ayuda ? ayuda + " " : "") + "dd-mm-aaaa." : ayuda, opcional: !c.obligatorio,
    filas: c.grande ? 12 : (c.tipo === "lineas" ? 5 : 3) });
    if (c.tipo === "enlace") {
        el.type = "text";
        el.inputMode = "url";
        el.spellcheck = false;
    }
    if (c.tipo === "color" && !valor) {
        el.value = "#808080";
    }
    if (c.tipo === "numero") {
        el.inputMode = "decimal";
        if (c.minimo !== undefined) {
            el.min = c.minimo;
        }
        if (c.maximo !== undefined) {
            el.max = c.maximo;
        }
    }
    el.addEventListener("input", () => cambiar(el.value));
    if (c.tipo === "numero" && c.pasos) {
        // − y + al lado (contar flechas en plena partida). Con c.agota
        // («gastado»), al llegar a 0 se marca solo; con c.inicial
        // («inicial»), la primera vez que baja se apunta cuántas había.
        const fila = crearEditor("div", "fila ficha-pasos");
        const paso = (hacia) => {
            const b = crearEditor("button", "", hacia < 0 ? "−" : "+");
            b.type = "button";
            b.id = id + (hacia < 0 ? "-menos" : "-mas");
            b.setAttribute("aria-label", (hacia < 0 ? "Una menos" : "Una más") + " (" + nombre + ")");
            b.addEventListener("click", () => {
                const ahora = Number(String(f[c.clave] === undefined ? "" : f[c.clave]).replace(",", ".")) || 0;
                const nuevo = Math.max(0, ahora + hacia);
                if (nuevo === ahora) {
                    return;
                }
                if (hacia < 0 && c.inicial && !f[c.inicial]) {
                    f[c.inicial] = String(ahora);
                }
                if (c.agota) {
                    f[c.agota] = nuevo === 0;
                }
                cambiar(String(nuevo));
                avisarEditor(nombre + ": " + nuevo + (nuevo === 0 && c.agota ? " (ya no queda: gastado)" : "") + ".");
                pintarPartesWeb(b.id);
            });
            fila.appendChild(b);
        };
        paso(-1);
        paso(1);
        el.after(fila);
    }
    if (c.markdown) {
        // Texto con formato (Markdown): los botones encima.
        // Con c.imagenes (a dónde van: «oc-imagen»…), también el botón de
        // meter una imagen.
        el.before(crearBarraMarkdown(el, nombre, null,
            c.imagenes ? { imagenes: () => ({ sitio: c.imagenes, campos: { campana: estadoFichas.campana,
                personaje: personajeDeFichaWeb(f) } }) } : null));
    }
}

// De qué personaje mío es una ficha (para la carpeta de sus imágenes):
// la gente y las imágenes, el de su grupo; un personaje, su dirección o,
// si aún no la tiene, la que saldrá de su nombre (como hace el servidor).
function personajeDeFichaWeb(f) {
    const de = String(f._grupo || f.clave || f.nombre || "");
    return de.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/ñ/g, "n")
        .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

// LO QUE HACEN LOS BOTONES DE LAS FICHAS (casillas de tipo «accion»).
const ACCIONES_DE_FICHA = {
    // IMPORTAR DE D&D BEYOND: la primera vez que se pulsa, sale debajo un
    // recuadro para pegar el enlace (o el número, o el JSON) y elegir si
    // traer también su retrato; «Importar» rellena las casillas (sin
    // guardar) y repinta la ficha. Lo que no se ha podido traducir se dice.
    "personaje-dndbeyond": (f, boton) => {
        const id = boton.id + "-panel";
        const ya = document.getElementById(id);
        if (ya) {
            ya.hidden = !ya.hidden;
            boton.setAttribute("aria-expanded", ya.hidden ? "false" : "true");
            if (!ya.hidden) {
                ya.querySelector("textarea").focus();
            }
            return;
        }
        const panel = crearEditor("div", "importar-ddb");
        panel.id = id;
        boton.setAttribute("aria-controls", id);
        boton.setAttribute("aria-expanded", "true");
        const campo = crearEditor("div", "campo");
        const l = crearEditor("label", "", "Enlace de su ficha en D&D Beyond (o su número, o el JSON entero)");
        l.htmlFor = id + "-texto";
        const texto = document.createElement("textarea");
        texto.id = id + "-texto";
        texto.rows = 2;
        texto.spellcheck = false;
        texto.placeholder = "https://www.dndbeyond.com/characters/12345678";
        campo.appendChild(l);
        campo.appendChild(texto);
        campo.appendChild(crearEditor("p", "ayuda", "La ficha tiene que ser pública en D&D Beyond (Manage → Character"
            + " Settings → Character Privacy: Public). Se rellena todo lo de la pestaña «ficha», la raza, la clase,"
            + " el nivel y las características, en español. No se guarda hasta que guardes."));
        panel.appendChild(campo);
        const casillas = [["retrato", "Traer también su retrato como imagen de perfil"],
            ["token", "Y como token de la galería"],
            ["objetos", "Traer las imágenes de los objetos (para la galería del inventario)"]].map(([clave, texto2]) => {
            const lab = crearEditor("label", "campo-si-no");
            const c = document.createElement("input");
            c.type = "checkbox";
            c.value = clave;
            // Las de los objetos, siempre marcadas (las que ya estén no se
            // vuelven a bajar); el retrato y el token, solo si no tiene.
            c.checked = clave === "objetos" || !f[clave];
            lab.appendChild(c);
            lab.appendChild(document.createTextNode(" " + texto2
                + (clave !== "objetos" && f[clave] ? " (ya tiene una)" : "")));
            panel.appendChild(lab);
            return c;
        });
        const ir = crearEditor("button", "principal", "Importar");
        ir.type = "button";
        panel.appendChild(ir);
        boton.after(panel);
        texto.focus();
        ir.addEventListener("click", async () => {
            ir.disabled = true;
            avisarEditor("Trayendo el personaje de D&D Beyond…");
            const hecho = await pedirEditor("/api/web/personaje/dndbeyond", { texto: texto.value,
                personaje: personajeDeFichaWeb(f), imagenes: casillas.filter((c) => c.checked).map((c) => c.value) });
            ir.disabled = false;
            if (!hecho || hecho.error) {
                avisarEditor((hecho && hecho.error) || "No he podido traerlo.", true);
                return;
            }
            Object.entries(hecho.campos || {}).forEach(([clave, valor]) => {
                // Lo que ya tenga escrito de su nombre, su historia y su
                // personalidad se queda (lo de aquí manda); lo demás se pone.
                if (["nombre", "nombre_completo", "historia", "personalidad", "ideales", "vinculos", "defectos"]
                    .includes(clave) && String(f[clave] || "").trim()) {
                    return;
                }
                // Las descripciones se juntan: las que ya tenga (quizá
                // traducidas a mano) se quedan, y se añaden las nuevas.
                if (clave === "descripciones") {
                    f[clave] = mezclarDescripcionesOc(f[clave], valor);
                    return;
                }
                f[clave] = Array.isArray(valor) ? valor.join("\n") : valor;
            });
            Object.entries(hecho.imagenes || {}).forEach(([clave, ruta]) => {
                f[clave] = ruta;
            });
            estadoFichas.cambiado = true;
            pintarPartesWeb(boton.id);
            avisarEditor("Importado de D&D Beyond: repasa la ficha y guarda."
                + (hecho.avisos && hecho.avisos.length ? " " + hecho.avisos.join(" ") : ""), false);
        });
    },
    // Uno de mis personajes, tal y como está escrito ahora (sin guardar),
    // en otra pestaña. La pestaña se abre ya, al pulsar (si se abriera al
    // contestar el servidor, el navegador la tomaría por una ventana
    // emergente y la bloquearía), y se le pone la página al llegar.
    "personaje-previa": async (f, boton) => {
        const pestana = window.open("about:blank", "_blank");
        boton.disabled = true;
        avisarEditor("Montando la vista previa…");
        const hecho = await pedirEditor("/api/web/personaje/previa",
            { partes: estadoFichas.col.partes, clave: personajeDeFichaWeb(f) });
        boton.disabled = false;
        if (!hecho || hecho.error) {
            if (pestana) {
                pestana.close();
            }
            avisarEditor((hecho && hecho.error) || "No he podido montarla.", true);
            return;
        }
        if (pestana) {
            pestana.location.href = hecho.url;
        } else {
            window.open(hecho.url, "_blank");
        }
        avisarEditor("Vista previa abierta en otra pestaña (todavía no está guardado)."
            + (hecho.avisos && hecho.avisos.length ? " Ojo: " + hecho.avisos.join("; ") + "." : ""));
    },
    // Una misión completada: «Lo que nos llevamos» al botín (o al dinero,
    // si son monedas: «50 po»). Varias cosas se separan con comas o «y».
    "mision-al-botin": async (f, boton) => {
        const lo = String(f.obtenida || "").trim();
        if (!lo) {
            avisarEditor("Primero escribe en «Lo que nos llevamos» qué fue.", true);
            return;
        }
        const cosas = lo.split(/\s*[,;]\s*|\s+y\s+/).map((x) => x.replace(/[.]$/, "").trim()).filter(Boolean)
            .map((que) => ({ que, de: f.hasta || "", concepto: "Recompensa: " + String(f.que || "").trim() }));
        boton.disabled = true;
        const hecho = await pedirEditor("/api/web/botin/anadir", { campana: estadoFichas.campana, cosas });
        boton.disabled = false;
        if (hecho.error) {
            avisarEditor(hecho.error, true);
            return;
        }
        const partes = [];
        if (hecho.botin.length) {
            partes.push("al botín: " + hecho.botin.join(", "));
        }
        if (hecho.dinero.length) {
            partes.push("al dinero: " + hecho.dinero.join(", "));
        }
        if (hecho.ya.length) {
            partes.push("ya estaba: " + hecho.ya.join(", "));
        }
        avisarEditor((partes.join("; ") || "Nada que pasar") + ". (Ya está guardado; ponle su apartado y quién"
            + " lo lleva en «El botín de una campaña».)");
    },
};

async function guardarFichasWeb() {
    const col = estadoFichas.col;
    if (!col || estadoFichas.guardando) {
        return;
    }
    estadoFichas.guardando = true;
    const botones = document.querySelectorAll("[data-barra-fichas] button");
    ocuparWeb(botones, true);
    avisarEditor("Guardando…");
    const hecho = await seguirTareaWeb(await pedirEditor("/api/web/coleccion/guardar",
        { id: col.id, campana: col.campana, partes: col.partes }), "Guardado. Pasándolo a la web…");
    ocuparWeb(botones, false);
    estadoFichas.guardando = false;
    if (hecho.error) {
        avisarEditor(hecho.error, true, hecho.salida);
        return;
    }
    estadoFichas.cambiado = false;
    if (hecho.coleccion && !hecho.coleccion.error) {
        ponerFichasWeb(hecho.coleccion, false);
    }
    avisarEditor("Guardado en " + col.archivo + (col.despues ? " y pasado a la web." : ". La página lo lee tal cual: ya"
        + " está."), false, hecho.salida);
}

async function subirFotosDeGatoWeb() {
    const archivos = [...($("#gatos-fotos").files || [])];
    if (!archivos.length) {
        avisarEditor("Elige primero las fotos.", true);
        return;
    }
    if (estadoFichas.cambiado && !window.confirm("Hay descripciones sin guardar; se perderán al subir. ¿Seguir?")) {
        return;
    }
    const boton = $("[data-gatos-subir]");
    ocuparWeb([boton], true);
    avisarEditor("Leyendo " + archivos.length + (archivos.length === 1 ? " foto…" : " fotos…"));
    const fotos = await Promise.all(archivos.map((a) => new Promise((r) => {
        const lector = new FileReader();
        lector.onload = () => r({ archivo: a.name, datos: lector.result });
        lector.onerror = () => r({ archivo: a.name, datos: "" });
        lector.readAsDataURL(a);
    })));
    const hecho = await seguirTareaWeb(await pedirEditor("/api/web/gatos/subir", { santuario: $("#gatos-santuario").value,
        fotos }), "Trayendo las fotos y haciendo las miniaturas…");
    ocuparWeb([boton], false);
    $("#gatos-fotos").value = "";
    $("[data-gatos-elegidas]").textContent = "";
    if (hecho.error) {
        avisarEditor(hecho.error, true, hecho.salida);
        return;
    }
    estadoFichas.cambiado = false;
    if (hecho.coleccion) {
        ponerFichasWeb(hecho.coleccion, true);
    }
    avisarEditor("Subidas " + hecho.traidas + "." + (hecho.fallos && hecho.fallos.length ? " No he podido con: "
        + hecho.fallos.join("; ") : "") + " Ahora escríbeles su descripción y guarda.", false, hecho.salida);
}

// ---- LAS IMÁGENES Y REPASAR ----
function pintarTraerImagenWeb() {
    const sitio = $("#traer-sitio");
    if (!sitio || sitio.options.length) {
        return;
    }
    // Lo de mis personajes no: va a la carpeta de cada uno, y eso se sube
    // desde su ficha (Rol → Mis personajes), que ya sabe de quién es.
    estadoFichas.sitios.filter((s) => !String(s.carpeta || "").includes("{personaje}")).forEach((s) => {
        const o = document.createElement("option");
        o.value = s.clave;
        o.textContent = s.que + " (" + s.lado + " px)";
        sitio.appendChild(o);
    });
    const campana = $("#traer-campana");
    estadoFichas.campanas.forEach((c) => {
        const o = document.createElement("option");
        o.value = c.clave;
        o.textContent = c.nombre;
        campana.appendChild(o);
    });
    $("#traer-anyo").value = String(new Date().getFullYear());
    const ajustar = () => {
        const s = estadoFichas.sitios.find((x) => x.clave === sitio.value) || {};
        const carpeta = s.carpeta || "";
        $("[data-traer-campana]").hidden = !carpeta.includes("{campana}");
        $("[data-traer-anyo]").hidden = !carpeta.includes("{anyo}");
        $("[data-traer-santuario]").hidden = !carpeta.includes("{santuario}");
        $("[data-traer-carpeta]").hidden = sitio.value !== "otra";
    };
    sitio.addEventListener("change", ajustar);
    ajustar();
}

async function traerImagenWeb() {
    const archivo = $("#traer-archivo");
    if (!archivo.files || !archivo.files[0]) {
        avisarEditor("Elige primero la imagen.", true);
        return;
    }
    const boton = $("[data-traer] button[type=\"submit\"]");
    ocuparWeb([boton], true);
    avisarEditor("Trayendo la imagen…");
    const hecha = await subirImagenWeb(archivo, $("#traer-sitio").value, { campana: $("#traer-campana").value,
        anyo: $("#traer-anyo").value.trim(), santuario: $("#traer-santuario").value.trim() },
    $("#traer-nombre").value.trim() || archivo.files[0].name.replace(/\.[^.]+$/, ""),
    { carpeta: $("#traer-carpeta").value.trim() });
    ocuparWeb([boton], false);
    const salida = $("[data-traer-salida]");
    salida.textContent = "";
    if (!hecha || hecha.error) {
        avisarEditor((hecha && hecha.error) || "No ha llegado ninguna imagen.", true);
        return;
    }
    archivo.value = "";
    $("[data-traer-elegida]").textContent = "";
    avisarEditor("Traída: " + hecha.ruta + " (" + hecha.aviso + ").");
    salida.appendChild(crearEditor("p", "", "Ruta, tal y como va en un JSON o en una página:"));
    const ruta = document.createElement("input");
    ruta.readOnly = true;
    ruta.value = hecha.ruta;
    ruta.setAttribute("aria-label", "Ruta de la imagen traída");
    salida.appendChild(ruta);
    const copiar = crearEditor("button", "", "Copiarla");
    copiar.type = "button";
    copiar.addEventListener("click", async () => {
        try {
            await navigator.clipboard.writeText(hecha.ruta);
            avisarEditor("Copiada: " + hecha.ruta);
        } catch (error) {
            ruta.select();
        }
    });
    salida.appendChild(copiar);
    ruta.focus();
    ruta.select();
}

async function correrHerramientaWeb(ruta, texto) {
    const botones = document.querySelectorAll("[data-repasar], [data-regenerar]");
    ocuparWeb(botones, true);
    const hecho = await seguirTareaWeb(await pedirEditor(ruta, {}), texto);
    ocuparWeb(botones, false);
    if (hecho.error) {
        avisarEditor(hecho.error, true, hecho.salida);
        return;
    }
    avisarEditor("Hecho, todo bien.", false, hecho.salida);
}

// ---- LOS COMANDOS ----
async function pintarComandosWeb() {
    const caja = $("[data-comandos]");
    if (caja.childElementCount) {
        return;
    }
    const datos = await pedirEditor("/api/web/comandos");
    if (datos.error) {
        avisarEditor(datos.error, true);
        return;
    }
    datos.apartados.forEach((a, n) => {
        if (!a.opciones.length) {
            return;
        }
        const sec = crearEditor("section", "bloque");
        sec.setAttribute("aria-labelledby", "t-comandos-" + n);
        const h = crearEditor("h2", "", (n + 1) + ". " + a.nombre);
        h.id = "t-comandos-" + n;
        sec.appendChild(h);
        sec.appendChild(crearEditor("p", "ayuda", a.de_que));
        const ul = crearEditor("ul", "faltan");
        a.opciones.forEach((o) => {
            const li = document.createElement("li");
            const texto = crearEditor("span");
            texto.appendChild(crearEditor("span", "faltan-veces", o.cual + " "));
            texto.appendChild(crearEditor("span", "faltan-nombre", o.titulo));
            texto.appendChild(crearEditor("span", "comando-pista", o.pista));
            const b = crearEditor("button", "", "Abrir");
            b.type = "button";
            b.setAttribute("aria-label", "Abrir " + o.titulo);
            b.addEventListener("click", () => abrirComandoWeb(o.cual));
            li.appendChild(texto);
            li.appendChild(b);
            ul.appendChild(li);
        });
        sec.appendChild(ul);
        caja.appendChild(sec);
    });
}

// ---- GUARDAR EN GITHUB: LO CAMBIADO Y LA GUÍA ----
// Lo cambiado (si git está y esto es un repositorio) y, plegados, los
// comandos para hacerlo a mano, ya con la carpeta, la rama y el mensaje.
const ESTADO_GIT_WEB = { datos: null };

async function pintarGitWeb() {
    const hecho = await pedirEditor("/api/web/git");
    if (hecho.error) {
        $("[data-git-estado]").textContent = hecho.error;
        return;
    }
    ESTADO_GIT_WEB.datos = hecho;
    const lista = $("[data-git-cambios]");
    lista.textContent = "";
    $("[data-git-estado]").textContent = hecho.aviso || ("Estás en la rama «" + hecho.rama + "»"
        + (/^(main|master)$/.test(hecho.rama) ? " (la principal: lo que subas ahí sale en la web)" : "") + ". "
        + (hecho.cuantos ? (hecho.cuantos === 1 ? "1 archivo cambiado." : hecho.cuantos + " archivos cambiados.")
            : "No hay nada cambiado."));
    hecho.cambios.forEach((c) => lista.appendChild(crearEditor("li", "", c.que + ": " + c.archivo)));
    $("[data-git-cambios-caja]").hidden = !hecho.cambios.length;
    const mensaje = $("#git-mensaje");
    if (!mensaje.value) {
        mensaje.value = "Cambios del " + estadoFichas.hoy;
    }
    pintarPasosDeGitWeb();
}

function pasoDeGitWeb(lista, texto, comando) {
    const li = document.createElement("li");
    li.appendChild(crearEditor("p", "", texto));
    if (comando) {
        const fila = crearEditor("div", "git-comando");
        fila.appendChild(crearEditor("code", "", comando));
        const b = crearEditor("button", "", "Copiar");
        b.type = "button";
        b.setAttribute("aria-label", "Copiar: " + comando);
        b.addEventListener("click", async () => {
            try {
                await navigator.clipboard.writeText(comando);
                avisarEditor("Copiado: " + comando);
            } catch (e) {
                // Sin portapapeles: se deja elegido para copiarlo a mano.
                const r = document.createRange();
                r.selectNodeContents(fila.querySelector("code"));
                window.getSelection().removeAllRanges();
                window.getSelection().addRange(r);
                avisarEditor("No he podido copiarlo yo: está elegido, pulsa Ctrl+C.", true);
            }
        });
        fila.appendChild(b);
        li.appendChild(fila);
    }
    lista.appendChild(li);
}

function pintarPasosDeGitWeb() {
    const d = ESTADO_GIT_WEB.datos;
    if (!d) {
        return;
    }
    const rama = d.rama || "desarrollo";
    const mensaje = ($("#git-mensaje").value.trim() || "Cambios").replace(/"/g, "'");
    const pasos = $("[data-git-pasos]");
    pasos.textContent = "";
    pasoDeGitWeb(pasos, d.windows
        ? "Abre una ventana de comandos (tecla Windows, escribe cmd y Enter) y ve a la carpeta del proyecto:"
        : "Abre una terminal y ve a la carpeta del proyecto:",
    (d.windows ? "cd /d \"" : "cd \"") + d.carpeta + "\"");
    pasoDeGitWeb(pasos, "Mira qué ha cambiado (en rojo, lo que aún no está preparado):", "git status");
    pasoDeGitWeb(pasos, "Trae lo último de GitHub, por si hay algo subido desde otro sitio:", "git pull");
    pasoDeGitWeb(pasos, "Prepara todo lo cambiado:", "git add -A");
    pasoDeGitWeb(pasos, "Guárdalo con su mensaje (un commit):", "git commit -m \"" + mensaje + "\"");
    pasoDeGitWeb(pasos, "Súbelo a GitHub, a tu rama (la primera vez puede pedirte entrar en GitHub):",
        "git push origin " + rama);
    const deshacer = $("[data-git-deshacer]");
    deshacer.textContent = "";
    pasoDeGitWeb(deshacer, "Ver los últimos commits (los cambios guardados), del más nuevo al más viejo:",
        "git log --oneline -5");
    pasoDeGitWeb(deshacer, "Quitar el último commit que AÚN NO has subido, pero quedándote con los cambios (como"
        + " si no lo hubieras guardado; luego puedes volver a hacerlo con otro mensaje):", "git reset --soft HEAD~1");
    pasoDeGitWeb(deshacer, "Quitar el último commit que AÚN NO has subido y tirar sus cambios (se pierde):",
        "git reset --hard HEAD~1");
    pasoDeGitWeb(deshacer, "Deshacer un commit que YA está subido: crea otro commit que lo deshace (no se pierde"
        + " nada, queda en la historia). Después, súbelo con git push origin " + rama + ":", "git revert HEAD");
    pasoDeGitWeb(deshacer, "Tirar todo lo cambiado que aún no has guardado con commit, en archivos que ya existían"
        + " (se pierde):", "git restore .");
    pasoDeGitWeb(deshacer, "Y borrar los archivos nuevos que aún no has guardado (se pierden; para ver antes cuáles"
        + " serían: git clean -n):", "git clean -fd");
    pasoDeGitWeb(deshacer, "Dejarlo todo exactamente como está en GitHub, en tu rama, tirando lo tuyo que no esté"
        + " subido (se pierde):", "git fetch origin && git reset --hard origin/" + rama);
    const otros = $("[data-git-otros]");
    otros.textContent = "";
    pasoDeGitWeb(otros, "Pasar lo de la rama desarrollo a main (lo que sale en la web), y volver a desarrollo."
        + " Coge el desarrollo de GitHub (no el que tengas aquí, que puede estar viejo) y solo avanza: si main y"
        + " desarrollo se han separado, se para y no mezcla nada:",
    "git fetch origin && git switch main && git merge --ff-only origin/main && git merge --ff-only origin/desarrollo"
        + " && git push origin main && git switch desarrollo && git merge --ff-only origin/desarrollo");
    pasoDeGitWeb(otros, "Si al juntar ramas salen conflictos (archivos con <<<<<<< dentro), echarse atrás y dejarlo"
        + " como estaba antes de juntar:", "git merge --abort");
    pasoDeGitWeb(otros, "Cambiar a la rama desarrollo (o a main, cambiando el nombre):", "git switch desarrollo");
    pasoDeGitWeb(otros, "Tirar lo cambiado en un solo archivo que aún no has guardado con commit (se pierde):",
        "git restore \"ruta/del/archivo\"");
    pasoDeGitWeb(otros, "Si la carpeta no es un repositorio (git dice «not a git repository»), bájalo de GitHub"
        + " en una carpeta nueva:", "git clone " + d.repositorio);
    pasoDeGitWeb(otros, "Si no tienes git, se instala desde git-scm.com/downloads (en Windows, con lo que trae por"
        + " defecto). Después, una vez, dile quién eres:", "git config --global user.name \"Richi\"");
    pasoDeGitWeb(otros, "Y tu correo (el de GitHub):", "git config --global user.email \"tu@correo\"");
}

// ---- GUARDAR EN GITHUB Y TRAER LA WIKI, CON UN BOTÓN ----
// Las dos son tareas con su barra (seguirTareaWeb): guardar-en-github.py y
// traer-y-guardar.py en el servidor. Al acabar, se vuelve a mirar lo
// cambiado para que el estado de arriba diga la verdad.
async function guardarEnGitWeb() {
    const mensaje = $("#git-mensaje").value.trim();
    const botones = document.querySelectorAll("[data-git-guardar], [data-traer-guardar]");
    ocuparWeb(botones, true);
    const hecho = await seguirTareaWeb(await pedirEditor("/api/web/git/guardar", { mensaje }),
        "Guardando en GitHub…");
    ocuparWeb(botones, false);
    if (hecho.error) {
        avisarEditor("No se ha podido terminar: mira lo que dice abajo.", true, hecho.salida);
    } else {
        avisarEditor("Guardado y subido a GitHub.", false, hecho.salida);
        $("#git-mensaje").value = "";
    }
    pintarGitWeb();
}

async function traerYGuardarWeb() {
    const casilla = $("#traer-pantalla");
    const enGit = !$('[data-vista="github"]').hidden;
    const pantalla = enGit && casilla ? casilla.checked : true;
    const botones = document.querySelectorAll("[data-git-guardar], [data-traer-guardar]");
    ocuparWeb(botones, true);
    const hecho = await seguirTareaWeb(await pedirEditor("/api/web/traer-y-guardar", { pantalla }),
        "Trayendo la wiki…");
    ocuparWeb(botones, false);
    if (hecho.error) {
        avisarEditor("No se ha podido terminar: mira lo que dice abajo.", true, hecho.salida);
    } else {
        avisarEditor("Hecho: traído y guardado en GitHub (si había algo nuevo).", false, hecho.salida);
    }
    if (enGit) {
        pintarGitWeb();
    }
}

async function guardarYSubirWeb() {
    const campo = $("#git-mensaje");
    const mensaje = campo && !$('[data-vista="github"]').hidden ? campo.value.trim() : "";
    const botones = document.querySelectorAll("[data-git-guardar], [data-traer-guardar], [data-guardar-subir]");
    ocuparWeb(botones, true);
    const hecho = await seguirTareaWeb(await pedirEditor("/api/web/guardar-y-subir", { mensaje }),
        "Guardando y subiendo…");
    ocuparWeb(botones, false);
    if (hecho.error) {
        avisarEditor("No se ha podido terminar: mira lo que dice abajo.", true, hecho.salida);
    } else {
        avisarEditor("Guardado en GitHub y subido a richi.blog.", false, hecho.salida);
    }
}

async function aLaVistaWeb(referencia) {
    const botones = document.querySelectorAll("[data-a-la-vista], [data-a-la-vista-referencia]");
    ocuparWeb(botones, true);
    const hecho = await seguirTareaWeb(await pedirEditor("/api/web/a-la-vista", { referencia }),
        "Haciendo las capturas…");
    ocuparWeb(botones, false);
    if (referencia) {
        avisarEditor(hecho.error ? "No se han podido guardar las capturas." : "Guardado: así está bien.",
            Boolean(hecho.error), hecho.salida);
    } else if (hecho.error) {
        avisarEditor("Algo ha cambiado (o no hay referencia todavía): mira el informe que se ha abierto y lo de"
            + " abajo.", true, hecho.salida);
    } else {
        avisarEditor("Nada ha cambiado a la vista.", false, hecho.salida);
    }
}

// ---- PUBLICAR EN NEOCITIES ----
// Si la clave de la API ya está guardada (si no, subir la pedirá), y los
// botones, que abren subir-neocities.py en su ventana de comandos.
async function pintarNeocitiesWeb() {
    const hecho = await pedirEditor("/api/web/neocities/estado");
    $("[data-neocities-estado]").textContent = hecho.error ? hecho.error : (hecho.clave
        ? "✓ La clave de la API de Neocities ya está guardada en este ordenador."
        : "Todavía no hay clave de la API guardada: al subir por primera vez te la pedirá.");
}

async function abrirNeocitiesWeb(modo) {
    const hecho = await pedirEditor("/api/web/neocities", { modo });
    if (hecho.error) {
        avisarEditor(hecho.error, true);
        return;
    }
    avisarEditor("Abierto en su ventana de comandos: " + hecho.titulo + ". Contesta allí lo que pregunte.");
}

// «Traer a la web lo de otros repos» (en Rol): el botón dice qué script
// (data-traer-repo) y se abre su opción del menú, la misma que en «Comandos».
async function traerAWeb(script) {
    const datos = await pedirEditor("/api/web/comandos");
    if (datos.error) {
        avisarEditor(datos.error, true);
        return;
    }
    const opcion = datos.apartados.flatMap((a) => a.opciones).find((o) => o.script === script);
    if (!opcion) {
        avisarEditor("No encuentro " + script + " en el menú (herramientas/menu.py).", true);
        return;
    }
    abrirComandoWeb(opcion.cual);
}

async function abrirComandoWeb(cual) {
    const hecho = await pedirEditor("/api/web/comando", { cual });
    if (hecho.error) {
        avisarEditor(hecho.error, true);
        return;
    }
    avisarEditor("Abierto en su ventana de comandos: " + hecho.titulo + ". Contesta allí lo que pregunte.");
}

function empezarFichasWeb() {
    document.querySelectorAll('[data-ir="comandos"]').forEach((b) => b.addEventListener("click", pintarComandosWeb));
    document.querySelectorAll('[data-ir="github"]').forEach((b) => b.addEventListener("click", pintarGitWeb));
    document.querySelectorAll('[data-ir="neocities"]').forEach((b) => b.addEventListener("click", pintarNeocitiesWeb));
    document.querySelectorAll("[data-neocities]").forEach((b) => b.addEventListener("click",
        () => abrirNeocitiesWeb(b.getAttribute("data-neocities"))));
    $("[data-git-mirar]").addEventListener("click", pintarGitWeb);
    $("[data-git-guardar]").addEventListener("click", guardarEnGitWeb);
    document.querySelectorAll("[data-traer-guardar]").forEach((b) => b.addEventListener("click", traerYGuardarWeb));
    document.querySelectorAll("[data-guardar-subir]").forEach((b) => b.addEventListener("click", guardarYSubirWeb));
    $("[data-a-la-vista]").addEventListener("click", () => aLaVistaWeb(false));
    $("[data-a-la-vista-referencia]").addEventListener("click", () => aLaVistaWeb(true));
    $("#git-mensaje").addEventListener("input", pintarPasosDeGitWeb);
    $("[data-comando-menu]").addEventListener("click", () => abrirComandoWeb(""));
    document.querySelectorAll("[data-traer-repo]").forEach((b) => b.addEventListener("click",
        () => traerAWeb(b.getAttribute("data-traer-repo"))));
    cargarColeccionesWeb();
    $("[data-fichas-guardar]").addEventListener("click", guardarFichasWeb);
    $("#fichas-campana").addEventListener("change", (e) => {
        const nueva = e.target.value;
        if (estadoFichas.cambiado && !window.confirm("Hay cambios sin guardar. ¿Cambiar de campaña igualmente?")) {
            e.target.value = estadoFichas.campana;
            return;
        }
        estadoFichas.cambiado = false;
        abrirFichasWeb(estadoFichas.id, nueva);
    });
    $("[data-gatos-subir]").addEventListener("click", subirFotosDeGatoWeb);
    $("#gatos-fotos").addEventListener("change", (e) => {
        const n = (e.target.files || []).length;
        $("[data-gatos-elegidas]").textContent = n ? (n === 1 ? "1 foto elegida." : n + " fotos elegidas.") : "";
    });
    $("[data-traer]").addEventListener("submit", (e) => {
        e.preventDefault();
        traerImagenWeb();
    });
    $("#traer-archivo").addEventListener("change", (e) => {
        const f = e.target.files && e.target.files[0];
        $("[data-traer-elegida]").textContent = f ? "Elegida: " + f.name : "";
    });
    $("[data-repasar]").addEventListener("click", () => correrHerramientaWeb("/api/web/repasar", "Repasando el sitio…"));
    $("[data-regenerar]").addEventListener("click", () => correrHerramientaWeb("/api/web/regenerar", "Generando…"));
    document.addEventListener("keydown", (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s" && !$('[data-vista="fichas"]').hidden) {
            e.preventDefault();
            guardarFichasWeb();
        }
    });
    estadoFichas.hoy = (() => {
        const d = new Date();
        return String(d.getDate()).padStart(2, "0") + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + d.getFullYear();
    })();
}

empezarFichasWeb();

// Las descripciones de un personaje (bloques que empiezan por «## Nombre»)
// juntando las que ya tiene con las que trae el importador: si ya tiene
// una con ese nombre se queda la suya (con lo que le hayas cambiado solo a
// él); las que no tiene, se añaden al final. El texto de cada cosa ya no
// viene aquí: el servidor lo pasa al compendio (0-comun/compendio.py).
function mezclarDescripcionesOc(viejo, nuevo) {
    const bloques = (texto) => String(texto || "").split(/\n(?=## )/).map((b) => b.trim()).filter(Boolean);
    const nombreDe = (b) => b.startsWith("## ") ? b.split("\n")[0].slice(3).trim().toLowerCase() : "";
    const tiene = new Set(bloques(viejo).map(nombreDe));
    const nuevos = bloques(nuevo).filter((b) => !tiene.has(nombreDe(b)));
    return [String(viejo || "").trim(), ...nuevos].filter(Boolean).join("\n\n");
}


// =========================================
// LA ESTANTERÍA, COMO SE VE
// =========================================
// La colección «estanteria» no sale como una lista: arriba, la cosa
// elegida en grande (cómo quedará su ficha) con sus casillas al lado; al
// cambiar algo, la vista cambia al momento. Debajo, las baldas como en la
// página (por meses, lo último arriba; de canto, de frente o tumbados),
// unas pocas por página y con la paginación de todas abajo. Pulsar un
// libro lo pone arriba. Por defecto, el primero.

const BALDAS_POR_PAGINA_WEB = 3;
const MESES_EST_WEB = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre",
    "octubre", "noviembre", "diciembre"];
const TIPOS_EST_WEB = { libro: "📖", "cómic": "💬", serie: "📺", peli: "🎬", anime: "🌸", juego: "🎮", "música": "🎧" };

function fechaEstWeb(texto) {
    const m = /^(\d{1,2})-(\d{1,2})-(\d{4})$/.exec(String(texto || "").trim());
    return m ? new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1])) : null;
}

function huellaEstWeb(texto) {
    let h = 2166136261;
    for (const letra of String(texto)) {
        h = Math.imul(h ^ letra.charCodeAt(0), 16777619);
    }
    return Math.abs(h);
}

function notaEstWeb(f) {
    const n = parseFloat(String(f.nota === undefined || f.nota === null ? "" : f.nota).replace(",", "."));
    return Number.isFinite(n) && n > 0 ? Math.min(5, Math.round(n * 2) / 2) : 0;
}

function estrellasEstWeb(nota) {
    return nota ? "★".repeat(Math.floor(nota)) + (nota % 1 ? "½" : "") : "";
}

function rutaImagenEstWeb(ruta) {
    const r = String(ruta || "").trim();
    return /^\/[\w./-]+$/.test(r) ? r : "";
}

function comoEstaEstWeb(f) {
    if (["lomo", "portada", "tumbado", "inclinado"].includes(f.como)) {
        return f.como;
    }
    return rutaImagenEstWeb(f.portada) && (notaEstWeb(f) >= 4.5 || f.recomendado) ? "portada" : "lomo";
}

// Las baldas: por meses (de «terminado», o de «empezado»), lo último
// arriba, y lo que no tiene fecha al final, como en la página.
// El orden de las cosas, igual que en la página (ordenarEst en
// scripts/paginas/estanteria.js): por meses, de lo último a lo primero, y
// lo que no tiene fecha al final. Dentro de un mes, lo colocado a mano
// («orden», al arrastrar) va en su sitio, detrás de lo nuevo que aún no
// se ha colocado (eso, por fecha).
function ordenEstWeb(fa, da, ia, fb, db, ib) {
    if (!da !== !db) {
        return da ? -1 : 1;
    }
    const mes = (d) => d ? d.getFullYear() * 12 + d.getMonth() : 0;
    if (mes(da) !== mes(db)) {
        return mes(db) - mes(da);
    }
    const oa = Number(fa.orden) || 0;
    const ob = Number(fb.orden) || 0;
    if (!oa !== !ob) {
        return oa ? 1 : -1;
    }
    if (oa && ob && oa !== ob) {
        return oa - ob;
    }
    return ((db ? db.getTime() : 0) - (da ? da.getTime() : 0)) || ia - ib;
}

function baldasEstWeb(fichas, filtro, filtros) {
    const fil = filtros || {};
    const lista = fichas.map((f, i) => ({ f, i, fecha: fechaEstWeb(f.terminado) || fechaEstWeb(f.empezado) }))
        .filter(({ f }) => !filtro || sinTildesWeb(String(f.titulo || "") + " " + String(f.de || "")).includes(filtro))
        .filter(({ f, fecha }) => !fil.anyo || (fil.anyo === "sin fecha" ? !fecha : fecha && String(fecha.getFullYear()) === fil.anyo))
        .filter(({ f }) => !fil.tipo || (f.tipo || "libro") === fil.tipo)
        .filter(({ f }) => !fil.estado || (f.estado || "terminado") === fil.estado);
    lista.sort((a, b) => ordenEstWeb(a.f, a.fecha, a.i, b.f, b.fecha, b.i));
    const baldas = [];
    lista.forEach((x) => {
        const nombre = x.fecha ? MESES_EST_WEB[x.fecha.getMonth()] + " " + x.fecha.getFullYear() : "sin fecha";
        const ultima = baldas[baldas.length - 1];
        if (ultima && ultima.nombre === nombre) {
            ultima.cosas.push(x);
        } else {
            baldas.push({ nombre, cosas: [x] });
        }
    });
    return baldas;
}

function pintarEstanteriaWeb(sec, parte) {
    const fichas = estadoFichas.col.partes[parte.id];
    if (estadoFichas.elegidas[parte.id] === undefined && fichas.length) {
        estadoFichas.elegidas[parte.id] = 0;
    }
    const elegida = estadoFichas.elegidas[parte.id];
    sec.appendChild(crearEditor("p", "ayuda", fichas.length === 1 ? "1 cosa en la estantería."
        : fichas.length + " cosas en la estantería."));

    // ARRIBA: la elegida, en grande, y sus casillas.
    const detalle = crearEditor("div", "est-ed-detalle");
    const vista = crearEditor("div", "est-ed-vista");
    vista.setAttribute("aria-live", "polite");
    const casillas = crearEditor("div", "est-ed-casillas");
    detalle.appendChild(vista);
    detalle.appendChild(casillas);
    sec.appendChild(detalle);
    if (elegida !== undefined && fichas[elegida]) {
        pintarVistaEstWeb(vista, fichas[elegida]);
        pintarFichaWeb(casillas, parte, fichas, elegida);
        // Lo que se escribe se ve al momento, arriba y en su balda.
        const repintar = () => {
            pintarVistaEstWeb(vista, fichas[elegida]);
            const libro = sec.querySelector('[data-est-ed="' + elegida + '"]');
            if (libro) {
                libro.replaceWith(libroEstWeb(fichas[elegida], elegida, true, parte));
            }
        };
        casillas.addEventListener("input", repintar);
        casillas.addEventListener("change", repintar);
    } else {
        vista.appendChild(crearEditor("p", "ayuda", "La estantería está vacía: añade la primera cosa."));
    }

    // LOS MANDOS: buscar y añadir.
    const mandos = crearEditor("div", "est-ed-mandos");
    const buscar = crearEditor("div", "campo est-ed-buscar");
    const etiqueta = crearEditor("label", "", "Buscar en la estantería");
    etiqueta.htmlFor = "est-ed-buscar";
    const entrada = document.createElement("input");
    entrada.id = "est-ed-buscar";
    entrada.autocomplete = "off";
    entrada.value = estadoFichas.filtros[parte.id] || "";
    entrada.addEventListener("input", () => {
        estadoFichas.filtros[parte.id] = entrada.value;
        estadoFichas.paginas[parte.id] = 0;
        pintarPartesWeb("est-ed-buscar");
        const nuevo = document.getElementById("est-ed-buscar");
        nuevo.setSelectionRange(nuevo.value.length, nuevo.value.length);
    });
    buscar.appendChild(etiqueta);
    buscar.appendChild(entrada);
    mandos.appendChild(buscar);
    const anadir = crearEditor("button", "principal", "+ Añadir a la estantería");
    anadir.type = "button";
    anadir.addEventListener("click", () => {
        const nueva = {};
        parte.campos.forEach((c) => {
            nueva[c.clave] = c.tipo === "si-no" ? false : "";
            if (c.tipo === "elegir" && c.obligatorio) {
                const op = (estadoFichas.col.opciones[c.clave] || c.opciones || [])[0];
                nueva[c.clave] = op ? op[0] : "";
            }
        });
        nueva.estado = "en curso";
        fichas.unshift(nueva);
        estadoFichas.elegidas[parte.id] = 0;
        estadoFichas.filtros[parte.id] = "";
        estadoFichas.paginas[parte.id] = undefined;
        estadoFichas.cambiado = true;
        pintarPartesWeb("f-" + parte.id + "-0-titulo");
    });
    mandos.appendChild(anadir);
    sec.appendChild(mandos);

    // LOS FILTROS: año, qué es y cómo va. Al abrir, el año de ahora (si
    // tiene algo); «todos» lo enseña todo.
    const anyos = [...new Set(fichas.map((f) => {
        const d = fechaEstWeb(f.terminado) || fechaEstWeb(f.empezado);
        return d ? String(d.getFullYear()) : "sin fecha";
    }))].sort().reverse();
    if (!estadoFichas.estFiltros) {
        const ahora = String(new Date().getFullYear());
        estadoFichas.estFiltros = { anyo: anyos.includes(ahora) ? ahora : "", tipo: "", estado: "" };
    }
    const fil = estadoFichas.estFiltros;
    const filtrosCaja = crearEditor("div", "est-ed-filtros");
    const desplegable = (clave, texto, opciones) => {
        const campo = crearEditor("div", "campo est-ed-filtro");
        const l = crearEditor("label", "", texto);
        l.htmlFor = "est-ed-filtro-" + clave;
        const s = document.createElement("select");
        s.id = "est-ed-filtro-" + clave;
        opciones.forEach(([valor, nombre]) => {
            const o = document.createElement("option");
            o.value = valor;
            o.textContent = nombre;
            o.selected = (fil[clave] || "") === valor;
            s.appendChild(o);
        });
        s.addEventListener("change", () => {
            fil[clave] = s.value;
            estadoFichas.paginas[parte.id] = 0;
            pintarPartesWeb("est-ed-filtro-" + clave);
        });
        campo.appendChild(l);
        campo.appendChild(s);
        filtrosCaja.appendChild(campo);
    };
    desplegable("anyo", "Año", [["", "todos"]].concat(anyos.map((a) => [a, a])));
    desplegable("tipo", "Qué es", [["", "todo"], ["libro", "libros"], ["cómic", "cómics"], ["serie", "series"],
        ["peli", "pelis"], ["anime", "anime"], ["juego", "juegos"], ["música", "música"]]);
    desplegable("estado", "Cómo va", [["", "todo"], ["en curso", "en curso"], ["terminado", "terminado"],
        ["pendiente", "pendiente"], ["abandonado", "abandonado"]]);

    // LAS BALDAS, por páginas.
    const baldas = baldasEstWeb(fichas, sinTildesWeb(estadoFichas.filtros[parte.id] || ""), fil);
    // Ir a un mes: lleva a la página de esa balda.
    if (baldas.length > BALDAS_POR_PAGINA_WEB) {
        const campo = crearEditor("div", "campo est-ed-filtro");
        const l = crearEditor("label", "", "Ir al mes");
        l.htmlFor = "est-ed-ir-mes";
        const s = document.createElement("select");
        s.id = "est-ed-ir-mes";
        const vacia = document.createElement("option");
        vacia.value = "";
        vacia.textContent = "elige…";
        s.appendChild(vacia);
        baldas.forEach((b, n) => {
            const o = document.createElement("option");
            o.value = String(n);
            o.textContent = b.nombre + " (" + b.cosas.length + ")";
            s.appendChild(o);
        });
        s.addEventListener("change", () => {
            if (s.value === "") {
                return;
            }
            estadoFichas.paginas[parte.id] = Math.floor(Number(s.value) / BALDAS_POR_PAGINA_WEB);
            pintarPartesWeb("est-ed-ir-mes");
        });
        campo.appendChild(l);
        campo.appendChild(s);
        filtrosCaja.appendChild(campo);
    }
    const cuantas = baldas.reduce((n, b) => n + b.cosas.length, 0);
    const resumen = crearEditor("p", "ayuda est-ed-filtros-cuenta",
        (cuantas === 1 ? "1 cosa" : cuantas + " cosas") + " con estos filtros.");
    resumen.setAttribute("role", "status");
    filtrosCaja.appendChild(resumen);
    sec.appendChild(filtrosCaja);
    const total = Math.max(1, Math.ceil(baldas.length / BALDAS_POR_PAGINA_WEB));
    let pagina = estadoFichas.paginas[parte.id];
    if (pagina === undefined) {
        // La de la elegida (al abrir, o al añadir una).
        const suya = baldas.findIndex((b) => b.cosas.some((x) => x.i === elegida));
        pagina = suya < 0 ? 0 : Math.floor(suya / BALDAS_POR_PAGINA_WEB);
    }
    pagina = Math.max(0, Math.min(total - 1, pagina));
    estadoFichas.paginas[parte.id] = pagina;
    const zona = crearEditor("div", "est-ed-baldas");
    if (!baldas.length) {
        zona.appendChild(crearEditor("p", "ayuda", "Nada por aquí con esa búsqueda o esos filtros."));
    }
    baldas.slice(pagina * BALDAS_POR_PAGINA_WEB, (pagina + 1) * BALDAS_POR_PAGINA_WEB).forEach((b) => {
        const caja = crearEditor("section", "est-ed-balda");
        const h = crearEditor("h3", "est-ed-balda-titulo", b.nombre);
        h.appendChild(crearEditor("span", "est-ed-balda-cuantas", " " + b.cosas.length));
        caja.appendChild(h);
        const repisa = crearEditor("ul", "est-ed-repisa");
        b.cosas.forEach((x) => {
            const li = document.createElement("li");
            li.appendChild(libroEstWeb(x.f, x.i, x.i === elegida, parte));
            repisa.appendChild(li);
        });
        colocarEstWeb(repisa, parte, fichas, b.cosas.map((x) => x.i));
        caja.appendChild(repisa);
        zona.appendChild(caja);
    });
    // Las páginas, arriba y abajo de las baldas.
    if (total > 1) {
        const arriba = paginacionEstWeb(parte, pagina, total, baldas.length);
        arriba.querySelectorAll("[id]").forEach((x) => { x.id += "-arriba"; });
        sec.appendChild(arriba);
    }
    sec.appendChild(zona);
    if (total > 1) {
        sec.appendChild(paginacionEstWeb(parte, pagina, total, baldas.length));
    }
}

// =========================================
// COLOCAR A MANO: ARRASTRAR, CLIC DERECHO Y TECLADO
// =========================================
// En cada balda: se arrastra un libro con el ratón a otro sitio de la
// MISMA balda (la balda la decide la fecha: para cambiar de mes, la
// fecha). Con el clic derecho (o la tecla de menú, o Mayús+F10) sale un
// menú para elegir cómo está (de canto, de frente, tumbado, inclinado) y
// para moverlo. Con el teclado, Alt+← y Alt+→ lo mueven.
// Al colocar, todas las de esa balda se apuntan con su «orden» (1, 2,
// 3…), que es lo que la página respeta.

function moverEstWeb(parte, fichas, orden, desde, hasta) {
    if (hasta < 0 || hasta >= orden.length || desde === hasta) {
        return false;
    }
    const nuevo = orden.slice();
    const [movido] = nuevo.splice(desde, 1);
    nuevo.splice(hasta, 0, movido);
    nuevo.forEach((i, n) => {
        fichas[i].orden = n + 1;
    });
    estadoFichas.cambiado = true;
    estadoFichas.elegidas[parte.id] = movido;
    pintarPartesWeb("est-ed-libro-" + movido);
    const titulo = String(fichas[movido].titulo || "").trim() || "(sin título)";
    avisarEditor("«" + titulo + "», en el sitio " + (hasta + 1) + " de " + orden.length + ". Se apunta al guardar.");
    return true;
}

// «mover» (opcional): cómo se mueve uno de sitio. Sin él, el de la
// estantería (moverEstWeb, con «orden»); las recomendaciones pasan el suyo.
function colocarEstWeb(repisa, parte, fichas, orden, mover, extras) {
    const moverlo = mover || ((desde, hasta) => moverEstWeb(parte, fichas, orden, desde, hasta));
    const indiceDe = (el) => {
        const libro = el && el.closest("[data-est-ed]");
        return libro ? Number(libro.getAttribute("data-est-ed")) : -1;
    };
    const limpiar = () => repisa.querySelectorAll(".est-ed-soltar-antes, .est-ed-soltar-despues, .est-ed-arrastrando")
        .forEach((x) => x.classList.remove("est-ed-soltar-antes", "est-ed-soltar-despues", "est-ed-arrastrando"));
    let arrastrado = -1;
    repisa.addEventListener("dragstart", (e) => {
        arrastrado = indiceDe(e.target);
        if (arrastrado < 0) {
            return;
        }
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", String(arrastrado));
        e.target.closest("[data-est-ed]").classList.add("est-ed-arrastrando");
    });
    repisa.addEventListener("dragover", (e) => {
        const i = indiceDe(e.target);
        if (arrastrado < 0 || i < 0) {
            return;
        }
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        const libro = e.target.closest("[data-est-ed]");
        const caja = libro.getBoundingClientRect();
        const despues = e.clientX > caja.left + caja.width / 2;
        repisa.querySelectorAll(".est-ed-soltar-antes, .est-ed-soltar-despues")
            .forEach((x) => x.classList.remove("est-ed-soltar-antes", "est-ed-soltar-despues"));
        if (i !== arrastrado) {
            libro.classList.add(despues ? "est-ed-soltar-despues" : "est-ed-soltar-antes");
        }
    });
    repisa.addEventListener("drop", (e) => {
        const i = indiceDe(e.target);
        if (arrastrado < 0 || i < 0) {
            return;
        }
        e.preventDefault();
        const caja = e.target.closest("[data-est-ed]").getBoundingClientRect();
        const despues = e.clientX > caja.left + caja.width / 2;
        const desde = orden.indexOf(arrastrado);
        let hasta = orden.indexOf(i) + (despues ? 1 : 0);
        if (hasta > desde) {
            hasta -= 1;
        }
        limpiar();
        const movido = arrastrado;
        arrastrado = -1;
        if (!moverlo(desde, hasta)) {
            document.getElementById("est-ed-libro-" + movido)?.focus();
        }
    });
    repisa.addEventListener("dragend", () => {
        arrastrado = -1;
        limpiar();
    });
    // Soltar en otra balda: no se puede (la balda es el mes).
    repisa.addEventListener("keydown", (e) => {
        const i = indiceDe(e.target);
        if (i < 0 || !e.altKey || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) {
            return;
        }
        e.preventDefault();
        const desde = orden.indexOf(i);
        moverlo(desde, desde + (e.key === "ArrowLeft" ? -1 : 1));
    });
    repisa.addEventListener("contextmenu", (e) => {
        const i = indiceDe(e.target);
        if (i < 0) {
            return;
        }
        e.preventDefault();
        const libro = e.target.closest("[data-est-ed]");
        // Con el teclado (tecla de menú) no hay ratón: el menú, junto al libro.
        const caja = libro.getBoundingClientRect();
        const x = e.clientX || caja.left + caja.width / 2;
        const y = e.clientY || caja.top + caja.height / 2;
        abrirMenuEstWeb(x, y, parte, fichas, orden, i, libro, moverlo, extras);
    });
}

const COMO_EST_WEB = [
    ["", "Automático"],
    ["lomo", "De canto"],
    ["portada", "De frente"],
    ["tumbado", "Tumbado (en pila)"],
    ["inclinado", "Inclinado"],
];

function cerrarMenuEstWeb(volverA) {
    const menu = document.getElementById("est-ed-menu");
    if (menu) {
        menu.remove();
    }
    document.removeEventListener("mousedown", fueraMenuEstWeb, true);
    if (volverA) {
        volverA.focus();
    }
}

function fueraMenuEstWeb(e) {
    if (!e.target.closest("#est-ed-menu")) {
        cerrarMenuEstWeb(null);
    }
}

function abrirMenuEstWeb(x, y, parte, fichas, orden, i, libro, moverlo, extras) {
    cerrarMenuEstWeb(null);
    const f = fichas[i];
    const menu = crearEditor("div", "est-ed-menu");
    menu.id = "est-ed-menu";
    menu.setAttribute("role", "menu");
    const titulo = String(f.titulo || "").trim() || "(sin título)";
    menu.setAttribute("aria-label", "Colocar «" + titulo + "»");
    menu.appendChild(crearEditor("p", "est-ed-menu-titulo", titulo));
    const opcion = (texto, rol, marcada, accion, desactivada) => {
        const b = crearEditor("button", "est-ed-menu-opcion", texto);
        b.type = "button";
        b.setAttribute("role", rol);
        b.tabIndex = -1;
        if (rol === "menuitemradio") {
            b.setAttribute("aria-checked", marcada ? "true" : "false");
        }
        if (desactivada) {
            b.disabled = true;
            b.setAttribute("aria-disabled", "true");
        }
        b.addEventListener("click", accion);
        menu.appendChild(b);
        return b;
    };
    const actual = ["lomo", "portada", "tumbado", "inclinado"].includes(f.como) ? f.como : "";
    // Lo propio de cada sitio (en recomendaciones, «imprescindible»).
    (extras || []).forEach((extra) => {
        opcion(extra.nombre(f), "menuitemcheckbox", false, () => {
            extra.hacer(f);
            estadoFichas.cambiado = true;
            estadoFichas.elegidas[parte.id] = i;
            cerrarMenuEstWeb(null);
            pintarPartesWeb("est-ed-libro-" + i);
            avisarEditor("«" + titulo + "»: " + extra.aviso(f) + ". Se apunta al guardar.");
        });
        const hecha = menu.lastChild;
        hecha.setAttribute("aria-checked", extra.marcada(f) ? "true" : "false");
    });
    if (extras && extras.length) {
        const r = crearEditor("div", "est-ed-menu-raya");
        r.setAttribute("role", "separator");
        menu.appendChild(r);
    }
    COMO_EST_WEB.forEach(([valor, nombre]) => {
        opcion(nombre, "menuitemradio", valor === actual, () => {
            if (valor) {
                f.como = valor;
            } else {
                delete f.como;
            }
            estadoFichas.cambiado = true;
            estadoFichas.elegidas[parte.id] = i;
            cerrarMenuEstWeb(null);
            pintarPartesWeb("est-ed-libro-" + i);
            avisarEditor("«" + titulo + "»: " + nombre.toLowerCase() + ". Se apunta al guardar.");
        });
    });
    const raya = crearEditor("div", "est-ed-menu-raya");
    raya.setAttribute("role", "separator");
    menu.appendChild(raya);
    const sitio = orden.indexOf(i);
    opcion("← Mover a la izquierda", "menuitem", false, () => {
        cerrarMenuEstWeb(null);
        moverlo(sitio, sitio - 1);
    }, sitio === 0);
    opcion("Mover a la derecha →", "menuitem", false, () => {
        cerrarMenuEstWeb(null);
        moverlo(sitio, sitio + 1);
    }, sitio === orden.length - 1);
    opcion("Editar arriba", "menuitem", false, () => {
        cerrarMenuEstWeb(null);
        libro.click();
    });
    document.body.appendChild(menu);
    // Que no se salga de la pantalla.
    const caja = menu.getBoundingClientRect();
    menu.style.left = Math.max(8, Math.min(x, window.innerWidth - caja.width - 8)) + "px";
    menu.style.top = Math.max(8, Math.min(y, window.innerHeight - caja.height - 8)) + "px";
    const opciones = () => Array.from(menu.querySelectorAll(".est-ed-menu-opcion:not(:disabled)"));
    (menu.querySelector('[aria-checked="true"]') || opciones()[0]).focus();
    menu.addEventListener("keydown", (e) => {
        const lista = opciones();
        const n = lista.indexOf(document.activeElement);
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            lista[(n + (e.key === "ArrowDown" ? 1 : -1) + lista.length) % lista.length].focus();
        } else if (e.key === "Home" || e.key === "End") {
            e.preventDefault();
            lista[e.key === "Home" ? 0 : lista.length - 1].focus();
        } else if (e.key === "Escape" || e.key === "Tab") {
            e.preventDefault();
            cerrarMenuEstWeb(libro);
        }
    });
    document.addEventListener("mousedown", fueraMenuEstWeb, true);
}

// =========================================
// LAS RECOMENDACIONES, TAMBIÉN EN BALDAS
// =========================================
// Como la estantería: arriba la elegida con sus casillas; debajo una balda
// por categoría (libros.txt, series.txt…), en el orden de la página. Se
// arrastra dentro de su balda (cambia el orden del JSON, que es el de la
// página), y con el clic derecho: cómo está, imprescindible y moverlo.

const TIPO_DE_CATEGORIA_WEB = { libros: "libro", comics: "cómic", series: "serie", pelis: "peli", anime: "anime",
    juegos: "juego", musica: "música" };

// Una recomendación con los nombres de la estantería, para pintarla igual.
function comoEstanteriaWeb(f) {
    const portada = f.imagen || "";
    return Object.assign({}, f, {
        de: f.autor || "",
        portada,
        resena: f.texto || "",
        tipo: TIPO_DE_CATEGORIA_WEB[String(f._grupo || "").toLowerCase()] || "libro",
        recomendado: false,
        como: f.como || (f.imprescindible && portada ? "portada" : "lomo"),
    });
}

function pintarRecomendacionesWeb(sec, parte) {
    const fichas = estadoFichas.col.partes[parte.id];
    if (estadoFichas.elegidas[parte.id] === undefined && fichas.length) {
        estadoFichas.elegidas[parte.id] = 0;
    }
    const elegida = estadoFichas.elegidas[parte.id];
    sec.appendChild(crearEditor("p", "ayuda", fichas.length === 1 ? "1 recomendación."
        : fichas.length + " recomendaciones."));

    const detalle = crearEditor("div", "est-ed-detalle");
    const vista = crearEditor("div", "est-ed-vista");
    vista.setAttribute("aria-live", "polite");
    const casillas = crearEditor("div", "est-ed-casillas");
    detalle.appendChild(vista);
    detalle.appendChild(casillas);
    sec.appendChild(detalle);
    if (elegida !== undefined && fichas[elegida]) {
        pintarVistaEstWeb(vista, comoEstanteriaWeb(fichas[elegida]));
        pintarFichaWeb(casillas, parte, fichas, elegida);
        const repintar = () => {
            pintarVistaEstWeb(vista, comoEstanteriaWeb(fichas[elegida]));
            const libro = sec.querySelector('[data-est-ed="' + elegida + '"]');
            if (libro) {
                libro.replaceWith(libroEstWeb(comoEstanteriaWeb(fichas[elegida]), elegida, true, parte));
            }
        };
        casillas.addEventListener("input", repintar);
        casillas.addEventListener("change", (e) => {
            // Cambiar de categoría la cambia de balda: se repinta todo.
            if (e.target.id && /_grupo$/.test(e.target.id)) {
                pintarPartesWeb(e.target.id);
                return;
            }
            repintar();
        });
    } else {
        vista.appendChild(crearEditor("p", "ayuda", "Todavía no hay nada: añade la primera."));
    }

    // Buscar y añadir.
    const mandos = crearEditor("div", "est-ed-mandos");
    const buscar = crearEditor("div", "campo est-ed-buscar");
    const etiqueta = crearEditor("label", "", "Buscar en las recomendaciones");
    etiqueta.htmlFor = "est-ed-buscar";
    const entrada = document.createElement("input");
    entrada.id = "est-ed-buscar";
    entrada.autocomplete = "off";
    entrada.value = estadoFichas.filtros[parte.id] || "";
    entrada.addEventListener("input", () => {
        estadoFichas.filtros[parte.id] = entrada.value;
        pintarPartesWeb("est-ed-buscar");
        const nuevo = document.getElementById("est-ed-buscar");
        nuevo.setSelectionRange(nuevo.value.length, nuevo.value.length);
    });
    buscar.appendChild(etiqueta);
    buscar.appendChild(entrada);
    mandos.appendChild(buscar);
    const grupos = estadoFichas.col.opciones._grupo || [];
    const anadir = crearEditor("button", "principal", "+ Añadir una recomendación");
    anadir.type = "button";
    anadir.addEventListener("click", () => {
        const nueva = {};
        parte.campos.forEach((c) => {
            nueva[c.clave] = c.tipo === "si-no" ? false : "";
        });
        const suya = elegida !== undefined && fichas[elegida] ? fichas[elegida]._grupo : "";
        nueva._grupo = suya || (grupos[0] || [""])[0];
        fichas.push(nueva);
        estadoFichas.elegidas[parte.id] = fichas.length - 1;
        estadoFichas.filtros[parte.id] = "";
        estadoFichas.cambiado = true;
        pintarPartesWeb("f-" + parte.id + "-" + (fichas.length - 1) + "-titulo");
    });
    mandos.appendChild(anadir);
    sec.appendChild(mandos);

    // Una balda por categoría.
    const filtro = sinTildesWeb(estadoFichas.filtros[parte.id] || "");
    const zona = crearEditor("div", "est-ed-baldas");
    let alguna = false;
    grupos.forEach(([clave, nombre]) => {
        const orden = [];
        fichas.forEach((f, i) => {
            if (f._grupo === clave && (!filtro ||
                sinTildesWeb(String(f.titulo || "") + " " + String(f.autor || "")).includes(filtro))) {
                orden.push(i);
            }
        });
        if (!orden.length && filtro) {
            return;
        }
        alguna = true;
        const caja = crearEditor("section", "est-ed-balda");
        const h = crearEditor("h3", "est-ed-balda-titulo", String(nombre || clave));
        h.appendChild(crearEditor("span", "est-ed-balda-cuantas", " " + orden.length));
        caja.appendChild(h);
        const repisa = crearEditor("ul", "est-ed-repisa");
        orden.forEach((i) => {
            const li = document.createElement("li");
            li.appendChild(libroEstWeb(comoEstanteriaWeb(fichas[i]), i, i === elegida, parte));
            repisa.appendChild(li);
        });
        if (!orden.length) {
            repisa.appendChild(crearEditor("li", "ayuda", "Vacía."));
        }
        caja.appendChild(repisa);
        // Moverla de sitio es moverla en la lista de verdad: el orden del
        // JSON es el de la página. Con búsqueda no se mueve (faltarían las
        // que no salen).
        const mover = (desde, hasta) => {
            if (filtro) {
                avisarEditor("Con una búsqueda puesta no se puede mover: bórrala primero.", true);
                return false;
            }
            if (hasta < 0 || hasta >= orden.length || desde === hasta) {
                return false;
            }
            const movida = fichas[orden[desde]];
            fichas.splice(orden[desde], 1);
            const resto = orden.filter((_, n) => n !== desde).map((i) => (i > orden[desde] ? i - 1 : i));
            const antesDe = hasta < resto.length ? resto[hasta] : resto[resto.length - 1] + 1;
            fichas.splice(antesDe, 0, movida);
            estadoFichas.cambiado = true;
            estadoFichas.elegidas[parte.id] = antesDe;
            pintarPartesWeb("est-ed-libro-" + antesDe);
            avisarEditor("«" + (String(movida.titulo || "").trim() || "(sin título)") + "», en el sitio "
                + (hasta + 1) + " de " + orden.length + ". Se apunta al guardar.");
            return true;
        };
        colocarEstWeb(repisa, parte, fichas, orden, mover, [{
            nombre: () => "★ Imprescindible",
            marcada: (f) => Boolean(f.imprescindible),
            hacer: (f) => { f.imprescindible = !f.imprescindible; },
            aviso: (f) => (f.imprescindible ? "imprescindible" : "ya no es imprescindible"),
        }]);
        zona.appendChild(caja);
    });
    if (!alguna) {
        zona.appendChild(crearEditor("p", "ayuda", "Nada por aquí con esa búsqueda."));
    }
    sec.appendChild(zona);
}

// =========================================
// BUSCAR LA PORTADA
// =========================================
// «🔍 Buscar portada»: con el título (y el autor) el editor busca en Open
// Library y en Wikipedia (editor_web.py, buscar_portadas) y enseña las que
// encuentra; al pulsar una, la baja, la optimiza y la pone.
function buscarPortadaWeb(caja, f, c, id, parte, poner) {
    const fila = crearEditor("div", "portada-buscar");
    const boton = crearEditor("button", "", "🔍 Buscar portada");
    boton.type = "button";
    boton.id = id + "-buscar";
    const resultados = crearEditor("div", "portada-resultados");
    resultados.id = id + "-resultados";
    resultados.setAttribute("role", "group");
    resultados.setAttribute("aria-label", "Portadas encontradas");
    fila.appendChild(boton);
    caja.appendChild(fila);
    caja.appendChild(resultados);
    const tipo = f.tipo || TIPO_DE_CATEGORIA_WEB[String(f._grupo || "").toLowerCase()] || "libro";
    boton.addEventListener("click", async () => {
        const titulo = String(f.titulo || "").trim();
        if (!titulo) {
            avisarEditor("Escribe primero el título.", true);
            return;
        }
        resultados.textContent = "";
        boton.disabled = true;
        avisarEditor("Buscando portadas de «" + titulo + "»…");
        const r = await pedirEditor("/api/web/portadas", { titulo, de: f.de || f.autor || "", tipo });
        boton.disabled = false;
        if (!r || r.error) {
            avisarEditor((r && r.error) || "No he podido buscar.", true);
            return;
        }
        if (!r.portadas.length) {
            resultados.appendChild(crearEditor("p", "ayuda", "No he encontrado ninguna. Prueba con el título en inglés, o súbela a mano."));
            avisarEditor("Ninguna portada para «" + titulo + "».");
            return;
        }
        r.portadas.forEach((p, n) => {
            const b = crearEditor("button", "portada-opcion");
            b.type = "button";
            b.setAttribute("aria-label", "Poner esta: " + (p.titulo || "portada " + (n + 1)) + " (" + p.fuente + ")");
            const img = document.createElement("img");
            img.src = p.mini;
            img.alt = "";
            img.loading = "lazy";
            img.referrerPolicy = "no-referrer";
            b.appendChild(img);
            b.appendChild(crearEditor("span", "portada-fuente", p.fuente));
            b.addEventListener("click", async () => {
                avisarEditor("Trayendo la portada…");
                const hecha = await pedirEditor("/api/web/portada", { url: p.grande, sitio: c.sitio, campos: {},
                    nombre: titulo });
                if (!hecha || hecha.error) {
                    avisarEditor((hecha && hecha.error) || "No he podido traerla.", true);
                    return;
                }
                resultados.textContent = "";
                poner(hecha.ruta);
                avisarEditor("Portada puesta: " + hecha.ruta + ". Se apunta al guardar.");
                document.getElementById(id)?.focus();
            });
            resultados.appendChild(b);
        });
        avisarEditor(r.portadas.length + " portadas. Pulsa la que quieras.");
        resultados.querySelector("button")?.focus();
    });
}

// Un libro en la balda: un botón que lo pone arriba. De canto, de frente
// o tumbado, como en la página; el elegido, marcado.
function libroEstWeb(f, i, elegido, parte) {
    // Inclinado se pinta como de canto, pero apoyado (como en la página).
    const pedido = comoEstaEstWeb(f);
    const como = pedido === "inclinado" ? "lomo" : pedido;
    const h = huellaEstWeb(String(f.titulo || "") + String(f.de || ""));
    // El formato, como en la página: caja las pelis, series y anime; caja
    // con banda los juegos; vinilo la música; libro lo demás.
    const formato = { peli: "caja", serie: "caja", anime: "caja", juego: "caja", "música": "vinilo" }[f.tipo] || "libro";
    const b = crearEditor("button", "est-ed-libro est-ed-" + como + " est-ed-f-" + formato
        + " est-ed-tono-" + ((h >> 10) % 3));
    b.type = "button";
    b.id = "est-ed-libro-" + i;
    b.draggable = true;
    if (pedido === "inclinado") {
        b.classList.add("est-ed-inclinado");
    }
    b.setAttribute("data-est-ed", String(i));
    b.setAttribute("aria-pressed", elegido ? "true" : "false");
    const titulo = String(f.titulo || "").trim() || "(sin título)";
    const nota = notaEstWeb(f);
    b.setAttribute("aria-label", titulo + (f.de ? ", de " + f.de : "") + (nota ? ". " + String(nota).replace(".", ",")
        + " de 5 estrellas" : "") + (f.estado && f.estado !== "terminado" ? ". " + f.estado : ""));
    b.title = titulo;
    const portada = rutaImagenEstWeb(f.portada);
    if (como === "portada" && portada) {
        const img = document.createElement("img");
        img.src = portada;
        img.alt = "";
        img.loading = "lazy";
        b.appendChild(img);
    } else {
        if (como === "lomo") {
            const medidas = { libro: [26 + (h % 17), 74 + ((h >> 5) % 27)], caja: [20, 86], vinilo: [12, 94] }[formato];
            b.style.width = medidas[0] + "px";
            b.style.height = medidas[1] + "%";
        } else if (como === "tumbado") {
            b.style.width = (96 + (h % 36)) + "px";
        }
        if (portada && como !== "portada") {
            b.style.backgroundImage = "url('" + portada + "')";
            b.classList.add("con-portada");
        }
        const texto = crearEditor("span", "est-ed-libro-texto", titulo);
        texto.setAttribute("aria-hidden", "true");
        b.appendChild(texto);
    }
    if (f.estado === "en curso") {
        const cinta = crearEditor("span", "est-ed-cinta");
        cinta.setAttribute("aria-hidden", "true");
        b.appendChild(cinta);
    }
    b.addEventListener("click", () => {
        estadoFichas.elegidas[parte.id] = i;
        pintarPartesWeb("est-ed-vista-titulo");
        const vista = document.querySelector(".est-ed-detalle");
        if (vista) {
            vista.scrollIntoView({ block: "start", behavior: "smooth" });
        }
    });
    return b;
}

// La cosa elegida, en grande: como su ficha de la página.
function pintarVistaEstWeb(vista, f) {
    vista.textContent = "";
    const portada = rutaImagenEstWeb(f.portada);
    const tapa = crearEditor("div", "est-ed-tapa");
    if (portada) {
        const img = document.createElement("img");
        img.src = portada;
        img.alt = "";
        tapa.appendChild(img);
    } else {
        const dibujo = crearEditor("span", "est-ed-tapa-dibujo", TIPOS_EST_WEB[f.tipo] || "📖");
        dibujo.setAttribute("aria-hidden", "true");
        tapa.appendChild(dibujo);
        tapa.appendChild(crearEditor("span", "est-ed-tapa-titulo", String(f.titulo || "")));
    }
    vista.appendChild(tapa);
    const datos = crearEditor("div", "est-ed-datos");
    datos.appendChild(crearEditor("p", "est-ed-tipo", [f.tipo, f.estado].filter(Boolean).join(" · ")));
    const h = crearEditor("h3", "est-ed-titulo", String(f.titulo || "").trim() || "(sin título)");
    h.id = "est-ed-vista-titulo";
    h.tabIndex = -1;
    datos.appendChild(h);
    if (f.de) {
        datos.appendChild(crearEditor("p", "est-ed-de", String(f.de)));
    }
    const nota = notaEstWeb(f);
    if (nota) {
        const estrellas = crearEditor("p", "est-ed-estrellas", estrellasEstWeb(nota));
        estrellas.setAttribute("aria-label", String(nota).replace(".", ",") + " de 5 estrellas");
        datos.appendChild(estrellas);
    }
    const fechas = [f.empezado ? "empezado el " + f.empezado : "", f.terminado ? "terminado el " + f.terminado : ""]
        .filter(Boolean).join(" · ");
    if (fechas) {
        datos.appendChild(crearEditor("p", "est-ed-fechas", fechas));
    }
    const marcas = [
        { lomo: "de canto", portada: "de frente", tumbado: "tumbado", inclinado: "inclinado" }[comoEstaEstWeb(f)]
            + " en la balda",
        f.recomendado ? "♥ lo recomiendo" : "",
        f.imprescindible ? "★ imprescindible" : "",
        f.progreso !== undefined && f.progreso !== null && f.progreso !== "" ? "va por el " + f.progreso + "%" : "",
    ].filter(Boolean).join(" · ");
    datos.appendChild(crearEditor("p", "est-ed-marcas", marcas));
    const resena = String(f.resena || "").trim();
    datos.appendChild(crearEditor("p", "est-ed-resena" + (resena ? "" : " es-vacia"),
        resena ? resena.split(/\n\s*\n/)[0] : "Sin reseña todavía."));
    vista.appendChild(datos);
}

// La paginación de todas las baldas: anterior, los números y siguiente.
function paginacionEstWeb(parte, pagina, total, cuantas) {
    const nav = crearEditor("nav", "est-ed-paginas");
    nav.setAttribute("aria-label", "Páginas de la estantería (" + cuantas + " baldas)");
    const ir = (n) => {
        estadoFichas.paginas[parte.id] = n;
        pintarPartesWeb("est-ed-pagina-" + n);
    };
    const boton = (texto, n, etiqueta, actual) => {
        const b = crearEditor("button", actual ? "est-ed-pagina es-actual" : "est-ed-pagina", texto);
        b.type = "button";
        b.id = "est-ed-pagina-" + n;
        if (etiqueta) {
            b.setAttribute("aria-label", etiqueta);
        }
        if (actual) {
            b.setAttribute("aria-current", "page");
        }
        b.addEventListener("click", () => ir(n));
        nav.appendChild(b);
        return b;
    };
    const atras = boton("‹", Math.max(0, pagina - 1), "Página anterior");
    atras.disabled = pagina === 0;
    atras.id = "est-ed-pagina-atras";
    // Con muchas páginas, solo la primera, la última y las de alrededor
    // de la actual; lo demás, «…».
    let antes = -1;
    for (let n = 0; n < total; n += 1) {
        if (total > 9 && n !== 0 && n !== total - 1 && Math.abs(n - pagina) > 2) {
            continue;
        }
        if (antes >= 0 && n - antes > 1) {
            const puntos = crearEditor("span", "est-ed-pagina-hueco", "…");
            puntos.setAttribute("aria-hidden", "true");
            nav.appendChild(puntos);
        }
        boton(String(n + 1), n, "Página " + (n + 1), n === pagina);
        antes = n;
    }
    const alante = boton("›", Math.min(total - 1, pagina + 1), "Página siguiente");
    alante.disabled = pagina === total - 1;
    alante.id = "est-ed-pagina-alante";
    return nav;
}
