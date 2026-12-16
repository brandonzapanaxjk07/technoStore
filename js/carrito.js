// ============================================================
// TECHNO_STORE - Lógica compartida del sitio
// Catálogo desde MySQL (con respaldo local), carrito de compras,
// detalle y checkout.
// Carrito persistente en localStorage (clave "carritoTechno").
// ============================================================

const CLAVE_CARRITO = "carritoTechno";
const CLAVE_PRODUCTOS = "productosTechno";
const CLAVE_PEDIDOS = "pedidosTechno";
const CLAVE_CATEGORIAS = "categoriasTechno";
const CLAVE_USUARIO = "usuarioTechno";
const MONEDA = "S/";

// Catálogo en memoria y bandera de conexión con MySQL.
let productosCache = null;
let modoBD = false;

// ------------------------- Utilidades -------------------------

function leerJSON(clave, valorPorDefecto) {
    try {
        const valor = JSON.parse(localStorage.getItem(clave));
        return valor === null || valor === undefined ? valorPorDefecto : valor;
    } catch (error) {
        return valorPorDefecto;
    }
}

function guardarJSON(clave, valor) {
    try {
        localStorage.setItem(clave, JSON.stringify(valor));
        return true;
    } catch (error) {
        console.warn("No se pudo guardar en localStorage:", error);
        return false;
    }
}

function normalizar(texto) {
    return String(texto === null || texto === undefined ? "" : texto)
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim();
}

function escapar(texto) {
    return String(texto === null || texto === undefined ? "" : texto).replace(/[&<>"']/g, function (caracter) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[caracter];
    });
}

function formatoPrecio(valor) {
    return MONEDA + " " + Number(valor || 0).toFixed(2);
}

function obtenerProductos() {
    if (Array.isArray(productosCache)) {
        return productosCache;
    }
    const guardados = leerJSON(CLAVE_PRODUCTOS, null);
    if (Array.isArray(guardados)) {
        return guardados;
    }
    return typeof productos !== "undefined" ? productos : [];
}

// Carga el catálogo desde MySQL. Si el servidor no está disponible,
// usa el catálogo guardado en localStorage o los datos de productos.js.
async function cargarProductos() {
    if (window.TechnoAPI) {
        try {
            const enLinea = await window.TechnoAPI.disponible();
            if (enLinea) {
                const lista = await window.TechnoAPI.listarProductos();
                if (Array.isArray(lista)) {
                    productosCache = lista;
                    modoBD = true;
                    guardarJSON(CLAVE_PRODUCTOS, lista);
                    return productosCache;
                }
            }
        } catch (error) {
            console.warn("No se pudo consultar MySQL. Se usa el catálogo local.", error);
        }
    }

    modoBD = false;
    const guardados = leerJSON(CLAVE_PRODUCTOS, null);
    productosCache = Array.isArray(guardados)
        ? guardados
        : (typeof productos !== "undefined" ? productos.slice() : []);
    return productosCache;
}

// ------------------------- Carrito -------------------------

function obtenerCarrito() {
    const carrito = leerJSON(CLAVE_CARRITO, []);
    return Array.isArray(carrito) ? carrito : [];
}

function guardarCarrito(carrito) {
    guardarJSON(CLAVE_CARRITO, carrito);
    actualizarContadorCarrito();
}

function cantidadTotalCarrito(carrito) {
    const lista = carrito || obtenerCarrito();
    return lista.reduce(function (total, item) {
        return total + Number(item.cantidad || 0);
    }, 0);
}

function totalCarrito(carrito) {
    const lista = carrito || obtenerCarrito();
    return lista.reduce(function (total, item) {
        return total + Number(item.precio || 0) * Number(item.cantidad || 0);
    }, 0);
}

function actualizarContadorCarrito() {
    const cantidad = cantidadTotalCarrito();
    document.querySelectorAll("#contador-carrito").forEach(function (elemento) {
        elemento.textContent = cantidad;
    });
}

function actualizarEnlaceCuenta() {
    const usuario = leerJSON(CLAVE_USUARIO, null);
    const logueado = Boolean(usuario && usuario.email);

    // Sin saludo personalizado: la cuenta normal muestra "Mi perfil" y,
    // si la sesión es administradora, ese enlace se reemplaza por el botón
    // superior de administración. Las ofertas solo se muestran con sesión.
    const esAdministrador = logueado && usuario.rol === "admin" &&
        String(usuario.email || "").toLowerCase() === "brayan@gmail.com";

    document.querySelectorAll("[data-cuenta]").forEach(function (elemento) {
        elemento.textContent = "Mi perfil";
        elemento.classList.toggle("oculto", esAdministrador);
    });

    document.querySelectorAll("[data-admin]").forEach(function (elemento) {
        elemento.classList.toggle("oculto", !esAdministrador);
    });

    document.querySelectorAll("[data-ofertas]").forEach(function (elemento) {
        elemento.classList.toggle("oculto", !logueado);
    });
}

