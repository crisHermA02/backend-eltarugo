const express = require('express');
const router = express.Router();
const { obtenerAjustes, guardarAjustes } = require('../controllers/ajustes.controller');

router.get('/:id/ajustes', obtenerAjustes);
router.put('/:id/ajustes', guardarAjustes);

module.exports = router;