const db = require('../config/db');
const webpay = require('../config/webpay');

// Ejecuta la acción con el pedido bloqueado y solo si su pago sigue pendiente
async function conPagoPendiente(idPedido, accion) {
  const cliente = await db.connect();
  try {
    await cliente.query('BEGIN');
    const pedido = (await cliente.query(
      'SELECT estado, total, numero_orden FROM pedido WHERE id_pedido = $1 FOR UPDATE', [idPedido])).rows[0];
    const pago = (await cliente.query(
      'SELECT estado_pago, token_ws FROM pago WHERE id_pedido = $1', [idPedido])).rows[0];
    if (pedido?.estado === 'Pendiente' && pago?.estado_pago === 'Pendiente') {
      await accion(cliente, { ...pedido, token: pago.token_ws });
    }
    await cliente.query('COMMIT');
  } catch (error) {
    await cliente.query('ROLLBACK');
    throw error;
  } finally {
    cliente.release();
  }
}

async function cancelar(cliente, idPedido, estadoPago) {
  await cliente.query("UPDATE pedido SET estado = 'Cancelado' WHERE id_pedido = $1", [idPedido]);
  await cliente.query('UPDATE pago SET estado_pago = $1 WHERE id_pedido = $2', [estadoPago, idPedido]);
  await cliente.query(
    `UPDATE producto SET stock = producto.stock + d.cantidad
     FROM (SELECT id_producto, SUM(cantidad) AS cantidad
           FROM detalle_pedido WHERE id_pedido = $1 GROUP BY id_producto) d
     WHERE producto.id = d.id_producto`,
    [idPedido]
  );
}

async function aprobar(cliente, idPedido, r) {
  await cliente.query("UPDATE pedido SET estado = 'En preparación' WHERE id_pedido = $1", [idPedido]);
  await cliente.query(
    `UPDATE pago SET estado_pago = 'Aprobado', fecha_pago = CURRENT_TIMESTAMP,
       codigo_autorizacion = $1, tipo_pago = $2, cuotas = $3, ultimos_digitos = $4
     WHERE id_pedido = $5`,
    [r.authorization_code, r.payment_type_code, r.installments_number || 0,
      r.card_detail?.card_number?.slice(-4), idPedido]
  );
}

const autorizado = (r) => r.response_code === 0 && r.status === 'AUTHORIZED';
const coincide = (r, pedido) => r.amount === Number(pedido.total) && r.buy_order === pedido.numero_orden;

const cerrarSinPago = (idPedido, estadoPago) =>
  conPagoPendiente(idPedido, (cliente) => cancelar(cliente, idPedido, estadoPago));

const confirmar = (idPedido) => conPagoPendiente(idPedido, async (cliente, pedido) => {
  let r;
  try {
    r = await webpay.commit(pedido.token);
  } catch (error) {
    // Ante una falla se consulta el estado; si no hay resultado, queda pendiente
    r = await webpay.status(pedido.token);
    if (r.status === 'INITIALIZED') throw error;
  }

  if (!autorizado(r)) return cancelar(cliente, idPedido, 'Rechazado');
  if (!coincide(r, pedido)) throw new Error(`Pago del pedido ${idPedido} no coincide: revisar a mano`);
  return aprobar(cliente, idPedido, r);
});

// Cierra los pagos abandonados (el cliente nunca volvió desde Webpay)
async function conciliarPendientes() {
  const { rows } = await db.query(
    `SELECT id_pedido FROM pago WHERE metodo_pago = 'Webpay' AND estado_pago = 'Pendiente'
     AND fecha_pago < CURRENT_TIMESTAMP - INTERVAL '20 minutes'`
  );
  for (const { id_pedido } of rows) {
    await conPagoPendiente(id_pedido, async (cliente, pedido) => {
      if (!pedido.token) return cancelar(cliente, id_pedido, 'Expirado');
      const r = await webpay.status(pedido.token);
      if (!autorizado(r)) return cancelar(cliente, id_pedido, 'Expirado');
      if (coincide(r, pedido)) return aprobar(cliente, id_pedido, r);
    }).catch((error) => console.error(`No se pudo conciliar el pedido ${id_pedido}:`, error.message));
  }
}

module.exports = { cerrarSinPago, confirmar, conciliarPendientes };
