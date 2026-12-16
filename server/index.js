// ============================================================
// TECHNO_STORE - Servidor Node.js + Express + MySQL
// API del catálogo, pedidos, clientes, usuarios y contacto.
// ============================================================

require("dotenv").config();

const path = require("path");
const express = require("express");
const bcrypt = require("bcryptjs");
const { pool, consulta } = require("./db");

const app = express();
const PUERTO = Number(process.env.PORT || 3000);
const RAIZ = path.join(__dirname, "..");
const PAGINAS = [
    "index",
    "productos",
    "detalle-producto",
    "carrito",
    "checkout",
    "admin",
    "contacto",
    "login",
    "perfil"
];
const ESTADOS = ["Pendiente", "Enviado", "Entregado", "Cancelado"];

app.disable("x-powered-by");
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));

app.use(function (req, res, next) {
    if (req.path.startsWith("/api/")) {
        res.setHeader("Cache-Control", "no-store");
    }
    next();
});

// ------------------------- Utilidades -------------------------

const ruta = function (manejador) {
    return function (req, res, next) {
        Promise.resolve(manejador(req, res, next)).catch(next);
    };
};

function errorValidacion(mensaje) {
    const error = new Error(mensaje);
    error.status = 400;
    return error;
}

function texto(valor, maximo) {
    return String(valor === null || valor === undefined ? "" : valor).trim().slice(0, maximo || 255);
}

function numero(valor) {
    const convertido = Number(valor);
    return Number.isFinite(convertido) ? convertido : 0;
}

function caracteristicasJson(valor) {
    try {
        const objeto = typeof valor === "string" ? JSON.parse(valor) : valor;
        return objeto && typeof objeto === "object" && !Array.isArray(objeto) ? objeto : {};
    } catch (error) {
        return {};
    }
}

function productoJson(fila) {
    return {
        id: Number(fila.id),
        nombre: fila.nombre,
        categoria: fila.categoria,
        precio: numero(fila.precio),
        precioAnterior: fila.precio_anterior === null ? 0 : numero(fila.precio_anterior),
        stock: Number(fila.stock),
        nuevo: Boolean(Number(fila.nuevo)),
        imagen: fila.imagen || "",
        descripcion: fila.descripcion || "",
        caracteristicas: caracteristicasJson(fila.caracteristicas)
    };
}

// ------------------------- Consultas base -------------------------

async function listarProductos() {
    const filas = await consulta(
        "SELECT p.*, c.nombre AS categoria " +
        "FROM productos p JOIN categorias c ON c.id = p.categoria_id " +
        "ORDER BY p.id ASC"
    );
    return filas.map(productoJson);
}

async function listarCategorias() {
    const filas = await consulta(
        "SELECT c.id, c.nombre, COUNT(p.id) AS productos " +
        "FROM categorias c LEFT JOIN productos p ON p.categoria_id = c.id " +
        "GROUP BY c.id, c.nombre ORDER BY c.nombre ASC"
    );
    return filas.map(function (fila) {
        return { id: Number(fila.id), nombre: fila.nombre, productos: Number(fila.productos) };
    });
}

async function listarPedidos() {
    const pedidos = await consulta("SELECT * FROM pedidos ORDER BY creado_en ASC, id ASC");
    if (!pedidos.length) return [];

    const ids = pedidos.map(function (pedido) { return pedido.id; });
    const [items] = await pool.query(
        "SELECT * FROM pedido_items WHERE pedido_id IN (?) ORDER BY id ASC",
        [ids]
    );

    const porPedido = new Map();
    items.forEach(function (item) {
        if (!porPedido.has(item.pedido_id)) porPedido.set(item.pedido_id, []);
        porPedido.get(item.pedido_id).push({
            id: Number(item.producto_id || 0),
            nombre: item.nombre,
            precio: numero(item.precio),
            cantidad: Number(item.cantidad)
        });
    });

    return pedidos.map(function (pedido) {
        return {
            id: pedido.codigo,
            codigo: pedido.codigo,
            fecha: pedido.creado_en,
            cliente: {
                nombre: pedido.cliente_nombre,
                email: pedido.cliente_email,
                telefono: pedido.cliente_telefono || ""
            },
            direccion: {
                calle: pedido.direccion_calle,
                distrito: pedido.direccion_distrito || "",
                ciudad: pedido.direccion_ciudad,
                referencia: pedido.direccion_referencia || ""
            },
            pago: pedido.pago,
            items: porPedido.get(pedido.id) || [],
            subtotal: numero(pedido.subtotal),
            envio: numero(pedido.envio),
            total: numero(pedido.total),
            estado: pedido.estado
        };
    });
}

