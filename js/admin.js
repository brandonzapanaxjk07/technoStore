// ============================================================
// TECHNO_STORE - Panel de administración
// Gestiona productos, categorías, inventario, pedidos,
// clientes y reportes. Usa MySQL cuando está disponible y
// localStorage como respaldo.
// ============================================================

document.addEventListener("DOMContentLoaded", async function () {
    const TS = window.TechnoStore;
    if (!TS) return;

    // Solo la cuenta administradora registrada en MySQL puede entrar al panel.
    // En modo local/archivo se conserva el respaldo sin servidor para pruebas.
    const sesion = TS.leerJSON(TS.CLAVE_USUARIO, null);
    const esAdministrador = Boolean(sesion) && sesion.rol === "admin" &&
        String(sesion.email || "").toLowerCase() === "brayan@gmail.com";
    const accesoWebProtegido = Boolean(window.TechnoAPI) &&
        /^https?:$/.test(window.location.protocol);

    if (accesoWebProtegido && !esAdministrador) {
        window.location.href = "login.html?acceso=admin";
        return;
    }

    // Mostrar botón de administrador si el usuario es admin
    if (esAdministrador) {
        const btnAdmin = document.querySelector(".btn-admin");
        if (btnAdmin) {
            btnAdmin.classList.remove("oculto");
        }
    }

    const $ = function (selector) { return document.querySelector(selector); };
    const $$ = function (selector) { return Array.from(document.querySelectorAll(selector)); };

    let modoBD = false;

    let productosAdmin = TS.obtenerProductos().map(function (producto) {
        return Object.assign({}, producto, {
            caracteristicas: Object.assign({}, producto.caracteristicas || {})
        });
    });

    let pedidos = TS.leerJSON(TS.CLAVE_PEDIDOS, []);
    let categoriasExtra = TS.leerJSON(TS.CLAVE_CATEGORIAS, []);
    if (!Array.isArray(pedidos)) pedidos = [];
    if (!Array.isArray(categoriasExtra)) categoriasExtra = [];

    // ------------------------- Conexión con MySQL -------------------------

    async function hidratarDesdeBD() {
        if (!window.TechnoAPI) return;

        try {
            const enLinea = await window.TechnoAPI.disponible();
            if (!enLinea) return;

            const resultados = await Promise.all([
                window.TechnoAPI.listarProductos(),
                window.TechnoAPI.listarCategorias(),
                window.TechnoAPI.listarPedidos()
            ]);

            productosAdmin = resultados[0].map(function (producto) {
                return Object.assign({}, producto, {
                    caracteristicas: Object.assign({}, producto.caracteristicas || {})
                });
            });
            categoriasExtra = resultados[1].map(function (categoria) {
                return categoria.nombre;
            });
            pedidos = resultados[2];
            modoBD = true;

            TS.guardarJSON(TS.CLAVE_PRODUCTOS, productosAdmin);
            TS.guardarJSON(TS.CLAVE_CATEGORIAS, categoriasExtra);
            TS.guardarJSON(TS.CLAVE_PEDIDOS, pedidos);
        } catch (error) {
            modoBD = false;
            console.warn("Panel en modo local. No se pudo consultar MySQL.", error);
        }
    }

    // ------------------------- Persistencia -------------------------

    async function guardarProductos() {
        if (modoBD && window.TechnoAPI) {
            try {
                const guardados = await window.TechnoAPI.guardarProductos(productosAdmin);
                productosAdmin = guardados.map(function (producto) {
                    return Object.assign({}, producto, {
                        caracteristicas: Object.assign({}, producto.caracteristicas || {})
                    });
                });
            } catch (error) {
                TS.mostrarAviso("No se pudo guardar en MySQL: " + error.message, "error");
                return false;
            }
        }

        TS.guardarJSON(TS.CLAVE_PRODUCTOS, productosAdmin);
        renderizarTodo();
        return true;
    }

    function guardarPedidos() {
        TS.guardarJSON(TS.CLAVE_PEDIDOS, pedidos);
        renderizarTodo();
    }

    async function guardarCategorias() {
        if (modoBD && window.TechnoAPI) {
            try {
                const categorias = await window.TechnoAPI.guardarCategorias(categoriasExtra);
                categoriasExtra = categorias.map(function (categoria) {
                    return categoria.nombre;
                });
            } catch (error) {
                TS.mostrarAviso("No se pudo guardar la categoría en MySQL: " + error.message, "error");
                return false;
            }
        }

        TS.guardarJSON(TS.CLAVE_CATEGORIAS, categoriasExtra);
        renderizarTodo();
        return true;
    }

    function categoriasDisponibles() {
        const lista = productosAdmin.map(function (p) { return p.categoria; }).concat(categoriasExtra);
        return Array.from(new Set(lista.filter(Boolean)))
            .sort(function (a, b) { return a.localeCompare(b, "es"); });
    }

    function siguienteId() {
        if (!productosAdmin.length) return 1;
        return Math.max.apply(null, productosAdmin.map(function (p) { return Number(p.id) || 0; })) + 1;
    }

    function formatearFecha(valor) {
        if (!valor) return "—";
        const fecha = new Date(valor);
        if (isNaN(fecha.getTime())) return String(valor);
        return fecha.toLocaleString("es-PE", { dateStyle: "short", timeStyle: "short" });
    }

    function filaVacia(columnas, texto) {
        return '<tr><td colspan="' + columnas + '" class="tabla-vacia">' + texto + "</td></tr>";
    }

    // ------------------------- Navegación de secciones -------------------------

    $$(".admin-menu button").forEach(function (boton) {
        boton.addEventListener("click", function () {
            $$(".admin-menu button").forEach(function (b) { b.classList.remove("activo"); });
            boton.classList.add("activo");
            $$(".admin-seccion").forEach(function (seccion) { seccion.classList.remove("activo"); });
            const destino = document.getElementById("seccion-" + boton.dataset.seccion);
            if (destino) destino.classList.add("activo");
        });
    });

    // ------------------------- Estadísticas -------------------------

    function renderizarEstadisticas() {
        const contenedor = $("#admin-stats");
        if (!contenedor) return;

        const ventas = pedidos.reduce(function (total, pedido) {
            return total + Number(pedido.total || 0);
        }, 0);

        const clientes = new Set(pedidos.map(function (pedido) {
            return pedido.cliente && pedido.cliente.email ? pedido.cliente.email.toLowerCase() : "";
        }).filter(Boolean));

        contenedor.innerHTML =
            '<div class="stat-card"><span>📦</span><div><p>Productos</p><h3>' + productosAdmin.length + "</h3></div></div>" +
            '<div class="stat-card"><span>🧾</span><div><p>Pedidos</p><h3>' + pedidos.length + "</h3></div></div>" +
            '<div class="stat-card"><span>💰</span><div><p>Ventas</p><h3>' + TS.formatoPrecio(ventas) + "</h3></div></div>" +
            '<div class="stat-card"><span>👥</span><div><p>Clientes</p><h3>' + clientes.size + "</h3></div></div>";
    }

    // ------------------------- Productos -------------------------

    function llenarSelectCategorias() {
        const select = $("#producto-categoria");
        if (!select) return;
        const actual = select.value;
        select.innerHTML = categoriasDisponibles().map(function (categoria) {
            return '<option value="' + TS.escapar(categoria) + '">' + TS.escapar(categoria) + "</option>";
        }).join("");
        if (actual) select.value = actual;
    }

    function renderizarProductos() {
        const cuerpo = $("#tabla-productos");
        if (!cuerpo) return;

        if (!productosAdmin.length) {
            cuerpo.innerHTML = filaVacia(6, "No hay productos registrados.");
            return;
        }

        cuerpo.innerHTML = productosAdmin.map(function (producto) {
            const imagen = producto.imagen || "https://placehold.co/80x60?text=TS";
            return "<tr>" +
                '<td><img class="miniatura-tabla" src="' + TS.escapar(imagen) + '" alt="" ' +
                'onerror="this.onerror=null;this.src=\'https://placehold.co/80x60?text=TS\'"></td>' +
                "<td><strong>" + TS.escapar(producto.nombre) + "</strong><br><small>" +
                TS.escapar(producto.categoria) + "</small></td>" +
                "<td>" + TS.formatoPrecio(producto.precio) + "</td>" +
                "<td>" + (producto.stock === undefined ? 0 : producto.stock) + "</td>" +
                "<td>" + (producto.nuevo ? '<span class="etiqueta-tabla">Nuevo</span>' : "—") + "</td>" +
                '<td class="acciones-tabla">' +
                '<button type="button" class="btn-mini" data-editar="' + TS.escapar(producto.id) + '">Editar</button>' +
                '<button type="button" class="btn-mini btn-mini-peligro" data-eliminar="' + TS.escapar(producto.id) + '">Eliminar</button>' +
                "</td>" +
                "</tr>";
        }).join("");
    }

    function reiniciarFormularioProducto() {
        const formulario = $("#form-producto");
        if (!formulario) return;
        formulario.reset();
        $("#producto-id").value = "";
        $("#form-producto-titulo").textContent = "Nuevo producto";
    }

    function abrirFormularioProducto(id) {
        const formulario = $("#form-producto");
        if (!formulario) return;

        if (id === undefined || id === null) {
            reiniciarFormularioProducto();
        } else {
            const producto = productosAdmin.find(function (p) {
                return String(p.id) === String(id);
            });
            if (!producto) return;

            llenarSelectCategorias();
            $("#producto-id").value = producto.id;
            $("#producto-nombre").value = producto.nombre || "";
            $("#producto-categoria").value = producto.categoria || "";
            $("#producto-precio").value = producto.precio || 0;
            $("#producto-precio-anterior").value = producto.precioAnterior || "";
            $("#producto-stock").value = producto.stock === undefined ? 0 : producto.stock;
            $("#producto-imagen").value = producto.imagen || "";
            $("#producto-descripcion").value = producto.descripcion || "";
            $("#producto-nuevo").checked = Boolean(producto.nuevo);
            $("#form-producto-titulo").textContent = "Editar producto";
        }

        formulario.classList.remove("oculto");
        formulario.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    const tablaProductos = $("#tabla-productos");
    if (tablaProductos) {
        tablaProductos.addEventListener("click", async function (evento) {
            const editar = evento.target.closest("[data-editar]");
            const eliminar = evento.target.closest("[data-eliminar]");

            if (editar) {
                abrirFormularioProducto(editar.dataset.editar);
            }

            if (eliminar) {
                const producto = productosAdmin.find(function (p) {
                    return String(p.id) === String(eliminar.dataset.eliminar);
                });
                if (!producto) return;
                if (confirm("¿Eliminar el producto \"" + producto.nombre + "\"?")) {
                    productosAdmin = productosAdmin.filter(function (p) {
                        return String(p.id) !== String(eliminar.dataset.eliminar);
                    });
                    const guardado = await guardarProductos();
                    if (guardado) TS.mostrarAviso("Producto eliminado.", "exito");
                }
            }
        });
    }

    const botonNuevo = $("#btn-nuevo-producto");
    if (botonNuevo) {
        botonNuevo.addEventListener("click", function () {
            abrirFormularioProducto();
        });
    }

    const botonCancelar = $("#btn-cancelar-producto");
    if (botonCancelar) {
        botonCancelar.addEventListener("click", function () {
            reiniciarFormularioProducto();
            $("#form-producto").classList.add("oculto");
        });
    }

    const formularioProducto = $("#form-producto");
    if (formularioProducto) {
        formularioProducto.addEventListener("submit", async function (evento) {
            evento.preventDefault();

            const id = Number($("#producto-id").value) || 0;
            const nombre = $("#producto-nombre").value.trim();
            const categoria = $("#producto-categoria").value;
            const precio = Number($("#producto-precio").value);
            const precioAnterior = Number($("#producto-precio-anterior").value) || 0;
            const stock = Math.max(0, Math.floor(Number($("#producto-stock").value) || 0));
            const imagen = $("#producto-imagen").value.trim();
            const descripcion = $("#producto-descripcion").value.trim();
            const nuevo = $("#producto-nuevo").checked;

            if (!nombre || !categoria || !(precio > 0)) {
                TS.mostrarAviso("Completa nombre, categoría y un precio válido.", "error");
                return;
            }

            const existente = productosAdmin.find(function (p) {
                return String(p.id) === String(id);
            });

            const datos = {
                id: id || (modoBD ? 0 : siguienteId()),
                nombre: nombre,
                categoria: categoria,
                precio: precio,
                precioAnterior: precioAnterior > precio ? precioAnterior : 0,
                stock: stock,
                nuevo: nuevo,
                imagen: imagen || "https://placehold.co/400x300?text=TECHNO+STORE",
                descripcion: descripcion || "Producto tecnológico de TECHNO STORE.",
                caracteristicas: existente ? existente.caracteristicas || {} : {}
            };

            if (existente) {
                const indice = productosAdmin.indexOf(existente);
                productosAdmin[indice] = datos;
            } else {
                productosAdmin.push(datos);
            }

            const guardado = await guardarProductos();
            if (guardado) {
                TS.mostrarAviso(existente ? "Producto actualizado." : "Producto agregado.", "exito");
                reiniciarFormularioProducto();
                $("#form-producto").classList.add("oculto");
            }
        });
    }

    // ------------------------- Categorías -------------------------

    function renderizarCategorias() {
        const cuerpo = $("#tabla-categorias");
        if (!cuerpo) return;

        const categorias = categoriasDisponibles();
        if (!categorias.length) {
            cuerpo.innerHTML = filaVacia(3, "No hay categorías registradas.");
            return;
        }

        cuerpo.innerHTML = categorias.map(function (categoria) {
            const cantidad = productosAdmin.filter(function (p) {
                return p.categoria === categoria;
            }).length;
            return "<tr>" +
                "<td><strong>" + TS.escapar(categoria) + "</strong></td>" +
                "<td>" + cantidad + (cantidad === 1 ? " producto" : " productos") + "</td>" +
                "<td>" + (cantidad === 0
                    ? '<button type="button" class="btn-mini btn-mini-peligro" data-eliminar-categoria="' +
                      TS.escapar(categoria) + '">Eliminar</button>'
                    : "—") + "</td>" +
                "</tr>";
        }).join("");
    }

    const tablaCategorias = $("#tabla-categorias");
    if (tablaCategorias) {
        tablaCategorias.addEventListener("click", async function (evento) {
            const boton = evento.target.closest("[data-eliminar-categoria]");
            if (!boton) return;
            const categoria = boton.dataset.eliminarCategoria;
            categoriasExtra = categoriasExtra.filter(function (c) { return c !== categoria; });
            const guardado = await guardarCategorias();
            if (guardado) TS.mostrarAviso("Categoría eliminada.", "exito");
        });
    }

    const formularioCategoria = $("#form-categoria");
    if (formularioCategoria) {
        formularioCategoria.addEventListener("submit", async function (evento) {
            evento.preventDefault();
            const input = $("#categoria-nombre");
            const nombre = input.value.trim();

            if (!nombre) {
                TS.mostrarAviso("Escribe el nombre de la categoría.", "error");
                return;
            }

            const existe = categoriasDisponibles().some(function (categoria) {
                return categoria.toLowerCase() === nombre.toLowerCase();
            });

            if (existe) {
                TS.mostrarAviso("Esa categoría ya existe.", "error");
                return;
            }

            categoriasExtra.push(nombre);
            const guardado = await guardarCategorias();
            if (guardado) {
                input.value = "";
                TS.mostrarAviso("Categoría agregada.", "exito");
            }
        });
    }

    // ------------------------- Inventario -------------------------

    function renderizarInventario() {
        const cuerpo = $("#tabla-inventario");
        if (!cuerpo) return;

        if (!productosAdmin.length) {
            cuerpo.innerHTML = filaVacia(4, "No hay productos en inventario.");
            return;
        }

        cuerpo.innerHTML = productosAdmin.map(function (producto) {
            const stock = Number(producto.stock || 0);
            let estado = "Disponible";
            let clase = "estado-disponible";
            if (stock <= 0) {
                estado = "Agotado";
                clase = "estado-agotado";
            } else if (stock <= 5) {
                estado = "Stock bajo";
                clase = "estado-bajo";
            }

            return "<tr>" +
                "<td>" + TS.escapar(producto.nombre) + "</td>" +
                '<td><input type="number" min="0" value="' + stock + '" data-stock="' +
                TS.escapar(producto.id) + '"></td>' +
                "<td>5</td>" +
                '<td><span class="estado-badge ' + clase + '">' + estado + "</span></td>" +
                "</tr>";
        }).join("");
    }

    const tablaInventario = $("#tabla-inventario");
    if (tablaInventario) {
        tablaInventario.addEventListener("change", async function (evento) {
            const input = evento.target.closest("[data-stock]");
            if (!input) return;

            const producto = productosAdmin.find(function (p) {
                return String(p.id) === String(input.dataset.stock);
            });
            if (!producto) return;

            producto.stock = Math.max(0, Math.floor(Number(input.value) || 0));
            const guardado = await guardarProductos();
            if (guardado) TS.mostrarAviso("Inventario actualizado.", "exito");
        });
    }

    // ------------------------- Pedidos -------------------------

    function renderizarPedidos() {
        const cuerpo = $("#tabla-pedidos");
        if (!cuerpo) return;

        if (!pedidos.length) {
            cuerpo.innerHTML = filaVacia(6, "Todavía no hay pedidos. Confirma una compra desde el checkout.");
            return;
        }

        const estados = ["Pendiente", "Enviado", "Entregado", "Cancelado"];

        cuerpo.innerHTML = pedidos.slice().reverse().map(function (pedido) {
            const cliente = pedido.cliente || {};
            const items = (pedido.items || []).map(function (item) {
                return TS.escapar(item.cantidad + "× " + item.nombre);
            }).join("<br>");

            const opciones = estados.map(function (estado) {
                return '<option value="' + estado + '"' +
                    ((pedido.estado || "Pendiente") === estado ? " selected" : "") + ">" +
                    estado + "</option>";
            }).join("");

            return "<tr>" +
                '<td class="celda-id"><strong>' + TS.escapar(pedido.id) + "</strong></td>" +
                "<td>" + TS.escapar(cliente.nombre || "—") + "<br><small>" +
                TS.escapar(cliente.email || "") + "</small></td>" +
                '<td class="celda-fecha">' + formatearFecha(pedido.fecha) + "</td>" +
                "<td>" + TS.formatoPrecio(pedido.total) + "</td>" +
                '<td><select data-estado="' + TS.escapar(pedido.id) + '">' + opciones + "</select></td>" +
                '<td class="celda-productos"><small>' + (items || "—") + "</small></td>" +
                "</tr>";
        }).join("");
    }

    const tablaPedidos = $("#tabla-pedidos");
    if (tablaPedidos) {
        tablaPedidos.addEventListener("change", async function (evento) {
            const select = evento.target.closest("[data-estado]");
            if (!select) return;

            const pedido = pedidos.find(function (p) {
                return String(p.id) === String(select.dataset.estado);
            });
            if (!pedido) return;

            const anterior = pedido.estado;
            pedido.estado = select.value;

            if (modoBD && window.TechnoAPI) {
                try {
                    await window.TechnoAPI.actualizarEstadoPedido(pedido.id, select.value);
                } catch (error) {
                    pedido.estado = anterior;
                    select.value = anterior;
                    TS.mostrarAviso("No se pudo actualizar el pedido: " + error.message, "error");
                    return;
                }
            }

            guardarPedidos();
            TS.mostrarAviso("Estado del pedido actualizado.", "exito");
        });
    }

    // ------------------------- Clientes -------------------------

    function renderizarClientes() {
        const cuerpo = $("#tabla-clientes");
        if (!cuerpo) return;

        const mapa = new Map();

        pedidos.forEach(function (pedido) {
            const cliente = pedido.cliente || {};
            const email = String(cliente.email || "").toLowerCase();
            if (!email) return;

            if (!mapa.has(email)) {
                mapa.set(email, {
                    nombre: cliente.nombre || "Cliente",
                    email: cliente.email,
                    telefono: cliente.telefono || "—",
                    pedidos: 0,
                    total: 0
                });
            }

            const registro = mapa.get(email);
            registro.pedidos += 1;
            registro.total += Number(pedido.total || 0);
        });

        const clientes = Array.from(mapa.values());

        if (!clientes.length) {
            cuerpo.innerHTML = filaVacia(4, "Aún no hay clientes registrados.");
            return;
        }

        cuerpo.innerHTML = clientes.map(function (cliente) {
            return "<tr>" +
                "<td><strong>" + TS.escapar(cliente.nombre) + "</strong></td>" +
                "<td>" + TS.escapar(cliente.email) + "</td>" +
                "<td>" + TS.escapar(cliente.telefono) + "</td>" +
                "<td>" + cliente.pedidos + " · " + TS.formatoPrecio(cliente.total) + "</td>" +
                "</tr>";
        }).join("");
    }

    // ------------------------- Reportes -------------------------

    function renderizarReportes() {
        const contenedor = $("#reportes-contenido");
        if (!contenedor) return;

        const ventas = pedidos.reduce(function (total, pedido) {
            return total + Number(pedido.total || 0);
        }, 0);

        const unidades = pedidos.reduce(function (total, pedido) {
            return total + (pedido.items || []).reduce(function (suma, item) {
                return suma + Number(item.cantidad || 0);
            }, 0);
        }, 0);

        const ticket = pedidos.length ? ventas / pedidos.length : 0;

        const porProducto = {};
        pedidos.forEach(function (pedido) {
            (pedido.items || []).forEach(function (item) {
                const clave = item.nombre || "Producto";
                porProducto[clave] = (porProducto[clave] || 0) + Number(item.precio || 0) * Number(item.cantidad || 0);
            });
        });

        const top = Object.entries(porProducto).sort(function (a, b) {
            return b[1] - a[1];
        }).slice(0, 5);

        const maximo = top.length ? top[0][1] : 1;

        const listaTop = top.length
            ? '<div class="lista-reporte">' + top.map(function (par) {
                const porcentaje = Math.max(4, Math.round((par[1] / maximo) * 100));
                return '<div class="reporte-fila">' +
                    "<strong>" + TS.escapar(par[0]) + "</strong>" +
                    '<div class="barra-reporte"><span style="width:' + porcentaje + '%"></span></div>' +
                    "<span>" + TS.formatoPrecio(par[1]) + "</span>" +
                    "</div>";
            }).join("") + "</div>"
            : '<p class="seccion-descripcion">Aún no hay ventas registradas. Los pedidos confirmados desde el checkout aparecerán aquí.</p>';

        contenedor.innerHTML =
            '<div class="reporte-grid">' +
            '<div class="reporte-card"><p>Ventas totales</p><h3>' + TS.formatoPrecio(ventas) + "</h3></div>" +
            '<div class="reporte-card"><p>Pedidos</p><h3>' + pedidos.length + "</h3></div>" +
            '<div class="reporte-card"><p>Ticket promedio</p><h3>' + TS.formatoPrecio(ticket) + "</h3></div>" +
            '<div class="reporte-card"><p>Unidades vendidas</p><h3>' + unidades + "</h3></div>" +
            '<div class="reporte-card"><p>Productos activos</p><h3>' + productosAdmin.length + "</h3></div>" +
            '<div class="reporte-card"><p>Stock bajo</p><h3>' + productosAdmin.filter(function (p) {
                return Number(p.stock || 0) <= 5;
            }).length + "</h3></div>" +
            "</div>" +
            "<h3>Productos más vendidos</h3>" +
            listaTop;
    }

    // ------------------------- Render general -------------------------

    function renderizarTodo() {
        renderizarEstadisticas();
        llenarSelectCategorias();
        renderizarProductos();
        renderizarCategorias();
        renderizarInventario();
        renderizarPedidos();
        renderizarClientes();
        renderizarReportes();
    }

    async function iniciarPanel() {
        await hidratarDesdeBD();
        renderizarTodo();
        reiniciarFormularioProducto();
    }

    iniciarPanel();
});
