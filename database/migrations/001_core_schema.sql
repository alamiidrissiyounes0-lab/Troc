-- TROC 2.1 — PostgreSQL core schema
-- Apply only to a dedicated development database after reviewing the migration.
BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE,
  phone_e164 text UNIQUE,
  password_hash text,
  account_status text NOT NULL DEFAULT 'PENDING' CHECK (account_status IN ('PENDING','ACTIVE','SUSPENDED','CLOSED')),
  email_verified_at timestamptz,
  phone_verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (email IS NOT NULL OR phone_e164 IS NOT NULL)
);

CREATE TABLE profiles (
  user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  display_name varchar(80) NOT NULL,
  bio varchar(1000),
  city varchar(100),
  avatar_object_key text,
  visibility text NOT NULL DEFAULT 'PUBLIC' CHECK (visibility IN ('PUBLIC','PRIVATE')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE professional_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id uuid NOT NULL REFERENCES users(id),
  legal_name text NOT NULL,
  registration_identifier text,
  verification_status text NOT NULL DEFAULT 'PENDING' CHECK (verification_status IN ('PENDING','VERIFIED','REJECTED')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id uuid NOT NULL REFERENCES users(id),
  professional_account_id uuid REFERENCES professional_accounts(id),
  listing_type text NOT NULL CHECK (listing_type IN ('GOODS','SERVICE')),
  title varchar(140) NOT NULL,
  description varchar(5000) NOT NULL,
  category text NOT NULL,
  city varchar(100) NOT NULL,
  estimated_value numeric(12,2) CHECK (estimated_value IS NULL OR estimated_value >= 0),
  currency char(3) NOT NULL DEFAULT 'MAD',
  status text NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT','PUBLISHED','RESERVED','EXCHANGED','ARCHIVED','REMOVED')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX listings_search_idx ON listings (city, category, status) WHERE status = 'PUBLISHED';
CREATE INDEX listings_owner_idx ON listings (owner_user_id, created_at DESC);

CREATE TABLE exchanges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  initiator_user_id uuid NOT NULL REFERENCES users(id),
  state text NOT NULL DEFAULT 'PROPOSED' CHECK (state IN ('PROPOSED','NEGOTIATING','ACCEPTED','IN_PROGRESS','COMPLETED','CANCELLED','REJECTED','DISPUTED')),
  exchange_type text NOT NULL CHECK (exchange_type IN ('DIRECT','CIRCULAR')),
  terms text,
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE exchange_participants (
  exchange_id uuid NOT NULL REFERENCES exchanges(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id),
  participant_order smallint NOT NULL CHECK (participant_order BETWEEN 1 AND 4),
  consented_at timestamptz,
  completion_confirmed_at timestamptz,
  PRIMARY KEY (exchange_id, user_id),
  UNIQUE (exchange_id, participant_order)
);

CREATE TABLE exchange_listings (
  exchange_id uuid NOT NULL REFERENCES exchanges(id) ON DELETE CASCADE,
  listing_id uuid NOT NULL REFERENCES listings(id),
  offered_by_user_id uuid NOT NULL REFERENCES users(id),
  PRIMARY KEY (exchange_id, listing_id)
);

-- Une annonce ne peut appartenir qu'à une seule réservation active.
CREATE TABLE listing_reservations (
  listing_id uuid PRIMARY KEY REFERENCES listings(id),
  exchange_id uuid NOT NULL REFERENCES exchanges(id) ON DELETE CASCADE,
  reserved_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX listing_reservations_exchange_idx ON listing_reservations(exchange_id);

CREATE TABLE exchange_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  exchange_id uuid NOT NULL REFERENCES exchanges(id) ON DELETE CASCADE,
  actor_user_id uuid REFERENCES users(id),
  event_type text NOT NULL,
  event_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX exchange_events_timeline_idx ON exchange_events(exchange_id, created_at, id);

CREATE TABLE listing_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  object_key text NOT NULL UNIQUE,
  position smallint NOT NULL DEFAULT 0 CHECK (position BETWEEN 0 AND 20),
  created_at timestamptz NOT NULL DEFAULT now()
);

COMMIT;