// ------------------------- Avisos (toast) -------------------------

function mostrarAviso(mensaje, tipo) {
    let contenedor = document.getElementById("toast-contenedor");
    if (!contenedor) {
        contenedor = document.createElement("div");
        contenedor.id = "toast-contenedor";
        document.body.appendChild(contenedor);
    }

    const aviso = document.createElement("div");
    aviso.className = "toast toast-" + (tipo || "exito");
    aviso.textContent = mensaje;
    contenedor.appendChild(aviso);

    setTimeout(function () {
        aviso.classList.add("visible");
    }, 20);

    setTimeout(function () {
        aviso.classList.remove("visible");
        setTimeout(function () {
            aviso.remove();
        }, 300);
    }, 2800);
}

// ------------------------- Agregar al carrito -------------------------

function agregarAlCarrito(id, cantidad) {
    const producto = obtenerProductos().find(function (p) {
        return String(p.id) === String(id);
    });

    if (!producto) {
        mostrarAviso("Producto no encontrado.", "error");
        return;
    }

    const stock = Number(producto.stock === undefined ? 99 : producto.stock);
    if (stock <= 0) {
        mostrarAviso("Este producto está agotado.", "error");
        return;
    }

    const carrito = obtenerCarrito();
    const existente = carrito.find(function (item) {
        return String(item.id) === String(id);
    });
    const cantidadActual = existente ? Number(existente.cantidad) : 0;
    const cantidadAgregar = Math.max(1, Number(cantidad) || 1);

    if (cantidadActual + cantidadAgregar > stock) {
        mostrarAviso("Solo hay " + stock + " unidades disponibles.", "error");
        return;
    }

    if (existente) {
        existente.cantidad = cantidadActual + cantidadAgregar;
    } else {
        carrito.push({
            id: producto.id,
            nombre: producto.nombre,
            precio: Number(producto.precio),
            imagen: producto.imagen,
            categoria: producto.categoria,
            cantidad: cantidadAgregar
        });
    }

    guardarCarrito(carrito);
    mostrarAviso("\"" + producto.nombre + "\" agregado al carrito.", "exito");

    if (document.getElementById("carrito-container")) {
        renderizarCarrito();
    }
}

// ------------------------- Tarjetas de producto -------------------------

function htmlTarjetaProducto(producto, opciones) {
    const config = opciones || {};
    const stock = Number(producto.stock === undefined ? 0 : producto.stock);
    const agotado = stock <= 0;
    const enlace = "detalle-producto.html?id=" + encodeURIComponent(producto.id);
    const imagen = producto.imagen || "https://placehold.co/400x300?text=TECHNO+STORE";

    let badge = "";
    if (config.oferta && producto.precioAnterior && producto.precioAnterior > producto.precio) {
        const descuento = Math.round((1 - producto.precio / producto.precioAnterior) * 100);
        badge = '<span class="badge badge-oferta">-' + descuento + '%</span>';
    } else if (agotado) {
        badge = '<span class="badge badge-agotado">Agotado</span>';
    } else if (producto.nuevo) {
        badge = '<span class="badge badge-nuevo">Nuevo</span>';
    }

    let precioHtml = '<p class="precio">' + formatoPrecio(producto.precio) + "</p>";
    if (producto.precioAnterior && producto.precioAnterior > producto.precio) {
        precioHtml = '<p class="precio">' + formatoPrecio(producto.precio) +
            ' <span class="precio-anterior">' + formatoPrecio(producto.precioAnterior) + "</span></p>";
    }

    return '<article class="producto">' +
        '<a class="producto-imagen" href="' + enlace + '">' +
        '<img src="' + escapar(imagen) + '" alt="' + escapar(producto.nombre) + '" loading="lazy" ' +
        'onerror="this.onerror=null;this.src=\'https://placehold.co/400x300?text=TECHNO+STORE\'">' +
        badge +
        "</a>" +
        '<div class="producto-info">' +
        '<span class="producto-categoria">' + escapar(producto.categoria) + "</span>" +
        '<h3><a href="' + enlace + '">' + escapar(producto.nombre) + "</a></h3>" +
        precioHtml +
        '<div class="producto-acciones">' +
        '<a class="btn-detalle" href="' + enlace + '">Ver detalle</a>' +
        '<button type="button" class="btn-carrito" data-id="' + escapar(producto.id) + '"' +
        (agotado ? " disabled" : "") + ">" +
        (agotado ? "Agotado" : "Agregar") +
        "</button>" +
        "</div>" +
        "</div>" +
        "</article>";
}

