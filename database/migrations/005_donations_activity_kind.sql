ALTER TABLE public.donations
  ADD COLUMN IF NOT EXISTS activity_kind text
  GENERATED ALWAYS AS (
    CASE
      WHEN campaign_id IS NOT NULL THEN 'campaign'
      WHEN poyesh_id IS NOT NULL THEN 'poyesh'
    END
  ) STORED;
