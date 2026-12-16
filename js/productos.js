// ============================================================
// TECHNO_STORE - Catálogo de productos (respaldo local)
// La fuente principal es MySQL. Estos datos se usan cuando el
// servidor no está disponible o al abrir el sitio con file://.
// ============================================================

const productos = [
    {
        id: 1,
        nombre: "Laptop Lenovo IdeaPad 3",
        categoria: "Laptops",
        precio: 1899.00,
        precioAnterior: 2199.00,
        stock: 12,
        nuevo: true,
        imagen: "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=600",
        descripcion: "Laptop para trabajo, estudio y uso diario. Diseño delgado, buen rendimiento y batería de larga duración.",
        caracteristicas: {
            "Procesador": "Intel Core i5 de 11.ª generación",
            "Memoria RAM": "8 GB DDR4",
            "Almacenamiento": "512 GB SSD",
            "Pantalla": "15.6\" Full HD",
            "Sistema operativo": "Windows 11"
        }
    },
    {
        id: 2,
        nombre: "Computadora Gaming RGB",
        categoria: "Computadoras",
        precio: 3299.00,
        stock: 8,
        nuevo: true,
        imagen: "https://images.unsplash.com/photo-1587202372775-e229f172b9d7?w=600",
        descripcion: "Computadora de escritorio para gaming de alto rendimiento, con iluminación RGB y refrigeración eficiente.",
        caracteristicas: {
            "Procesador": "AMD Ryzen 7",
            "Tarjeta gráfica": "NVIDIA GeForce RTX 4060",
            "Memoria RAM": "16 GB DDR4",
            "Almacenamiento": "1 TB SSD",
            "Iluminación": "RGB personalizable"
        }
    },
    {
        id: 3,
        nombre: "Monitor LED 27 pulgadas",
        categoria: "Monitores",
        precio: 899.00,
        precioAnterior: 1099.00,
        stock: 15,
        nuevo: false,
        imagen: "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=600",
        descripcion: "Monitor para oficina y entretenimiento con imagen nítida, bordes delgados y conexiones HDMI.",
        caracteristicas: {
            "Tamaño": "27 pulgadas",
            "Resolución": "Full HD (1920 x 1080)",
            "Panel": "IPS",
            "Frecuencia": "75 Hz",
            "Conectividad": "HDMI y VGA"
        }
    },
    {
        id: 4,
        nombre: "Máquina CNC de escritorio",
        categoria: "Máquinas industriales",
        precio: 4599.00,
        stock: 3,
        nuevo: true,
        imagen: "https://images.unsplash.com/photo-1581092160562-40aa08e78837?w=600",
        descripcion: "Equipo de mecanizado para trabajos especializados, ideal para talleres y producción de precisión.",
        caracteristicas: {
            "Área de trabajo": "400 x 300 mm",
            "Materiales": "Madera, acrílico y aluminio",
            "Precisión": "0.05 mm",
            "Control": "Software CNC incluido",
            "Voltaje": "220 V"
        }
    },
    {
        id: 5,
        nombre: "Tarjeta gráfica NVIDIA",
        categoria: "Componentes",
        precio: 2199.00,
        precioAnterior: 2499.00,
        stock: 6,
        nuevo: false,
        imagen: "https://images.unsplash.com/photo-1591488320449-011701bb6704?w=600",
        descripcion: "Componente para equipos de alto rendimiento, ideal para diseño, edición y videojuegos exigentes.",
        caracteristicas: {
            "Modelo": "NVIDIA GeForce RTX 4060 Ti",
            "Memoria": "8 GB GDDR6",
            "Interfaz": "PCI Express 4.0",
            "Salidas": "HDMI 2.1 y DisplayPort",
            "Refrigeración": "Doble ventilador"
        }
    },
    {
        id: 6,
        nombre: "Impresora multifuncional",
        categoria: "Impresoras",
        precio: 749.00,
        stock: 10,
        nuevo: false,
        imagen: "https://images.unsplash.com/photo-1612815154858-60aa4c59eaa6?w=600",
        descripcion: "Equipo para impresión y digitalización con conexión inalámbrica, ideal para oficina y hogar.",
        caracteristicas: {
            "Funciones": "Impresión, copia y escaneo",
            "Tecnología": "Inyección de tinta",
            "Conectividad": "Wi-Fi, USB y Bluetooth",
            "Velocidad": "Hasta 20 ppm",
            "Doble cara": "Automática"
        }
    },
    {
        id: 7,
        nombre: "Teclado mecánico RGB",
        categoria: "Accesorios",
        precio: 189.00,
        precioAnterior: 249.00,
        stock: 25,
        nuevo: true,
        imagen: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=600",
        descripcion: "Teclado para oficina y videojuegos con switches mecánicos, iluminación RGB y estructura resistente.",
        caracteristicas: {
            "Tipo": "Mecánico",
            "Switches": "Red lineales",
            "Iluminación": "RGB personalizable",
            "Conector": "USB",
            "Distribución": "Español latinoamericano"
        }
    },
    {
        id: 8,
        nombre: "Router de alta velocidad",
        categoria: "Redes",
        precio: 299.00,
        stock: 18,
        nuevo: false,
        imagen: "https://images.unsplash.com/photo-1606904825846-647eb07f5be2?w=600",
        descripcion: "Equipo de conectividad para redes con doble banda, buena cobertura y administración sencilla.",
        caracteristicas: {
            "Velocidad": "AC1200",
            "Bandas": "2.4 GHz y 5 GHz",
            "Antenas": "4 antenas externas",
            "Puertos": "4 puertos LAN",
            "Seguridad": "WPA2 / WPA3"
        }
    }
];
