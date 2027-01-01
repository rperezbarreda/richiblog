// =========================================
// COMPONENTE: HAY UNA VERSIÓN MÁS NUEVA
// =========================================
// Neocities no le dice al navegador cuánto puede guardarse cada página,
// así que el navegador decide solo y a veces enseña durante días una
// copia vieja (con el menú de antes, por ejemplo), aunque en el servidor
// ya esté la nueva.
//
// Cada página lleva su huella en <meta name="richi-version"> y la lista
// de las huellas de ahora está en /datos/sitio/versiones.json (las dos
// las escribe herramientas/3-generadores/actualizar-cabeceras.py). Aquí
// se pide esa lista SIN caché y, si la huella de esta página no es la de
// la lista, sale un aviso pequeño abajo: «hay una versión más nueva ·
// recargar». Recargar vuelve a pedir la página al servidor.
//
// Si justo después de recargar sigue la vieja (el servidor tarda a veces
// un minuto en servir lo recién subido), no se vuelve a insistir en esa
// visita: se apunta en sessionStorage.

verSiHayVersionNuevaRichi();

async function verSiHayVersionNuevaRichi() {
    const meta = document.querySelector('meta[name="richi-version"]');
    if (!meta || !window.fetch) {
        return;
    }
    let lista;
    try {
        const respuesta = await fetch("/datos/sitio/versiones.json", { cache: "no-store" });
        if (!respuesta.ok) {
            return;
        }
        lista = await respuesta.json();
    } catch (error) {
        return;
    }
    const ruta = rutaDeVersionRichi(window.location.pathname);
    const buena = lista && lista[ruta];
    if (!buena || buena === meta.content) {
        return;
    }
    const clave = "richi-version-avisada:" + ruta;
    try {
        if (sessionStorage.getItem(clave) === buena) {
            return;
        }
    } catch (error) {
        // Sin sessionStorage (modo privado estricto): se avisa igual.
    }
    avisarVersionNuevaRichi(clave, buena);
}

// La dirección como la apunta la lista: «/web/.../pagina.html». Neocities
// sirve las páginas sin el .html y la portada como «/».
function rutaDeVersionRichi(camino) {
    let ruta = decodeURIComponent(camino || "/");
    if (ruta.endsWith("/")) {
        ruta += "index.html";
    } else if (!/\.[a-z0-9]+$/i.test(ruta)) {
        ruta += ".html";
    }
    return ruta;
}

function avisarVersionNuevaRichi(clave, buena) {
    const caja = document.createElement("div");
    caja.className = "version-nueva";
    caja.setAttribute("role", "status");
    const texto = document.createElement("span");
    texto.className = "version-nueva-texto";
    texto.textContent = "Hay una versión más nueva de esta página.";
    const recargar = document.createElement("button");
    recargar.type = "button";
    recargar.className = "version-nueva-boton";
    recargar.textContent = "recargar";
    recargar.addEventListener("click", () => {
        try {
            sessionStorage.setItem(clave, buena);
        } catch (error) {
            // Nada: recarga igual.
        }
        window.location.reload();
    });
    const cerrar = document.createElement("button");
    cerrar.type = "button";
    cerrar.className = "version-nueva-cerrar";
    cerrar.setAttribute("aria-label", "Cerrar el aviso");
    cerrar.textContent = "×";
    cerrar.addEventListener("click", () => {
        try {
            sessionStorage.setItem(clave, buena);
        } catch (error) {
            // Nada: se cierra igual.
        }
        caja.remove();
    });
    caja.appendChild(texto);
    caja.appendChild(recargar);
    caja.appendChild(cerrar);
    document.body.appendChild(caja);
}
