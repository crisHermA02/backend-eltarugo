const bcrypt = require('bcrypt');
const crypto = require('crypto');
const grupoConexiones = require('../config/db');

const COLUMNAS_SEGURAS = 'id_user, email, nombre_user, rut_user, telefono_user, fecha_registro, id_rol, activo';

async function listarUsuarios(peticion, respuesta) {
  try {
    const consultaSql = `
      SELECT ${COLUMNAS_SEGURAS}
      FROM users 
      WHERE id_rol IN (1, 2, 3, 4) 
      ORDER BY id_user ASC
    `;
    const resultado = await grupoConexiones.query(consultaSql);
    respuesta.status(200).json(resultado.rows);
  } catch (error) {
    console.error('Error al listar usuarios:', error.message);
    respuesta.status(500).json({ error: 'Error interno al consultar los usuarios' });
  }
}

const crearUsuario = async (req, res) => {
  try {
    const nombre_user = req.body.nombre_user || req.body.nombre;
    const email = req.body.email || req.body.correo;
    const rut_user = req.body.rut_user || req.body.rut;
    const telefono_user = req.body.telefono_user || req.body.telefono || 'Sin teléfono';
    const direccion_user = req.body.direccion_user || req.body.direccion;
    const contrasenaRecibida = req.body.contrasena || req.body.password;

    if (!nombre_user || !email || !rut_user) {
      return res.status(400).json({ error: 'Nombre, correo y RUT son obligatorios' });
    }

    const rolRecibido = req.body.id_rol || req.body.rol;
    let id_rol = 2;

    if (rolRecibido) {
      if (!isNaN(rolRecibido)) {
        id_rol = parseInt(rolRecibido);
      } else {
        const mapaRoles = { Administrador: 1, Cliente: 2, Contratista: 3, Vendedor: 4 };
        id_rol = mapaRoles[rolRecibido] || 2;
      }
    }

    const usoTemporal = !contrasenaRecibida || contrasenaRecibida.trim() === '';
    const clavePlana = usoTemporal ? crypto.randomBytes(4).toString('hex') : contrasenaRecibida.trim();
    const hashUnico = await bcrypt.hash(clavePlana, 10);

    const queryUser = `
      INSERT INTO users (email, nombre_user, hash_contrasena, rut_user, telefono_user, fecha_registro, id_rol) 
      VALUES ($1, $2, $3, $4, $5, CURRENT_DATE, $6) 
      RETURNING ${COLUMNAS_SEGURAS}
    `;
    const resultadoUser = await grupoConexiones.query(queryUser, [
      email.trim().toLowerCase(),
      nombre_user.trim(),
      hashUnico,
      rut_user.trim(),
      telefono_user.trim(),
      id_rol
    ]);
    const nuevoUsuario = resultadoUser.rows[0];

    if (direccion_user && direccion_user.trim() !== '') {
      const partes = direccion_user.split(',').map(parte => parte.trim());
      const alias = partes[0] || 'Principal';
      const numero_calle = partes[1] || '';
      const comuna = partes[2] || '';
      const codigo_postal = partes[3] || '';

      const queryDireccion = `
        INSERT INTO Direccion (id_user, alias, numero_calle, comuna, codigo_postal) 
        VALUES ($1, $2, $3, $4, $5)
      `;
      await grupoConexiones.query(queryDireccion, [nuevoUsuario.id_user, alias, numero_calle, comuna, codigo_postal]);
    }

    res.status(201).json({
      mensaje: 'Usuario creado exitosamente',
      usuario: nuevoUsuario,
      ...(usoTemporal ? { contrasena_temporal: clavePlana } : {})
    });
  } catch (error) {
    console.error('Error al crear usuario:', error);
    if (error.code === '23505') {
      const campo = error.constraint?.includes('rut') ? 'RUT' : 'correo electrónico';
      return res.status(409).json({ error: `El ${campo} ya se encuentra registrado` });
    }
    res.status(500).json({ error: 'Error interno del servidor al crear usuario' });
  }
};

