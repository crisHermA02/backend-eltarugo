const express = require('express');
const enrutador = express.Router();
const controladorPedidos = require('../controllers/pedido.controller');
const { verificarToken, esAdmin, esVendedorOAdmin } = require('../middlewares/auth.middleware');

enrutador.post('/', verificarToken, controladorPedidos.crearPedido);
enrutador.get('/mis-pedidos', verificarToken, controladorPedidos.listarMisPedidos);
enrutador.get('/reportes', verificarToken, esVendedorOAdmin, controladorPedidos.obtenerReportes);
enrutador.get('/', verificarToken, esVendedorOAdmin, controladorPedidos.listarTodosLosPedidos);
enrutador.get('/:id', verificarToken, controladorPedidos.obtenerPedidoPorId);
enrutador.patch('/:id/estado', verificarToken, esVendedorOAdmin, controladorPedidos.actualizarEstadoPedido);


module.exports = enrutador;
