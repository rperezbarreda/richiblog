/* Copia sin comentarios. La escribe actualizar-cabeceras.py: no se edita.
   fuente: /scripts/paginas/notas-rol.js
*/
const NOTAS_LISTADO_URL = "/datos/notas_rol/notas-rol.json";
const NOTAS_COLORES = ["verde", "azul", "rojo", "morado"];
initializeNotasRol();
async function initializeNotasRol() {
    const lista = document.querySelector("[data-campana-sesiones]");
    if (!lista) {
        return;
    }
    const datos = (lista.getAttribute("data-campana-datos") || "").trim();
    if (!datos) {
        return;
    }
    let campana = null;
    let publicadas = {};
    try {
        const respuesta = await window.pedirDatos(datos);
        if (!respuesta.ok) {
            throw new Error("La respuesta no fue correcta");
        }
        campana = await respuesta.json();
        publicadas = await leerSesionesPublicadas((campana.clave || "").trim());
    } catch (error) {
        lista.innerHTML =
            '<li class="entries-error">No se han podido cargar las sesiones ahora mismo.</li>';
        return;
    }
    pintarCabeceraCampana(campana);
    pintarFichaCampana(campana);
    prepararBotones(campana);
    pintarSesiones(lista, campana, publicadas);
}
async function leerSesionesPublicadas(clave) {
    const respuesta = await window.pedirDatos(NOTAS_LISTADO_URL);
    if (!respuesta.ok) {
        throw new Error("La respuesta no fue correcta");
    }
    const items = await respuesta.json();
    const mapa = {};
    (Array.isArray(items) ? items : []).forEach((item) => {
        if (!clave || (item.campana || "").trim() === clave) {
            mapa[sinExtensionNotas(item.url)] = item;
        }
    });
    return mapa;
}
function sinExtensionNotas(ruta) {
    return (ruta || "").trim().replace(/\.html$/, "").replace(/\/+$/, "");
}
function pintarCabeceraCampana(campana) {
    const nombre = document.querySelector("[data-campana-nombre]");
    if (nombre && (campana.nombre || "").trim()) {
        nombre.textContent = campana.nombre.trim();
    }
    const intro = document.querySelector("[data-campana-intro]");
    if (intro && (campana.intro || "").trim()) {
        intro.textContent = campana.intro.trim();
    }
}
function pintarFichaCampana(campana) {
    const ficha = document.querySelector("[data-campana-ficha]");
    if (!ficha || ficha.hidden) {
        return;
    }
    const gente = new Map(personajesDe(campana.personajes).map((p) => [p.nombre, p]));
    ficha.querySelectorAll(".campana-personaje-token[data-pj]").forEach((boton) => {
        const quien = gente.get(boton.getAttribute("data-pj"));
        if (!quien) {
            return;
        }
        boton.addEventListener("click", () => abrirLaFichaDeUnPj(quien, boton));
        const img = boton.querySelector("img[data-grande]");
        if (img) {
            const grande = imagenSeguraDeMesa(img.getAttribute("data-grande"));
            if (grande) {
                img.addEventListener("error", () => {
                    img.src = grande;
                }, { once: true });
            }
        }
    });
    document.dispatchEvent(new CustomEvent("ventanas:actualizar"));
}
function personajesDe(crudos) {
    return (Array.isArray(crudos) ? crudos : [])
        .filter((p) => p && (p.nombre || "").toString().trim())
        .map((p) => ({
            nombre: p.nombre.toString().trim(),
            color: NOTAS_COLORES.indexOf(
                (p.color || "").toString().trim().toLowerCase()
            ) === -1
                ? ""
                : (p.color || "").toString().trim().toLowerCase(),
            extra: [
                [
                    (p.clase || "").toString().trim(),
                    Number(p.nivel) ? "nivel " + Number(p.nivel) : "",
                ]
                    .filter(Boolean)
                    .join(" "),
                (p.jugador || "").toString().trim()
                    ? "lo lleva " + p.jugador.toString().trim()
                    : "",
            ]
                .filter(Boolean)
                .join(" · "),
            clase: (p.clase || "").toString().trim(),
            nivel: Number(p.nivel) || 0,
            jugador: (p.jugador || "").toString().trim(),
            token: (p.token || "").toString().trim(),
            token_mini: (p.token_mini || "").toString().trim(),
            ilustracion: (p.ilustracion || "").toString().trim(),
            dndbeyond: (p.dndbeyond || "").toString().trim(),
            pdf: (p.pdf || "").toString().trim(),
            equipo: (Array.isArray(p.equipo) ? p.equipo : [])
                .map((c) => (c || "").toString().trim())
                .filter(Boolean),
            notas: (Array.isArray(p.notas) ? p.notas : [])
                .map((c) => (c || "").toString().trim())
                .filter(Boolean),
        }));
}
function abrirLaFichaDeUnPj(quien, devolverA) {
    window.ventanaModal.abrir({
        titulo: nombreDeArchivoMesa(quien.nombre) + ".nfo",
        clase: "modal-mesa",
        devolverA: devolverA,
        llenar: (cuerpo) => {
            const caja = document.createElement("div");
            caja.className = "mesa-ficha";
            const ficha = fichaDeLaMesa(quien);
            const dinero = dineroDeUnPj(quien.nombre);
            if (dinero) {
                ficha.appendChild(dinero);
            }
            const suyo = botinDeUnPj(quien.nombre);
            if (suyo) {
                ficha.appendChild(suyo);
            }
            caja.appendChild(ficha);
            cuerpo.appendChild(caja);
        },
    });
}
function nombreDeArchivoMesa(nombre) {
    return (nombre || "")
        .toString()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "") || "ficha";
}
function prepararBotones(campana) {
    document.querySelectorAll(".campana-boton[data-por-ver]").forEach((b) => {
        b.removeAttribute("data-por-ver");
        b.hidden = true;
    });
    const cosas = cosasDelBotin(campana);
    const dinero = movimientosDeDinero(campana);
    ponerBotinDeLaMesa(campana);
    const botonBotin = document.querySelector("[data-campana-botin-abrir]");
    if (botonBotin && (cosas.length || dinero.length)) {
        botonBotin.hidden = false;
        botonBotin.addEventListener("click", () =>
            window.ventanaModal.abrir({
                titulo: "botin.lst",
                clase: dinero.length ? "modal-dinero" : "modal-botin",
                devolverA: botonBotin,
                llenar: (cuerpo) => llenarBotinYDinero(cuerpo, cosas, dinero, nombresDeLaMesa(campana)),
            })
        );
    }
    const documentos = listaDeCampana(campana.documentos).filter((x) => x.titulo);
    const botonDocumentos = document.querySelector("[data-campana-documentos-abrir]");
    if (botonDocumentos && documentos.length) {
        botonDocumentos.hidden = false;
        botonDocumentos.addEventListener("click", () =>
            window.ventanaModal.abrir({
                titulo: "documentos.dir",
                clase: "modal-galeria",
                devolverA: botonDocumentos,
                llenar: (cuerpo) => llenarLosDocumentos(cuerpo, documentos),
            })
        );
    }
    const imagenes = listaDeCampana(campana.imagenes).filter((x) => x.imagen);
    const mapa = campana.mapa ? rutaSeguraNotas(String(campana.mapa)) : "";
    const zonas = mapa ? listaDeCampana(campana.zonas).filter((z) => z && z.url && z.titulo) : [];
    const botonExtra = document.querySelector("[data-campana-extra-abrir]");
    if (botonExtra && (imagenes.length || mapa)) {
        botonExtra.hidden = false;
        botonExtra.addEventListener("click", () =>
            window.ventanaModal.abrir({
                titulo: "extra.dir",
                clase: "modal-galeria",
                devolverA: botonExtra,
                llenar: (cuerpo) => llenarLoExtra(cuerpo, imagenes, mapa, zonas),
            })
        );
    }
    const misiones = misionesDe(campana);
    const botonMisiones = document.querySelector("[data-campana-misiones-abrir]");
    if (botonMisiones && misiones.length) {
        botonMisiones.hidden = false;
        botonMisiones.addEventListener("click", () =>
            window.ventanaModal.abrir({
                titulo: "pendientes.txt",
                clase: "modal-misiones",
                devolverA: botonMisiones,
                llenar: (cuerpo) => llenarLasMisiones(cuerpo, misiones),
            })
        );
    }
}
function fichaDeLaMesa(quien) {
    const ficha = document.createDocumentFragment();
    const arte = document.createElement("div");
    arte.className = "mesa-arte";
    const foto = (quien.ilustracion || quien.token || "").trim();
    if (!foto) {
        arte.classList.add("sin-foto");
    }
    arte.appendChild(retratoDeMesa(foto, quien.nombre, "mesa-arte-img", "mesa-arte-mono"));
    const texto = document.createElement("div");
    texto.className = "mesa-texto";
    const titulo = document.createElement("h3");
    titulo.className = "mesa-nombre" + (quien.color ? " pj-" + quien.color : "");
    titulo.textContent = quien.nombre;
    texto.appendChild(titulo);
    if (quien.clase) {
        const linea = document.createElement("p");
        linea.className = "mesa-clase";
        linea.textContent = quien.clase;
        texto.appendChild(linea);
    }
    const datos = document.createElement("dl");
    datos.className = "mesa-datos";
    let hay = false;
    if (quien.nivel) {
        datos.appendChild(datoDeLaMesa("nivel", String(quien.nivel)));
        hay = true;
    }
    if (quien.jugador) {
        datos.appendChild(datoDeLaMesa("lo lleva", quien.jugador));
        hay = true;
    }
    if (hay) {
        texto.appendChild(datos);
    }
    if (quien.equipo.length) {
        texto.appendChild(tituloDeLaMesa("lo que lleva encima"));
        const lista = document.createElement("ul");
        lista.className = "mesa-equipo";
        quien.equipo.forEach((cosa) => {
            const li = document.createElement("li");
            li.textContent = cosa;
            lista.appendChild(li);
        });
        texto.appendChild(lista);
    }
    if (quien.notas.length) {
        texto.appendChild(tituloDeLaMesa("lo que hay que recordar"));
        const lista = document.createElement("ul");
        lista.className = "mesa-notas";
        quien.notas.forEach((nota) => {
            const li = document.createElement("li");
            li.textContent = nota;
            lista.appendChild(li);
        });
        texto.appendChild(lista);
    }
    const fichas = document.createElement("p");
    fichas.className = "mesa-fichas";
    if (quien.dndbeyond) {
        const fuera = document.createElement("a");
        fuera.className = "mesa-ficha-enlace";
        fuera.href = rutaSeguraNotas(quien.dndbeyond);
        fuera.target = "_blank";
        fuera.rel = "noopener noreferrer";
        fuera.textContent = "ficha en D&D Beyond";
        fichas.appendChild(fuera);
    }
    if (quien.pdf) {
        const pdf = document.createElement("a");
        pdf.className = "mesa-ficha-enlace";
        pdf.href = rutaSeguraNotas(quien.pdf);
        pdf.setAttribute("download", "");
        pdf.appendChild(document.createTextNode("ficha en PDF"));
        const icono = document.createElement("span");
        icono.className = "mesa-ficha-icono";
        icono.setAttribute("aria-hidden", "true");
        icono.textContent = "↓";
        pdf.appendChild(icono);
        fichas.appendChild(pdf);
    }
    if (fichas.childNodes.length) {
        texto.appendChild(fichas);
    }
    if (!hay && !quien.equipo.length && !quien.notas.length && !quien.clase
        && !fichas.childNodes.length) {
        const vacio = document.createElement("p");
        vacio.className = "campana-dato-vacio";
        vacio.textContent = "De éste no hay nada apuntado todavía.";
        texto.appendChild(vacio);
    }
    ficha.appendChild(arte);
    ficha.appendChild(texto);
    return ficha;
}
function datoDeLaMesa(nombre, valor) {
    const bloque = document.createElement("div");
    bloque.className = "mesa-dato";
    const dt = document.createElement("dt");
    dt.className = "mesa-dato-nombre";
    dt.textContent = nombre;
    bloque.appendChild(dt);
    const dd = document.createElement("dd");
    dd.className = "mesa-dato-valor";
    dd.textContent = valor;
    bloque.appendChild(dd);
    return bloque;
}
function tituloDeLaMesa(texto) {
    const titulo = document.createElement("h4");
    titulo.className = "mesa-apartado";
    titulo.textContent = texto;
    return titulo;
}
function retratoDeMesa(ruta, nombre, claseImg, claseMono, respaldo) {
    const limpia = imagenSeguraDeMesa(ruta);
    if (limpia) {
        const img = document.createElement("img");
        img.className = claseImg;
        img.src = limpia;
        const grande = imagenSeguraDeMesa(respaldo);
        if (grande && grande !== limpia) {
            img.addEventListener("error", () => {
                img.src = grande;
            }, { once: true });
        }
        img.alt = "";
        img.loading = "lazy";
        img.decoding = "async";
        return img;
    }
    const mono = document.createElement("span");
    mono.className = claseMono;
    mono.setAttribute("aria-hidden", "true");
    mono.textContent = (nombre || "?").toString().trim().charAt(0).toUpperCase();
    return mono;
}
function imagenSeguraDeMesa(url) {
    const limpia = (url || "").toString().trim();
    if (/^\/(?!\/)/.test(limpia) || /^https?:\/\//i.test(limpia)) {
        return limpia;
    }
    return "";
}
const TIPOS_DE_BOTIN = [
    { nombre: "armas", alias: ["arma"] },
    { nombre: "armaduras", alias: ["armadura", "escudos", "escudo"] },
    { nombre: "pociones", alias: ["pocion", "pociones y hierbas", "curacion"] },
    { nombre: "pergaminos", alias: ["pergamino", "conjuros", "hechizos", "pergaminos de conjuro"] },
    { nombre: "equipo", alias: ["utiles", "util", "herramientas", "provisiones"] },
    {
        nombre: "objetos mágicos",
        alias: ["objeto magico", "objetos magicos", "magia", "magicos"],
    },
    { nombre: "dinero", alias: ["monedas", "oro", "tesoro"] },
    { nombre: "otras cosas", alias: ["otros", "otras", "varios", "sin clasificar"] },
];
const BOTIN_SIN_TIPO = "otras cosas";
function comoSeEscribeElTipo(texto) {
    return (texto || "")
        .toString()
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase()
        .trim();
}
function cosasDelBotin(campana) {
    return (Array.isArray(campana.botin) ? campana.botin : []).filter(
        (c) => c && (c.que || "").toString().trim()
    );
}
function apartadoDeCosa(cosa) {
    const tipo = comoSeEscribeElTipo(cosa && cosa.tipo);
    if (!tipo) {
        return BOTIN_SIN_TIPO;
    }
    const encontrado = TIPOS_DE_BOTIN.find(
        (apartado) =>
            comoSeEscribeElTipo(apartado.nombre) === tipo ||
            (apartado.alias || []).some((otro) => comoSeEscribeElTipo(otro) === tipo)
    );
    return encontrado ? encontrado.nombre : BOTIN_SIN_TIPO;
}
function repartirElBotin(cosas) {
    const porApartado = new Map();
    cosas.forEach((cosa) => {
        const donde = apartadoDeCosa(cosa);
        if (!porApartado.has(donde)) {
            porApartado.set(donde, []);
        }
        porApartado.get(donde).push(cosa);
    });
    const apartados = TIPOS_DE_BOTIN.map((apartado) => ({
        nombre: apartado.nombre,
        cosas: porApartado.get(apartado.nombre) || [],
    })).filter((apartado) => apartado.cosas.length);
    porApartado.forEach((suyas, nombre) => {
        if (!TIPOS_DE_BOTIN.some((apartado) => apartado.nombre === nombre)) {
            apartados.push({ nombre: nombre, cosas: suyas });
        }
    });
    return apartados;
}
const BOTIN_DE_NADIE = "nadie en concreto";
function repartirPorQuien(cosas) {
    const porQuien = new Map();
    cosas.forEach((cosa) => {
        const quien = (cosa.quien || "").toString().trim() || BOTIN_DE_NADIE;
        if (!porQuien.has(quien)) {
            porQuien.set(quien, []);
        }
        porQuien.get(quien).push(cosa);
    });
    const nombres = [...porQuien.keys()].filter((q) => q !== BOTIN_DE_NADIE);
    if (porQuien.has(BOTIN_DE_NADIE)) {
        nombres.push(BOTIN_DE_NADIE);
    }
    return nombres.map((nombre) => ({ nombre: nombre, cosas: porQuien.get(nombre) }));
}
const BOTIN_TODAS = "todas";
function llenarElBotin(cuerpo, cosas) {
    const gastadas = cosas.filter((cosa) => cosa && cosa.gastado).length;
    const vista = document.createElement("div");
    const pintar = (modo) => {
        vista.textContent = "";
        const apartados = modo === "quien" ? repartirPorQuien(cosas) : repartirElBotin(cosas);
        if (apartados.length > 1) {
            pestanasDelBotin(apartados, vista);
        } else {
            const panel = document.createElement("div");
            panel.className = "campana-botin-panel";
            listaDeBotin((apartados[0] || { cosas: cosas }).cosas, panel);
            vista.appendChild(panel);
        }
    };
    if (cosas.length > 1) {
        const modos = document.createElement("div");
        modos.className = "campana-botin-modos";
        modos.setAttribute("role", "group");
        modos.setAttribute("aria-label", "Cómo se reparte el botín");
        const botones = [["apartado", "por apartado"], ["quien", "por quién lo lleva"]].map(([modo, texto]) => {
            const b = document.createElement("button");
            b.type = "button";
            b.className = "campana-botin-modo";
            b.textContent = texto;
            b.setAttribute("aria-pressed", modo === "apartado" ? "true" : "false");
            b.addEventListener("click", () => {
                botones.forEach((x) => x.setAttribute("aria-pressed", x === b ? "true" : "false"));
                pintar(modo);
            });
            modos.appendChild(b);
            return b;
        });
        cuerpo.appendChild(modos);
    }
    cuerpo.appendChild(vista);
    pintar("apartado");
    const pie = document.createElement("p");
    pie.className = "campana-botin-cuenta";
    const vale = cosas.filter((cosa) => !cosa.gastado && Number(cosa.valor) > 0)
        .reduce((suma, cosa) => suma + Number(cosa.valor) * (Number(cosa.cantidad) || 1), 0);
    pie.textContent =
        (cosas.length === 1 ? "1 cosa" : cosas.length + " cosas") +
        (gastadas
            ? " · " + gastadas + " gastada" + (gastadas === 1 ? "" : "s") +
              " · quedan " + (cosas.length - gastadas)
            : "") +
        (vale ? " · lo que queda vale " + numeroDeDinero(vale) + " po" : "");
    cuerpo.appendChild(pie);
}
function pestanasDelBotin(apartados, donde) {
    let juntas = [];
    apartados.forEach((apartado) => {
        juntas = juntas.concat(apartado.cosas);
    });
    const todas = [{ nombre: BOTIN_TODAS, cosas: juntas }].concat(apartados);
    const tira = document.createElement("div");
    tira.className = "campana-botin-pestanas";
    tira.setAttribute("role", "tablist");
    tira.setAttribute("aria-label", "Qué parte del botín se ve");
    const panel = document.createElement("div");
    panel.className = "campana-botin-panel";
    panel.id = "botin-panel";
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("tabindex", "0");
    const botones = todas.map((apartado, i) => {
        const boton = document.createElement("button");
        boton.type = "button";
        boton.className = "campana-botin-pestana";
        boton.setAttribute("role", "tab");
        boton.id = "botin-tab-" + i;
        boton.setAttribute("aria-controls", "botin-panel");
        boton.textContent = apartado.nombre;
        const cuantas = document.createElement("span");
        cuantas.className = "campana-botin-pestana-cuenta";
        cuantas.textContent = apartado.cosas.length;
        boton.appendChild(cuantas);
        return boton;
    });
    const elegir = (i, mover) => {
        botones.forEach((b, n) => {
            const suyo = n === i;
            b.setAttribute("aria-selected", suyo ? "true" : "false");
            b.tabIndex = suyo ? 0 : -1;
        });
        panel.setAttribute("aria-labelledby", "botin-tab-" + i);
        panel.textContent = "";
        if (i === 0) {
            apartados.forEach((apartado) => {
                const grupo = document.createElement("section");
                grupo.className = "campana-botin-grupo";
                const titulo = document.createElement("h3");
                titulo.className = "campana-botin-grupo-titulo";
                titulo.textContent = apartado.nombre;
                const cuantas = document.createElement("span");
                cuantas.className = "campana-botin-grupo-cuenta";
                cuantas.textContent =
                    apartado.cosas.length === 1 ? "1 cosa" : apartado.cosas.length + " cosas";
                titulo.appendChild(cuantas);
                grupo.appendChild(titulo);
                listaDeBotin(apartado.cosas, grupo);
                panel.appendChild(grupo);
            });
        } else {
            listaDeBotin(todas[i].cosas, panel);
        }
        panel.scrollTop = 0;
        if (mover) {
            botones[i].focus();
        }
    };
    botones.forEach((boton, i) => {
        boton.addEventListener("click", () => elegir(i, false));
        boton.addEventListener("keydown", (evento) => {
            const salto = { ArrowRight: 1, ArrowLeft: -1, Home: -99, End: 99 }[evento.key];
            if (salto === undefined) {
                return;
            }
            evento.preventDefault();
            const cuantos = botones.length;
            const siguiente =
                salto === -99 ? 0
                : salto === 99 ? cuantos - 1
                : (i + salto + cuantos) % cuantos;
            elegir(siguiente, true);
        });
        tira.appendChild(boton);
    });
    donde.appendChild(tira);
    donde.appendChild(panel);
    elegir(0, false);
}
function listaDeBotin(cosas, donde) {
    const lista = document.createElement("ul");
    lista.className = "campana-botin-lista";
    let gastadas = 0;
    cosas.forEach((cosa) => {
        const fila = document.createElement("li");
        fila.className = "campana-botin-cosa";
        const que = document.createElement("span");
        que.className = "campana-botin-que";
        que.textContent = cosa.que.toString().trim();
        const cantidad = Number(cosa.cantidad);
        const inicial = Number(cosa.inicial);
        if (cosa.cantidad !== undefined && cosa.cantidad !== "" && !Number.isNaN(cantidad)) {
            const cuantas = document.createElement("span");
            cuantas.className = "campana-botin-cantidad";
            cuantas.textContent = inicial && inicial !== cantidad ? "quedan " + cantidad + " de " + inicial : "×" + cantidad;
            que.appendChild(document.createTextNode(" "));
            que.appendChild(cuantas);
        }
        fila.appendChild(que);
        const pie = document.createElement("span");
        pie.className = "campana-botin-donde";
        if (cosa.gastado) {
            fila.classList.add("esta-gastado");
            gastadas += 1;
            const marca = document.createElement("span");
            marca.className = "campana-botin-gastado";
            marca.textContent = "gastado";
            pie.appendChild(marca);
        }
        const numero = Number(cosa.de);
        if (numero) {
            pie.appendChild(trozoDeBotin("sesión " + numero));
        }
        const quien = (cosa.quien || "").toString().trim();
        if (quien) {
            const suyo = trozoDeBotin("lo lleva " + quien);
            suyo.classList.add("campana-botin-quien");
            pie.appendChild(suyo);
        }
        const valor = Number(cosa.valor);
        if (valor > 0) {
            pie.appendChild(trozoDeBotin("vale " + numeroDeDinero(valor) + " po"
                + (Number(cosa.cantidad) > 1 ? " cada una" : "")));
        }
        if (pie.childNodes.length) {
            fila.appendChild(pie);
        }
        const efecto = (cosa.efecto || "").toString().trim();
        if (efecto) {
            const caja = document.createElement("span");
            caja.className = "campana-botin-efecto";
            caja.textContent = efecto;
            fila.appendChild(caja);
        }
        const hechizo = hechizoDeCosa(cosa);
        if (hechizo) {
            fila.appendChild(hechizo);
        }
        const retrato = imagenSeguraDeMesa(cosa.imagen);
        if (retrato) {
            fila.classList.add("tiene-foto");
            const boton = document.createElement("button");
            boton.type = "button";
            boton.className = "campana-botin-foto";
            boton.setAttribute("aria-haspopup", "dialog");
            boton.setAttribute(
                "aria-label", "Ver " + cosa.que.toString().trim() + " en grande");
            const img = document.createElement("img");
            img.className = "campana-botin-foto-img";
            img.src = imagenSeguraDeMesa(retrato);
            img.alt = "";
            img.loading = "lazy";
            img.decoding = "async";
            boton.appendChild(img);
            boton.addEventListener("click", () => window.lupa.abrir({
                ruta: retrato,
                texto: cosa.que.toString().trim(),
                que: "Imagen de",
                devolverA: boton,
            }));
            fila.insertBefore(boton, fila.firstChild);
        }
        lista.appendChild(fila);
    });
    donde.appendChild(lista);
    return gastadas;
}
const DATOS_DE_HECHIZO = [
    ["cargas", "Cargas"],
    ["lanzamiento", "Lanzamiento"],
    ["alcance", "Alcance"],
    ["duracion", "Duración"],
    ["tirada", "Tirada"],
];
function hechizoDeCosa(cosa) {
    const texto = (clave) => (cosa[clave] === undefined || cosa[clave] === null ? "" : cosa[clave]).toString().trim();
    const descripcion = texto("descripcion");
    const datos = DATOS_DE_HECHIZO.filter(([clave]) => texto(clave));
    const nombre = texto("hechizo");
    const magico = texto("rareza") || cosa.sintonizacion;
    if (!descripcion && !datos.length && !nombre && !magico) {
        return null;
    }
    const caja = document.createElement("details");
    caja.className = "campana-botin-hechizo";
    const tirador = document.createElement("summary");
    tirador.className = "campana-botin-hechizo-tirador";
    tirador.textContent = "Qué hace" + (nombre ? " «" + nombre + "»" : "");
    caja.appendChild(tirador);
    const nivel = texto("nivel");
    const linea = [
        nivel === "" ? "" : (Number(nivel) === 0 ? "Truco" : "Nivel " + nivel),
        texto("escuela"),
        texto("rareza"),
        cosa.sintonizacion ? "requiere sintonización" : "",
    ].filter(Boolean).join(" · ");
    if (linea) {
        const p = document.createElement("p");
        p.className = "campana-botin-hechizo-nivel";
        p.textContent = linea;
        caja.appendChild(p);
    }
    if (datos.length) {
        const lista = document.createElement("dl");
        lista.className = "campana-botin-hechizo-datos";
        datos.forEach(([clave, rotulo]) => {
            const fila = document.createElement("div");
            const dt = document.createElement("dt");
            dt.textContent = rotulo;
            const dd = document.createElement("dd");
            dd.textContent = texto(clave);
            fila.appendChild(dt);
            fila.appendChild(dd);
            lista.appendChild(fila);
        });
        caja.appendChild(lista);
    }
    descripcion.split(/\n+/).map((s) => s.trim()).filter(Boolean).forEach((parrafo) => {
        const p = document.createElement("p");
        p.className = "campana-botin-hechizo-texto";
        p.textContent = parrafo;
        caja.appendChild(p);
    });
    return caja;
}
const MONEDAS_DE_DND = [
    ["ppt", "platino", 1000],
    ["po", "oro", 100],
    ["pe", "electro", 50],
    ["pp", "plata", 10],
    ["pc", "cobre", 1],
];
function enCobre(cantidad, moneda) {
    const suya = MONEDAS_DE_DND.find(([clave]) => clave === (moneda || "po").toString().toLowerCase());
    return (Number(cantidad) || 0) * (suya ? suya[2] : 100);
}
function numeroDeDinero(n) {
    return (Math.round(n * 100) / 100).toString().replace(".", ",");
}
function bolsaEnMonedas(cobre) {
    const signo = cobre < 0 ? "−" : "";
    let resto = Math.abs(Math.round(cobre));
    const trozos = [];
    [["po", 100], ["pp", 10], ["pc", 1]].forEach(([clave, vale]) => {
        const cuantas = Math.floor(resto / vale);
        resto -= cuantas * vale;
        if (cuantas) {
            trozos.push(cuantas + " " + clave);
        }
    });
    if (!trozos.length) {
        return "nada";
    }
    return signo + (trozos.length === 1 ? trozos[0] : trozos.slice(0, -1).join(", ") + " y " + trozos[trozos.length - 1]);
}
function nombresDeLaMesa(campana) {
    return (campana && Array.isArray(campana.personajes) ? campana.personajes : [])
        .map((p) => (p && p.nombre ? p.nombre.toString().trim() : ""))
        .filter(Boolean);
}
function repartoDeMovimiento(m, mesa) {
    const llano = (s) => s.toString().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
    const signo = m.sentido === "sale" ? -1 : 1;
    const salida = [];
    (Array.isArray(m.reparto) ? m.reparto : []).forEach((linea) => {
        const trozos = /^(.+?)\s*[:=]\s*(\d+(?:[.,]\d+)?)\s*$/.exec((linea || "").toString());
        if (!trozos) {
            return;
        }
        const cobre = enCobre(Number(trozos[2].replace(",", ".")), m.moneda) * signo;
        const quien = llano(trozos[1]);
        if (quien === "cada uno" || quien === "todos") {
            mesa.forEach((nombre) => salida.push([nombre, cobre]));
            return;
        }
        const suyo = mesa.find((nombre) => llano(nombre) === quien);
        salida.push([suyo || trozos[1].trim(), cobre]);
    });
    return salida;
}
function movimientosDeDinero(campana) {
    const crudos = campana && campana.dinero && Array.isArray(campana.dinero.movimientos)
        ? campana.dinero.movimientos : [];
    return crudos.filter((m) => m && Number(m.cantidad) > 0 && (m.que || "").toString().trim());
}
function llenarElDinero(cuerpo, movimientos, mesa) {
    let saldo = 0;
    const deCadaUno = new Map((mesa || []).map((nombre) => [nombre, 0]));
    let delGrupo = 0;
    const filas = movimientos.map((m) => {
        const cobre = enCobre(m.cantidad, m.moneda) * (m.sentido === "sale" ? -1 : 1);
        saldo += cobre;
        const reparto = repartoDeMovimiento(m, mesa || []);
        let repartido = 0;
        reparto.forEach(([nombre, suyo]) => {
            deCadaUno.set(nombre, (deCadaUno.get(nombre) || 0) + suyo);
            repartido += suyo;
        });
        delGrupo += cobre - repartido;
        return { m, cobre, despues: saldo, reparto };
    });
    const hayReparto = filas.some((f) => f.reparto.length);
    const columnas = document.createElement("div");
    columnas.className = "dinero-columnas";
    const izquierda = document.createElement("div");
    izquierda.className = "dinero-izquierda";
    const derecha = document.createElement("div");
    derecha.className = "dinero-derecha";
    columnas.appendChild(izquierda);
    columnas.appendChild(derecha);
    cuerpo.appendChild(columnas);
    const nota = document.createElement("div");
    nota.className = "cuaderno-postit misiones-nota dinero-nota";
    const titulo = document.createElement("h3");
    titulo.className = "dinero-nota-titulo";
    titulo.textContent = "Lo que tenemos";
    nota.appendChild(titulo);
    const cuanto = document.createElement("p");
    cuanto.className = "dinero-nota-cuanto";
    cuanto.textContent = bolsaEnMonedas(saldo);
    nota.appendChild(cuanto);
    if (saldo % 100) {
        const enOro = document.createElement("p");
        enOro.className = "dinero-nota-oro";
        enOro.textContent = "(" + numeroDeDinero(saldo / 100) + " po en oro)";
        nota.appendChild(enOro);
    }
    if (hayReparto) {
        const subtitulo = document.createElement("h4");
        subtitulo.className = "dinero-nota-sub";
        subtitulo.textContent = "Lo que lleva cada uno";
        nota.appendChild(subtitulo);
        const lista = document.createElement("ul");
        lista.className = "dinero-nota-cada-uno";
        const linea = (nombre, cobre, clase) => {
            const li = document.createElement("li");
            if (clase) {
                li.className = clase;
            }
            const quien = document.createElement("span");
            quien.className = "dinero-nota-quien";
            quien.textContent = nombre;
            li.appendChild(quien);
            li.appendChild(document.createTextNode(" " + bolsaEnMonedas(cobre)));
            lista.appendChild(li);
        };
        deCadaUno.forEach((cobre, nombre) => linea(nombre, cobre));
        if (Math.round(delGrupo)) {
            linea("Del grupo", delGrupo, "es-del-grupo");
        }
        nota.appendChild(lista);
    }
    derecha.appendChild(nota);
    const tabla = document.createElement("table");
    tabla.className = "campana-dinero-tabla";
    const leyenda = document.createElement("caption");
    leyenda.textContent = "Entradas y gastos";
    tabla.appendChild(leyenda);
    const cabeza = document.createElement("thead");
    const filaCabeza = document.createElement("tr");
    ["Sesión", "Concepto", "Entra", "Sale", "Queda"].forEach((texto) => {
        const th = document.createElement("th");
        th.scope = "col";
        th.textContent = texto;
        filaCabeza.appendChild(th);
    });
    cabeza.appendChild(filaCabeza);
    tabla.appendChild(cabeza);
    const cuerpoTabla = document.createElement("tbody");
    filas.forEach(({ m, cobre, despues, reparto }) => {
        const tr = document.createElement("tr");
        const celda = (texto, clase) => {
            const td = document.createElement("td");
            if (clase) {
                td.className = clase;
            }
            td.textContent = texto;
            tr.appendChild(td);
            return td;
        };
        const moneda = (m.moneda || "po").toString().toLowerCase();
        celda(Number(m.de) ? String(Number(m.de)) : "—");
        const concepto = celda(m.que.toString().trim());
        if ((m.quien || "").toString().trim()) {
            const quien = document.createElement("span");
            quien.className = "campana-dinero-quien";
            quien.textContent = m.quien.toString().trim();
            concepto.appendChild(quien);
        }
        if (reparto.length) {
            const partes = document.createElement("span");
            partes.className = "campana-dinero-reparto";
            reparto.forEach(([nombre, suyo], i) => {
                const parte = document.createElement("span");
                parte.className = "campana-dinero-parte";
                parte.textContent = nombre + " " + numeroDeDinero(Math.abs(suyo) / enCobre(1, moneda)) + " " + moneda;
                partes.appendChild(parte);
                if (i < reparto.length - 1) {
                    partes.appendChild(document.createTextNode(" · "));
                }
            });
            concepto.appendChild(partes);
        }
        celda(cobre > 0 ? "+" + numeroDeDinero(Number(m.cantidad)) + " " + moneda : "", "es-numero");
        celda(cobre < 0 ? "−" + numeroDeDinero(Number(m.cantidad)) + " " + moneda : "", "es-numero");
        celda(numeroDeDinero(despues / 100) + " po", "es-numero");
        tr.setAttribute("data-sentido", cobre < 0 ? "sale" : "entra");
        cuerpoTabla.appendChild(tr);
    });
    tabla.appendChild(cuerpoTabla);
    const filtros = document.createElement("div");
    filtros.className = "dinero-filtros";
    filtros.setAttribute("role", "group");
    filtros.setAttribute("aria-label", "Qué movimientos se ven");
    const cuantasSeVen = document.createElement("p");
    cuantasSeVen.className = "visually-hidden";
    cuantasSeVen.setAttribute("aria-live", "polite");
    const botonesFiltro = [["entra", "ganancia"], ["sale", "pérdida"]].map(([sentido, texto]) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "dinero-filtro";
        b.textContent = texto;
        b.setAttribute("aria-pressed", "false");
        b.addEventListener("click", () => {
            const poner = b.getAttribute("aria-pressed") !== "true";
            botonesFiltro.forEach((x) => x.setAttribute("aria-pressed", x === b && poner ? "true" : "false"));
            let vistas = 0;
            cuerpoTabla.querySelectorAll("tr").forEach((tr) => {
                tr.hidden = poner && tr.getAttribute("data-sentido") !== sentido;
                vistas += tr.hidden ? 0 : 1;
            });
            cuantasSeVen.textContent = poner
                ? (vistas === 1 ? "1 movimiento" : vistas + " movimientos") + " de " + texto + "."
                : "Todos los movimientos.";
            vacio.hidden = vistas > 0;
            vacio.textContent = "Todavía no hay ninguna " + texto + " apuntada.";
        });
        filtros.appendChild(b);
        return b;
    });
    izquierda.appendChild(filtros);
    izquierda.appendChild(cuantasSeVen);
    const caja = document.createElement("div");
    caja.className = "campana-dinero-caja";
    caja.setAttribute("tabindex", "0");
    caja.setAttribute("role", "region");
    caja.setAttribute("aria-label", "Entradas y gastos, con scroll");
    caja.appendChild(tabla);
    izquierda.appendChild(caja);
    const vacio = document.createElement("p");
    vacio.className = "campana-conversor-nota";
    vacio.hidden = true;
    izquierda.appendChild(vacio);
    derecha.appendChild(conversorDeMonedas());
}
let cuentaDeConversores = 0;
function conversorDeMonedas() {
    cuentaDeConversores += 1;
    const id = "conversor-" + cuentaDeConversores;
    const caja = document.createElement("div");
    caja.className = "campana-conversor";
    const titulo = document.createElement("h3");
    titulo.className = "campana-dinero-titulo";
    titulo.id = id + "-titulo";
    titulo.textContent = "Conversor de monedas";
    caja.appendChild(titulo);
    caja.setAttribute("role", "group");
    caja.setAttribute("aria-labelledby", titulo.id);
    const fila = document.createElement("div");
    fila.className = "campana-conversor-fila";
    const lCuanto = document.createElement("label");
    lCuanto.htmlFor = id + "-cuanto";
    lCuanto.textContent = "Cuánto";
    const cuanto = document.createElement("input");
    cuanto.id = id + "-cuanto";
    cuanto.type = "number";
    cuanto.min = "0";
    cuanto.step = "any";
    cuanto.inputMode = "decimal";
    cuanto.value = "1";
    const lDe = document.createElement("label");
    lDe.htmlFor = id + "-de";
    lDe.textContent = "De";
    const de = document.createElement("select");
    de.id = id + "-de";
    MONEDAS_DE_DND.forEach(([clave, nombre]) => de.appendChild(new Option(clave + " (" + nombre + ")", clave)));
    de.value = "po";
    [lCuanto, cuanto, lDe, de].forEach((x) => fila.appendChild(x));
    caja.appendChild(fila);
    const salida = document.createElement("ul");
    salida.className = "campana-conversor-salida";
    salida.setAttribute("aria-live", "polite");
    const pintar = () => {
        const cobre = enCobre(Number(String(cuanto.value).replace(",", ".")) || 0, de.value);
        salida.textContent = "";
        MONEDAS_DE_DND.filter(([clave]) => clave !== de.value).forEach(([clave, nombre, vale]) => {
            const li = document.createElement("li");
            li.textContent = "= " + numeroDeDinero(cobre / vale) + " " + clave + " (" + nombre + ")";
            salida.appendChild(li);
        });
    };
    cuanto.addEventListener("input", pintar);
    de.addEventListener("change", pintar);
    caja.appendChild(salida);
    const nota = document.createElement("p");
    nota.className = "campana-conversor-nota";
    nota.textContent = "1 po = 10 pp = 100 pc · 1 pe = 5 pp · 1 ppt = 10 po";
    caja.appendChild(nota);
    pintar();
    return caja;
}
let botinDeLaMesa = [];
let dineroDeLaMesa = { movimientos: [], mesa: [] };
function ponerBotinDeLaMesa(campana) {
    botinDeLaMesa = cosasDelBotin(campana || {});
    dineroDeLaMesa = { movimientos: movimientosDeDinero(campana || {}), mesa: nombresDeLaMesa(campana || {}) };
}
function dineroDeUnPj(nombre) {
    const llano = (s) => comoSeEscribeElTipo(s);
    let total = 0;
    const de = [];
    dineroDeLaMesa.movimientos.forEach((m) => {
        repartoDeMovimiento(m, dineroDeLaMesa.mesa).forEach(([quien, cobre]) => {
            if (llano(quien) === llano(nombre)) {
                total += cobre;
                de.push([m, cobre]);
            }
        });
    });
    if (!de.length) {
        return null;
    }
    const caja = document.createElement("div");
    caja.className = "mesa-botin mesa-dinero";
    const titulo = document.createElement("h3");
    titulo.className = "mesa-botin-titulo";
    titulo.textContent = "Su dinero";
    caja.appendChild(titulo);
    const cuanto = document.createElement("p");
    cuanto.className = "mesa-dinero-cuanto";
    cuanto.textContent = bolsaEnMonedas(total);
    caja.appendChild(cuanto);
    const lista = document.createElement("ul");
    lista.className = "mesa-botin-lista mesa-dinero-lista";
    de.forEach(([m, cobre]) => {
        const li = document.createElement("li");
        const moneda = (m.moneda || "po").toString().toLowerCase();
        li.textContent = (cobre < 0 ? "−" : "+") + numeroDeDinero(Math.abs(cobre) / enCobre(1, moneda)) + " "
            + moneda + " · " + m.que.toString().trim() + (Number(m.de) ? " (sesión " + Number(m.de) + ")" : "");
        lista.appendChild(li);
    });
    caja.appendChild(lista);
    return caja;
}
function botinDeUnPj(nombre) {
    const llano = (s) => comoSeEscribeElTipo(s);
    const suyas = botinDeLaMesa.filter((c) => !c.gastado && llano(c.quien) === llano(nombre));
    if (!suyas.length) {
        return null;
    }
    const caja = document.createElement("section");
    caja.className = "mesa-botin";
    const titulo = document.createElement("h3");
    titulo.className = "mesa-botin-titulo";
    titulo.textContent = "Lo que lleva del botín";
    caja.appendChild(titulo);
    const lista = document.createElement("ul");
    lista.className = "mesa-botin-lista";
    suyas.forEach((c) => {
        const li = document.createElement("li");
        const hay = c.cantidad !== undefined && c.cantidad !== "";
        const habia = c.inicial !== undefined && c.inicial !== "" && Number(c.inicial) !== Number(c.cantidad);
        li.textContent = c.que.toString().trim()
            + (hay ? (habia ? " (quedan " + c.cantidad + " de " + c.inicial + ")" : " ×" + c.cantidad) : "");
        lista.appendChild(li);
    });
    caja.appendChild(lista);
    return caja;
}
function trozoDeBotin(texto) {
    const trozo = document.createElement("span");
    trozo.className = "campana-botin-trozo";
    trozo.textContent = texto;
    return trozo;
}
function estadoDeMision(cosa) {
    const estado = (cosa.estado || "").toString().trim().toLowerCase();
    if (estado === "completada" || estado === "fallada") {
        return estado;
    }
    return cosa.hecha ? "completada" : "pendiente";
}
function extrasDeMision(trozos) {
    const hay = trozos.filter(Boolean);
    if (!hay.length) {
        return null;
    }
    const extra = document.createElement("span");
    extra.className = "misiones-extra";
    extra.textContent = hay.join(" · ");
    return extra;
}
function pistasDeMision(cosa) {
    const pistas = (Array.isArray(cosa.pistas) ? cosa.pistas : [])
        .map((p) => (p || "").toString().trim()).filter(Boolean);
    if (!pistas.length) {
        return null;
    }
    const caja = document.createElement("details");
    caja.className = "misiones-pistas";
    const tirador = document.createElement("summary");
    tirador.textContent = pistas.length === 1 ? "1 pista" : pistas.length + " pistas";
    caja.appendChild(tirador);
    const lista = document.createElement("ul");
    pistas.forEach((p) => {
        const li = document.createElement("li");
        li.textContent = p;
        lista.appendChild(li);
    });
    caja.appendChild(lista);
    return caja;
}
function sesionesDeMision(cosa) {
    const de = Number(cosa.de);
    const hasta = Number(cosa.hasta);
    if (de && hasta && de !== hasta) {
        return "sesiones " + de + " a " + hasta;
    }
    if (hasta) {
        return "sesión " + hasta;
    }
    return de ? "desde la sesión " + de : "";
}
function misionesDe(campana) {
    return (Array.isArray(campana.misiones) ? campana.misiones : [])
        .map((apartado) => ({
            nombre: (apartado && apartado.nombre ? apartado.nombre : "")
                .toString().trim(),
            cosas: (Array.isArray(apartado && apartado.cosas) ? apartado.cosas : [])
                .filter((c) => c && (c.que || "").toString().trim())
                .map((c) => Object.assign({}, c, { estado: estadoDeMision(c) })),
        }))
        .filter((apartado) => apartado.cosas.length);
}
function llenarLasMisiones(cuerpo, misiones) {
    const nota = document.createElement("div");
    nota.className = "cuaderno-postit misiones-nota";
    let pendientes = 0;
    const cerradas = [];
    misiones.forEach((apartado) => {
        apartado.cosas.filter((c) => c.estado !== "pendiente")
            .forEach((c) => cerradas.push(Object.assign({ apartado: apartado.nombre }, c)));
        const abiertas = apartado.cosas.filter((c) => c.estado === "pendiente");
        if (!abiertas.length) {
            return;
        }
        const caja = document.createElement("details");
        caja.className = "misiones-apartado";
        caja.open = true;
        const tirador = document.createElement("summary");
        tirador.className = "misiones-tirador";
        const titulo = document.createElement("h3");
        titulo.className = "misiones-titulo";
        const flecha = document.createElement("span");
        flecha.className = "misiones-flecha";
        flecha.setAttribute("aria-hidden", "true");
        flecha.textContent = "▾";
        titulo.appendChild(flecha);
        const nombre = document.createElement("span");
        nombre.textContent = apartado.nombre || "sin apartado";
        titulo.appendChild(nombre);
        const quedan = abiertas.length;
        pendientes += quedan;
        const cuenta = document.createElement("span");
        cuenta.className = "misiones-cuenta";
        cuenta.textContent = quedan === 1 ? "queda 1" : "quedan " + quedan;
        titulo.appendChild(cuenta);
        tirador.appendChild(titulo);
        caja.appendChild(tirador);
        const lista = document.createElement("ul");
        lista.className = "cuaderno-tareas";
        abiertas.sort((a, b) => (b.urgente ? 1 : 0) - (a.urgente ? 1 : 0));
        abiertas.forEach((cosa) => {
            const fila = document.createElement("li");
            if (cosa.urgente) {
                const marca = document.createElement("span");
                marca.className = "misiones-urgente";
                marca.textContent = "urgente";
                fila.appendChild(marca);
                fila.appendChild(document.createTextNode(" "));
            }
            fila.appendChild(document.createTextNode(cosa.que.toString().trim()));
            const numero = Number(cosa.de);
            if (numero) {
                fila.appendChild(document.createTextNode(" "));
                const de = document.createElement("span");
                de.className = "misiones-de";
                de.textContent = "sesión " + numero;
                fila.appendChild(de);
            }
            const extra = extrasDeMision([
                cosa.plazo ? "plazo: " + cosa.plazo.toString().trim() : "",
                cosa.quien ? "lo pide " + cosa.quien.toString().trim() : "",
                cosa.recompensa ? "recompensa: " + cosa.recompensa.toString().trim() : "",
            ]);
            if (extra) {
                fila.appendChild(extra);
            }
            const pistas = pistasDeMision(cosa);
            if (pistas) {
                fila.appendChild(pistas);
            }
            lista.appendChild(fila);
        });
        caja.appendChild(lista);
        nota.appendChild(caja);
    });
    const pie = document.createElement("p");
    pie.className = "misiones-pie";
    pie.textContent = pendientes === 0
        ? "No queda nada pendiente."
        : (pendientes === 1 ? "Queda 1 cosa por hacer."
            : "Quedan " + pendientes + " cosas por hacer.");
    nota.appendChild(pie);
    if (cerradas.length) {
        nota.appendChild(historicoDeMisiones(cerradas));
    }
    cuerpo.appendChild(nota);
}
function historicoDeMisiones(cerradas) {
    const hechas = cerradas.filter((c) => c.estado === "completada").length;
    const falladas = cerradas.length - hechas;
    const caja = document.createElement("details");
    caja.className = "misiones-historico";
    const tirador = document.createElement("summary");
    tirador.className = "misiones-tirador";
    const titulo = document.createElement("h3");
    titulo.className = "misiones-titulo";
    const flecha = document.createElement("span");
    flecha.className = "misiones-flecha";
    flecha.setAttribute("aria-hidden", "true");
    flecha.textContent = "▾";
    titulo.appendChild(flecha);
    const nombre = document.createElement("span");
    nombre.textContent = "el histórico";
    titulo.appendChild(nombre);
    const cuenta = document.createElement("span");
    cuenta.className = "misiones-cuenta";
    cuenta.textContent = [
        hechas ? hechas + (hechas === 1 ? " completada" : " completadas") : "",
        falladas ? falladas + (falladas === 1 ? " fallida" : " fallidas") : "",
    ].filter(Boolean).join(" · ");
    titulo.appendChild(cuenta);
    tirador.appendChild(titulo);
    caja.appendChild(tirador);
    const lista = document.createElement("ul");
    lista.className = "misiones-hechas";
    cerradas
        .map((c, i) => ({ c, i }))
        .sort((a, b) => (Number(b.c.hasta) || 0) - (Number(a.c.hasta) || 0) || a.i - b.i)
        .forEach(({ c }) => {
            const fallada = c.estado === "fallada";
            const fila = document.createElement("li");
            fila.className = "misiones-hecha" + (fallada ? " es-fallada" : "");
            const marca = document.createElement("span");
            marca.className = "misiones-marca";
            marca.setAttribute("aria-hidden", "true");
            marca.textContent = fallada ? "✗" : "✓";
            fila.appendChild(marca);
            const que = document.createElement("span");
            que.className = "misiones-que";
            que.textContent = c.que.toString().trim();
            fila.appendChild(que);
            const obtenida = (c.obtenida || "").toString().trim();
            const prometida = (c.recompensa || "").toString().trim();
            let premio = "";
            if (obtenida) {
                premio = "recompensa: " + obtenida;
            } else if (fallada && prometida) {
                premio = "se perdió: " + prometida;
            } else if (!fallada) {
                premio = "sin recompensa";
            }
            const extra = extrasDeMision([
                fallada ? "fallida" : "completada",
                sesionesDeMision(c),
                c.apartado,
                c.quien ? "la pidió " + c.quien.toString().trim() : "",
                premio,
            ]);
            fila.appendChild(extra);
            lista.appendChild(fila);
        });
    caja.appendChild(lista);
    return caja;
}
function pintarSesiones(lista, campana, publicadas) {
    const sesiones = (Array.isArray(campana.sesiones) ? campana.sesiones : [])
        .map((sesion) => {
            const publicada = publicadas[sinExtensionNotas(sesion && sesion.url)];
            if (!publicada) {
                return Object.assign({}, sesion, { hecha: false });
            }
            return Object.assign({}, sesion, {
                titulo: publicada.title || sesion.titulo,
                fecha: publicada.date || sesion.fecha,
                hecha: true,
            });
        })
        .sort((a, b) => (Number(b.numero) || 0) - (Number(a.numero) || 0));
    if (!sesiones.length) {
        lista.innerHTML =
            '<li class="entries-empty">Todavía no hay notas de esta campaña.</li>';
        return;
    }
    lista.innerHTML = sesiones.map(filaDeSesion).join("");
    prepararLaCronica(campana, sesiones.filter((s) => s.hecha));
    lista.querySelectorAll("[data-sesion-resumen]").forEach((boton) => {
        const sesion = sesiones.find((s) => String(Number(s.numero)) === boton.getAttribute("data-sesion-resumen"));
        if (!sesion) {
            return;
        }
        boton.addEventListener("click", () =>
            window.ventanaModal.abrir({
                titulo: "resumen_sesion_" + String(Number(sesion.numero)).padStart(2, "0") + ".txt",
                clase: "modal-resumen",
                devolverA: boton,
                llenar: (cuerpo) => llenarElResumen(cuerpo, sesion),
            })
        );
    });
}
function llenarElResumen(cuerpo, sesion) {
    const corto = (sesion.titulo || "").toString().replace(/^\s*sesi[oó]n\s*\d+\s*(?:[·.:\-–—]\s*)?/i, "").trim();
    const titulo = document.createElement("h3");
    titulo.className = "campana-resumen-titulo";
    titulo.textContent = "Sesión " + Number(sesion.numero) + (corto ? " — " + corto : "");
    cuerpo.appendChild(titulo);
    cuerpo.appendChild(listaDelResumen(sesion));
    const leer = document.createElement("a");
    leer.className = "campana-resumen-leer";
    leer.href = rutaSeguraNotas(sesion.url);
    leer.textContent = "leer las notas enteras →";
    cuerpo.appendChild(leer);
    ponerRutaDeLaSesion(cuerpo, sesion);
}
function ponerRutaDeLaSesion(caja, sesion) {
    const ruta = (sesion.ruta || "").toString().trim();
    if (!ruta) {
        return;
    }
    const enlace = document.createElement("a");
    enlace.className = "campana-resumen-leer campana-resumen-ruta";
    enlace.href = rutaSeguraNotas(ruta);
    enlace.textContent = "🗺️ la ruta en el mapa →";
    caja.appendChild(enlace);
}
function listaDelResumen(sesion) {
    const lista = document.createElement("ul");
    lista.className = "campana-resumen-lista";
    (sesion.resumen || "").toString().split(/\n+/).map((l) => l.trim()).filter(Boolean).forEach((linea) => {
        const li = document.createElement("li");
        const dos = linea.indexOf(": ");
        if (dos > 0 && dos < 70) {
            const quien = document.createElement("strong");
            quien.textContent = linea.slice(0, dos) + ":";
            li.appendChild(quien);
            li.appendChild(document.createTextNode(" " + linea.slice(dos + 2)));
        } else {
            li.textContent = linea;
        }
        lista.appendChild(li);
    });
    return lista;
}
function listaDeCampana(lista) {
    return (Array.isArray(lista) ? lista : [])
        .filter((x) => x && typeof x === "object")
        .map((x, i) => Object.assign({ _orden: i }, x))
        .sort((a, b) => (Number(b.de) || 0) - (Number(a.de) || 0) || a._orden - b._orden);
}
function pieDeFoto(cosa, extra) {
    return [cosa.titulo, extra, Number(cosa.de) ? "sesión " + Number(cosa.de) : ""]
        .filter((x) => x && String(x).trim()).join(" · ");
}
function fotoQueSeAmplia(ruta, pie, alt) {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "lightbox-trigger campana-foto";
    boton.setAttribute("data-completa", rutaSeguraNotas(ruta));
    boton.setAttribute("data-pie", pie);
    boton.setAttribute("aria-label", "Ver en grande: " + pie);
    const img = document.createElement("img");
    img.src = rutaSeguraNotas(ruta);
    img.alt = alt || "";
    img.loading = "lazy";
    img.decoding = "async";
    boton.appendChild(img);
    return boton;
}
function llenarBotinYDinero(cuerpo, cosas, dinero, mesa) {
    const partes = [];
    if (cosas.length) {
        partes.push(["💰", "lo que llevamos", (caja) => llenarElBotin(caja, cosas)]);
    }
    if (dinero.length) {
        partes.push(["🪙", "el dinero", (caja) => llenarElDinero(caja, dinero, mesa)]);
    }
    if (partes.length === 1) {
        partes[0][2](cuerpo);
        return;
    }
    const pestanas = document.createElement("div");
    pestanas.className = "campana-botin-modos campana-botin-pestanas";
    pestanas.setAttribute("role", "group");
    pestanas.setAttribute("aria-label", "Qué ver");
    const vista = document.createElement("div");
    const botones = partes.map(([emoji, texto, llenar], n) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "campana-botin-modo";
        b.textContent = emoji + " " + texto;
        b.setAttribute("aria-pressed", n === 0 ? "true" : "false");
        b.addEventListener("click", () => {
            botones.forEach((x) => x.setAttribute("aria-pressed", x === b ? "true" : "false"));
            vista.textContent = "";
            llenar(vista);
        });
        pestanas.appendChild(b);
        return b;
    });
    cuerpo.appendChild(pestanas);
    cuerpo.appendChild(vista);
    partes[0][2](vista);
}
function llenarLoExtra(cuerpo, imagenes, mapa, zonas) {
    const botonDeMapa = (url, emoji, texto) => {
        const enlace = document.createElement("a");
        enlace.className = "campana-boton";
        enlace.href = rutaSeguraNotas(String(url));
        const icono = document.createElement("span");
        icono.className = "campana-boton-emoji";
        icono.setAttribute("aria-hidden", "true");
        icono.textContent = emoji;
        const letras = document.createElement("span");
        letras.className = "campana-boton-texto";
        letras.textContent = texto;
        enlace.append(icono, letras);
        return enlace;
    };
    if (mapa) {
        const p = document.createElement("p");
        p.className = "campana-extra-arriba";
        p.appendChild(botonDeMapa(mapa, "🗺️", "el mapamundi →"));
        cuerpo.appendChild(p);
    }
    if (zonas && zonas.length) {
        const titulo = document.createElement("h3");
        titulo.className = "campana-extra-zonas-titulo";
        titulo.textContent = "Los mapas de las zonas";
        const lista = document.createElement("ul");
        lista.className = "campana-extra-zonas";
        zonas.forEach((z) => {
            const li = document.createElement("li");
            li.appendChild(botonDeMapa(z.url, "📍", String(z.titulo) + " →"));
            lista.appendChild(li);
        });
        cuerpo.append(titulo, lista);
    }
    if (imagenes.length) {
        llenarLasImagenes(cuerpo, imagenes);
    }
}
function llenarLasImagenes(cuerpo, imagenes) {
    const intro = document.createElement("p");
    intro.className = "campana-galeria-intro";
    intro.textContent = (imagenes.length === 1 ? "1 imagen" : imagenes.length + " imágenes")
        + ". Pulsa una para verla en grande.";
    cuerpo.appendChild(intro);
    const rejilla = document.createElement("ul");
    rejilla.className = "campana-galeria";
    rejilla.setAttribute("data-visor-grupo", "");
    imagenes.forEach((cosa) => {
        const li = document.createElement("li");
        li.className = "campana-galeria-cosa";
        const pie = pieDeFoto(cosa, cosa.quien ? "de " + cosa.quien : "");
        li.appendChild(fotoQueSeAmplia(cosa.imagen, pie || "imagen", ""));
        const texto = document.createElement("p");
        texto.className = "campana-galeria-pie";
        const titulo = document.createElement("strong");
        titulo.textContent = cosa.titulo || "sin título";
        texto.appendChild(titulo);
        const datos = [cosa.quien ? "de " + cosa.quien : "", Number(cosa.de) ? "sesión " + Number(cosa.de) : ""]
            .filter(Boolean).join(" · ");
        if (datos) {
            const span = document.createElement("span");
            span.className = "campana-galeria-datos";
            span.textContent = datos;
            texto.appendChild(span);
        }
        li.appendChild(texto);
        if (cosa.nota) {
            const nota = document.createElement("p");
            nota.className = "campana-galeria-nota";
            nota.textContent = cosa.nota;
            li.appendChild(nota);
        }
        rejilla.appendChild(li);
    });
    cuerpo.appendChild(rejilla);
}
function llenarLosDocumentos(cuerpo, documentos) {
    const intro = document.createElement("p");
    intro.className = "campana-galeria-intro";
    intro.textContent = (documentos.length === 1 ? "1 documento" : documentos.length + " documentos")
        + " de los que nos hemos encontrado.";
    cuerpo.appendChild(intro);
    const lista = document.createElement("ul");
    lista.className = "campana-documentos";
    documentos.forEach((doc) => {
        const li = document.createElement("li");
        li.className = "campana-documento";
        const cabeza = document.createElement("h3");
        cabeza.className = "campana-documento-titulo";
        cabeza.textContent = doc.titulo;
        li.appendChild(cabeza);
        const datos = [doc.tipo, Number(doc.de) ? "sesión " + Number(doc.de) : "", doc.donde]
            .filter((x) => x && String(x).trim()).join(" · ");
        if (datos) {
            const p = document.createElement("p");
            p.className = "campana-galeria-datos";
            p.textContent = datos;
            li.appendChild(p);
        }
        const fotos = ["imagen", "imagen_2", "imagen_3"].map((k) => doc[k]).filter(Boolean);
        if (fotos.length) {
            const tira = document.createElement("div");
            tira.className = "campana-documento-fotos";
            tira.setAttribute("data-visor-grupo", "");
            fotos.forEach((ruta, i) => {
                const pie = pieDeFoto(doc, fotos.length > 1 ? (i + 1) + " de " + fotos.length : "");
                tira.appendChild(fotoQueSeAmplia(ruta, pie, ""));
            });
            li.appendChild(tira);
        }
        if (doc.texto && String(doc.texto).trim()) {
            const pliegue = document.createElement("details");
            pliegue.className = "campana-documento-texto";
            const resumen = document.createElement("summary");
            resumen.textContent = "lo que pone";
            pliegue.appendChild(resumen);
            String(doc.texto).split(/\n\s*\n|\n/).filter((x) => x.trim()).forEach((parrafo) => {
                const p = document.createElement("p");
                p.textContent = parrafo.trim();
                pliegue.appendChild(p);
            });
            li.appendChild(pliegue);
        }
        lista.appendChild(li);
    });
    cuerpo.appendChild(lista);
}
function prepararLaCronica(campana, publicadas) {
    const boton = document.querySelector("[data-campana-cronica-abrir]");
    if (!boton) {
        return;
    }
    boton.removeAttribute("data-por-ver");
    boton.hidden = !publicadas.length;
    if (!publicadas.length || boton.dataset.listo) {
        return;
    }
    boton.dataset.listo = "1";
    const enOrden = publicadas.slice().sort((a, b) => (Number(a.numero) || 0) - (Number(b.numero) || 0));
    boton.addEventListener("click", () =>
        window.ventanaModal.abrir({
            titulo: "cronica.txt",
            clase: "modal-cronica",
            devolverA: boton,
            llenar: (cuerpo) => llenarLaCronica(cuerpo, campana, enOrden),
        })
    );
}
let NPCS_DE_LA_CRONICA = null;
function npcsDeLaCronica(campana) {
    const clave = (campana.clave || "").toString().trim();
    if (!NPCS_DE_LA_CRONICA) {
        NPCS_DE_LA_CRONICA = !/^[a-z0-9_-]+$/i.test(clave)
            ? Promise.resolve([])
            : window.pedirDatos("/datos/notas_rol/npcs-" + clave + ".json")
                .then((r) => (r.ok ? r.json() : {}))
                .then((d) => (Array.isArray(d && d.personajes) ? d.personajes : []))
                .catch(() => []);
    }
    return NPCS_DE_LA_CRONICA;
}
function ponerNpcsDeLaSesion(caja, npcs, n) {
    const suyos = npcs.filter((x) => x && x.nombre && Number(x.primera) === n);
    if (!suyos.length) {
        return;
    }
    const sub = document.createElement("h4");
    sub.className = "cronica-subtitulo";
    sub.textContent = "Conocimos a";
    const lista = document.createElement("ul");
    lista.className = "cronica-npcs";
    suyos.forEach((x) => {
        const li = document.createElement("li");
        li.className = "cronica-npc";
        const foto = rutaSeguraNotas(String(x.token_mini || x.token || ""));
        if (foto && foto !== "#") {
            const img = document.createElement("img");
            img.src = foto;
            img.alt = "";
            img.loading = "lazy";
            img.className = "cronica-npc-foto";
            li.appendChild(img);
        } else {
            const ini = document.createElement("span");
            ini.className = "cronica-npc-foto cronica-npc-inicial";
            ini.setAttribute("aria-hidden", "true");
            ini.textContent = x.nombre.toString().trim().charAt(0);
            li.appendChild(ini);
        }
        const nombre = document.createElement("span");
        nombre.className = "cronica-npc-nombre";
        nombre.textContent = x.nombre.toString().trim() + (x.que ? " · " + x.que : "");
        li.appendChild(nombre);
        lista.appendChild(li);
    });
    const antesDe = caja.querySelector(".cronica-subtitulo, .campana-resumen-leer");
    caja.insertBefore(sub, antesDe);
    caja.insertBefore(lista, antesDe);
}
function llenarLaCronica(cuerpo, campana, sesiones) {
    const misiones = misionesDe(campana);
    const botin = cosasDelBotin(campana);
    const dinero = movimientosDeDinero(campana);
    const de = (x, n) => Number(x) === n;
    const intro = document.createElement("p");
    intro.className = "cronica-intro";
    intro.textContent = (sesiones.length === 1 ? "1 sesión" : sesiones.length + " sesiones")
        + ", de la primera a la última.";
    cuerpo.appendChild(intro);
    sesiones.forEach((sesion) => {
        const n = Number(sesion.numero) || 0;
        const corto = (sesion.titulo || "").toString().replace(/^\s*sesi[oó]n\s*\d+\s*(?:[·.:\-–—]\s*)?/i, "").trim();
        const caja = document.createElement("article");
        caja.className = "cronica-sesion";
        const titulo = document.createElement("h3");
        titulo.className = "campana-resumen-titulo";
        titulo.textContent = "Sesión " + n + (corto ? " — " + corto : "");
        caja.appendChild(titulo);
        if (sesion.fecha) {
            const fecha = document.createElement("p");
            fecha.className = "cronica-fecha";
            fecha.textContent = sesion.fecha;
            caja.appendChild(fecha);
        }
        if ((sesion.resumen || "").toString().trim()) {
            caja.appendChild(listaDelResumen(sesion));
        }
        const hechos = [];
        misiones.forEach((apartado) => apartado.cosas.forEach((c) => {
            if (de(c.de, n)) {
                hechos.push(["📜", "Nueva misión: " + c.que.toString().trim()
                    + (apartado.nombre ? " (" + apartado.nombre + ")" : "")]);
            }
            if (c.estado !== "pendiente" && de(c.hasta, n)) {
                hechos.push([c.estado === "completada" ? "✅" : "❌",
                    (c.estado === "completada" ? "Misión cumplida: " : "Misión fallida: ") + c.que.toString().trim()]);
            }
        }));
        botin.filter((c) => de(c.de, n)).forEach((c) => {
            const cuantas = c.inicial !== undefined && c.inicial !== "" ? c.inicial : c.cantidad;
            hechos.push(["🎒", "Conseguimos: " + c.que.toString().trim()
                + (cuantas !== undefined && cuantas !== "" && Number(cuantas) !== 1 ? " ×" + cuantas : "")]);
        });
        dinero.filter((m) => de(m.de, n)).forEach((m) => {
            const moneda = (m.moneda || "po").toString().toLowerCase();
            hechos.push(["💰", (m.sentido === "sale" ? "−" : "+") + numeroDeDinero(Number(m.cantidad)) + " " + moneda
                + ": " + m.que.toString().trim()]);
        });
        if (hechos.length) {
            const sub = document.createElement("h4");
            sub.className = "cronica-subtitulo";
            sub.textContent = "Lo que pasó";
            caja.appendChild(sub);
            const lista = document.createElement("ul");
            lista.className = "cronica-hechos";
            hechos.forEach(([icono, texto]) => {
                const li = document.createElement("li");
                const marca = document.createElement("span");
                marca.className = "cronica-icono";
                marca.setAttribute("aria-hidden", "true");
                marca.textContent = icono;
                li.appendChild(marca);
                li.appendChild(document.createTextNode(texto));
                lista.appendChild(li);
            });
            caja.appendChild(lista);
        }
        const leer = document.createElement("a");
        leer.className = "campana-resumen-leer";
        leer.href = rutaSeguraNotas(sesion.url);
        leer.textContent = "leer las notas de la sesión " + n + " →";
        caja.appendChild(leer);
        ponerRutaDeLaSesion(caja, sesion);
        cuerpo.appendChild(caja);
        npcsDeLaCronica(campana).then((npcs) => ponerNpcsDeLaSesion(caja, npcs, n));
    });
}
function filaDeSesion(sesion) {
    const numero = Number(sesion.numero) || 0;
    const titulo = (sesion.titulo || "").trim();
    const fecha = (sesion.fecha || "").trim();
    const hecha = !!sesion.hecha;
    const corto = titulo
        .replace(/^\s*sesi[oó]n\s*\d+\s*(?:[·.:\-–—]\s*)?/i, "")
        .trim();
    const dentro =
        '<span class="campana-sesion-meta">' +
        `<span class="campana-sesion-num">sesión ${escaparHtmlNotas(numero)}</span>` +
        (fecha
            ? `<span class="campana-sesion-fecha">${escaparHtmlNotas(fecha)}</span>`
            : "") +
        (hecha
            ? ""
            : '<span class="campana-sesion-aviso">sin publicar</span>') +
        "</span>" +
        `<span class="campana-sesion-titulo">${escaparHtmlNotas(corto)}</span>`;
    const nombre =
        `Sesión ${numero}` +
        (corto ? ", " + corto : "") +
        (fecha ? ", " + fecha : "") +
        (hecha ? "" : ". Todavía sin publicar");
    if (!hecha) {
        return (
            "<li>" +
            `<span class="campana-sesion is-pendiente" aria-label="${escaparHtmlNotas(nombre)}">` +
            dentro +
            "</span></li>"
        );
    }
    const resumen = (sesion.resumen || "").toString().trim()
        ? `<button class="campana-sesion-resumen" type="button" aria-haspopup="dialog"` +
          ` data-sesion-resumen="${escaparHtmlNotas(numero)}"` +
          ` aria-label="Resumen de la sesión ${escaparHtmlNotas(numero)}">resumen</button>`
        : "";
    return (
        `<li class="campana-sesion-fila">` +
        `<a class="campana-sesion" href="${escaparHtmlNotas(rutaSeguraNotas(sesion.url))}"` +
        ` aria-label="${escaparHtmlNotas(nombre)}">` +
        dentro +
        "</a>" + resumen + "</li>"
    );
}
function escaparHtmlNotas(texto) {
    return (texto === null || texto === undefined ? "" : texto.toString())
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}
function rutaSeguraNotas(url) {
    const limpia = (url || "").trim();
    if (/^\/(?!\/)/.test(limpia) || /^(https?:\/\/|mailto:|#)/i.test(limpia)) {
        return limpia;
    }
    return "#";
}
