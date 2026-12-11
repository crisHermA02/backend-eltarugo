const CONSULTA_PERFIL = `
  SELECT d.id_direccion, d.alias, d.numero_calle, d.comuna, d.codigo_postal
  FROM direccion d
  WHERE d.id_user = $1
    AND NOT EXISTS (SELECT 1 FROM pedido p WHERE p.id_direccion_envio = d.id_direccion)
  ORDER BY d.id_direccion DESC
  LIMIT 1
`;

async function obtenerDireccionPerfil(db, idUser) {
  const fila = (await db.query(CONSULTA_PERFIL, [idUser])).rows[0];
  if (!fila) return null;
  return [fila.alias, fila.numero_calle, fila.comuna, fila.codigo_postal]
    .map((parte) => parte || '')
    .join(', ')
    .replace(/(, )+$/, '');
}

async function guardarDireccionPerfil(db, idUser, texto) {
  if (typeof texto !== 'string' || !texto.trim()) return;
  const partes = texto.split(',').map((parte) => parte.trim());
  const valores = [
    (partes[0] || 'Principal').slice(0, 30),
    (partes[1] || '').slice(0, 30),
    (partes[2] || '').slice(0, 30),
    (partes[3] || '').slice(0, 15)
  ];
  const actual = (await db.query(CONSULTA_PERFIL, [idUser])).rows[0];
  if (actual) {
    await db.query(
      'UPDATE direccion SET alias = $1, numero_calle = $2, comuna = $3, codigo_postal = $4 WHERE id_direccion = $5',
      [...valores, actual.id_direccion]
    );
  } else {
    await db.query(
      'INSERT INTO direccion (alias, numero_calle, comuna, codigo_postal, id_user) VALUES ($1, $2, $3, $4, $5)',
      [...valores, idUser]
    );
  }
}

module.exports = { obtenerDireccionPerfil, guardarDireccionPerfil };
