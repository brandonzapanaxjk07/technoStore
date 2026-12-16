// ============================================================
// TECHNO_STORE - Cliente de la API (Node.js + Express + MySQL)
// Si la API no está disponible, la tienda funciona en modo local.
// ============================================================

window.TechnoAPI = (function () {
    const TIEMPO_LIMITE = 6000;
    let comprobacion = null;

    async function pedir(ruta, opciones) {
        if (typeof fetch !== "function" || !/^https?:$/.test(window.location.protocol)) {
            throw new Error("La API solo está disponible desde http://localhost:3000.");
        }

        const control = new AbortController();
        const temporizador = setTimeout(function () {
            control.abort();
        }, TIEMPO_LIMITE);

        try {
            const configuracion = Object.assign({
                method: "GET",
                signal: control.signal,
                headers: {}
            }, opciones || {});

            if (configuracion.body && !configuracion.headers["Content-Type"]) {
                configuracion.headers["Content-Type"] = "application/json";
            }

            const respuesta = await fetch(ruta, configuracion);
            const contenido = await respuesta.text();

            let datos = null;
            if (contenido) {
                try {
                    datos = JSON.parse(contenido);
                } catch (error) {
                    datos = contenido;
                }
            }

            if (!respuesta.ok) {
                const mensaje = datos && datos.error ? datos.error : "Error " + respuesta.status;
                throw new Error(mensaje);
            }

            return datos;
        } catch (error) {
            if (error.name === "AbortError") {
                throw new Error("El servidor no respondió a tiempo.");
            }
            throw error;
        } finally {
            clearTimeout(temporizador);
        }
    }

    function disponible() {
        if (!comprobacion) {
            comprobacion = pedir("/api/salud")
                .then(function () { return true; })
                .catch(function () {
                    comprobacion = null;
                    return false;
                });
        }
        return comprobacion;
    }

    return {
        disponible: disponible,

        listarProductos: function () {
            return pedir("/api/productos");
        },

        guardarProductos: function (productos) {
            return pedir("/api/productos", {
                method: "PUT",
                body: JSON.stringify(productos)
            });
        },

        listarCategorias: function () {
            return pedir("/api/categorias");
        },

        guardarCategorias: function (categorias) {
            return pedir("/api/categorias", {
                method: "PUT",
                body: JSON.stringify(categorias)
            });
        },

        listarPedidos: function () {
            return pedir("/api/pedidos");
        },

        crearPedido: function (pedido) {
            return pedir("/api/pedidos", {
                method: "POST",
                body: JSON.stringify(pedido)
            });
        },

        actualizarEstadoPedido: function (codigo, estado) {
            return pedir("/api/pedidos/" + encodeURIComponent(codigo) + "/estado", {
                method: "PATCH",
                body: JSON.stringify({ estado: estado })
            });
        },

        listarClientes: function () {
            return pedir("/api/clientes");
        },

        obtenerReportes: function () {
            return pedir("/api/reportes");
        },

        login: function (email, password) {
            return pedir("/api/auth/login", {
                method: "POST",
                body: JSON.stringify({ email: email, password: password })
            });
        },

        registro: function (nombre, email, password) {
            return pedir("/api/auth/registro", {
                method: "POST",
                body: JSON.stringify({ nombre: nombre, email: email, password: password })
            });
        },

        enviarContacto: function (mensaje) {
            return pedir("/api/contacto", {
                method: "POST",
                body: JSON.stringify(mensaje)
            });
        }
    };
})();
