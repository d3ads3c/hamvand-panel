CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id integer REFERENCES campaigns(id) ON DELETE RESTRICT,
  poyesh_id integer REFERENCES poyesh(id) ON DELETE RESTRICT,
  amount bigint NOT NULL CHECK (amount > 0),
  donor_name text,
  donor_phone text,
  payment_method text,
  tracking_code text,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'paid', 'failed', 'refunded')),
  created_at timestamptz NOT NULL DEFAULT now(),
  paid_at timestamptz,
  CONSTRAINT transactions_one_target CHECK (num_nonnulls(campaign_id, poyesh_id) = 1)
);

CREATE INDEX IF NOT EXISTS transactions_created_at_idx
  ON transactions (created_at DESC);
CREATE INDEX IF NOT EXISTS transactions_campaign_created_idx
  ON transactions (campaign_id, created_at DESC)
  WHERE campaign_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS transactions_poyesh_created_idx
  ON transactions (poyesh_id, created_at DESC)
  WHERE poyesh_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS transactions_status_created_idx
  ON transactions (status, created_at DESC);

CREATE TABLE IF NOT EXISTS reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id integer REFERENCES campaigns(id) ON DELETE RESTRICT,
  poyesh_id integer REFERENCES poyesh(id) ON DELETE RESTRICT,
  reviewer_name text NOT NULL,
  rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body text NOT NULL,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT reviews_one_target CHECK (num_nonnulls(campaign_id, poyesh_id) = 1)
);

CREATE INDEX IF NOT EXISTS reviews_campaign_created_idx
  ON reviews (campaign_id, created_at DESC)
  WHERE campaign_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS reviews_poyesh_created_idx
  ON reviews (poyesh_id, created_at DESC)
  WHERE poyesh_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS reviews_status_created_idx
  ON reviews (status, created_at DESC);
