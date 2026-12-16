-- ============================================================
-- TECHNO_STORE - Base de datos MySQL / MariaDB
-- Compatible con MySQL Workbench (MySQL 8.0) y MariaDB 10.4+
--
-- Cómo usarla:
--   1. Abre MySQL Workbench y conéctate a tu servidor.
--   2. File > Open SQL Script... > selecciona este archivo.
--   3. Ejecuta todo (botón del rayo).
--   4. Configura las credenciales en el archivo .env del proyecto.
-- ============================================================

CREATE DATABASE IF NOT EXISTS technostore
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE technostore;

-- ------------------------------------------------------------
-- Categorías
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS categorias (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    nombre VARCHAR(80) NOT NULL,
    creada_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_categoria_nombre (nombre)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Productos
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS productos (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    nombre VARCHAR(150) NOT NULL,
    categoria_id INT UNSIGNED NOT NULL,
    precio DECIMAL(10, 2) NOT NULL,
    precio_anterior DECIMAL(10, 2) NULL DEFAULT NULL,
    stock INT NOT NULL DEFAULT 0,
    nuevo TINYINT(1) NOT NULL DEFAULT 0,
    imagen VARCHAR(500) NOT NULL DEFAULT '',
    descripcion TEXT NULL,
    caracteristicas JSON NULL,
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actualizado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_producto_categoria (categoria_id),
    KEY idx_producto_nombre (nombre),
    CONSTRAINT fk_producto_categoria
        FOREIGN KEY (categoria_id) REFERENCES categorias (id)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Usuarios / clientes registrados
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS usuarios (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    nombre VARCHAR(120) NOT NULL,
    email VARCHAR(150) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    rol ENUM('cliente', 'admin') NOT NULL DEFAULT 'cliente',
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_usuario_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Pedidos
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS pedidos (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    codigo VARCHAR(20) NOT NULL,
    usuario_id INT UNSIGNED NULL DEFAULT NULL,
    cliente_nombre VARCHAR(120) NOT NULL,
    cliente_email VARCHAR(150) NOT NULL,
    cliente_telefono VARCHAR(30) NULL DEFAULT NULL,
    direccion_calle VARCHAR(200) NOT NULL,
    direccion_distrito VARCHAR(100) NULL DEFAULT NULL,
    direccion_ciudad VARCHAR(100) NOT NULL,
    direccion_referencia VARCHAR(200) NULL DEFAULT NULL,
    pago VARCHAR(40) NOT NULL,
    subtotal DECIMAL(10, 2) NOT NULL DEFAULT 0,
    envio DECIMAL(10, 2) NOT NULL DEFAULT 0,
    total DECIMAL(10, 2) NOT NULL DEFAULT 0,
    estado ENUM('Pendiente', 'Enviado', 'Entregado', 'Cancelado') NOT NULL DEFAULT 'Pendiente',
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_pedido_codigo (codigo),
    KEY idx_pedido_email (cliente_email),
    KEY idx_pedido_estado (estado),
    KEY idx_pedido_fecha (creado_en),
    CONSTRAINT fk_pedido_usuario
        FOREIGN KEY (usuario_id) REFERENCES usuarios (id)
        ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Detalle de pedidos
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS pedido_items (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    pedido_id INT UNSIGNED NOT NULL,
    producto_id INT UNSIGNED NULL DEFAULT NULL,
    nombre VARCHAR(150) NOT NULL,
    precio DECIMAL(10, 2) NOT NULL,
    cantidad INT NOT NULL DEFAULT 1,
    subtotal DECIMAL(10, 2) NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    KEY idx_item_pedido (pedido_id),
    KEY idx_item_producto (producto_id),
    CONSTRAINT fk_item_pedido
        FOREIGN KEY (pedido_id) REFERENCES pedidos (id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_item_producto
        FOREIGN KEY (producto_id) REFERENCES productos (id)
        ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Mensajes del formulario de contacto
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS mensajes_contacto (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    nombre VARCHAR(120) NOT NULL,
    email VARCHAR(150) NOT NULL,
    asunto VARCHAR(150) NULL DEFAULT NULL,
    mensaje TEXT NOT NULL,
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- DATOS INICIALES
-- ============================================================

INSERT IGNORE INTO categorias (nombre) VALUES
    ('Laptops'),
    ('Computadoras'),
    ('Monitores'),
    ('Máquinas industriales'),
    ('Componentes'),
    ('Impresoras'),
    ('Accesorios'),
    ('Redes');

INSERT INTO productos
    (nombre, categoria_id, precio, precio_anterior, stock, nuevo, imagen, descripcion, caracteristicas)
SELECT
    'Laptop Lenovo IdeaPad 3',
    (SELECT id FROM categorias WHERE nombre = 'Laptops'),
    1899.00, 2199.00, 12, 1,
    'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=600',
    'Laptop para trabajo, estudio y uso diario. Diseño delgado, buen rendimiento y batería de larga duración.',
    '{"Procesador": "Intel Core i5 de 11.ª generación", "Memoria RAM": "8 GB DDR4", "Almacenamiento": "512 GB SSD", "Pantalla": "15.6 pulgadas Full HD", "Sistema operativo": "Windows 11"}'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM productos WHERE nombre = 'Laptop Lenovo IdeaPad 3');

INSERT INTO productos
    (nombre, categoria_id, precio, precio_anterior, stock, nuevo, imagen, descripcion, caracteristicas)
SELECT
    'Computadora Gaming RGB',
    (SELECT id FROM categorias WHERE nombre = 'Computadoras'),
    3299.00, NULL, 8, 1,
    'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?w=600',
    'Computadora de escritorio para gaming de alto rendimiento, con iluminación RGB y refrigeración eficiente.',
    '{"Procesador": "AMD Ryzen 7", "Tarjeta gráfica": "NVIDIA GeForce RTX 4060", "Memoria RAM": "16 GB DDR4", "Almacenamiento": "1 TB SSD", "Iluminación": "RGB personalizable"}'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM productos WHERE nombre = 'Computadora Gaming RGB');

INSERT INTO productos
    (nombre, categoria_id, precio, precio_anterior, stock, nuevo, imagen, descripcion, caracteristicas)
SELECT
    'Monitor LED 27 pulgadas',
    (SELECT id FROM categorias WHERE nombre = 'Monitores'),
    899.00, 1099.00, 15, 0,
    'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=600',
    'Monitor para oficina y entretenimiento con imagen nítida, bordes delgados y conexiones HDMI.',
    '{"Tamaño": "27 pulgadas", "Resolución": "Full HD (1920 x 1080)", "Panel": "IPS", "Frecuencia": "75 Hz", "Conectividad": "HDMI y VGA"}'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM productos WHERE nombre = 'Monitor LED 27 pulgadas');

INSERT INTO productos
    (nombre, categoria_id, precio, precio_anterior, stock, nuevo, imagen, descripcion, caracteristicas)
SELECT
    'Máquina CNC de escritorio',
    (SELECT id FROM categorias WHERE nombre = 'Máquinas industriales'),
    4599.00, NULL, 3, 1,
    'https://images.unsplash.com/photo-1581092160562-40aa08e78837?w=600',
    'Equipo de mecanizado para trabajos especializados, ideal para talleres y producción de precisión.',
    '{"Área de trabajo": "400 x 300 mm", "Materiales": "Madera, acrílico y aluminio", "Precisión": "0.05 mm", "Control": "Software CNC incluido", "Voltaje": "220 V"}'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM productos WHERE nombre = 'Máquina CNC de escritorio');

INSERT INTO productos
    (nombre, categoria_id, precio, precio_anterior, stock, nuevo, imagen, descripcion, caracteristicas)
SELECT
    'Tarjeta gráfica NVIDIA',
    (SELECT id FROM categorias WHERE nombre = 'Componentes'),
    2199.00, 2499.00, 6, 0,
    'https://images.unsplash.com/photo-1591488320449-011701bb6704?w=600',
    'Componente para equipos de alto rendimiento, ideal para diseño, edición y videojuegos exigentes.',
    '{"Modelo": "NVIDIA GeForce RTX 4060 Ti", "Memoria": "8 GB GDDR6", "Interfaz": "PCI Express 4.0", "Salidas": "HDMI 2.1 y DisplayPort", "Refrigeración": "Doble ventilador"}'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM productos WHERE nombre = 'Tarjeta gráfica NVIDIA');

INSERT INTO productos
    (nombre, categoria_id, precio, precio_anterior, stock, nuevo, imagen, descripcion, caracteristicas)
SELECT
    'Impresora multifuncional',
    (SELECT id FROM categorias WHERE nombre = 'Impresoras'),
    749.00, NULL, 10, 0,
    'https://images.unsplash.com/photo-1612815154858-60aa4c59eaa6?w=600',
    'Equipo para impresión y digitalización con conexión inalámbrica, ideal para oficina y hogar.',
    '{"Funciones": "Impresión, copia y escaneo", "Tecnología": "Inyección de tinta", "Conectividad": "Wi-Fi, USB y Bluetooth", "Velocidad": "Hasta 20 ppm", "Doble cara": "Automática"}'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM productos WHERE nombre = 'Impresora multifuncional');

INSERT INTO productos
    (nombre, categoria_id, precio, precio_anterior, stock, nuevo, imagen, descripcion, caracteristicas)
SELECT
    'Teclado mecánico RGB',
    (SELECT id FROM categorias WHERE nombre = 'Accesorios'),
    189.00, 249.00, 25, 1,
    'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=600',
    'Teclado para oficina y videojuegos con switches mecánicos, iluminación RGB y estructura resistente.',
    '{"Tipo": "Mecánico", "Switches": "Red lineales", "Iluminación": "RGB personalizable", "Conector": "USB", "Distribución": "Español latinoamericano"}'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM productos WHERE nombre = 'Teclado mecánico RGB');