async function guardarProductos(lista) {
    if (!Array.isArray(lista)) {
        throw errorValidacion("El formato de productos no es válido.");
    }

    const conexion = await pool.getConnection();

    try {
        await conexion.beginTransaction();
        const conservados = [];

        for (const producto of lista) {
            const nombre = texto(producto.nombre, 150);
            const categoria = texto(producto.categoria, 80);
            const precio = numero(producto.precio);

            if (!nombre || !categoria || !(precio > 0)) {
                throw errorValidacion("Cada producto necesita nombre, categoría y precio mayor a 0.");
            }

            const [resultadoCategoria] = await conexion.execute(
                "INSERT INTO categorias (nombre) VALUES (?) " +
                "ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)",
                [categoria]
            );
            const categoriaId = resultadoCategoria.insertId;

            const precioAnterior = numero(producto.precioAnterior);
            const stock = Math.max(0, Math.floor(numero(producto.stock)));
            const nuevo = producto.nuevo ? 1 : 0;
            const imagen = texto(producto.imagen, 500);
            const descripcion = texto(producto.descripcion, 5000);
            const caracteristicas = JSON.stringify(
                producto.caracteristicas && typeof producto.caracteristicas === "object"
                    ? producto.caracteristicas
                    : {}
            );

            const id = Math.floor(numero(producto.id));

            if (id > 0) {
                await conexion.execute(
                    "INSERT INTO productos " +
                    "(id, nombre, categoria_id, precio, precio_anterior, stock, nuevo, imagen, descripcion, caracteristicas) " +
                    "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) " +
                    "ON DUPLICATE KEY UPDATE nombre = VALUES(nombre), categoria_id = VALUES(categoria_id), " +
                    "precio = VALUES(precio), precio_anterior = VALUES(precio_anterior), stock = VALUES(stock), " +
                    "nuevo = VALUES(nuevo), imagen = VALUES(imagen), descripcion = VALUES(descripcion), " +
                    "caracteristicas = VALUES(caracteristicas)",
                    [
                        id,
                        nombre,
                        categoriaId,
                        precio,
                        precioAnterior > precio ? precioAnterior : null,
                        stock,
                        nuevo,
                        imagen,
                        descripcion,
                        caracteristicas
                    ]
                );
                conservados.push(id);
            } else {
                const [insertado] = await conexion.execute(
                    "INSERT INTO productos " +
                    "(nombre, categoria_id, precio, precio_anterior, stock, nuevo, imagen, descripcion, caracteristicas) " +
                    "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                    [
                        nombre,
                        categoriaId,
                        precio,
                        precioAnterior > precio ? precioAnterior : null,
                        stock,
                        nuevo,
                        imagen,
                        descripcion,
                        caracteristicas
                    ]
                );
                conservados.push(insertado.insertId);
            }
        }

        if (conservados.length) {
            await conexion.query("DELETE FROM productos WHERE id NOT IN (?)", [conservados]);
        } else {
            await conexion.query("DELETE FROM productos");
        }

        await conexion.commit();
    } catch (error) {
        await conexion.rollback();
        throw error;
    } finally {
        conexion.release();
    }

    return listarProductos();
}

async function guardarCategorias(nombres) {
    if (!Array.isArray(nombres)) {
        throw errorValidacion("El formato de categorías no es válido.");
    }

    const limpias = Array.from(new Set(nombres.map(function (nombre) {
        return texto(nombre, 80);
    }).filter(Boolean)));

    const conexion = await pool.getConnection();

    try {
        await conexion.beginTransaction();

        for (const nombre of limpias) {
            await conexion.execute("INSERT IGNORE INTO categorias (nombre) VALUES (?)", [nombre]);
        }

        if (limpias.length) {
            await conexion.query(
                "DELETE FROM categorias WHERE nombre NOT IN (?) " +
                "AND id NOT IN (SELECT categoria_id FROM productos)",
                [limpias]
            );
        } else {
            await conexion.query(
                "DELETE FROM categorias WHERE id NOT IN (SELECT categoria_id FROM productos)"
            );
        }

        await conexion.commit();
    } catch (error) {
        await conexion.rollback();
        throw error;
    } finally {
        conexion.release();
    }

    return listarCategorias();
}

