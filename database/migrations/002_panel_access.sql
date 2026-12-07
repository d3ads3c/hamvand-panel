CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS panel_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  full_name text NOT NULL,
  password_hash text NOT NULL,
  permissions text[] NOT NULL DEFAULT ARRAY[]::text[],
  is_active boolean NOT NULL DEFAULT true,
  is_super_admin boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT panel_users_permissions_check CHECK (
    permissions <@ ARRAY[
      'dashboard',
      'campaigns',
      'products',
      'orders',
      'supporters',
      'payments',
      'members',
      'settings'
    ]::text[]
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS panel_users_email_unique_ci
  ON panel_users (lower(email));

CREATE TABLE IF NOT EXISTS panel_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES panel_users(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS panel_sessions_user_active_idx
  ON panel_sessions (user_id, expires_at DESC)
  WHERE revoked_at IS NULL;