// ------------------------- Inicio -------------------------

function renderizarInicio() {
    const contenedor = document.getElementById("lista-productos");
    if (!contenedor) return;

    const lista = obtenerProductos();
    const mostrar = lista.slice(0, 8);

    contenedor.innerHTML = mostrar.map(function (producto) {
        return htmlTarjetaProducto(producto);
    }).join("");
}

function renderizarNuevos() {
    const contenedor = document.getElementById("lista-nuevos");
    if (!contenedor) return;

    const nuevos = obtenerProductos().filter(function (p) {
        return Boolean(p.nuevo);
    }).slice(0, 4);

    contenedor.innerHTML = nuevos.length
        ? nuevos.map(function (producto) { return htmlTarjetaProducto(producto); }).join("")
        : '<div class="vacio"><span>✨</span><h3>Pronto habrá novedades</h3><p>Vuelve a visitarnos para conocer los nuevos productos.</p></div>';
}

function renderizarOfertas() {
    const contenedor = document.getElementById("lista-ofertas");
    if (!contenedor) return;

    const ofertas = obtenerProductos().filter(function (p) {
        return Number(p.precioAnterior) > Number(p.precio);
    }).slice(0, 4);

    if (!ofertas.length) {
        contenedor.innerHTML = '<div class="vacio"><span>🏷️</span><h3>Pronto habrá ofertas</h3><p>Vuelve a visitarnos para encontrar precios especiales.</p></div>';
        return;
    }

    contenedor.innerHTML = ofertas.map(function (producto) {
        return htmlTarjetaProducto(producto, { oferta: true });
    }).join("");
}

// ------------------------- Catálogo -------------------------

