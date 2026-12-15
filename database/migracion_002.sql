BEGIN;

ALTER TABLE public.pago
  ADD COLUMN IF NOT EXISTS token_ws character varying(128),
  ADD COLUMN IF NOT EXISTS session_id character varying(64),
  ADD COLUMN IF NOT EXISTS codigo_autorizacion character varying(32),
  ADD COLUMN IF NOT EXISTS tipo_pago character varying(16),
  ADD COLUMN IF NOT EXISTS cuotas integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS ultimos_digitos character varying(4);

CREATE UNIQUE INDEX IF NOT EXISTS pago_token_ws_unico
  ON public.pago (token_ws)
  WHERE token_ws IS NOT NULL;

COMMIT;
