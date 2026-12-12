const grupoConexiones = require('../config/db');

async function obtenerAjustes(peticion, respuesta) {
    const { id } = peticion.params;
    try {
        const resultado = await grupoConexiones.query(
            'SELECT configuracion FROM ajustes_usuario WHERE id_user = $1',
            [id]
        );
        if (resultado.rows.length === 0) {
            return respuesta.status(404).json({ mensaje: 'Sin ajustes guardados' });
        }
        return respuesta.status(200).json(resultado.rows[0].configuracion);
    } catch (error) {
        console.error('Error al obtener ajustes:', error.message);
        return respuesta.status(500).json({ error: 'Error interno al obtener ajustes' });
    }
}

async function guardarAjustes(peticion, respuesta) {
    const { id } = peticion.params;
    const configuracion = peticion.body;
    try {
        const consultaSQL = `
            INSERT INTO ajustes_usuario (id_user, configuracion, actualizado_en)
            VALUES ($1, $2::jsonb, CURRENT_TIMESTAMP)
            ON CONFLICT (id_user)
            DO UPDATE SET configuracion = EXCLUDED.configuracion, actualizado_en = CURRENT_TIMESTAMP
            RETURNING configuracion;
        `;
        const resultado = await grupoConexiones.query(consultaSQL, [
            id,
            JSON.stringify(configuracion)
        ]);
        return respuesta.status(200).json(resultado.rows[0].configuracion);
    } catch (error) {
        console.error('Error al guardar ajustes:', error.message);
        return respuesta.status(500).json({ error: 'Error interno al guardar ajustes' });
    }
}

module.exports = { obtenerAjustes, guardarAjustes };