function inicializarCatalogo() {
    const contenedor = document.getElementById("catalogo-productos");
    if (!contenedor) return;

    const contador = document.getElementById("resultado-conteo");
    const busqueda = document.getElementById("busqueda");
    const panelCategorias = document.getElementById("filtro-categorias");
    const panelDisponibilidad = document.getElementById("filtro-disponibilidad");
    const panelOrden = document.getElementById("filtro-orden");

    const lista = obtenerProductos();
    const parametros = new URLSearchParams(window.location.search);
    const categoriaUrl = parametros.get("categoria");
    const textoUrl = parametros.get("q") || "";

    const categorias = Array.from(new Set(lista.map(function (p) { return p.categoria; })))
        .filter(Boolean)
        .sort(function (a, b) { return a.localeCompare(b, "es"); });

    const seleccionadas = new Set();
    if (categoriaUrl) {
        const encontrada = categorias.find(function (categoria) {
            return normalizar(categoria) === normalizar(categoriaUrl);
        });
        if (encontrada) seleccionadas.add(encontrada);
    }

    if (panelCategorias) {
        panelCategorias.innerHTML = categorias.map(function (categoria) {
            const cantidad = lista.filter(function (p) { return p.categoria === categoria; }).length;
            return '<label class="filtro-opcion">' +
                '<input type="checkbox" value="' + escapar(categoria) + '"' +
                (seleccionadas.has(categoria) ? " checked" : "") + ">" +
                "<span>" + escapar(categoria) + "</span>" +
                "<em>" + cantidad + "</em>" +
                "</label>";
        }).join("");
    }

    const opcionesOrden = [
        { valor: "relevancia", texto: "Relevancia" },
        { valor: "precio-asc", texto: "Precio: menor a mayor" },
        { valor: "precio-desc", texto: "Precio: mayor a menor" },
        { valor: "nombre", texto: "Nombre: A - Z" },
        { valor: "nuevos", texto: "Productos nuevos" }
    ];

    if (panelOrden) {
        panelOrden.innerHTML = opcionesOrden.map(function (opcion) {
            return '<label class="filtro-opcion">' +
                '<input type="radio" name="orden" value="' + opcion.valor + '"' +
                (opcion.valor === "relevancia" ? " checked" : "") + ">" +
                "<span>" + opcion.texto + "</span>" +
                "</label>";
        }).join("");
    }

    const opcionesDisponibilidad = [
        { valor: "todos", texto: "Todos" },
        { valor: "stock", texto: "En stock" },
        { valor: "agotado", texto: "Agotado" }
    ];

    if (panelDisponibilidad) {
        panelDisponibilidad.innerHTML = opcionesDisponibilidad.map(function (opcion) {
            return '<label class="filtro-opcion">' +
                '<input type="radio" name="disponibilidad" value="' + opcion.valor + '"' +
                (opcion.valor === "todos" ? " checked" : "") + ">" +
                "<span>" + opcion.texto + "</span>" +
                "</label>";
        }).join("");
    }

    if (busqueda && textoUrl) {
        busqueda.value = textoUrl;
    }

    function aplicarFiltros() {
        const texto = normalizar(busqueda ? busqueda.value : "");
        const categoriasMarcadas = Array.from(
            document.querySelectorAll("#filtro-categorias input:checked")
        ).map(function (input) { return input.value; });

        const disponibilidadSeleccionada = document.querySelector('input[name="disponibilidad"]:checked');
        const disponibilidad = disponibilidadSeleccionada ? disponibilidadSeleccionada.value : "todos";

        const ordenSeleccionado = document.querySelector('input[name="orden"]:checked');
        const orden = ordenSeleccionado ? ordenSeleccionado.value : "relevancia";

        let resultado = lista.filter(function (producto) {
            const contenido = normalizar(
                producto.nombre + " " + producto.categoria + " " + (producto.descripcion || "")
            );
            const coincideTexto = !texto || contenido.includes(texto);
            const coincideCategoria = categoriasMarcadas.length === 0 ||
                categoriasMarcadas.includes(producto.categoria);

            const stock = Number(producto.stock === undefined ? 0 : producto.stock);
            let coincideDisponibilidad = true;
            if (disponibilidad === "stock") coincideDisponibilidad = stock > 0;
            if (disponibilidad === "agotado") coincideDisponibilidad = stock <= 0;

            return coincideTexto && coincideCategoria && coincideDisponibilidad;
        });

        if (orden === "precio-asc") {
            resultado.sort(function (a, b) { return Number(a.precio) - Number(b.precio); });
        } else if (orden === "precio-desc") {
            resultado.sort(function (a, b) { return Number(b.precio) - Number(a.precio); });
        } else if (orden === "nombre") {
            resultado.sort(function (a, b) { return a.nombre.localeCompare(b.nombre, "es"); });
        } else if (orden === "nuevos") {
            resultado.sort(function (a, b) { return Number(b.nuevo) - Number(a.nuevo); });
        }

        if (resultado.length) {
            contenedor.innerHTML = resultado.map(function (producto) {
                return htmlTarjetaProducto(producto);
            }).join("");
        } else {
            contenedor.innerHTML = '<div class="vacio"><span>🔍</span><h3>Sin resultados</h3>' +
                "<p>Prueba con otra búsqueda o cambia los filtros.</p>" +
                '<a href="productos.html" class="btn-primario">Ver todo el catálogo</a></div>';
        }

        if (contador) {
            contador.textContent = resultado.length + (resultado.length === 1 ? " producto" : " productos");
        }
    }

    document.querySelectorAll("#filtro-categorias input, #filtro-disponibilidad input, #filtro-orden input")
        .forEach(function (input) {
            input.addEventListener("change", aplicarFiltros);
        });

    if (busqueda) {
        busqueda.addEventListener("input", aplicarFiltros);
    }

    const formularioBuscador = document.querySelector("form.buscador");
    if (formularioBuscador) {
        formularioBuscador.addEventListener("submit", function (evento) {
            evento.preventDefault();
            aplicarFiltros();
        });
    }

    const limpiar = document.getElementById("limpiar-filtros");
    if (limpiar) {
        limpiar.addEventListener("click", function () {
            if (busqueda) busqueda.value = "";
            document.querySelectorAll("#filtro-categorias input").forEach(function (input) {
                input.checked = false;
            });
            const todos = document.querySelector('input[name="disponibilidad"][value="todos"]');
            if (todos) todos.checked = true;
            const relevancia = document.querySelector('input[name="orden"][value="relevancia"]');
            if (relevancia) relevancia.checked = true;
            aplicarFiltros();
        });
    }

    aplicarFiltros();
}

