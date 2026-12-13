ALTER TABLE public.app_state ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  existing_policy record;
BEGIN
  FOR existing_policy IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'app_state'
  LOOP
    EXECUTE format('DROP POLICY %I ON public.app_state', existing_policy.policyname);
  END LOOP;
END
$$;

REVOKE ALL ON TABLE public.app_state FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.app_state TO service_role;

CREATE TABLE IF NOT EXISTS public.auth_attempt_buckets (
  bucket text PRIMARY KEY,
  window_started_at timestamptz NOT NULL,
  attempts integer NOT NULL
);

ALTER TABLE public.auth_attempt_buckets ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.auth_attempt_buckets FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.auth_attempt_buckets TO service_role;

CREATE OR REPLACE FUNCTION public.consume_auth_attempt(
  p_bucket text,
  p_limit integer,
  p_window_seconds integer
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  current_attempts integer;
BEGIN
  IF p_bucket IS NULL OR p_limit < 1 OR p_window_seconds < 1 THEN
    RAISE EXCEPTION 'Invalid rate-limit parameters.';
  END IF;

  INSERT INTO public.auth_attempt_buckets AS current_bucket (
    bucket,
    window_started_at,
    attempts
  )
  VALUES (p_bucket, now(), 1)
  ON CONFLICT (bucket) DO UPDATE
  SET
    window_started_at = CASE
      WHEN current_bucket.window_started_at <= now() - make_interval(secs => p_window_seconds)
      THEN now()
      ELSE current_bucket.window_started_at
    END,
    attempts = CASE
      WHEN current_bucket.window_started_at <= now() - make_interval(secs => p_window_seconds)
      THEN 1
      ELSE current_bucket.attempts + 1
    END
  RETURNING attempts INTO current_attempts;

  DELETE FROM public.auth_attempt_buckets
  WHERE window_started_at < now() - interval '1 day';

  RETURN current_attempts <= p_limit;
END;
$$;

REVOKE ALL ON FUNCTION public.consume_auth_attempt(text, integer, integer)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_auth_attempt(text, integer, integer)
  TO service_role;
