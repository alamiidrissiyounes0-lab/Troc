-- TROC 3.16 — rôle administratif et journal d'audit de modération.
BEGIN;
ALTER TABLE users ADD COLUMN role text NOT NULL DEFAULT 'MEMBER';
ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('MEMBER','ADMIN'));
CREATE TABLE listing_photo_moderation_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  photo_id uuid NOT NULL REFERENCES listing_photos(id) ON DELETE CASCADE,
  moderator_user_id uuid NOT NULL REFERENCES users(id),
  decision text NOT NULL CHECK (decision IN ('APPROVED','REJECTED')),
  reason varchar(500),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (decision <> 'REJECTED' OR length(trim(reason)) >= 5)
);
CREATE INDEX listing_photo_moderation_events_photo_idx ON listing_photo_moderation_events(photo_id, created_at DESC);
COMMIT;
