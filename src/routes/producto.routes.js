const express = require('express');
const router = express.Router();
const {
  listarProductos,
  listarProductosCriticos,
  obtenerProductoPorId,
  crearProducto,
  actualizarProducto,
  eliminarProducto
} = require('../controllers/producto.controller');
const { verificarToken, esAdmin, esVendedorOAdmin } = require('../middlewares/auth.middleware');

router.get('/', listarProductos);
router.get('/criticos', verificarToken, esVendedorOAdmin, listarProductosCriticos);
router.get('/:id', obtenerProductoPorId);
router.post('/', verificarToken, esVendedorOAdmin, crearProducto);
router.put('/:id', verificarToken, esVendedorOAdmin, actualizarProducto);
router.delete('/:id', verificarToken, esAdmin, eliminarProducto);

module.exports = router;