// ------------------------- Detalle del producto -------------------------

function inicializarDetalle() {
    const contenedor = document.getElementById("detalle-producto");
    if (!contenedor) return;

    const parametros = new URLSearchParams(window.location.search);
    const lista = obtenerProductos();
    const id = Number(parametros.get("id")) || Number(lista[0] && lista[0].id) || 1;
    const producto = lista.find(function (p) { return Number(p.id) === id; });

    if (!producto) {
        contenedor.innerHTML = '<div class="vacio"><span>😕</span><h3>Producto no encontrado</h3>' +
            "<p>El producto que buscas no existe o fue eliminado.</p>" +
            '<a href="productos.html" class="btn-primario">Ver catálogo</a></div>';
        return;
    }

    document.title = producto.nombre + " | TECHNO STORE";

    const miga = document.getElementById("miga-producto");
    if (miga) miga.textContent = producto.nombre;

    const stock = Number(producto.stock === undefined ? 0 : producto.stock);
    const agotado = stock <= 0;
    const especificaciones = Object.entries(producto.caracteristicas || {});
    const tablaEspecificaciones = especificaciones.length
        ? '<h2 class="detalle-subtitulo">Características técnicas</h2>' +
          '<table class="tabla-especificaciones"><tbody>' +
          especificaciones.map(function (par) {
              return "<tr><th>" + escapar(par[0]) + "</th><td>" + escapar(par[1]) + "</td></tr>";
          }).join("") +
          "</tbody></table>"
        : "";

    const precioAnterior = producto.precioAnterior && producto.precioAnterior > producto.precio
        ? '<span class="precio-anterior">' + formatoPrecio(producto.precioAnterior) + "</span>"
        : "";

    const imagen = producto.imagen || "https://placehold.co/600x450?text=TECHNO+STORE";

    contenedor.innerHTML =
        '<div class="detalle-imagen">' +
        '<img src="' + escapar(imagen) + '" alt="' + escapar(producto.nombre) + '" ' +
        'onerror="this.onerror=null;this.src=\'https://placehold.co/600x450?text=TECHNO+STORE\'">' +
        "</div>" +
        '<div class="detalle-info">' +
        '<span class="producto-categoria">' + escapar(producto.categoria) + "</span>" +
        "<h1>" + escapar(producto.nombre) + "</h1>" +
        '<div class="detalle-precio">' + formatoPrecio(producto.precio) + " " + precioAnterior + "</div>" +
        '<p class="detalle-stock ' + (agotado ? "agotado" : "disponible") + '">' +
        (agotado ? "Agotado" : "Disponible (" + stock + " unidades)") +
        "</p>" +
        '<p class="detalle-descripcion">' + escapar(producto.descripcion || "") + "</p>" +
        tablaEspecificaciones +
        '<div class="detalle-compra">' +
        '<div class="cantidad-control">' +
        '<button type="button" id="cantidad-menos" aria-label="Quitar una unidad">−</button>' +
        '<input type="number" id="cantidad-detalle" value="1" min="1" max="' + Math.max(stock, 1) + '"' +
        (agotado ? " disabled" : "") + ">" +
        '<button type="button" id="cantidad-mas" aria-label="Agregar una unidad">+</button>' +
        "</div>" +
        '<button type="button" class="btn-primario btn-carrito" data-id="' + escapar(producto.id) + '" ' +
        'data-detalle="true"' + (agotado ? " disabled" : "") + ">" +
        (agotado ? "Producto agotado" : "Agregar al carrito") +
        "</button>" +
        "</div>" +
        '<div class="detalle-enlaces">' +
        '<a href="carrito.html" class="btn-secundario">Ir al carrito</a>' +
        '<a href="productos.html" class="btn-texto">← Seguir comprando</a>' +
        "</div>" +
        "</div>";

    const input = document.getElementById("cantidad-detalle");
    const menos = document.getElementById("cantidad-menos");
    const mas = document.getElementById("cantidad-mas");

    if (menos && input) {
        menos.addEventListener("click", function () {
            input.value = Math.max(1, Number(input.value) - 1);
        });
    }

    if (mas && input) {
        mas.addEventListener("click", function () {
            input.value = Math.min(Math.max(stock, 1), Number(input.value) + 1);
        });
    }

    const relacionados = document.getElementById("lista-relacionados");
    if (relacionados) {
        const mismaCategoria = lista.filter(function (p) {
            return Number(p.id) !== Number(producto.id) && p.categoria === producto.categoria;
        });
        const otros = lista.filter(function (p) {
            return Number(p.id) !== Number(producto.id) && p.categoria !== producto.categoria;
        });
        relacionados.innerHTML = mismaCategoria.concat(otros).slice(0, 4).map(function (p) {
            return htmlTarjetaProducto(p);
        }).join("");
    }
}

