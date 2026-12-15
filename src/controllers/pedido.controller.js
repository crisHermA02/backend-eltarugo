const crypto = require('crypto');
const grupoConexiones = require('../config/db');
const webpay = require('../config/webpay');
const { cerrarSinPago } = require('../services/pago.service');

const ESTADOS_VALIDOS = ['En preparación', 'Enviado', 'Entregado', 'Cancelado'];

const DOCUMENTOS_VALIDOS = ['Boleta', 'Factura'];

const TRANSICIONES = {
    'Pendiente': ['Cancelado'],
    'En preparación': ['Enviado', 'Entregado', 'Cancelado'],
    'Enviado': ['Entregado', 'Cancelado'],
    'Entregado': [],
    'Cancelado': []
};

class ErrorPedido extends Error {
    constructor(mensaje, status = 400) {
        super(mensaje);
        this.status = status;
    }
}

const DESCUENTO_CONTRATISTA = 0.10;

function obtenerRolNumerico(usuario) {
    const valor = usuario?.id_rol ?? usuario?.rol;
    if (valor === 'Administrador') return 1;
    if (valor === 'Cliente') return 2;
    if (valor === 'Contratista') return 3;
    if (valor === 'Vendedor') return 7;
    return Number(valor);
}

async function crearPedido(req, res) {
    const { items, direccion, tipo_documento = 'Boleta' } = req.body;
    const id_user = req.usuario.id_user;
    const rolUsuario = obtenerRolNumerico(req.usuario);

    if (!Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ error: 'El pedido debe contener al menos un producto' });
    }
    if (typeof direccion !== 'string' || !direccion.trim()) {
        return res.status(400).json({ error: 'La dirección de entrega es obligatoria' });
    }

    const docNormalizado = typeof tipo_documento === 'string' ? tipo_documento.trim() : 'Boleta';
    if (!DOCUMENTOS_VALIDOS.includes(docNormalizado)) {
        return res.status(400).json({
            error: `Tipo de documento no válido. Opciones permitidas: ${DOCUMENTOS_VALIDOS.join(', ')}`
        });
    }

    if (docNormalizado === 'Factura' && rolUsuario !== 3 && rolUsuario !== 1) {
        return res.status(403).json({
            error: 'Solo las cuentas con rol Contratista pueden solicitar Factura'
        });
    }

    const cantidades = new Map();
    for (const item of items) {
        const idProducto = Number(item?.id_producto || item?.producto?.id);
        const cantidad = Number(item?.cantidad);
        if (!Number.isInteger(idProducto) || idProducto <= 0 || !Number.isInteger(cantidad) || cantidad <= 0) {
            return res.status(400).json({ error: 'Ítem de pedido inválido' });
        }
        cantidades.set(idProducto, (cantidades.get(idProducto) || 0) + cantidad);
    }

    const cliente = await grupoConexiones.connect();
    const sessionId = crypto.randomUUID();
    let pedidoCreado;

    try {
        await cliente.query('BEGIN');
        const partesDir = direccion.split(',').map((p) => p.trim());
        const resDireccion = await cliente.query(
            `INSERT INTO direccion (id_user, alias, numero_calle, comuna, codigo_postal)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING id_direccion`,
            [
                id_user,
                (partesDir[0] || 'Entrega').slice(0, 30),
                (partesDir[1] || '').slice(0, 30),
                (partesDir[2] || '').slice(0, 30),
                (partesDir[3] || '').slice(0, 15)
            ]
        );
        const id_direccion_envio = resDireccion.rows[0].id_direccion;
        let subtotal = 0;
        const lineasValidadas = [];

        for (const [idProducto, cantidad] of [...cantidades].sort((a, b) => a[0] - b[0])) {
            const resProd = await cliente.query(
                'SELECT id, nombre, precioventa, stock FROM producto WHERE id = $1 FOR UPDATE',
                [idProducto]
            );

            if (resProd.rows.length === 0) {
                throw new ErrorPedido(`El producto con ID ${idProducto} no existe`);
            }

            const prod = resProd.rows[0];
            if (prod.stock < cantidad) {
                throw new ErrorPedido(`Stock insuficiente para "${prod.nombre}" (disponible: ${prod.stock})`, 409);
            }

            const precioUnitario = Number(prod.precioventa);
            const subtotalLinea = precioUnitario * cantidad;
            subtotal += subtotalLinea;

            lineasValidadas.push({
                id_producto: prod.id,
                cantidad,
                precio_unitario_historico: precioUnitario,
                subtotal_linea: subtotalLinea
            });
        }

        const esContratista = rolUsuario === 3;
        const descuento_aplicado = esContratista ? Math.round(subtotal * DESCUENTO_CONTRATISTA) : 0;
        const costo_envio = 0;
        const total = Math.round(subtotal - descuento_aplicado + costo_envio); 
        const numero_orden = `ORD-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

        const resPedido = await cliente.query(
            `INSERT INTO pedido (
                id_user, id_direccion_envio, numero_orden, fecha_pedido, estado,
                tipo_documento, subtotal, descuento_aplicado, costo_envio, total
            ) VALUES ($1, $2, $3, CURRENT_TIMESTAMP, 'Pendiente', $4, $5, $6, $7, $8)
            RETURNING *`,
            [id_user, id_direccion_envio, numero_orden, docNormalizado, subtotal, descuento_aplicado, costo_envio, total]
        );
        pedidoCreado = resPedido.rows[0];

        for (const linea of lineasValidadas) {
            await cliente.query(
                `INSERT INTO detalle_pedido (
                    id_pedido, id_producto, cantidad, precio_unitario_historico, subtotal_linea
                ) VALUES ($1, $2, $3, $4, $5)`,
                [
                    pedidoCreado.id_pedido,
                    linea.id_producto,
                    linea.cantidad,
                    linea.precio_unitario_historico,
                    linea.subtotal_linea
                ]
            );

            await cliente.query(
                'UPDATE producto SET stock = stock - $1 WHERE id = $2',
                [linea.cantidad, linea.id_producto]
            );
        }

        await cliente.query(
            `INSERT INTO pago (id_pedido, metodo_pago, estado_pago, codigo_transaccion, monto, session_id)
             VALUES ($1, 'Webpay', 'Pendiente', $2, $3, $4)`,
            [pedidoCreado.id_pedido, `TRX-${numero_orden}`, total, sessionId]
        );

        await cliente.query('COMMIT');
    } catch (error) {
        await cliente.query('ROLLBACK');
        console.error('Error al crear pedido:', error.message);
        if (error instanceof ErrorPedido) {
            return res.status(error.status).json({ error: error.message });
        }
        return res.status(500).json({ error: 'No se pudo procesar el pedido' });
    } finally {
        cliente.release();
    }

    try {
        const { url, token } = await webpay.create(
            pedidoCreado.numero_orden,
            sessionId,
            Number(pedidoCreado.total),
            process.env.WEBPAY_RETURN_URL || 'http://localhost:3000/api/v1/webpay/retorno'
        );
        await grupoConexiones.query('UPDATE pago SET token_ws = $1 WHERE id_pedido = $2', [token, pedidoCreado.id_pedido]);
        return res.status(201).json({
            mensaje: 'Pedido creado, pendiente de pago',
            pedido: pedidoCreado,
            webpay: { url, token }
        });
    } catch (error) {
        console.error('Error al iniciar Webpay:', error.message);
        await cerrarSinPago(pedidoCreado.id_pedido, 'Rechazado')
            .catch((e) => console.error('Error al liberar el pedido:', e.message));
        return res.status(502).json({ error: 'No fue posible iniciar el pago con Webpay. Intenta nuevamente.' });
    }
}

async function obtenerPedidosConDetalle(whereClause = '', params = []) {
    const queryPedidos = `
        SELECT 
            p.id_pedido,
            p.numero_orden,
            p.fecha_pedido,
            p.estado,
            p.tipo_documento,
            p.subtotal,
            p.descuento_aplicado,
            p.costo_envio,
            p.total,
            u.id_user,
            u.nombre_user,
            u.email,
            u.rut_user,
            u.telefono_user,
            u.id_rol,
            r.nombre_rol,
            d.alias AS dir_alias,
            d.numero_calle AS dir_numero,
            d.comuna AS dir_comuna,
      pg.metodo_pago,
      pg.estado_pago,
      pg.codigo_transaccion,
      pg.fecha_pago,
      pg.codigo_autorizacion,
      pg.tipo_pago,
      pg.cuotas,
      pg.ultimos_digitos
        FROM pedido p
        INNER JOIN users u ON p.id_user = u.id_user
        LEFT JOIN roles r ON u.id_rol = r.id_rol
        LEFT JOIN direccion d ON p.id_direccion_envio = d.id_direccion
    LEFT JOIN pago pg ON p.id_pedido = pg.id_pedido
        ${whereClause}
        ORDER BY p.fecha_pedido DESC, p.id_pedido DESC
    `;

    const resPedidos = await grupoConexiones.query(queryPedidos, params);
    const pedidos = resPedidos.rows;

    if (pedidos.length === 0) return [];

    const idsPedidos = pedidos.map((p) => p.id_pedido);
    const queryDetalles = `
        SELECT 
            dp.id_detalle,
            dp.id_pedido,
            dp.id_producto,
            dp.cantidad,
            dp.precio_unitario_historico,
            dp.subtotal_linea,
            pr.codigo,
            pr.nombre AS nombre_producto,
            pr.marca,
            pr.unidad,
            pr.imagen
        FROM detalle_pedido dp
        INNER JOIN producto pr ON dp.id_producto = pr.id
        WHERE dp.id_pedido = ANY($1::int[])
        ORDER BY dp.id_detalle ASC
    `;

    const resDetalles = await grupoConexiones.query(queryDetalles, [idsPedidos]);

    const detallesPorPedido = {};
    for (const det of resDetalles.rows) {
        if (!detallesPorPedido[det.id_pedido]) {
            detallesPorPedido[det.id_pedido] = [];
        }
        detallesPorPedido[det.id_pedido].push(det);
    }

    return pedidos.map((p) => ({
        ...p,
        items: detallesPorPedido[p.id_pedido] || []
    }));
}

async function listarTodosLosPedidos(req, res) {
    try {
        const pedidos = await obtenerPedidosConDetalle();
        return res.status(200).json(pedidos);
    } catch (error) {
        console.error('Error al listar solicitudes:', error.message);
        return res.status(500).json({ error: 'Error interno al obtener las solicitudes' });
    }
}

async function listarMisPedidos(req, res) {
    try {
        const id_user = req.usuario.id_user;
        const pedidos = await obtenerPedidosConDetalle('WHERE p.id_user = $1', [id_user]);
        return res.status(200).json(pedidos);
    } catch (error) {
        console.error('Error al listar mis pedidos:', error.message);
        return res.status(500).json({ error: 'Error interno al obtener tus pedidos' });
    }
}

async function obtenerPedidoPorId(req, res) {
    const idPedido = parseInt(req.params.id, 10);
    if (Number.isNaN(idPedido)) {
        return res.status(400).json({ error: 'ID de pedido inválido' });
    }

    try {
        const pedidos = await obtenerPedidosConDetalle('WHERE p.id_pedido = $1', [idPedido]);
        if (pedidos.length === 0) {
            return res.status(404).json({ error: 'Solicitud no encontrada' });
        }

        const pedido = pedidos[0];
        const rolUsuario = obtenerRolNumerico(req.usuario);
        const idAutenticado = Number(req.usuario.id_user);

        if (rolUsuario !== 1 && rolUsuario !== 7 && Number(pedido.id_user) !== idAutenticado) {
            return res.status(403).json({
                error: 'No tienes permiso para ver el detalle de un pedido de otro usuario'
            });
        }

        return res.status(200).json(pedido);
    } catch (error) {
        console.error('Error al obtener detalle del pedido:', error.message);
        return res.status(500).json({ error: 'Error interno al consultar el detalle de la solicitud' });
    }
}

async function actualizarEstadoPedido(req, res) {
    const idPedido = Number(req.params.id);
    const { estado } = req.body;

    if (!Number.isInteger(idPedido) || idPedido <= 0) {
        return res.status(400).json({ error: 'ID de pedido inválido' });
    }
    if (!ESTADOS_VALIDOS.includes(estado)) {
        return res.status(400).json({
            error: `Estado no válido. Opciones permitidas: ${ESTADOS_VALIDOS.join(', ')}`
        });
    }

    const cliente = await grupoConexiones.connect();

    try {
        await cliente.query('BEGIN');

        const actual = await cliente.query('SELECT estado FROM pedido WHERE id_pedido = $1 FOR UPDATE', [idPedido]);
        if (actual.rows.length === 0) {
            await cliente.query('ROLLBACK');
            return res.status(404).json({ error: 'Solicitud no encontrada' });
        }

        const estadoActual = actual.rows[0].estado;
        if (estadoActual !== estado && !(TRANSICIONES[estadoActual] || []).includes(estado)) {
            await cliente.query('ROLLBACK');
            return res.status(409).json({
                error: `Transición de estado no permitida: de ${estadoActual} a ${estado}`
            });
        }

        const resultado = await cliente.query(
            'UPDATE pedido SET estado = $1 WHERE id_pedido = $2 RETURNING id_pedido, numero_orden, estado',
            [estado, idPedido]
        );

        if (estado === 'Cancelado' && estadoActual !== 'Cancelado') {
            await cliente.query(
                `UPDATE producto SET stock = producto.stock + d.cantidad
                 FROM (SELECT id_producto, SUM(cantidad) AS cantidad
                       FROM detalle_pedido WHERE id_pedido = $1 GROUP BY id_producto) d
                 WHERE producto.id = d.id_producto`,
                [idPedido]
            );
        }

        if (estado === 'Cancelado' && estadoActual === 'Pendiente') {
            await cliente.query("UPDATE pago SET estado_pago = 'Anulado' WHERE id_pedido = $1", [idPedido]);
        }

        await cliente.query('COMMIT');

        return res.status(200).json({
            mensaje: 'Estado actualizado correctamente',
            pedido: resultado.rows[0]
        });
    } catch (error) {
        await cliente.query('ROLLBACK');
        console.error('Error al actualizar estado del pedido:', error.message);
        return res.status(500).json({ error: 'Error interno al actualizar el estado' });
    } finally {
        cliente.release();
    }
}

async function obtenerReportes(req, res) { try { const rResumen = await grupoConexiones.query("SELECT COUNT(*)::int AS total_pedidos, COALESCE(SUM(CASE WHEN estado NOT IN ('Cancelado', 'Pendiente') THEN total ELSE 0 END), 0)::numeric AS ventas_totales, COALESCE(AVG(CASE WHEN estado NOT IN ('Cancelado', 'Pendiente') THEN total END), 0)::numeric AS ticket_promedio, COUNT(*) FILTER (WHERE estado = 'Cancelado')::int AS pedidos_cancelados, COALESCE(SUM(CASE WHEN estado NOT IN ('Cancelado', 'Pendiente') THEN descuento_aplicado ELSE 0 END), 0)::numeric AS total_descuentos FROM pedido"); const rEstados = await grupoConexiones.query("SELECT estado, COUNT(*)::int AS cantidad, COALESCE(SUM(total), 0)::numeric AS monto FROM pedido GROUP BY estado ORDER BY cantidad DESC"); const rTop = await grupoConexiones.query("SELECT pr.id, pr.codigo, pr.nombre, SUM(dp.cantidad)::int AS unidades_vendidas, COALESCE(SUM(dp.subtotal_linea), 0)::numeric AS ingresos FROM detalle_pedido dp INNER JOIN producto pr ON dp.id_producto = pr.id INNER JOIN pedido p ON dp.id_pedido = p.id_pedido WHERE p.estado NOT IN ('Cancelado', 'Pendiente') GROUP BY pr.id, pr.codigo, pr.nombre ORDER BY unidades_vendidas DESC LIMIT 5"); const rCrit = await grupoConexiones.query("SELECT COUNT(*)::int AS productos_criticos FROM producto WHERE stock <= stockminimo"); return res.status(200).json({ resumen: { ...rResumen.rows[0], productos_criticos: rCrit.rows[0].productos_criticos }, por_estado: rEstados.rows, productos_mas_vendidos: rTop.rows }); } catch (error) { console.error('Error al generar reportes:', error.message); return res.status(500).json({ error: 'Error interno al generar reportes' }); } }

module.exports = {
  obtenerReportes,
    crearPedido,
    listarTodosLosPedidos,
    listarMisPedidos,
    obtenerPedidoPorId,
    actualizarEstadoPedido
};