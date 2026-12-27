INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'challenge-proofs',
  'challenge-proofs',
  false,
  NULL,
  ARRAY['image/avif', 'image/gif', 'image/heic', 'image/heif', 'image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET public = false,
    file_size_limit = NULL,
    allowed_mime_types = EXCLUDED.allowed_mime_types;