// ------------------------- Carrito (página) -------------------------

function renderizarCarrito() {
    const contenedor = document.getElementById("carrito-container");
    if (!contenedor) return;

    const carrito = obtenerCarrito();
    const subtotalEl = document.getElementById("subtotal");
    const totalEl = document.getElementById("total");
    const itemsEl = document.getElementById("cantidad-items");
    const resumen = document.getElementById("carrito-resumen");

    const subtotal = totalCarrito(carrito);
    const cantidad = cantidadTotalCarrito(carrito);

    if (subtotalEl) subtotalEl.textContent = formatoPrecio(subtotal);
    if (totalEl) totalEl.textContent = formatoPrecio(subtotal);
    if (itemsEl) itemsEl.textContent = cantidad + (cantidad === 1 ? " producto" : " productos");

    if (!carrito.length) {
        contenedor.innerHTML = '<div class="vacio"><span>🛒</span><h3>Tu carrito está vacío</h3>' +
            "<p>Agrega productos desde el catálogo para comenzar tu compra.</p>" +
            '<a href="productos.html" class="btn-primario">Explorar productos</a></div>';
        if (resumen) resumen.classList.add("oculto");
        return;
    }

    if (resumen) resumen.classList.remove("oculto");

    contenedor.innerHTML = carrito.map(function (item) {
        const imagen = item.imagen || "https://placehold.co/200x150?text=TECHNO+STORE";
        return '<article class="carrito-item">' +
            '<a href="detalle-producto.html?id=' + encodeURIComponent(item.id) + '" class="carrito-item-imagen">' +
            '<img src="' + escapar(imagen) + '" alt="' + escapar(item.nombre) + '" ' +
            'onerror="this.onerror=null;this.src=\'https://placehold.co/200x150?text=TECHNO+STORE\'">' +
            "</a>" +
            '<div class="carrito-item-info">' +
            '<span class="producto-categoria">' + escapar(item.categoria || "") + "</span>" +
            '<h3><a href="detalle-producto.html?id=' + encodeURIComponent(item.id) + '">' +
            escapar(item.nombre) + "</a></h3>" +
            '<p class="carrito-item-precio">' + formatoPrecio(item.precio) + " c/u</p>" +
            "</div>" +
            '<div class="carrito-item-controles">' +
            '<div class="cantidad-control">' +
            '<button type="button" data-accion="menos" data-id="' + escapar(item.id) + '" aria-label="Quitar una unidad">−</button>' +
            '<input type="number" min="1" value="' + escapar(item.cantidad) + '" data-id="' + escapar(item.id) + '" class="cantidad-carrito" aria-label="Cantidad">' +
            '<button type="button" data-accion="mas" data-id="' + escapar(item.id) + '" aria-label="Agregar una unidad">+</button>' +
            "</div>" +
            '<p class="carrito-item-subtotal">' + formatoPrecio(Number(item.precio) * Number(item.cantidad)) + "</p>" +
            '<button type="button" class="btn-quitar" data-accion="quitar" data-id="' + escapar(item.id) + '">Eliminar</button>' +
            "</div>" +
            "</article>";
    }).join("");
}

