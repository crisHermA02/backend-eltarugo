-- Para una base que YA existe (no hace falta si la creas con schema.sql).

-- El backend usa producto.imagen
ALTER TABLE public.producto ADD COLUMN IF NOT EXISTS imagen text;

-- RUT unico. Si falla, hay RUT repetidos; revisalos con:
--   SELECT rut_user, array_agg(id_user) FROM users
--   WHERE rut_user <> 'Sin RUT' GROUP BY rut_user HAVING COUNT(*) > 1;
CREATE UNIQUE INDEX IF NOT EXISTS users_rut_unico ON public.users (rut_user) WHERE rut_user <> 'Sin RUT';
