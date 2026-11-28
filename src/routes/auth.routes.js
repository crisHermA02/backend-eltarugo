const express = require('express');
const router = express.Router();
const { registrarUsuario, iniciarSesion, obtenerPerfil } = require('../controllers/auth.controller');
const { verificarToken } = require('../middlewares/auth.middleware');

router.post('/registro', registrarUsuario);
router.post('/login', iniciarSesion);
router.get('/me', verificarToken, obtenerPerfil);

module.exports = router;