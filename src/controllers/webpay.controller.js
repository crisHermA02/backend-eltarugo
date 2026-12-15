const db = require('../config/db');
const { cerrarSinPago, confirmar } = require('../services/pago.service');

async function retorno(req, res) {
  const datos = { ...req.query, ...req.body };
  const front = (process.env.FRONT_URL || 'http://localhost:5173').replace(/\/$/, '');
  let id;

  try {
    const token = datos.TBK_TOKEN || datos.token_ws;
    let resultado;
    if (token) {
      resultado = await db.query('SELECT id_pedido FROM pago WHERE token_ws = $1', [String(token)]);
    } else if (datos.TBK_ORDEN_COMPRA) {
      resultado = await db.query(
        `SELECT pg.id_pedido FROM pago pg JOIN pedido p ON p.id_pedido = pg.id_pedido
         WHERE p.numero_orden = $1 AND pg.session_id = $2`,
        [String(datos.TBK_ORDEN_COMPRA), String(datos.TBK_ID_SESION)]
      );
    }
    id = resultado?.rows[0]?.id_pedido;

    if (id) {
      if (datos.TBK_TOKEN) await cerrarSinPago(id, 'Anulado');
      else if (datos.token_ws) await confirmar(id);
      else await cerrarSinPago(id, 'Expirado');
    }
  } catch (error) {
    console.error('Error en el retorno de Webpay:', error.message);
  }

  return res.redirect(303, id ? `${front}/resultado?id=${id}` : `${front}/resultado`);
}

module.exports = { retorno };
