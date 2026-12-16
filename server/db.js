// ============================================================
// TECHNO_STORE - Conexión a MySQL / MariaDB
// ============================================================

require("dotenv").config();

const mysql = require("mysql2/promise");

const pool = mysql.createPool({
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "technostore",
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    charset: "utf8mb4",
    dateStrings: true
});

async function consulta(sql, parametros) {
    const [filas] = await pool.execute(sql, parametros || []);
    return filas;
}

module.exports = { pool, consulta };
