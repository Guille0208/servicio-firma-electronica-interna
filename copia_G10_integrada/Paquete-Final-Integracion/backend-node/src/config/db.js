
const mysql = require('mysql2/promise');

require('dotenv').config();

const usarSSL = process.env.DB_SSL === 'true';

const configuracion = {
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};

if (usarSSL) {
  configuracion.ssl = {
    minVersion: 'TLSv1.2',
    rejectUnauthorized: true
  };
}

const pool = mysql.createPool(configuracion);

module.exports = pool;
