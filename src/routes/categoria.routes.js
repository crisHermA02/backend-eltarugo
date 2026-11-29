const express = require('express');
const router = express.Router();
const {
  listarCategorias,
  crearCategoria,
  actualizarCategoria,
  eliminarCategoria
} = require('../controllers/categoria.controller');
const { verificarToken, esAdmin } = require('../middlewares/auth.middleware');

router.get('/', listarCategorias);
router.post('/', verificarToken, esAdmin, crearCategoria);
router.put('/:id', verificarToken, esAdmin, actualizarCategoria);
router.delete('/:id', verificarToken, esAdmin, eliminarCategoria);

module.exports = router;
