const db = require('../config/db');
const pool = typeof db.query === 'function'
  ? db
  : (db.pool || db.grupoConexiones || Object.values(db).find((v) => v && typeof v.query === 'function'));

const crearMensajeContacto = async (req, res) => {
  try {
    const { nombre, correo, email, asunto, mensaje } = req.body || {};
    const correoFinal = (correo || email || '').trim();

    if (!nombre?.trim() || !correoFinal || !mensaje?.trim()) {
      return res.status(400).json({
        error: 'Nombre, correo y mensaje son obligatorios.'
      });
    }

    const { rows } = await pool.query(
      `INSERT INTO mensajes_contacto (nombre, correo, asunto, mensaje)
       VALUES ($1, $2, $3, $4)
       RETURNING id_mensaje, nombre, correo, asunto, mensaje, fecha_envio`,
      [nombre.trim(), correoFinal, (asunto || 'Consulta general').trim(), mensaje.trim()]
    );

    return res.status(201).json({
      mensaje: 'Mensaje recibido correctamente. Te responderemos a la brevedad.',
      data: rows[0]
    });
  } catch (error) {
    console.error('Error al guardar mensaje de contacto:', error);
    return res.status(500).json({ error: 'Error interno al enviar el mensaje.' });
  }
};

module.exports = { crearMensajeContacto };