function inicializarCarrito() {
    const contenedor = document.getElementById("carrito-container");
    if (!contenedor) return;

    renderizarCarrito();

    contenedor.addEventListener("click", function (evento) {
        const boton = evento.target.closest("[data-accion]");
        if (!boton) return;

        const id = boton.dataset.id;
        const accion = boton.dataset.accion;
        const carrito = obtenerCarrito();
        const indice = carrito.findIndex(function (item) {
            return String(item.id) === String(id);
        });
        if (indice === -1) return;

        const item = carrito[indice];

        if (accion === "menos") {
            item.cantidad = Number(item.cantidad) - 1;
            if (item.cantidad <= 0) carrito.splice(indice, 1);
        } else if (accion === "mas") {
            const producto = obtenerProductos().find(function (p) {
                return String(p.id) === String(id);
            });
            const stock = Number(producto && producto.stock !== undefined ? producto.stock : 99);
            if (Number(item.cantidad) + 1 > stock) {
                mostrarAviso("Solo hay " + stock + " unidades disponibles.", "error");
                return;
            }
            item.cantidad = Number(item.cantidad) + 1;
        } else if (accion === "quitar") {
            carrito.splice(indice, 1);
            mostrarAviso("Producto eliminado del carrito.", "exito");
        }

        guardarCarrito(carrito);
        renderizarCarrito();
    });

    contenedor.addEventListener("change", function (evento) {
        const input = evento.target.closest(".cantidad-carrito");
        if (!input) return;

        const id = input.dataset.id;
        const carrito = obtenerCarrito();
        const item = carrito.find(function (producto) {
            return String(producto.id) === String(id);
        });
        if (!item) return;

        const producto = obtenerProductos().find(function (p) {
            return String(p.id) === String(id);
        });
        const stock = Number(producto && producto.stock !== undefined ? producto.stock : 99);
        const valor = Math.max(1, Math.min(Math.floor(Number(input.value) || 1), Math.max(stock, 1)));
        item.cantidad = valor;

        guardarCarrito(carrito);
        renderizarCarrito();
    });

    const vaciar = document.getElementById("vaciar-carrito");
    if (vaciar) {
        vaciar.addEventListener("click", function () {
            if (!obtenerCarrito().length) return;
            if (confirm("¿Vaciar el carrito? Se quitarán todos los productos.")) {
                guardarCarrito([]);
                renderizarCarrito();
                mostrarAviso("Carrito vaciado.", "exito");
            }
        });
    }
}

// ------------------------- Checkout -------------------------

function inicializarCheckout() {
    const formulario = document.getElementById("checkout-form");
    if (!formulario) return;

    const contenido = document.getElementById("checkout-contenido");
    const resumen = document.getElementById("checkout-resumen");
    const totalEl = document.getElementById("checkout-total");
    const vacio = document.getElementById("checkout-vacio");
    const confirmacion = document.getElementById("confirmacion-pedido");
    const carrito = obtenerCarrito();

    if (!carrito.length) {
        if (contenido) contenido.classList.add("oculto");
        if (vacio) vacio.classList.remove("oculto");
        return;
    }

    if (resumen) {
        resumen.innerHTML = carrito.map(function (item) {
            const imagen = item.imagen || "https://placehold.co/80x60?text=TS";
            return '<div class="resumen-item">' +
                '<img src="' + escapar(imagen) + '" alt="' + escapar(item.nombre) + '" ' +
                'onerror="this.onerror=null;this.src=\'https://placehold.co/80x60?text=TS\'">' +
                "<div>" +
                '<p class="resumen-item-nombre">' + escapar(item.nombre) + "</p>" +
                '<p class="resumen-item-cantidad">' + escapar(item.cantidad) + " × " +
                formatoPrecio(item.precio) + "</p>" +
                "</div>" +
                '<span class="resumen-item-total">' +
                formatoPrecio(Number(item.precio) * Number(item.cantidad)) + "</span>" +
                "</div>";
        }).join("");
    }

    const total = totalCarrito(carrito);
    if (totalEl) totalEl.textContent = formatoPrecio(total);

    formulario.addEventListener("submit", async function (evento) {
        evento.preventDefault();

        const datos = new FormData(formulario);
        const pago = String(datos.get("pago") || "").trim();
        const pedido = {
            id: "TS-" + Date.now().toString().slice(-8),
            fecha: new Date().toISOString(),
            cliente: {
                nombre: String(datos.get("nombre") || "").trim(),
                email: String(datos.get("email") || "").trim(),
                telefono: String(datos.get("telefono") || "").trim()
            },
            direccion: {
                calle: String(datos.get("calle") || "").trim(),
                distrito: String(datos.get("distrito") || "").trim(),
                ciudad: String(datos.get("ciudad") || "").trim(),
                referencia: String(datos.get("referencia") || "").trim()
            },
            pago: pago,
            items: carrito,
            subtotal: total,
            envio: 0,
            total: total,
            estado: "Pendiente"
        };

        if (!pedido.cliente.nombre || !pedido.cliente.email ||
            !pedido.direccion.calle || !pedido.direccion.ciudad || !pago) {
            mostrarAviso("Completa los datos obligatorios del pedido.", "error");
            return;
        }

        const boton = formulario.querySelector('button[type="submit"]');
        if (boton) {
            boton.dataset.textoOriginal = boton.textContent;
            boton.disabled = true;
            boton.textContent = "Procesando...";
        }

        if (modoBD && window.TechnoAPI) {
            try {
                const guardado = await window.TechnoAPI.crearPedido({
                    cliente: pedido.cliente,
                    direccion: pedido.direccion,
                    pago: pedido.pago,
                    items: carrito.map(function (item) {
                        return { id: item.id, cantidad: item.cantidad };
                    })
                });

                pedido.id = guardado.id || pedido.id;
                pedido.fecha = guardado.fecha || pedido.fecha;
                pedido.subtotal = guardado.subtotal !== undefined ? guardado.subtotal : pedido.subtotal;
                pedido.total = guardado.total !== undefined ? guardado.total : pedido.total;

                await cargarProductos();
            } catch (error) {
                mostrarAviso(error.message || "No se pudo registrar el pedido.", "error");
                if (boton) {
                    boton.disabled = false;
                    boton.textContent = boton.dataset.textoOriginal || "Confirmar pedido";
                }
                return;
            }
        } else {
            const pedidos = leerJSON(CLAVE_PEDIDOS, []);
            pedidos.push(pedido);
            guardarJSON(CLAVE_PEDIDOS, pedidos);
        }

        guardarCarrito([]);

        if (contenido) contenido.classList.add("oculto");

        if (confirmacion) {
            confirmacion.classList.remove("oculto");
            confirmacion.innerHTML =
                '<div class="confirmacion-caja">' +
                '<span class="confirmacion-icono">✅</span>' +
                "<h2>¡Gracias por tu compra!</h2>" +
                "<p>Tu pedido <strong>" + escapar(pedido.id) + "</strong> fue registrado correctamente.</p>" +
                "<p>Total: <strong>" + formatoPrecio(pedido.total) + "</strong></p>" +
                "<p>Método de pago: <strong>" + escapar(pedido.pago) + "</strong></p>" +
                "<p>Enviaremos la confirmación a <strong>" + escapar(pedido.cliente.email) + "</strong>.</p>" +
                '<div class="confirmacion-acciones">' +
                '<a href="productos.html" class="btn-primario">Seguir comprando</a>' +
                '<a href="index.html" class="btn-secundario">Volver al inicio</a>' +
                "</div>" +
                "</div>";
            confirmacion.scrollIntoView({ behavior: "smooth", block: "start" });
        }

        mostrarAviso("¡Pedido confirmado con éxito!", "exito");
    });
}

