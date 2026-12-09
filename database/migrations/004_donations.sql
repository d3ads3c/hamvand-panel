CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.donations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id integer REFERENCES public.customers(id) ON DELETE SET NULL,
  campaign_id integer REFERENCES public.campaigns(id) ON DELETE SET NULL,
  poyesh_id integer REFERENCES public.poyesh(id) ON DELETE SET NULL,
  amount_toman bigint NOT NULL CHECK (amount_toman >= 1000),
  refunded_amount_toman bigint NOT NULL DEFAULT 0
    CHECK (refunded_amount_toman >= 0 AND refunded_amount_toman <= amount_toman),
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'confirmed', 'failed', 'cancelled', 'refunded')),
  donor_name_snapshot text,
  donor_email_snapshot text,
  donor_phone_snapshot text,
  is_anonymous boolean NOT NULL DEFAULT false,
  donor_message text,
  confirmed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT donations_one_target
    CHECK (num_nonnulls(campaign_id, poyesh_id) <= 1)
);

CREATE INDEX IF NOT EXISTS donations_campaign_confirmed_idx
  ON public.donations (campaign_id, confirmed_at DESC)
  WHERE campaign_id IS NOT NULL AND status = 'confirmed';
CREATE INDEX IF NOT EXISTS donations_poyesh_confirmed_idx
  ON public.donations (poyesh_id, confirmed_at DESC)
  WHERE poyesh_id IS NOT NULL AND status = 'confirmed';
CREATE INDEX IF NOT EXISTS donations_customer_created_idx
  ON public.donations (customer_id, created_at DESC)
  WHERE customer_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS donations_status_created_idx
  ON public.donations (status, created_at DESC);
