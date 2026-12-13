const bcrypt = require('bcrypt');
const crypto = require('crypto');
const grupoConexiones = require('../config/db');
const { obtenerDireccionPerfil, guardarDireccionPerfil } = require('../utils/direccion');

const COLUMNAS_SEGURAS = 'id_user, email, nombre_user, rut_user, telefono_user, fecha_registro, id_rol, activo';

const MAPA_ROLES = { Administrador: 1, Cliente: 2, Contratista: 3, Vendedor: 4 };

// Acepta el rol como número o por nombre; devuelve null si no existe
const normalizarRol = (valor) => {
  const rol = Object.hasOwn(MAPA_ROLES, valor) ? MAPA_ROLES[valor] : Number(valor);
  return Object.values(MAPA_ROLES).includes(rol) ? rol : null;
};

const sonTextos = (...valores) => valores.every((v) => v === undefined || v === null || typeof v === 'string');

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

    if (!sonTextos(nombre_user, email, rut_user, telefono_user, direccion_user, contrasenaRecibida)) {
      return res.status(400).json({ error: 'Los datos del usuario deben ser texto' });
    }

    if (!nombre_user || !email || !rut_user) {
      return res.status(400).json({ error: 'Nombre, correo y RUT son obligatorios' });
    }

    const rolRecibido = req.body.id_rol || req.body.rol;
    const id_rol = rolRecibido ? normalizarRol(rolRecibido) : 2;
    if (id_rol === null) {
      return res.status(400).json({ error: 'Rol inválido' });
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

    await guardarDireccionPerfil(grupoConexiones, nuevoUsuario.id_user, direccion_user);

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
    let email = req.body.email || req.body.correo || null;
    const telefono_user = req.body.telefono_user || req.body.telefono || null;
    const direccion_user = req.body.direccion_user || req.body.direccion;
    const contrasenaRecibida = req.body.contrasena || req.body.password;

    const rolSolicitante = req.usuario?.id_rol || req.usuario?.rol;
    const esAdministrador = (rolSolicitante === 1 || rolSolicitante === 'Administrador');
    const rolRecibido = esAdministrador ? (req.body.id_rol || req.body.rol) : null;
    if (!sonTextos(nombre_user, email, telefono_user, direccion_user, contrasenaRecibida)) {
      return res.status(400).json({ error: 'Los datos del usuario deben ser texto' });
    }
    if (email) email = email.trim().toLowerCase();

    const id_rol = rolRecibido ? normalizarRol(rolRecibido) : null;
    if (rolRecibido && id_rol === null) {
      return res.status(400).json({ error: 'Rol inválido' });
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

    await guardarDireccionPerfil(grupoConexiones, id, direccion_user);

    res.json({ 
      mensaje: 'Usuario actualizado exitosamente', 
      usuario: resultadoUser.rows[0] 
    });
  } catch (error) {
    console.error('Error al modificar usuario:', error);
    if (error.code === '23505') {
      return res.status(409).json({ error: 'El correo ya se encuentra registrado' });
    }
    res.status(500).json({ error: 'Error interno del servidor al actualizar' });
  }
};

// Ejecuta un DELETE solo si la tabla existe en esta base de datos.
async function borrarSiExiste(cliente, tabla, consulta, parametros) {
  const existe = await cliente.query('SELECT to_regclass($1) AS tabla', [`public.${tabla}`]);
  if (existe.rows[0].tabla) {
    await cliente.query(consulta, parametros);
  }
}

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
    // Datos propios del usuario. Estas tablas pueden no existir según el esquema de la base
    // (schema.sql y respaldo_tarugo.sql difieren), por eso se borran solo si existen.
    // medallas_usuario, user_img y ajustes_usuario ya se borran solas (ON DELETE CASCADE).
    await borrarSiExiste(
      cliente,
      'carrito_item',
      'DELETE FROM carrito_item WHERE id_carrito IN (SELECT id_carrito FROM carrito WHERE id_user = $1)',
      [id]
    );
    await borrarSiExiste(cliente, 'carrito', 'DELETE FROM carrito WHERE id_user = $1', [id]);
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

async function obtenerUsuarioPorId(req, res) {
  try {
    const resultado = await grupoConexiones.query(
      `SELECT ${COLUMNAS_SEGURAS} FROM users WHERE id_user = $1`,
      [req.params.id]
    );
    if (resultado.rows.length === 0) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }
    const usuario = resultado.rows[0];
    res.status(200).json({
      ...usuario,
      direccion: await obtenerDireccionPerfil(grupoConexiones, usuario.id_user)
    });
  } catch (error) {
    console.error('Error al consultar usuario:', error.message);
    res.status(500).json({ error: 'Error interno al consultar usuario' });
  }
}

module.exports = { listarUsuarios, obtenerUsuarioPorId, crearUsuario, modificarUsuario, eliminarUsuario };