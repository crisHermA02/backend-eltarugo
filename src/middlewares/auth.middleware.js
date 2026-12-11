const jwt = require('jsonwebtoken');
const grupoConexiones = require('../config/db');

const verificarToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'No se proporcionó un token de autenticación', mensaje: 'No se proporcionó un token de autenticación' });
  }

  jwt.verify(token, process.env.JWT_SECRET, async (err, decoded) => {
    if (err) {
      return res.status(401).json({ error: 'Token inválido o expirado', mensaje: 'Token inválido o expirado' });
    }

    try {
      const resultado = await grupoConexiones.query(
        'SELECT id_rol, activo FROM users WHERE id_user = $1',
        [decoded.id_user]
      );
      const actual = resultado.rows[0];
      if (!actual) {
        return res.status(401).json({ error: 'La cuenta ya no existe', mensaje: 'La cuenta ya no existe' });
      }
      if (actual.activo === false) {
        return res.status(403).json({ error: 'Cuenta desactivada', mensaje: 'Cuenta desactivada' });
      }
      req.usuario = { ...decoded, id_rol: actual.id_rol, activo: actual.activo };
      next();
    } catch (error) {
      console.error('Error al validar la sesión:', error.message);
      res.status(500).json({ error: 'Error interno al validar la sesión', mensaje: 'Error interno al validar la sesión' });
    }
  });
};

const obtenerRolNumerico = (usuario) => {
  const valor = usuario?.id_rol ?? usuario?.rol;
  if (valor === 'Administrador') return 1;
  if (valor === 'Cliente') return 2;
  if (valor === 'Contratista') return 3;
  if (valor === 'Vendedor') return 4;
  return Number(valor);
};

const permitirRoles = (...rolesPermitidos) => (req, res, next) => {
  if (!req.usuario) {
    return res.status(401).json({
      error: 'Sesión no autenticada',
      mensaje: 'Sesión no autenticada'
    });
  }

  const rolUsuario = obtenerRolNumerico(req.usuario);
  if (rolesPermitidos.includes(rolUsuario)) {
    return next();
  }

  return res.status(403).json({
    error: 'Acceso denegado: tu rol no tiene permisos para realizar esta acción',
    mensaje: 'Acceso denegado: tu rol no tiene permisos para realizar esta acción'
  });
};

const esAdmin = (req, res, next) => {
  const rol = req.usuario?.id_rol || req.usuario?.rol;

  if (rol === 1 || rol === 'Administrador') {
    return next();
  }
  return res.status(403).json({ error: 'Acceso denegado: Se requiere rol de Administrador', mensaje: 'Acceso denegado: Se requiere rol de Administrador' });
};

const esContratistaOAdmin = permitirRoles(1, 3);

const esVendedorOAdmin = permitirRoles(1, 4);

const esMismoUsuarioOAdmin = (req, res, next) => {
  const idSolicitado = parseInt(req.params.id, 10);
  if (Number.isNaN(idSolicitado)) {
    return res.status(400).json({ error: 'ID de usuario inválido', mensaje: 'ID de usuario inválido' });
  }

  const rol = req.usuario?.id_rol || req.usuario?.rol;
  const esAdministrador = (rol === 1 || rol === 'Administrador');
  const idAutenticado = parseInt(req.usuario?.id_user, 10);

  if (!esAdministrador && idAutenticado !== idSolicitado) {
    return res.status(403).json({ error: 'No tienes permiso para acceder o modificar los datos de otro usuario', mensaje: 'No tienes permiso para acceder o modificar los datos de otro usuario' });
  }
  next();
};

module.exports = { verificarToken, esAdmin, esContratistaOAdmin, permitirRoles, esVendedorOAdmin, esMismoUsuarioOAdmin };