INSERT INTO productos
    (nombre, categoria_id, precio, precio_anterior, stock, nuevo, imagen, descripcion, caracteristicas)
SELECT
    'Router de alta velocidad',
    (SELECT id FROM categorias WHERE nombre = 'Redes'),
    299.00, NULL, 18, 0,
    'https://images.unsplash.com/photo-1606904825846-647eb07f5be2?w=600',
    'Equipo de conectividad para redes con doble banda, buena cobertura y administración sencilla.',
    '{"Velocidad": "AC1200", "Bandas": "2.4 GHz y 5 GHz", "Antenas": "4 antenas externas", "Puertos": "4 puertos LAN", "Seguridad": "WPA2 / WPA3"}'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM productos WHERE nombre = 'Router de alta velocidad');

-- Cuenta de administrador (correo: brayan@gmail.com / contraseña: 123456)
-- Si ya existe un usuario con ese correo, INSERT IGNORE no lo modifica.
INSERT IGNORE INTO usuarios (nombre, email, password_hash, rol) VALUES
    ('Brayan', 'brayan@gmail.com', '$2b$10$FhdDZv0dVKQTFX8hQf2V3ueRDgGfIL0makF6d20R0rcWqYAmraV1W', 'admin');

-- ============================================================
-- CONSULTAS DE VERIFICACIÓN
-- ============================================================
-- SELECT p.id, p.nombre, c.nombre AS categoria, p.precio, p.stock FROM productos p JOIN categorias c ON c.id = p.categoria_id ORDER BY p.id;
-- SELECT * FROM pedidos ORDER BY creado_en DESC;
-- SELECT * FROM pedido_items;
