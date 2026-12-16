CREATE TABLE IF NOT EXISTS public.return_to_play (
  id uuid PRIMARY KEY,
  athlete_id bigint NOT NULL,
  revision integer NOT NULL DEFAULT 1,
  data jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.return_to_play ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.return_to_play FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.return_to_play TO service_role;
CREATE INDEX IF NOT EXISTS return_to_play_athlete_id_idx
  ON public.return_to_play (athlete_id);
