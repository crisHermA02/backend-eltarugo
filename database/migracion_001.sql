
ALTER TABLE public.producto ADD COLUMN IF NOT EXISTS imagen text;
CREATE UNIQUE INDEX IF NOT EXISTS users_rut_unico ON public.users (rut_user) WHERE rut_user <> 'Sin RUT';
CREATE TABLE IF NOT EXISTS public.ajustes_usuario (
    id_user integer PRIMARY KEY REFERENCES public.users(id_user) ON DELETE CASCADE,
    configuracion jsonb NOT NULL,
    actualizado_en timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.mensajes_contacto (
    id_mensaje serial PRIMARY KEY,
    nombre character varying(100) NOT NULL,
    correo character varying(150) NOT NULL,
    asunto character varying(150) DEFAULT 'Consulta general',
    mensaje text NOT NULL,
    fecha_envio timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);