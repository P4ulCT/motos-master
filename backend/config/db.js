const mysql = require('mysql2');
require('dotenv').config();

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  timezone: '-05:00', // Forzar hora de Ecuador
  dateStrings: true   // <-- EL TRUCO MAESTRO: Devuelve las fechas como texto (string) y no como objetos Date
});

const promisePool = pool.promise();

module.exports = promisePool;