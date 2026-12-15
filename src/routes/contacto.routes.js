const express = require('express');
const router = express.Router();
const { crearMensajeContacto } = require('../controllers/contacto.controller');

router.post('/', crearMensajeContacto);

module.exports = router;