async function generarCodigo(conexion) {
    for (let intento = 0; intento < 10; intento += 1) {
        const codigo = "TS-" + String(Math.floor(10000000 + Math.random() * 90000000));
        const filas = await consulta("SELECT id FROM pedidos WHERE codigo = ?", [codigo]);
        if (!filas.length) return codigo;
    }
    throw new Error("No se pudo generar el código del pedido.");
}

async function crearPedido(datos) {
    const cliente = datos.cliente || {};
    const direccion = datos.direccion || {};
    const items = Array.isArray(datos.items) ? datos.items : [];

    const nombre = texto(cliente.nombre, 120);
    const email = texto(cliente.email, 150).toLowerCase();
    const telefono = texto(cliente.telefono, 30);
    const calle = texto(direccion.calle, 200);
    const distrito = texto(direccion.distrito, 100);
    const ciudad = texto(direccion.ciudad, 100);
    const referencia = texto(direccion.referencia, 200);
    const pago = texto(datos.pago, 40);

    if (!nombre || !email || !calle || !ciudad || !pago) {
        throw errorValidacion("Completa los datos obligatorios del pedido.");
    }
    if (!items.length) {
        throw errorValidacion("El carrito está vacío.");
    }

    const conexion = await pool.getConnection();

    try {
        await conexion.beginTransaction();

        let subtotal = 0;
        const detalle = [];

        for (const item of items) {
            const productoId = Math.floor(numero(item.id));
            const cantidad = Math.max(1, Math.floor(numero(item.cantidad)));

            const [filas] = await conexion.execute(
                "SELECT id, nombre, precio, stock FROM productos WHERE id = ? FOR UPDATE",
                [productoId]
            );
            const producto = filas[0];

            if (!producto) {
                throw errorValidacion("Uno de los productos ya no está disponible.");
            }
            if (Number(producto.stock) < cantidad) {
                throw errorValidacion(
                    "Stock insuficiente para \"" + producto.nombre + "\". Quedan " +
                    producto.stock + " unidades."
                );
            }

            const precio = numero(producto.precio);
            subtotal += precio * cantidad;

            detalle.push({
                productoId: producto.id,
                nombre: producto.nombre,
                precio: precio,
                cantidad: cantidad
            });

            await conexion.execute(
                "UPDATE productos SET stock = stock - ? WHERE id = ?",
                [cantidad, producto.id]
            );
        }

        const envio = 0;
        const total = subtotal;

        let usuarioId = null;
        const [usuarios] = await conexion.execute(
            "SELECT id FROM usuarios WHERE email = ?",
            [email]
        );
        if (usuarios[0]) usuarioId = usuarios[0].id;

        const codigo = await generarCodigo(conexion);

        const [pedidoInsertado] = await conexion.execute(
            "INSERT INTO pedidos " +
            "(codigo, usuario_id, cliente_nombre, cliente_email, cliente_telefono, " +
            "direccion_calle, direccion_distrito, direccion_ciudad, direccion_referencia, " +
            "pago, subtotal, envio, total, estado) " +
            "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pendiente')",
            [
                codigo,
                usuarioId,
                nombre,
                email,
                telefono || null,
                calle,
                distrito || null,
                ciudad,
                referencia || null,
                pago,
                subtotal,
                envio,
                total
            ]
        );

        for (const item of detalle) {
            await conexion.execute(
                "INSERT INTO pedido_items (pedido_id, producto_id, nombre, precio, cantidad, subtotal) " +
                "VALUES (?, ?, ?, ?, ?, ?)",
                [
                    pedidoInsertado.insertId,
                    item.productoId,
                    item.nombre,
                    item.precio,
                    item.cantidad,
                    item.precio * item.cantidad
                ]
            );
        }

        await conexion.commit();

        return {
            id: codigo,
            codigo: codigo,
            fecha: new Date().toISOString(),
            cliente: { nombre: nombre, email: email, telefono: telefono },
            direccion: {
                calle: calle,
                distrito: distrito,
                ciudad: ciudad,
                referencia: referencia
            },
            pago: pago,
            items: detalle.map(function (item) {
                return {
                    id: Number(item.productoId),
                    nombre: item.nombre,
                    precio: item.precio,
                    cantidad: item.cantidad
                };
            }),
            subtotal: subtotal,
            envio: envio,
            total: total,
            estado: "Pendiente"
        };
    } catch (error) {
        await conexion.rollback();
        throw error;
    } finally {
        conexion.release();
    }
}

