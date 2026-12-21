-- TROC 3.105: parcours de don gratuit, sans aucune contrepartie.
BEGIN;
CREATE TABLE donations (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), listing_id uuid NOT NULL REFERENCES listings(id),
 owner_user_id uuid NOT NULL REFERENCES users(id), recipient_user_id uuid NOT NULL REFERENCES users(id),
 state text NOT NULL CHECK(state IN ('REQUESTED','ACCEPTED','HANDED_OVER','COMPLETED','REJECTED','CANCELLED','DISPUTED')),
 handed_over_at timestamptz, received_at timestamptz, dispute_reason varchar(1000),
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 CHECK(owner_user_id<>recipient_user_id)
);
CREATE INDEX donations_owner_idx ON donations(owner_user_id,created_at DESC);
CREATE INDEX donations_recipient_idx ON donations(recipient_user_id,created_at DESC);
CREATE TABLE donation_events(
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, donation_id uuid NOT NULL REFERENCES donations(id) ON DELETE CASCADE,
 actor_user_id uuid REFERENCES users(id), event_type text NOT NULL, reason varchar(1000), created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX donation_events_timeline_idx ON donation_events(donation_id,created_at,id);
COMMIT;
