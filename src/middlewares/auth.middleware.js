const jwt = require('jsonwebtoken');

const verificarToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'No se proporcionó un token de autenticación', mensaje: 'No se proporcionó un token de autenticación' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(401).json({ error: 'Token inválido o expirado', mensaje: 'Token inválido o expirado' });
    }
    req.usuario = decoded;
    next();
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