-- Debe devolver 0 filas. Si devuelve alguna, el administrador debe asignar una
-- contrasena nueva a cada id (PUT /api/v1/usuarios/:id con {"contrasena": "..."}).
SELECT array_agg(id_user ORDER BY id_user) AS usuarios_con_hash_repetido,
       COUNT(*) AS cantidad
FROM public.users
GROUP BY hash_contrasena
HAVING COUNT(*) > 1;
