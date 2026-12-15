require('dotenv').config();
const aplicacion = require('./src/app');
const { conciliarPendientes } = require('./src/services/pago.service');
const PUERTO = process.env.PUERTO || process.env.PORT || 3000;

aplicacion.listen(PUERTO, '0.0.0.0', () => {
  console.log(`API Express lista y escuchando en el puerto ${PUERTO}`);
});

setInterval(() => {
  conciliarPendientes().catch((error) => console.error('Error al conciliar pagos:', error.message));
}, 5 * 60 * 1000);
