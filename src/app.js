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
const ajustesRoutes = require('./routes/ajustes.route');
const rutasContacto = require('./routes/contacto.routes');
const rutasWebpay = require('./routes/webpay.routes');

const aplicacion = express();

aplicacion.use(cors());
aplicacion.use(express.json({ limit: '5mb' }));
aplicacion.use(express.urlencoded({ extended: false }));
aplicacion.use((peticion, respuesta, siguiente) => {
  peticion.body = peticion.body || {};
  siguiente();
});

const rutasApi = express.Router();
rutasApi.use('/auth', rutasAuth);
rutasApi.use('/usuarios', rutasUsuarios);
rutasApi.use('/productos', rutasProductos);
rutasApi.use('/categorias', rutasCategorias);
rutasApi.use('/medallas', rutasMedallas);
rutasApi.use('/user-img', rutasUserImg);
rutasApi.use('/pedidos', pedidoRoutes);
rutasApi.use('/usuarios', ajustesRoutes);
rutasApi.use('/contacto', rutasContacto);
rutasApi.use('/webpay', rutasWebpay);

aplicacion.use('/api/v1', rutasApi);
aplicacion.use('/api', rutasApi);
aplicacion.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
aplicacion.use((peticion, respuesta) => respuesta.status(404).json({ error: 'Ruta no encontrada' }));

aplicacion.use((error, peticion, respuesta, siguiente) => {
  const estado = error.status || error.statusCode || 500;
  if (estado >= 500) console.error('Error no controlado:', error);
  const mensaje = error.type === 'entity.parse.failed'
    ? 'El cuerpo de la petición no es un JSON válido'
    : estado >= 500 ? 'Error interno del servidor' : error.message;
  respuesta.status(estado).json({ error: mensaje });
});

module.exports = aplicacion;