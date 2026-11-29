const express = require('express');
const router = express.Router();
const {
  listarProductos,
  obtenerProductoPorId,
  crearProducto,
  actualizarProducto,
  eliminarProducto
} = require('../controllers/producto.controller');
const { verificarToken, esAdmin } = require('../middlewares/auth.middleware');

router.get('/', listarProductos);
router.get('/:id', obtenerProductoPorId);
router.post('/', verificarToken, esAdmin, crearProducto);
router.put('/:id', verificarToken, esAdmin, actualizarProducto);
router.delete('/:id', verificarToken, esAdmin, eliminarProducto);

module.exports = router;