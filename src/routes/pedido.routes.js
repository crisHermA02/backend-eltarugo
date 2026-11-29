const express = require('express');
const enrutador = express.Router();
const controladorPedidos = require('../controllers/pedido.controller');
const { verificarToken, esAdmin } = require('../middlewares/auth.middleware');

enrutador.post('/', verificarToken, controladorPedidos.crearPedido);
enrutador.get('/mis-pedidos', verificarToken, controladorPedidos.listarMisPedidos);
enrutador.get('/', verificarToken, esAdmin, controladorPedidos.listarTodosLosPedidos);
enrutador.get('/:id', verificarToken, controladorPedidos.obtenerPedidoPorId);
enrutador.patch('/:id/estado', verificarToken, esAdmin, controladorPedidos.actualizarEstadoPedido);


module.exports = enrutador;
