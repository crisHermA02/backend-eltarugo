const grupoConexiones = require('../config/db');

async function listarCategorias(req, res) {
  try {
    const resultado = await grupoConexiones.query(`
      SELECT
        c.id_categoria,
        c.nombre_categoria,
        COUNT(p.id)::int AS cantidad_productos
      FROM categoria c
      LEFT JOIN producto p ON p.categoria = c.id_categoria
      GROUP BY c.id_categoria, c.nombre_categoria
      ORDER BY c.nombre_categoria ASC
    `);
    return res.status(200).json(resultado.rows);
  } catch (error) {
    console.error('Error al listar categorías:', error.message);
    return res.status(500).json({ error: 'Error interno al listar categorías' });
  }
}

async function crearCategoria(req, res) {
  try {
    const nombre = typeof req.body.nombre_categoria === 'string'
      ? req.body.nombre_categoria.trim()
      : '';

    if (!nombre) {
      return res.status(400).json({ error: 'El nombre de la categoría es obligatorio' });
    }

    const duplicada = await grupoConexiones.query(
      'SELECT 1 FROM categoria WHERE LOWER(nombre_categoria) = LOWER($1) LIMIT 1',
      [nombre]
    );
    if (duplicada.rowCount > 0) {
      return res.status(409).json({ error: 'Ya existe una categoría con ese nombre' });
    }

    const resultado = await grupoConexiones.query(`
      INSERT INTO categoria (nombre_categoria)
      VALUES ($1)
      RETURNING id_categoria, nombre_categoria
    `, [nombre]);

    return res.status(201).json({
      mensaje: 'Categoría creada exitosamente',
      categoria: { ...resultado.rows[0], cantidad_productos: 0 }
    });
  } catch (error) {
    console.error('Error al crear categoría:', error.message);
    if (error.code === '23505') {
      return res.status(409).json({ error: 'Ya existe una categoría con ese nombre' });
    }
    return res.status(500).json({ error: 'Error interno al crear categoría' });
  }
}

async function actualizarCategoria(req, res) {
  try {
    const id = Number(req.params.id);
    const nombre = typeof req.body.nombre_categoria === 'string'
      ? req.body.nombre_categoria.trim()
      : '';

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'ID de categoría inválido' });
    }
    if (!nombre) {
      return res.status(400).json({ error: 'El nombre de la categoría es obligatorio' });
    }

    const duplicada = await grupoConexiones.query(
      'SELECT 1 FROM categoria WHERE LOWER(nombre_categoria) = LOWER($1) AND id_categoria <> $2 LIMIT 1',
      [nombre, id]
    );
    if (duplicada.rowCount > 0) {
      return res.status(409).json({ error: 'Ya existe otra categoría con ese nombre' });
    }

    const resultado = await grupoConexiones.query(`
      UPDATE categoria
      SET nombre_categoria = $1
      WHERE id_categoria = $2
      RETURNING id_categoria, nombre_categoria
    `, [nombre, id]);

    if (resultado.rowCount === 0) {
      return res.status(404).json({ error: 'Categoría no encontrada' });
    }

    const conteo = await grupoConexiones.query(
      'SELECT COUNT(*)::int AS cantidad_productos FROM producto WHERE categoria = $1',
      [id]
    );

    return res.status(200).json({
      mensaje: 'Categoría actualizada exitosamente',
      categoria: { ...resultado.rows[0], ...conteo.rows[0] }
    });
  } catch (error) {
    console.error('Error al actualizar categoría:', error.message);
    if (error.code === '23505') {
      return res.status(409).json({ error: 'Ya existe otra categoría con ese nombre' });
    }
    return res.status(500).json({ error: 'Error interno al actualizar categoría' });
  }
}

async function eliminarCategoria(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'ID de categoría inválido' });
    }

    const uso = await grupoConexiones.query(
      'SELECT COUNT(*)::int AS cantidad_productos FROM producto WHERE categoria = $1',
      [id]
    );

    if (uso.rows[0].cantidad_productos > 0) {
      return res.status(409).json({
        error: 'No se puede eliminar una categoría que tiene productos asociados. Reasigna esos productos primero.',
        cantidad_productos: uso.rows[0].cantidad_productos
      });
    }

    const resultado = await grupoConexiones.query(
      'DELETE FROM categoria WHERE id_categoria = $1 RETURNING id_categoria',
      [id]
    );

    if (resultado.rowCount === 0) {
      return res.status(404).json({ error: 'Categoría no encontrada' });
    }

    return res.status(200).json({ mensaje: 'Categoría eliminada exitosamente' });
  } catch (error) {
    console.error('Error al eliminar categoría:', error.message);
    if (error.code === '23503') {
      return res.status(409).json({ error: 'No se puede eliminar la categoría porque tiene registros asociados' });
    }
    return res.status(500).json({ error: 'Error interno al eliminar categoría' });
  }
}

module.exports = {
  listarCategorias,
  crearCategoria,
  actualizarCategoria,
  eliminarCategoria
};
