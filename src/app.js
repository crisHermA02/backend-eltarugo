const express = require('express');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');

const rutasAuth = require('./routes/auth.routes');
const rutasUsuarios = require('./routes/usuario.routes');
const rutasProductos = require('./routes/producto.routes');
const rutasMedallas = require('./routes/medallas.routes');
const rutasUserImg = require('./routes/usuarioImg.routes');
const swaggerDocument = require('./config/swagger');
const pedidoRoutes = require('./routes/pedido.routes');
const rutasCategorias = require('./routes/categoria.routes');

const aplicacion = express();
aplicacion.use(cors());
aplicacion.use(express.json({ limit: '5mb' }));

const rutasApi = express.Router();
rutasApi.use('/auth', rutasAuth);
rutasApi.use('/usuarios', rutasUsuarios);
rutasApi.use('/productos', rutasProductos);
rutasApi.use('/categorias', rutasCategorias);
rutasApi.use('/medallas', rutasMedallas);
rutasApi.use('/user-img', rutasUserImg);
rutasApi.use('/pedidos', pedidoRoutes);

aplicacion.use('/api/v1', rutasApi);
aplicacion.use('/api', rutasApi);
aplicacion.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
aplicacion.use((peticion, respuesta) => respuesta.status(404).json({ error: 'Ruta no encontrada' }));

module.exports = aplicacion;