const modificarUsuario = async (req, res) => {
  try {
    const { id } = req.params;
    const nombre_user = req.body.nombre_user || req.body.nombre || null;
    const email = req.body.email || req.body.correo || null;
    const telefono_user = req.body.telefono_user || req.body.telefono || null;
    const direccion_user = req.body.direccion_user || req.body.direccion;
    const contrasenaRecibida = req.body.contrasena || req.body.password;

    const rolSolicitante = req.usuario?.id_rol || req.usuario?.rol;
    const esAdministrador = (rolSolicitante === 1 || rolSolicitante === 'Administrador');
    const rolRecibido = esAdministrador ? (req.body.id_rol || req.body.rol) : null;
    let id_rol = null;

    if (rolRecibido) {
      if (!isNaN(rolRecibido)) {
        id_rol = parseInt(rolRecibido);
      } else {
        const mapaRoles = { Administrador: 1, Cliente: 2, Contratista: 3, Vendedor: 4 };
        id_rol = mapaRoles[rolRecibido] || null;
      }
    }

    const activoRecibido = esAdministrador && typeof req.body.activo === "boolean" ? req.body.activo : null;
    const nuevoHash = contrasenaRecibida && contrasenaRecibida.trim() !== ''
      ? await bcrypt.hash(contrasenaRecibida.trim(), 10)
      : null;

    const queryUser = `
      UPDATE users 
      SET 
        nombre_user = COALESCE($1, nombre_user), 
        email = COALESCE($2, email),
        telefono_user = COALESCE($3, telefono_user),
        id_rol = COALESCE($4, id_rol),
        hash_contrasena = COALESCE($5, hash_contrasena), activo = COALESCE($6, activo)
      WHERE id_user = $7 
      RETURNING ${COLUMNAS_SEGURAS}
    `;
    const resultadoUser = await grupoConexiones.query(queryUser, [
      nombre_user,
      email,
      telefono_user,
      id_rol,
      nuevoHash, activoRecibido, id
    ]);

    if (resultadoUser.rows.length === 0) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    if (direccion_user && direccion_user.trim() !== '') {
      const partes = direccion_user.split(',').map(parte => parte.trim());
      const alias = partes[0] || 'Principal';
      const numero_calle = partes[1] || '';
      const comuna = partes[2] || '';
      const codigo_postal = partes[3] || '';

      const queryDireccion = `
        INSERT INTO Direccion (id_user, alias, numero_calle, comuna, codigo_postal) 
        VALUES ($1, $2, $3, $4, $5)
      `;
      await grupoConexiones.query(queryDireccion, [id, alias, numero_calle, comuna, codigo_postal]);
    }

    res.json({ 
      mensaje: 'Usuario actualizado exitosamente', 
      usuario: resultadoUser.rows[0] 
    });
  } catch (error) {
    console.error('Error al modificar usuario:', error);
    res.status(500).json({ error: 'Error interno del servidor al actualizar' });
  }
};

async function eliminarUsuario(peticion, respuesta) {
  const { id } = peticion.params;
  const cliente = await grupoConexiones.connect();
  try {
    await cliente.query('BEGIN');

    const pedidosCheck = await cliente.query(
      'SELECT COUNT(*) FROM pedido WHERE id_user = $1',
      [id]
    );
    if (parseInt(pedidosCheck.rows[0].count, 10) > 0) {
      await cliente.query('ROLLBACK');
      return respuesta.status(409).json({
        error: 'No se puede eliminar el usuario porque tiene pedidos asociados en el historial'
      });
    }

    await cliente.query('DELETE FROM Direccion WHERE id_user = $1', [id]);
    const resultado = await cliente.query(
      'DELETE FROM users WHERE id_user = $1 RETURNING id_user',
      [id]
    );

    if (resultado.rows.length === 0) {
      await cliente.query('ROLLBACK');
      return respuesta.status(404).json({ error: 'Usuario no encontrado' });
    }

    await cliente.query('COMMIT');
    respuesta.status(200).json({ mensaje: 'Usuario eliminado correctamente' });
  } catch (error) {
    await cliente.query('ROLLBACK');
    console.error('Error al eliminar usuario:', error.message);
    if (error.code === '23503') {
      return respuesta.status(409).json({
        error: 'No se puede eliminar el usuario porque tiene registros asociados'
      });
    }
    respuesta.status(500).json({ error: 'Error interno al eliminar el usuario' });
  } finally {
    cliente.release();
  }
}

async function obtenerUsuarioPorId(req, res) { try { const r = await grupoConexiones.query("SELECT " + COLUMNAS_SEGURAS + " FROM users WHERE id_user = $1", [req.params.id]); if (r.rows.length === 0) return res.status(404).json({ error: "Usuario no encontrado" }); res.status(200).json(r.rows[0]); } catch (e) { res.status(500).json({ error: "Error interno al consultar usuario" }); } }
module.exports = { listarUsuarios, obtenerUsuarioPorId, crearUsuario, modificarUsuario, eliminarUsuario };