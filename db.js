const sql = require('mssql');
require('dotenv').config();

const config = {
  server:   'localhost',
  port:     53483,
  database: 'ConfeitariaGomes',
  user:     'confeitaria',
  password: 'Gomes@2024',
  options: {
    trustServerCertificate: true,
    enableArithAbort:       true,
  },
  pool: {
    max: 10,
    min: 0,
    idleTimeoutMillis: 30000,
  },
};

let pool = null;

async function getPool() {
  if (!pool) {
    pool = await sql.connect(config);
    console.log('✅ Conectado ao SQL Server');
  }
  return pool;
}

async function query(queryString, params = {}) {
  const db = await getPool();
  const request = db.request();
  for (const [key, { type, value }] of Object.entries(params)) {
    request.input(key, type, value);
  }
  return request.query(queryString);
}

module.exports = { sql, query, getPool };