// ============================================================
// API
// ============================================================

app.get("/api/salud", ruta(async function (req, res) {
    await consulta("SELECT 1 AS ok");
    res.json({ ok: true, motor: "mysql", base: process.env.DB_NAME || "technostore" });
}));

// ------------------------- Productos -------------------------

app.get("/api/productos", ruta(async function (req, res) {
    res.json(await listarProductos());
}));

app.put("/api/productos", ruta(async function (req, res) {
    const lista = Array.isArray(req.body) ? req.body : req.body.productos;
    res.json(await guardarProductos(lista));
}));

// ------------------------- Categorías -------------------------

app.get("/api/categorias", ruta(async function (req, res) {
    res.json(await listarCategorias());
}));

app.put("/api/categorias", ruta(async function (req, res) {
    const nombres = Array.isArray(req.body) ? req.body : req.body.categorias;
    res.json(await guardarCategorias(nombres));
}));

// ------------------------- Pedidos -------------------------

app.get("/api/pedidos", ruta(async function (req, res) {
    res.json(await listarPedidos());
}));

app.post("/api/pedidos", ruta(async function (req, res) {
    const pedido = await crearPedido(req.body || {});
    res.status(201).json(pedido);
}));

app.patch("/api/pedidos/:codigo/estado", ruta(async function (req, res) {
    const estado = texto(req.body.estado, 20);
    if (ESTADOS.indexOf(estado) === -1) {
        throw errorValidacion("Estado de pedido no válido.");
    }

    const resultado = await pool.execute(
        "UPDATE pedidos SET estado = ? WHERE codigo = ?",
        [estado, req.params.codigo]
    );

    if (!resultado[0].affectedRows) {
        const error = new Error("Pedido no encontrado.");
        error.status = 404;
        throw error;
    }

    res.json({ ok: true, codigo: req.params.codigo, estado: estado });
}));

// ------------------------- Clientes -------------------------

app.get("/api/clientes", ruta(async function (req, res) {
    const filas = await consulta(
        "SELECT cliente_nombre, cliente_email, MAX(cliente_telefono) AS cliente_telefono, " +
        "COUNT(*) AS pedidos, SUM(total) AS total " +
        "FROM pedidos GROUP BY cliente_email, cliente_nombre ORDER BY total DESC"
    );

    res.json(filas.map(function (fila) {
        return {
            nombre: fila.cliente_nombre,
            email: fila.cliente_email,
            telefono: fila.cliente_telefono || "",
            pedidos: Number(fila.pedidos),
            total: numero(fila.total)
        };
    }));
}));

// ------------------------- Reportes -------------------------

app.get("/api/reportes", ruta(async function (req, res) {
    const [resumen] = await pool.query(
        "SELECT COUNT(*) AS pedidos, COALESCE(SUM(total), 0) AS ventas FROM pedidos"
    );
    const [unidades] = await pool.query(
        "SELECT COALESCE(SUM(pi.cantidad), 0) AS unidades FROM pedido_items pi " +
        "JOIN pedidos p ON p.id = pi.pedido_id"
    );
    const [top] = await pool.query(
        "SELECT pi.nombre, SUM(pi.cantidad) AS unidades, SUM(pi.subtotal) AS total " +
        "FROM pedido_items pi GROUP BY pi.nombre ORDER BY total DESC LIMIT 5"
    );
    const [stock] = await pool.query(
        "SELECT COUNT(*) AS productos, SUM(CASE WHEN stock <= 5 THEN 1 ELSE 0 END) AS stock_bajo " +
        "FROM productos"
    );

    const pedidos = Number(resumen[0].pedidos);
    const ventas = numero(resumen[0].ventas);

    res.json({
        ventas: ventas,
        pedidos: pedidos,
        ticketPromedio: pedidos ? ventas / pedidos : 0,
        unidades: Number(unidades[0].unidades),
        productosActivos: Number(stock[0].productos),
        stockBajo: Number(stock[0].stock_bajo || 0),
        top: top.map(function (fila) {
            return {
                nombre: fila.nombre,
                unidades: Number(fila.unidades),
                total: numero(fila.total)
            };
        })
    });
}));

