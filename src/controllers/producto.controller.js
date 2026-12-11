const crypto = require('crypto');
const grupoConexiones = require('../config/db');

const esIdValido = (id) => /^[1-9]\d{0,8}$/.test(id);

// Precios y stock: si vienen, deben ser números válidos y no negativos
const hayNumeroInvalido = ({ precio, precioventa, preciocompra, stock, stockminimo }) =>
  [precio, precioventa, preciocompra].some((v) => v !== undefined && v !== null && !(Number(v) >= 0 && Number.isFinite(Number(v))))
  || [stock, stockminimo].some((v) => v !== undefined && v !== null && !(Number.isInteger(Number(v)) && Number(v) >= 0));

// Errores de datos que vienen desde PostgreSQL
const ERRORES_DE_DATOS = {
  '23503': 'La categoría o subcategoría no existe',
  '22001': 'Uno de los textos supera el largo permitido',
  '22003': 'Uno de los números está fuera de rango'
};

async function listarProductos(req, res) {
  try {
    const query = `
      SELECT 
        p.id,
        p.codigo,
        p.categoria AS id_categoria,
        COALESCE(c.nombre_categoria, 'General') AS categoria,
        p.subcategoria AS id_subcategoria,
        COALESCE(s.nombre_subcategoria, 'General') AS subcategoria,
        p.nombre,
        p.descripcion,
        p.marca,
        p.unidad,
        p.preciocompra,
        p.precioventa AS precio,
        p.precioventa,
        p.stock,
        p.stockminimo,
        p.imagen
      FROM producto p
      LEFT JOIN categoria c ON p.categoria = c.id_categoria
      LEFT JOIN subcategoria s ON p.subcategoria = s.id_subcategoria
      ORDER BY p.id ASC
    `;
    const resultado = await grupoConexiones.query(query);
    res.status(200).json(resultado.rows);
  } catch (error) {
    console.error('Error al listar productos:', error.message);
    res.status(500).json({ error: 'Error interno al listar productos' });
  }
}

async function obtenerProductoPorId(req, res) {
  try {
    const { id } = req.params;
    if (!esIdValido(id)) return res.status(400).json({ error: 'ID de producto inválido' });
    const query = `
      SELECT 
        p.id, p.codigo, p.categoria AS id_categoria,
        COALESCE(c.nombre_categoria, 'General') AS categoria,
        p.subcategoria AS id_subcategoria,
        COALESCE(s.nombre_subcategoria, 'General') AS subcategoria,
        p.nombre, p.descripcion,
        p.marca, p.unidad, p.preciocompra, p.precioventa AS precio,
        p.precioventa, p.stock, p.stockminimo, p.imagen
      FROM producto p
      LEFT JOIN categoria c ON p.categoria = c.id_categoria
      LEFT JOIN subcategoria s ON p.subcategoria = s.id_subcategoria
      WHERE p.id = $1
    `;
    const resultado = await grupoConexiones.query(query, [id]);
    if (resultado.rows.length === 0) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }
    res.status(200).json(resultado.rows[0]);
  } catch (error) {
    console.error('Error al obtener producto:', error.message);
    res.status(500).json({ error: 'Error interno al obtener producto' });
  }
}

