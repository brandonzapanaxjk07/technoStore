# TECHNO_STORE + MySQL

La tienda ahora tiene una base de datos real. El catálogo, las categorías, el
stock, los pedidos, los clientes, los usuarios y los mensajes de contacto se
guardan en MySQL. El frontend sigue siendo HTML, CSS y JavaScript, y se conecta
a la API con `fetch`.

```
Navegador  ──HTTP──>  Node.js + Express  ──SQL──>  MySQL / MariaDB
   HTML/CSS/JS              API REST                 technostore
```

## 1. Requisitos

- MySQL Server 8.0 (o MariaDB 10.4+) ejecutándose en el puerto `3306`.
- Node.js 18 o superior.
- MySQL Workbench para administrar la base de datos.

## 2. Crear la base de datos en MySQL Workbench

1. Abre **MySQL Workbench** y conéctate a tu servidor local (por ejemplo
   `Local instance MySQL80`).
2. Ve a **File > Open SQL Script...** y abre `database/technostore.sql`.
3. Ejecuta todo el script con el botón del rayo (⚡).
4. Verifica en el panel **SCHEMAS** que aparece la base `technostore` con las
   tablas `productos`, `categorias`, `pedidos`, `pedido_items`, `usuarios` y
   `mensajes_contacto`, y que hay 8 productos y 8 categorías iniciales.

El script se puede volver a ejecutar: no duplica los productos iniciales ni
borra los pedidos que ya existan.

## 3. Configurar la conexión

Copia `.env.example` como `.env` y ajusta tus datos:

```env
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=tu_contraseña
DB_NAME=technostore

PORT=3000
```

En este equipo ya se creó un `.env` con `root` y contraseña vacía, que es la
configuración del servidor local detectado. Si tu usuario de MySQL tiene
contraseña, escríbela en `DB_PASSWORD`.

> El archivo `.env` no se sube a Git (está en `.gitignore`).

## 4. Instalar y arrancar

```bash
npm install
npm start
```

Abre **http://localhost:3000**. Desde esa dirección la tienda usa MySQL.
No abras los HTML con doble clic (`file://`), porque en ese modo el navegador
no puede llamar a la API y la tienda pasa a modo local.

Para desarrollo con reinicio automático:

```bash
npm run dev
```

## 5. Qué se guarda en la base de datos

| Tabla | Contenido |
| --- | --- |
| `categorias` | Categorías del catálogo. |
| `productos` | Nombre, categoría, precio, precio anterior, stock, imagen, descripción y características (JSON). |
| `pedidos` | Código `TS-########`, cliente, dirección, pago, totales, estado y fecha. |
| `pedido_items` | Productos de cada pedido, con precio y cantidad históricos. |
| `usuarios` | Cuentas registradas desde “Crear cuenta”; la contraseña se guarda con hash bcrypt. |
| `mensajes_contacto` | Mensajes enviados desde la página de contacto. |

### Comportamiento destacado

- Al confirmar una compra, el pedido y su detalle se insertan en una
  transacción y el stock de cada producto se descuenta automáticamente.
- Si no hay stock suficiente, el pedido se rechaza y no se descuenta nada.
- Al cambiar el estado de un pedido en el admin (`Pendiente`, `Enviado`,
  `Entregado`, `Cancelado`), se actualiza en MySQL.
- Los productos creados o editados en el admin se guardan en MySQL y se ven de
  inmediato en la tienda.
- El carrito sigue en `localStorage` porque es una sesión de compra del
  navegador; el pedido sí queda en la base de datos.

## 6. API