// ------------------------- Eventos globales -------------------------

document.addEventListener("click", function (evento) {
    const boton = evento.target.closest(".btn-carrito");
    if (!boton || boton.disabled) return;

    const id = boton.dataset.id;
    if (!id) return;

    let cantidad = 1;
    if (boton.dataset.detalle === "true") {
        const input = document.getElementById("cantidad-detalle");
        if (input) cantidad = Math.max(1, Number(input.value) || 1);
    }

    agregarAlCarrito(id, cantidad);
});

document.addEventListener("DOMContentLoaded", async function () {
    actualizarContadorCarrito();
    actualizarEnlaceCuenta();

    await cargarProductos();

    if (document.getElementById("lista-productos")) renderizarInicio();
    if (document.getElementById("lista-nuevos")) renderizarNuevos();
    if (document.getElementById("lista-ofertas")) renderizarOfertas();
    if (document.getElementById("catalogo-productos")) inicializarCatalogo();
    if (document.getElementById("detalle-producto")) inicializarDetalle();
    if (document.getElementById("carrito-container")) inicializarCarrito();
    if (document.getElementById("checkout-form")) inicializarCheckout();
});

// Exponer utilidades para el panel de administración
window.TechnoStore = {
    CLAVE_CARRITO: CLAVE_CARRITO,
    CLAVE_PRODUCTOS: CLAVE_PRODUCTOS,
    CLAVE_PEDIDOS: CLAVE_PEDIDOS,
    CLAVE_CATEGORIAS: CLAVE_CATEGORIAS,
    CLAVE_USUARIO: CLAVE_USUARIO,
    leerJSON: leerJSON,
    guardarJSON: guardarJSON,
    obtenerProductos: obtenerProductos,
    cargarProductos: cargarProductos,
    estaEnLinea: function () { return modoBD; },
    obtenerCarrito: obtenerCarrito,
    totalCarrito: totalCarrito,
    formatoPrecio: formatoPrecio,
    mostrarAviso: mostrarAviso,
    escapar: escapar
};