// ------------------------- Usuarios -------------------------

app.post("/api/auth/registro", ruta(async function (req, res) {
    const nombre = texto(req.body.nombre, 120);
    const email = texto(req.body.email, 150).toLowerCase();
    const password = String(req.body.password || "");

    if (!nombre || !email || password.length < 4) {
        throw errorValidacion("Completa nombre, correo y una contraseña de al menos 4 caracteres.");
    }

    const existentes = await consulta("SELECT id FROM usuarios WHERE email = ?", [email]);
    if (existentes.length) {
        const error = new Error("Ese correo ya está registrado. Inicia sesión.");
        error.status = 409;
        throw error;
    }

    const hash = await bcrypt.hash(password, 10);
    const [insertado] = await pool.execute(
        "INSERT INTO usuarios (nombre, email, password_hash) VALUES (?, ?, ?)",
        [nombre, email, hash]
    );

    res.status(201).json({
        id: insertado.insertId,
        nombre: nombre,
        email: email,
        rol: "cliente"
    });
}));

app.post("/api/auth/login", ruta(async function (req, res) {
    const email = texto(req.body.email, 150).toLowerCase();
    const password = String(req.body.password || "");

    if (!email || !password) {
        throw errorValidacion("Ingresa tu correo y contraseña.");
    }

    const filas = await consulta("SELECT * FROM usuarios WHERE email = ?", [email]);
    const usuario = filas[0];

    const valido = usuario ? await bcrypt.compare(password, usuario.password_hash) : false;

    if (!valido) {
        const error = new Error("Correo o contraseña incorrectos.");
        error.status = 401;
        throw error;
    }

    res.json({
        id: usuario.id,
        nombre: usuario.nombre,
        email: usuario.email,
        rol: usuario.rol
    });
}));

// ------------------------- Contacto -------------------------

app.post("/api/contacto", ruta(async function (req, res) {
    const nombre = texto(req.body.nombre, 120);
    const email = texto(req.body.email, 150).toLowerCase();
    const asunto = texto(req.body.asunto, 150);
    const mensaje = texto(req.body.mensaje, 5000);

    if (!nombre || !email || !mensaje) {
        throw errorValidacion("Completa nombre, correo y mensaje.");
    }

    await pool.execute(
        "INSERT INTO mensajes_contacto (nombre, email, asunto, mensaje) VALUES (?, ?, ?, ?)",
        [nombre, email, asunto || null, mensaje]
    );

    res.status(201).json({ ok: true, mensaje: "Mensaje enviado. Te responderemos pronto." });
}));

// ============================================================
// Archivos estáticos de la tienda
// ============================================================

app.use("/css", express.static(path.join(RAIZ, "css")));
app.use("/js", express.static(path.join(RAIZ, "js")));
app.use("/img", express.static(path.join(RAIZ, "img")));

app.get("/", function (req, res) {
    res.sendFile(path.join(RAIZ, "index.html"));
});

PAGINAS.forEach(function (pagina) {
    app.get("/" + pagina + ".html", function (req, res) {
        res.sendFile(path.join(RAIZ, pagina + ".html"));
    });
});

// ------------------------- 404 y errores -------------------------

app.use(function (req, res) {
    if (req.path.startsWith("/api/")) {
        return res.status(404).json({ error: "Ruta de la API no encontrada." });
    }
    res.status(404).send("Página no encontrada. <a href=\"/\">Volver al inicio</a>");
});

app.use(function (error, req, res, next) {
    console.error("[API]", error.message);
    const estado = error.status || 500;
    res.status(estado).json({
        error: estado === 500 ? "Error interno del servidor." : error.message
    });
});

// ------------------------- Arranque -------------------------

app.listen(PUERTO, async function () {
    console.log("TECHNO_STORE disponible en http://localhost:" + PUERTO);

    try {
        await consulta("SELECT 1 AS ok");
        console.log("MySQL conectado. Base de datos: " + (process.env.DB_NAME || "technostore"));
    } catch (error) {
        console.error("No se pudo conectar a MySQL: " + error.message);
        console.error("Revisa el archivo .env y ejecuta database/technostore.sql.");
        console.error("La tienda seguirá funcionando en modo local (localStorage).");
    }
});
