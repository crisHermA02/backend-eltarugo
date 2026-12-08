const fs = require('fs');
const path = require('path');
const os = require('os');
const { Pool } = require('pg');

const rutaCertificado = path.join(os.homedir(), 'global-bundle.pem');
const usarSsl = process.env.DB_SSL !== 'false' && fs.existsSync(rutaCertificado);
const sslConfig = usarSsl
  ? { rejectUnauthorized: true, ca: fs.readFileSync(rutaCertificado).toString() }
  : false;

const grupoConexiones = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  ssl: sslConfig
});

grupoConexiones.query('SELECT NOW()')
  .then((respuesta) => console.log('Conectado a PostgreSQL:', respuesta.rows[0].now))
  .catch((error) => console.error('Error conectando a PostgreSQL:', error.message));

module.exports = grupoConexiones;