| Método | Ruta | Uso |
| --- | --- | --- |
| GET | `/api/salud` | Comprobar la conexión con MySQL. |
| GET | `/api/productos` | Catálogo completo. |
| PUT | `/api/productos` | Sincronizar el catálogo desde el admin. |
| GET | `/api/categorias` | Categorías con cantidad de productos. |
| PUT | `/api/categorias` | Sincronizar categorías desde el admin. |
| GET | `/api/pedidos` | Pedidos con su detalle. |
| POST | `/api/pedidos` | Registrar una compra y descontar stock. |
| PATCH | `/api/pedidos/:codigo/estado` | Cambiar el estado de un pedido. |
| GET | `/api/clientes` | Clientes agrupados por correo. |
| GET | `/api/reportes` | Ventas, ticket promedio, unidades, stock bajo y top de productos. |
| POST | `/api/auth/registro` | Crear cuenta. |
| POST | `/api/auth/login` | Iniciar sesión. |
| POST | `/api/contacto` | Guardar un mensaje de contacto. |

Prueba rápida desde el navegador: <http://localhost:3000/api/productos>.

## 7. Modo local (sin servidor)

Si el servidor o MySQL no están disponibles, las páginas siguen funcionando con
los datos de `js/productos.js` y `localStorage`. Esto permite abrir el sitio con
doble clic o hacer una demostración sin conexión. Cuando el servidor vuelve a
estar disponible, la tienda usa MySQL automáticamente.

## 8. Consultas útiles en MySQL Workbench

```sql
USE technostore;

-- Catálogo con su categoría
SELECT p.id, p.nombre, c.nombre AS categoria, p.precio, p.stock
FROM productos p
JOIN categorias c ON c.id = p.categoria_id
ORDER BY p.id;

-- Pedidos con cliente y total
SELECT id, codigo, cliente_nombre, cliente_email, total, estado, creado_en
FROM pedidos
ORDER BY creado_en DESC;

-- Detalle de un pedido
SELECT pi.nombre, pi.precio, pi.cantidad, pi.subtotal
FROM pedido_items pi
JOIN pedidos p ON p.id = pi.pedido_id
WHERE p.codigo = 'TS-12345678';

-- Ventas por día
SELECT DATE(creado_en) AS dia, COUNT(*) AS pedidos, SUM(total) AS ventas
FROM pedidos
GROUP BY DATE(creado_en)
ORDER BY dia DESC;
```

## 9. Solución de problemas

| Error | Solución |
| --- | --- |
| `ER_ACCESS_DENIED_ERROR` | Revisa `DB_USER` y `DB_PASSWORD` en `.env`. |
| `ECONNREFUSED 127.0.0.1:3306` | Inicia el servicio de MySQL (`services.msc`) o revisa el puerto. |
| `Unknown database 'technostore'` | Ejecuta `database/technostore.sql` en Workbench. |
| `EADDRINUSE` / puerto 3000 ocupado | Cambia `PORT=3001` en `.env` y abre `http://localhost:3001`. |
| El admin no guarda | Abre la tienda en `http://localhost:3000`, no con `file://`. |
| MySQL 8 con `caching_sha2_password` | `mysql2` lo soporta; si falla, cambia el usuario a `mysql_native_password` o crea un usuario para la app. |

## 10. Acceso de administrador y seguridad

El panel no aparece enlazado en la tienda pública para los clientes. Para
entrar, inicia sesión desde **Mi perfil**/**Iniciar sesión** con la cuenta administradora guardada
en la tabla `usuarios` con rol `admin`:

- Correo: `brayan@gmail.com`
- Contraseña: la configurada al crear la cuenta (se almacena en MySQL solo
  como hash bcrypt, nunca como texto plano).

Después de iniciar sesión como administrador, el enlace **Mi perfil** del
header se reemplaza únicamente por el botón **Administrador** (sin saludo),
y serás redirigido a `http://localhost:3000/admin.html`. Si intentas abrir
esa URL sin una sesión de administrador, la página te devuelve al login.

> Nota académica: esta es una protección de interfaz para el proyecto local.
> Para producción habría que validar la sesión también en el servidor
> (cookies/token firmado), proteger las rutas `PUT/PATCH` de la API, usar
> HTTPS, CSRF y cambiar la contraseña inicial.