async function crearProducto(req, res) {
  try {
    const {
      codigo,
      categoria,
      id_categoria,
      subcategoria,
      nombre,
      descripcion,
      marca,
      unidad,
      preciocompra,
      precioventa,
      precio,
      stock,
      stockminimo,
      imagen
    } = req.body;

    if (hayNumeroInvalido(req.body)) {
      return res.status(400).json({ error: 'Stock y precios deben ser números no negativos' });
    }

    if (typeof nombre !== 'string' || !nombre.trim() || (!precioventa && !precio)) {
      return res.status(400).json({ error: 'Nombre y precio de venta son obligatorios' });
    }

    const codigoFinal = (codigo && codigo.trim()) || `PRD-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const catFinal = !isNaN(id_categoria || categoria) ? parseInt(id_categoria || categoria, 10) : 1;
    const subcatFinal = !isNaN(subcategoria) ? parseInt(subcategoria, 10) : null;
    const precioVentaFinal = Number(precioventa ?? precio);
    const precioCompraFinal = Number(preciocompra ?? Math.round(precioVentaFinal * 0.6));
    const stockFinal = Number(stock ?? 0);
    const stockMinFinal = Number(stockminimo ?? 5);

    const query = `
      INSERT INTO producto (
        codigo, categoria, subcategoria, nombre, descripcion,
        marca, unidad, preciocompra, precioventa, stock, stockminimo, imagen
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      RETURNING *, precioventa AS precio
    `;
    const valores = [
      codigoFinal,
      catFinal,
      subcatFinal,
      nombre.trim(),
      descripcion || '',
      marca || 'Genérica',
      unidad || 'Unidad',
      precioCompraFinal,
      precioVentaFinal,
      stockFinal,
      stockMinFinal,
      imagen || null
    ];

    const resultado = await grupoConexiones.query(query, valores);
    res.status(201).json({
      mensaje: 'Producto creado exitosamente',
      producto: resultado.rows[0]
    });
  } catch (error) {
    console.error('Error al crear producto:', error.message);
    if (error.code === '23505') {
      return res.status(409).json({ error: 'El código de producto ya existe' });
    }
    if (ERRORES_DE_DATOS[error.code]) {
      return res.status(400).json({ error: ERRORES_DE_DATOS[error.code] });
    }
    res.status(500).json({ error: 'Error interno al crear producto' });
  }
}

async function actualizarProducto(req, res) {
  try {
    const { id } = req.params;
    const {
      codigo,
      categoria,
      id_categoria,
      subcategoria,
      nombre,
      descripcion,
      marca,
      unidad,
      preciocompra,
      precioventa,
      precio,
      stock,
      stockminimo,
      imagen
    } = req.body;

    if (!esIdValido(id)) return res.status(400).json({ error: 'ID de producto inválido' });
    if (hayNumeroInvalido(req.body)) {
      return res.status(400).json({ error: 'Stock y precios deben ser números no negativos' });
    }
    if (nombre !== undefined && nombre !== null && typeof nombre !== 'string') {
      return res.status(400).json({ error: 'El nombre debe ser texto' });
    }

    const catFinal = (id_categoria !== undefined || (categoria !== undefined && !isNaN(categoria)))
      ? parseInt(id_categoria ?? categoria, 10)
      : null;
    const subcatFinal = subcategoria !== undefined && !isNaN(subcategoria)
      ? parseInt(subcategoria, 10)
      : null;
    const precioVentaFinal = (precioventa !== undefined || precio !== undefined)
      ? Number(precioventa ?? precio)
      : null;

    const query = `
      UPDATE producto
      SET
        codigo = COALESCE($1, codigo),
        categoria = COALESCE($2, categoria),
        subcategoria = COALESCE($3, subcategoria),
        nombre = COALESCE($4, nombre),
        descripcion = COALESCE($5, descripcion),
        marca = COALESCE($6, marca),
        unidad = COALESCE($7, unidad),
        preciocompra = COALESCE($8, preciocompra),
        precioventa = COALESCE($9, precioventa),
        stock = COALESCE($10, stock),
        stockminimo = COALESCE($11, stockminimo),
        imagen = COALESCE($12, imagen)
      WHERE id = $13
      RETURNING *, precioventa AS precio
    `;
    const valores = [
      codigo ?? null,
      catFinal,
      subcatFinal,
      nombre ? nombre.trim() : null,
      descripcion ?? null,
      marca ?? null,
      unidad ?? null,
      preciocompra !== undefined ? Number(preciocompra) : null,
      precioVentaFinal,
      stock !== undefined ? Number(stock) : null,
      stockminimo !== undefined ? Number(stockminimo) : null,
      imagen ?? null,
      id
    ];

    const resultado = await grupoConexiones.query(query, valores);
    if (resultado.rows.length === 0) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }

    res.status(200).json({
      mensaje: 'Producto actualizado exitosamente',
      producto: resultado.rows[0]
    });
  } catch (error) {
    console.error('Error al actualizar producto:', error.message);
    if (error.code === '23505') {
      return res.status(409).json({ error: 'El código de producto ya existe' });
    }
    if (ERRORES_DE_DATOS[error.code]) {
      return res.status(400).json({ error: ERRORES_DE_DATOS[error.code] });
    }
    res.status(500).json({ error: 'Error interno al actualizar producto' });
  }
}

async function eliminarProducto(req, res) {
  try {
    const { id } = req.params;
    if (!esIdValido(id)) return res.status(400).json({ error: 'ID de producto inválido' });
    const resultado = await grupoConexiones.query(
      'DELETE FROM producto WHERE id = \$1 RETURNING id',
      [id]
    );
    if (resultado.rows.length === 0) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }
    res.status(200).json({ mensaje: 'Producto eliminado correctamente' });
  } catch (error) {
    console.error('Error al eliminar producto:', error.message);
    if (error.code === '23503') {
      return res.status(409).json({
        error: 'No se puede eliminar el producto porque está asociado a pedidos registrados'
      });
    }
    res.status(500).json({ error: 'Error interno al eliminar producto' });
  }
}

async function listarProductosCriticos(req, res) { try { const q = "SELECT p.id, p.codigo, p.categoria AS id_categoria, COALESCE(c.nombre_categoria, 'General') AS categoria, p.subcategoria AS id_subcategoria, COALESCE(s.nombre_subcategoria, 'General') AS subcategoria, p.nombre, p.descripcion, p.marca, p.unidad, p.preciocompra, p.precioventa AS precio, p.precioventa, p.stock, p.stockminimo, p.imagen FROM producto p LEFT JOIN categoria c ON p.categoria = c.id_categoria LEFT JOIN subcategoria s ON p.subcategoria = s.id_subcategoria WHERE p.stock <= p.stockminimo ORDER BY p.stock ASC, p.id ASC"; const r = await grupoConexiones.query(q); res.status(200).json(r.rows); } catch (e) { res.status(500).json({ error: "Error interno al listar productos criticos" }); } }

module.exports = {
  listarProductosCriticos,
  listarProductos,
  obtenerProductoPorId,
  crearProducto,
  actualizarProducto,
  eliminarProducto
};