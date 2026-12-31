/* Copia sin comentarios. La escribe actualizar-cabeceras.py: no se edita.
   fuente: /scripts/componentes/dados-3d.js
*/
(function () {
    const PHI = (1 + Math.sqrt(5)) / 2;
    const resta = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const suma = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
    const por = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
    const punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const unitario = (a) => por(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1));
    function caras(vertices) {
        const salida = [];
        const vistas = new Set();
        const n = vertices.length;
        for (let i = 0; i < n; i++) {
            for (let j = i + 1; j < n; j++) {
                for (let k = j + 1; k < n; k++) {
                    let normal = cruz(resta(vertices[j], vertices[i]), resta(vertices[k], vertices[i]));
                    if (Math.hypot(normal[0], normal[1], normal[2]) < 1e-6) {
                        continue;
                    }
                    normal = unitario(normal);
                    let d = punto(normal, vertices[i]);
                    let encima = 0;
                    let debajo = 0;
                    vertices.forEach((v) => {
                        const s = punto(normal, v) - d;
                        if (s > 1e-4) {
                            encima++;
                        } else if (s < -1e-4) {
                            debajo++;
                        }
                    });
                    if (encima && debajo) {
                        continue;
                    }
                    if (encima) {
                        normal = por(normal, -1);
                        d = -d;
                    }
                    const en = [];
                    vertices.forEach((v, x) => {
                        if (Math.abs(punto(normal, v) - d) < 1e-4) {
                            en.push(x);
                        }
                    });
                    const clave = en.slice().sort((a, b) => a - b).join(",");
                    if (vistas.has(clave)) {
                        continue;
                    }
                    vistas.add(clave);
                    const centro = por(en.reduce((s, x) => suma(s, vertices[x]), [0, 0, 0]), 1 / en.length);
                    const ref = unitario(resta(vertices[en[0]], centro));
                    const otro = cruz(normal, ref);
                    en.sort((a, b) => {
                        const pa = resta(vertices[a], centro);
                        const pb = resta(vertices[b], centro);
                        return Math.atan2(punto(pa, otro), punto(pa, ref)) - Math.atan2(punto(pb, otro), punto(pb, ref));
                    });
                    let radio = Infinity;
                    en.forEach((x, m) => {
                        const a = vertices[x];
                        const b = vertices[en[(m + 1) % en.length]];
                        const lado = unitario(resta(b, a));
                        const p = resta(centro, a);
                        const dist = Math.hypot(...resta(p, por(lado, punto(p, lado))));
                        radio = Math.min(radio, dist);
                    });
                    salida.push({ idx: en, normal, centro, arriba: ref, derecha: cruz(ref, normal), radio });
                }
            }
        }
        return salida;
    }
    function vertices(tipo) {
        const s = [-1, 1];
        if (tipo === 4) {
            return [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]];
        }
        if (tipo === 6 || tipo === "F") {
            return s.flatMap((x) => s.flatMap((y) => s.map((z) => [x, y, z])));
        }
        if (tipo === 8) {
            return [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
        }
        if (tipo === 10) {
            const z0 = 0.105;
            const corona = (i, z, giro) => [Math.cos((i * 72 + giro) * Math.PI / 180),
                Math.sin((i * 72 + giro) * Math.PI / 180), z];
            const a0 = corona(0, z0, 0);
            const b0 = corona(0, -z0, 36);
            const a1 = corona(1, z0, 0);
            const n = cruz(resta(b0, a0), resta(a1, a0));
            const punta = z0 + (n[0] * a0[0] + n[1] * a0[1]) / n[2];
            const vs = [[0, 0, punta], [0, 0, -punta]];
            for (let i = 0; i < 5; i++) {
                vs.push(corona(i, z0, 0), corona(i, -z0, 36));
            }
            return vs;
        }
        if (tipo === 12) {
            const vs = s.flatMap((x) => s.flatMap((y) => s.map((z) => [x, y, z])));
            s.forEach((a) => s.forEach((b) => {
                vs.push([0, a / PHI, b * PHI], [a / PHI, b * PHI, 0], [a * PHI, 0, b / PHI]);
            }));
            return vs;
        }
        if (tipo === 20) {
            const vs = [];
            s.forEach((a) => s.forEach((b) => {
                vs.push([0, a, b * PHI], [a, b * PHI, 0], [a * PHI, 0, b]);
            }));
            return vs;
        }
        const vs = [];
        for (let i = 0; i < 16; i++) {
            const a = i * Math.PI / 8;
            vs.push([Math.cos(a), Math.sin(a), 0.16], [Math.cos(a), Math.sin(a), -0.16]);
        }
        return vs;
    }
    const SOLIDOS = {};
    function solido(tipo) {
        if (!SOLIDOS[tipo]) {
            const vs = vertices(tipo);
            const r = Math.max(...vs.map((v) => Math.hypot(v[0], v[1], v[2])));
            const escalados = vs.map((v) => por(v, 1 / r));
            const todas = caras(escalados);
            const numeradas = tipo === 2 ? todas.filter((c) => c.idx.length > 4) : todas;
            SOLIDOS[tipo] = { vertices: escalados, caras: todas, numeradas };
        }
        return SOLIDOS[tipo];
    }
    function etiquetas(dado) {
        if (dado.caras === "F") {
            return ["+", "+", "−", "−", "", ""];
        }
        if (dado.caras === "decenas") {
            return ["00", "10", "20", "30", "40", "50", "60", "70", "80", "90"];
        }
        if (dado.caras === "unidades") {
            return ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
        }
        return Array.from({ length: dado.caras }, (_, i) => String(i + 1));
    }
    function tipoDe(caras) {
        if (caras === "decenas" || caras === "unidades") {
            return 10;
        }
        return [2, 4, 6, 8, 10, 12, 20, "F"].includes(caras) ? caras : 6;
    }
    function girar(eje, angulo) {
        const [x, y, z] = unitario(eje);
        const c = Math.cos(angulo);
        const s = Math.sin(angulo);
        const t = 1 - c;
        return [[t * x * x + c, t * x * y - s * z, t * x * z + s * y],
            [t * x * y + s * z, t * y * y + c, t * y * z - s * x],
            [t * x * z - s * y, t * y * z + s * x, t * z * z + c]];
    }
    const aplicar = (m, v) => [punto(m[0], v), punto(m[1], v), punto(m[2], v)];
    function componer(a, b) {
        return a.map((fila) => [0, 1, 2].map((j) => fila[0] * b[0][j] + fila[1] * b[1][j] + fila[2] * b[2][j]));
    }
    const ASPECTOS = {
        tema: { nombre: "el del tema" },
        hueso: { nombre: "hueso", cuerpo: [236, 226, 200], tinta: [52, 38, 28], borde: [140, 118, 92],
            fuente: "Georgia, serif" },
        obsidiana: { nombre: "obsidiana", cuerpo: [30, 26, 38], tinta: [228, 186, 84], borde: [150, 120, 60],
            acabado: "brillo", fuente: "Georgia, serif" },
        sangre: { nombre: "sangre", cuerpo: [112, 8, 22], tinta: [248, 228, 205], borde: [50, 0, 8], acabado: "brillo" },
        oro: { nombre: "oro", cuerpo: [214, 166, 58], tinta: [74, 44, 6], borde: [128, 86, 14], acabado: "metal" },
        plata: { nombre: "plata", cuerpo: [192, 198, 208], tinta: [32, 36, 48], borde: [96, 100, 116], acabado: "metal" },
        cristal: { nombre: "cristal", cuerpo: [110, 196, 255], tinta: [255, 255, 255], borde: [225, 246, 255],
            acabado: "cristal" },
        marmol: { nombre: "mármol", cuerpo: [238, 236, 232], tinta: [34, 34, 42], borde: [150, 150, 162],
            acabado: "vetas", vetas: [128, 128, 142] },
        madera: { nombre: "madera", cuerpo: [158, 104, 60], tinta: [248, 234, 205], borde: [86, 52, 24],
            acabado: "madera", vetas: [112, 70, 38], fuente: "Georgia, serif" },
        galaxia: { nombre: "galaxia", cuerpo: [44, 22, 86], tinta: [255, 238, 176], borde: [156, 118, 255],
            acabado: "galaxia" },
        neon: { nombre: "neón", cuerpo: [16, 14, 24], tinta: [70, 255, 210], borde: [70, 255, 210], acabado: "neon" },
        arcoiris: { nombre: "arcoíris", tinta: [255, 255, 255], borde: [255, 255, 255], acabado: "arcoiris" },
    };
    function hsl(h) {
        const f = (n) => {
            const k = (n + h / 30) % 12;
            return Math.round(255 * (0.5 - 0.42 * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
        };
        return [f(0), f(8), f(4)];
    }
    function azarFijo(semilla) {
        let a = semilla >>> 0;
        return () => {
            a = (a + 0x6D2B79F5) >>> 0;
            let x = Math.imul(a ^ (a >>> 15), 1 | a);
            x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
            return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
        };
    }
    let lienzo = null;
    let ctx = null;
    let dados = [];
    let empieza = 0;
    let pedido = 0;
    let sucia = null;
    let esperas = [];
    let ultimoFotograma = 0;
    let lento = 0;
    let fuenteActual = "";
    const RUEDA = 1100;
    const QUIETOS = 1700;
    const SE_VA = 450;
    function colorDe(nombre, porDefecto) {
        const valor = getComputedStyle(document.documentElement).getPropertyValue(nombre).trim() || porDefecto;
        ctx.fillStyle = "#000";
        ctx.fillStyle = valor;
        const hex = ctx.fillStyle;
        const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
        if (m) {
            return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)];
        }
        const n = (hex.match(/[\d.]+/g) || [0, 0, 0]).map(Number);
        return n.slice(0, 3);
    }
    function montar() {
        lienzo = document.createElement("canvas");
        lienzo.className = "oc-dados-3d";
        lienzo.setAttribute("aria-hidden", "true");
        document.body.appendChild(lienzo);
        ctx = lienzo.getContext("2d");
    }
    function medir() {
        const dpr = window.devicePixelRatio || 1;
        lienzo.width = Math.round(window.innerWidth * dpr);
        lienzo.height = Math.round(window.innerHeight * dpr);
        lienzo.style.width = window.innerWidth + "px";
        lienzo.style.height = window.innerHeight + "px";
        fuenteActual = "";
        return dpr;
    }
    function zona() {
        const ventana = document.getElementById("oc-dados");
        const ancho = window.innerWidth;
        let x = ancho / 2;
        if (ventana && !ventana.hidden && ancho > 700) {
            const r = ventana.getBoundingClientRect();
            x = r.left + r.width / 2 > ancho / 2 ? r.left / 2 : (r.right + ancho) / 2;
        }
        return { x, y: window.innerHeight * 0.55 };
    }
    function lanzar(lista, aspecto) {
        const piel = ASPECTOS[aspecto] || ASPECTOS.tema;
        if (!lista || !lista.length) {
            return;
        }
        if (!lienzo) {
            montar();
        }
        medir();
        const raiz = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
        const visibles = lista.slice(0, 20);
        const lado = Math.max(34, Math.min(60, raiz * 2.6, (window.innerWidth - 40) / 7 / 1.7));
        const porFila = Math.max(1, Math.min(visibles.length, Math.floor(Math.min(window.innerWidth - 40, 760)
            / (lado * 2.4))));
        const filas = Math.ceil(visibles.length / porFila);
        const centro = zona();
        const tema = {
            cuerpo: colorDe("--yellow", "#f5d76e"),
            tinta: colorDe("--yellow-contrast", "#1a1423"),
        };
        dados = visibles.map((d, i) => {
            const tipo = tipoDe(d.caras);
            const s = solido(tipo);
            const nombres = etiquetas(d);
            const final = Math.floor(Math.random() * s.numeradas.length);
            const valor = d.caras === "F" && String(d.valor) === "0" ? "" : String(d.valor);
            let resto = nombres.slice();
            const cual = resto.indexOf(valor);
            if (cual >= 0) {
                resto.splice(cual, 1);
            }
            resto = resto.sort(() => Math.random() - 0.5);
            const letras = new Map();
            s.numeradas.forEach((c, j) => {
                letras.set(c, j === final ? valor : (resto.pop() || ""));
            });
            const cara = s.numeradas[final];
            const derecha = cruz(cara.arriba, cara.normal);
            const deFrente = [derecha, cara.arriba, cara.normal];
            const inclinado = componer(componer(girar([1, 0, 0], -0.32), girar([0, 1, 0], (Math.random() - 0.5) * 0.6)),
                componer(girar([0, 0, 1], (Math.random() - 0.5) * 0.35), deFrente));
            const fila = Math.floor(i / porFila);
            const enFila = Math.min(porFila, visibles.length - fila * porFila);
            const destino = {
                x: centro.x + (i % porFila - (enFila - 1) / 2) * lado * 2.4,
                y: centro.y + (fila - (filas - 1) / 2) * lado * 2.5,
            };
            let color = piel.cuerpo || tema.cuerpo;
            let tinta = piel.tinta || tema.tinta;
            let borde = piel.borde || tema.tinta;
            if (piel.acabado === "arcoiris") {
                color = hsl((i * 360) / Math.max(1, visibles.length));
            }
            if (d.color === "vampiro" && !piel.cuerpo && piel.acabado !== "arcoiris") {
                color = [34, 30, 40];
                tinta = [255, 255, 255];
                borde = tinta;
            }
            let acabado = piel.acabado || "liso";
            if (d.color === "hambre") {
                color = [196, 18, 34];
                tinta = [255, 255, 255];
                borde = [90, 0, 10];
                acabado = "brillo";
            }
            return {
                s, letras, final: inclinado, destino, lado: lado * (tipo === 4 ? 1.15 : tipo === 2 ? 0.95 : 1),
                desde: { x: destino.x + (Math.random() - 0.5) * 500, y: destino.y - 260 - Math.random() * 160 },
                eje: [Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5],
                vueltas: (3 + Math.random() * 2.5) * Math.PI * 2,
                retraso: i * 35, color, tinta, borde, acabado, tipo, numero: i,
                fuente: piel.fuente || "system-ui, sans-serif", vetas: piel.vetas,
            };
        });
        const margen = lado * 2.2;
        const xs = dados.flatMap((d) => [d.desde.x, d.destino.x]);
        const ys = dados.flatMap((d) => [d.desde.y - 130, d.destino.y]);
        sucia = { x: Math.min(...xs) - margen, y: Math.min(...ys) - margen,
            x2: Math.max(...xs) + margen, y2: Math.max(...ys) + margen };
        esperas.forEach(clearTimeout);
        esperas = [];
        lienzo.classList.remove("se-va");
        borrar(true);
        empieza = performance.now();
        ultimoFotograma = 0;
        lento = 0;
        cancelAnimationFrame(pedido);
        pedido = requestAnimationFrame(pintar);
    }
    function borrar(todo) {
        const dpr = window.devicePixelRatio || 1;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = 1;
        if (todo || !sucia) {
            ctx.clearRect(0, 0, lienzo.width, lienzo.height);
            return;
        }
        ctx.clearRect(sucia.x * dpr, sucia.y * dpr, (sucia.x2 - sucia.x) * dpr, (sucia.y2 - sucia.y) * dpr);
    }
    function preparar() {
        [4, 6, 8, 10, 12, 20, 2].forEach(solido);
    }
    const LUZ = unitario([-0.45, 0.6, 0.85]);
    const MEDIO = unitario(suma(LUZ, [0, 0, 1]));
    function pintar(ahora) {
        const dpr = window.devicePixelRatio || 1;
        if (lienzo.width !== Math.round(window.innerWidth * dpr)) {
            medir();
        }
        if (ultimoFotograma && ahora - ultimoFotograma > 30) {
            lento++;
        }
        ultimoFotograma = ahora;
        borrar(false);
        const pasado = ahora - empieza;
        const rodando = RUEDA + dados.length * 35;
        const ligero = lento >= 3;
        dados.forEach((d) => pintarDado(d, Math.min(1, Math.max(0, (pasado - d.retraso) / RUEDA)), dpr, ligero));
        if (pasado < rodando) {
            pedido = requestAnimationFrame(pintar);
            return;
        }
        esperas.push(setTimeout(() => lienzo.classList.add("se-va"), QUIETOS));
        esperas.push(setTimeout(() => {
            borrar(true);
            lienzo.classList.remove("se-va");
            dados = [];
        }, QUIETOS + SE_VA));
    }
    function pintarDado(d, t, dpr, ligero) {
        const suave = 1 - Math.pow(1 - t, 3);
        const bote = Math.abs(Math.sin(t * Math.PI * 2.6)) * Math.pow(1 - t, 2) * 120;
        const x = d.desde.x + (d.destino.x - d.desde.x) * suave;
        const y = d.desde.y + (d.destino.y - d.desde.y) * Math.min(1, t * 1.6) - bote;
        const giro = componer(girar(d.eje, d.vueltas * (1 - suave)), d.final);
        const foco = d.lado * 7;
        const proyectar = (v) => {
            const p = aplicar(giro, v);
            const k = foco / (foco - p[2] * d.lado);
            return [(x + p[0] * d.lado * k) * dpr, (y - p[1] * d.lado * k) * dpr];
        };
        const quieto = t >= 1;
        if (!ligero || quieto) {
            ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
            ctx.beginPath();
            ctx.ellipse(d.destino.x * dpr, (d.destino.y + d.lado * 1.05) * dpr, d.lado * (0.9 - bote / 400) * dpr,
                d.lado * 0.22 * dpr, 0, 0, Math.PI * 2);
            ctx.fill();
        }
        const puntos = d.s.vertices.map(proyectar);
        const rgb = (c, a) => (a === undefined ? "rgb(" : "rgba(") + c.map((x) => Math.max(0, Math.min(255, Math.round(x))))
            .join(",") + (a === undefined ? ")" : "," + a + ")");
        const sencillo = ligero && !quieto;
        const acabado = sencillo ? "liso" : d.acabado;
        const cristal = acabado === "cristal";
        const orden = cristal ? d.s.caras.map((c) => [c, aplicar(giro, c.normal)]).sort((p, q) => p[1][2] - q[1][2])
            : d.s.caras.map((c) => [c, aplicar(giro, c.normal)]);
        orden.forEach(([c, n], j) => {
            const deFrente = n[2] > 0.01;
            if (!deFrente && !cristal) {
                return;
            }
            const luz = 0.42 + 0.58 * Math.max(0, punto(n, LUZ));
            const brillo = Math.pow(Math.max(0, punto(n, MEDIO)), 22);
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.beginPath();
            c.idx.forEach((v, m) => (m ? ctx.lineTo(...puntos[v]) : ctx.moveTo(...puntos[v])));
            ctx.closePath();
            const base = d.color.map((x) => x * luz);
            if (acabado === "metal") {
                const a = puntos[c.idx[0]];
                const b = puntos[c.idx[Math.floor(c.idx.length / 2)]];
                const g = ctx.createLinearGradient(a[0], a[1], b[0], b[1]);
                g.addColorStop(0, rgb(d.color.map((x) => x + (255 - x) * 0.6 * luz)));
                g.addColorStop(0.55, rgb(base));
                g.addColorStop(1, rgb(d.color.map((x) => x * 0.38)));
                ctx.fillStyle = g;
            } else if (cristal) {
                ctx.fillStyle = rgb(base.map((x) => x + 255 * brillo * 0.7), deFrente ? 0.42 : 0.18);
            } else if (acabado === "galaxia") {
                const o = proyectar(c.centro);
                const g = ctx.createRadialGradient(o[0], o[1], 0, o[0], o[1], d.lado * 0.9 * dpr);
                g.addColorStop(0, rgb([d.color[0] * 2.2 * luz, d.color[1] * 1.6 * luz, d.color[2] * 1.9 * luz]));
                g.addColorStop(1, rgb([6, 4, 18]));
                ctx.fillStyle = g;
            } else {
                const reflejo = acabado === "brillo" || acabado === "neon" ? brillo * 0.55 : brillo * 0.12;
                ctx.fillStyle = rgb(base.map((x) => x + 255 * reflejo));
            }
            ctx.fill();
            const enSuPlano = () => {
                const o = proyectar(c.centro);
                const ex = proyectar(suma(c.centro, por(c.derecha, 0.01)));
                const ey = proyectar(suma(c.centro, por(c.arriba, -0.01)));
                ctx.setTransform(ex[0] - o[0], ex[1] - o[1], ey[0] - o[0], ey[1] - o[1], o[0], o[1]);
            };
            if (deFrente && !ligero && ["vetas", "madera", "galaxia"].includes(d.acabado)) {
                ctx.save();
                ctx.clip();
                enSuPlano();
                const azar = azarFijo(d.numero * 97 + j * 13 + 7);
                const r = c.radio * 160;
                if (d.acabado !== "galaxia") {
                    const madera = d.acabado === "madera";
                    ctx.strokeStyle = rgb(d.vetas.map((x) => x * luz), madera ? 0.55 : 0.7);
                    for (let k = 0; k < (madera ? 7 : 3); k++) {
                        ctx.lineWidth = (madera ? 2 + azar() * 3 : 1 + azar() * 2.5) * 1;
                        ctx.beginPath();
                        const y0 = madera ? -r + (k + azar() * 0.6) * (2 * r / 7) : (azar() - 0.5) * 2 * r;
                        ctx.moveTo(-r * 1.2, y0);
                        ctx.bezierCurveTo(-r * 0.4, y0 + (azar() - 0.5) * r * (madera ? 0.4 : 1.4),
                            r * 0.4, y0 + (azar() - 0.5) * r * (madera ? 0.4 : 1.4), r * 1.2,
                            y0 + (azar() - 0.5) * r * (madera ? 0.3 : 1));
                        ctx.stroke();
                    }
                } else {
                    for (let k = 0; k < 14; k++) {
                        ctx.fillStyle = "rgba(255, 255, 255, " + (0.4 + azar() * 0.6).toFixed(2) + ")";
                        ctx.beginPath();
                        ctx.arc((azar() - 0.5) * 2 * r, (azar() - 0.5) * 2 * r, 1 + azar() * 2.4, 0, Math.PI * 2);
                        ctx.fill();
                    }
                }
                ctx.restore();
                ctx.setTransform(1, 0, 0, 1, 0, 0);
                ctx.beginPath();
                c.idx.forEach((v, m) => (m ? ctx.lineTo(...puntos[v]) : ctx.moveTo(...puntos[v])));
                ctx.closePath();
            }
            ctx.lineWidth = (d.acabado === "neon" ? 2.2 : 1.5) * dpr;
            ctx.lineJoin = "round";
            ctx.strokeStyle = rgb(d.borde, d.acabado === "neon" || cristal ? (deFrente ? 0.95 : 0.35) : 0.75);
            if (d.acabado === "neon" && !ligero) {
                ctx.shadowColor = rgb(d.borde);
                ctx.shadowBlur = 9 * dpr;
            }
            ctx.stroke();
            ctx.shadowBlur = 0;
            const texto = d.letras.get(c);
            if (!deFrente || !texto || n[2] < 0.3 || (ligero && !quieto)) {
                return;
            }
            enSuPlano();
            const tam = c.radio * (texto.length > 1 ? 0.95 : 1.25) * 100;
            const fuente = "700 " + Math.round(tam) + "px " + d.fuente;
            if (fuente !== fuenteActual) {
                ctx.font = fuente;
                fuenteActual = fuente;
            }
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillStyle = rgb(d.tinta);
            if (d.acabado === "neon" && !ligero) {
                ctx.shadowColor = rgb(d.tinta);
                ctx.shadowBlur = 8 * dpr;
            }
            ctx.fillText(texto, 0, tam * 0.05);
            if ((texto === "6" || texto === "9") && d.tipo !== 6) {
                ctx.fillRect(-tam * 0.28, tam * 0.42, tam * 0.56, tam * 0.08);
            }
            ctx.shadowBlur = 0;
        });
        ctx.setTransform(1, 0, 0, 1, 0, 0);
    }
    function aspectos() {
        return Object.keys(ASPECTOS).map((k) => [k, ASPECTOS[k].nombre]);
    }
    window.ocDados3d = { lanzar, preparar, aspectos };
})();
