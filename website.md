# Hamvand database and API specification

> **Instructions for the AI implementing the admin dashboard and backend:** Build the management dashboard and the API described in this document for the existing Hamvand website. Use PostgreSQL as the source of truth. Preserve the existing Persian/Farsi RTL user experience and the current public/member features. This file is a target specification, not a claim that the APIs or database already exist.

## 1. Project findings and scope

The current project is a Next.js 16 App Router frontend. There is no API route or database layer, no ORM/database package, and no server-side authentication. Content is hardcoded in `lib/` and some client-side interactions use `localStorage`. Treat all current amounts, donor names, reviews, member statistics, and order/payment states as **demo-only**, not as financial records.

### Existing public pages and data to make manageable

| Page/feature | Data required |
|---|---|
| `/` | Hero slides, impact statistics, featured campaigns, mission/organization copy, homepage sections and tree-product links |
| `/about` | Organization profile, mission, vision, focus areas, values, approach steps and history |
| `/programs` | Programs, descriptions, categories and images |
| `/campaigns`, `/campaigns/[slug]` | Fundraising campaigns, status, goal, description, media, updates, donation totals, donor list and moderated reviews |
| `/poyesh`, `/poyesh/[slug]` | Ongoing initiatives, category, descriptions, updates, donors and reviews; no fixed goal required |
| `/donate` and `/dashboard/donate` | General or campaign donations, preset/custom amount, anonymous display and one-time/recurring intent; currently no real payment gateway |
| `/shop`, `/shop/[slug]`, `/cart`, `/checkout`, `/checkout/success` | Products, tree type/banner template options, carts, orders, line-item snapshots and scheduled banner delivery; currently browser-only demo |
| `/archive` | Image gallery entries, alt text, category, title and description |
| `/contact` | Contact form submissions; currently opens an email draft rather than saving a message |
| `/login`, `/login/otp` | Phone OTP authentication; currently the test code is `00000` and login is browser-only |
| `/dashboard` | Member summary, contributions, campaigns, subscription status and recent blog posts |
| `/dashboard/subscription` | Member profile, recurring membership plan, payment state and points |
| `/dashboard/community` | Membership-gated missions, points/levels, achievements, campaign ideas and votes |
| `/dashboard/my-certificates`, `/dashboard/community/certificates/[activityId]` | Completed missions, issued certificates, serial, issue date and printable member display name |
| `/dashboard/blogs`, `/dashboard/blogs/[slug]` | Published blog articles and categories |
| PWA donation form | Workgroups, their campaigns, donation amount and non-cash offers (goods or skills) |

### Current demo data sources

- Campaigns and donor samples: `lib/campaigns.ts`
- Ongoing poyeshes and donor/review samples: `lib/poyesh.ts`
- Blog articles: `lib/blogs.ts`
- Store products and selectable options: `lib/shop.ts`
- Demo cart/order types: `lib/shop-cart.ts`
- PWA donation workgroups/campaigns: `lib/pwa-donation-workgroups.ts`
- Community missions: `lib/community.ts`
- Additional homepage copy, stats, slides, archive entries, program/about copy and sample reviews are in the relevant page/component files.

Keep seeded editorial content only when it is approved. Do **not** seed the sample donor names, reviews, raised amounts, fake orders, fake payments, fake subscriptions, or fake member activity as genuine records. Until verified data is entered, return zero totals and empty real-donor/review lists or clearly marked editorial demo content.

## 2. Implementation requirements

1. Use PostgreSQL and create the schema below as a versioned migration. Use parameterized SQL/queries and database transactions for all multi-row financial/order/community writes.
2. Keep database access on the server. Never expose database credentials or payment secrets to browser code.
3. Implement endpoints as Next.js App Router Route Handlers under `/api/v1/**` (Node.js runtime). Separate route handlers, validation, authorization, service/business logic and database access. Do not query PostgreSQL directly from React client components.
4. Provide a server-rendered, responsive RTL admin dashboard, for example at `/admin`, protected independently from the member-facing `/dashboard`. Admin pages should use the same APIs as documented below.
5. Use role-based access: `member`, `admin`, and `super_admin`. Require an authenticated admin for every `/admin/**` API route. A normal member must never access admin data or mutate another member's data.
6. Use secure, `HttpOnly`, `Secure` in production, `SameSite=Lax` cookies for sessions. Store only hashes of OTPs/session tokens. Never use the demo OTP `00000` outside a local/test environment. Rate-limit OTP requests and verification.
7. Monetary values are integer **Toman** in API/database contracts (`BIGINT`), never floating point. A payment provider that uses Rial must be converted explicitly at its adapter boundary and recorded consistently. Format Toman as Persian numerals only in the UI.
8. Store timestamps as `timestamptz` in UTC. Store scheduled banner timezone explicitly; render Jalali dates in the UI but do not store Persian date strings as database dates.
9. Public activity raised totals and donor counts must be derived from confirmed donations/payment state, not editable counters. Anonymous donations must never reveal donor identity in public responses.
10. Use soft publication/status transitions for content and orders rather than deleting records that are referenced by payments, audit records or certificates.
11. Upload media to an object-storage service; store its URL/key and metadata in PostgreSQL. Do not store binary files in database rows.
12. Return validation and authorization errors explicitly. Never show a success-shaped response when a payment, order, form submission or database write failed.
13. Use cursor or bounded page pagination on list endpoints. Never return unbounded donor, order, message or audit-log lists.

## 3. PostgreSQL schema

The SQL below is the initial relational model. Use migrations for later changes. Add indexes/constraints from this specification, and adjust only when an implementation detail requires it.

```sql
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TYPE user_role AS ENUM ('member', 'admin', 'super_admin');
CREATE TYPE user_status AS ENUM ('active', 'blocked');
CREATE TYPE activity_kind AS ENUM ('campaign', 'poyesh');
CREATE TYPE publish_status AS ENUM ('draft', 'scheduled', 'published', 'archived');
CREATE TYPE activity_status AS ENUM ('draft', 'scheduled', 'active', 'paused', 'completed', 'archived');
CREATE TYPE donation_status AS ENUM ('pending', 'confirmed', 'failed', 'cancelled', 'refunded');
CREATE TYPE payment_status AS ENUM ('created', 'pending', 'succeeded', 'failed', 'cancelled', 'refunded');
CREATE TYPE order_status AS ENUM ('pending_payment', 'paid', 'processing', 'completed', 'cancelled', 'refunded');
CREATE TYPE contact_status AS ENUM ('new', 'in_progress', 'resolved', 'spam');
CREATE TYPE noncash_kind AS ENUM ('goods', 'skill');
CREATE TYPE review_status AS ENUM ('pending', 'approved', 'rejected');
CREATE TYPE idea_status AS ENUM ('pending', 'approved', 'rejected', 'converted');
CREATE TYPE subscription_status AS ENUM ('pending', 'active', 'past_due', 'cancelled', 'expired');
CREATE TYPE invoice_status AS ENUM ('pending', 'paid', 'failed', 'void');
CREATE TYPE banner_delivery_status AS ENUM ('scheduled', 'sent', 'failed', 'cancelled');

CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone_e164 text NOT NULL UNIQUE,
  email text,
  full_name text,
  role user_role NOT NULL DEFAULT 'member',
  status user_status NOT NULL DEFAULT 'active',
  email_verified_at timestamptz,
  phone_verified_at timestamptz,
  last_login_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (
    left(phone_e164, 1) = '+'
    AND substring(phone_e164 FROM 2) ~ '^[1-9][0-9]{7,14}$'
  )
);
CREATE UNIQUE INDEX users_email_unique_ci ON users (lower(email)) WHERE email IS NOT NULL;
CREATE INDEX users_created_at_idx ON users (created_at DESC);

CREATE TABLE auth_otps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone_e164 text NOT NULL,
  code_hash text NOT NULL,
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz,
  attempt_count integer NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
  request_ip inet,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX auth_otps_phone_created_idx ON auth_otps (phone_e164, created_at DESC);

CREATE TABLE user_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX user_sessions_user_active_idx ON user_sessions (user_id, expires_at DESC) WHERE revoked_at IS NULL;

CREATE TABLE media_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  storage_key text NOT NULL UNIQUE,
  public_url text NOT NULL,
  mime_type text NOT NULL,
  byte_size bigint NOT NULL CHECK (byte_size >= 0),
  width integer,
  height integer,
  alt_text text,
  caption text,
  uploaded_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE site_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  updated_by uuid REFERENCES users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE site_pages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  status publish_status NOT NULL DEFAULT 'draft',
  sections jsonb NOT NULL DEFAULT '[]'::jsonb,
  seo_title text,
  seo_description text,
  og_image_id uuid REFERENCES media_assets(id) ON DELETE SET NULL,
  published_at timestamptz,
  created_by uuid REFERENCES users(id) ON DELETE SET NULL,
  updated_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX site_pages_status_idx ON site_pages (status, updated_at DESC);

CREATE TABLE home_slides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  category text,
  description text NOT NULL,
  image_id uuid REFERENCES media_assets(id) ON DELETE SET NULL,
  image_alt text,
  link_url text NOT NULL,
  action_label text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX home_slides_order_idx ON home_slides (is_active, sort_order);

CREATE TABLE impact_stats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  label text NOT NULL,
  value numeric(18, 2) NOT NULL CHECK (value >= 0),
  suffix text,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  source_note text,
  updated_by uuid REFERENCES users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE programs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  category text NOT NULL,
  summary text NOT NULL,
  description text NOT NULL,
  image_id uuid REFERENCES media_assets(id) ON DELETE SET NULL,
  image_alt text,
  status publish_status NOT NULL DEFAULT 'draft',
  sort_order integer NOT NULL DEFAULT 0,
  seo_title text,
  seo_description text,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX programs_public_idx ON programs (status, sort_order) WHERE status = 'published';

CREATE TABLE workgroups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  description text,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind activity_kind NOT NULL,
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  category text NOT NULL,
  status activity_status NOT NULL DEFAULT 'draft',
  short_description text NOT NULL,
  description text NOT NULL,
  image_id uuid REFERENCES media_assets(id) ON DELETE SET NULL,
  image_alt text,
  workgroup_id uuid REFERENCES workgroups(id) ON DELETE SET NULL,
  program_id uuid REFERENCES programs(id) ON DELETE SET NULL,
  goal_amount_toman bigint CHECK (goal_amount_toman IS NULL OR goal_amount_toman > 0),
  starts_at timestamptz,
  ends_at timestamptz,
  seo_title text,
  seo_description text,
  published_at timestamptz,
  created_by uuid REFERENCES users(id) ON DELETE SET NULL,
  updated_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (kind <> 'poyesh' OR goal_amount_toman IS NULL OR goal_amount_toman > 0),
  CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at >= starts_at)
);
CREATE INDEX activities_public_idx ON activities (kind, status, published_at DESC);
CREATE INDEX activities_workgroup_idx ON activities (workgroup_id, status);

CREATE TABLE activity_updates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  activity_id uuid NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
  title text NOT NULL,
  body text NOT NULL,
  image_id uuid REFERENCES media_assets(id) ON DELETE SET NULL,
  status publish_status NOT NULL DEFAULT 'draft',
  published_at timestamptz,
  created_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX activity_updates_public_idx ON activity_updates (activity_id, status, published_at DESC);

CREATE TABLE donations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  activity_id uuid REFERENCES activities(id) ON DELETE SET NULL,
  amount_toman bigint NOT NULL CHECK (amount_toman >= 1000),
  refunded_amount_toman bigint NOT NULL DEFAULT 0 CHECK (refunded_amount_toman >= 0),
  status donation_status NOT NULL DEFAULT 'pending',
  donor_name_snapshot text,
  donor_email_snapshot text,
  is_anonymous boolean NOT NULL DEFAULT false,
  donor_message text,
  confirmed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (refunded_amount_toman <= amount_toman)
);
CREATE INDEX donations_activity_confirmed_idx ON donations (activity_id, confirmed_at DESC) WHERE status = 'confirmed';
CREATE INDEX donations_user_idx ON donations (user_id, created_at DESC);
CREATE INDEX donations_status_created_idx ON donations (status, created_at DESC);

CREATE TABLE subscription_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  amount_toman bigint NOT NULL CHECK (amount_toman > 0),
  interval_unit text NOT NULL DEFAULT 'month' CHECK (interval_unit IN ('month', 'year')),
  interval_count integer NOT NULL DEFAULT 1 CHECK (interval_count > 0),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE member_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  plan_id uuid NOT NULL REFERENCES subscription_plans(id) ON DELETE RESTRICT,
  status subscription_status NOT NULL DEFAULT 'pending',
  amount_toman_snapshot bigint NOT NULL CHECK (amount_toman_snapshot > 0),
  provider text,
  provider_subscription_id text,
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean NOT NULL DEFAULT false,
  cancelled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX member_subscriptions_user_idx ON member_subscriptions (user_id, created_at DESC);
CREATE UNIQUE INDEX one_open_subscription_per_user
  ON member_subscriptions (user_id)
  WHERE status IN ('pending', 'active', 'past_due');

CREATE TABLE subscription_invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id uuid NOT NULL REFERENCES member_subscriptions(id) ON DELETE RESTRICT,
  amount_toman bigint NOT NULL CHECK (amount_toman > 0),
  status invoice_status NOT NULL DEFAULT 'pending',
  period_start timestamptz NOT NULL,
  period_end timestamptz NOT NULL,
  due_at timestamptz NOT NULL,
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (subscription_id, period_start),
  CHECK (period_end > period_start)
);
CREATE INDEX subscription_invoices_due_idx ON subscription_invoices (status, due_at);

CREATE TABLE products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  category text NOT NULL,
  product_type text NOT NULL CHECK (product_type IN ('tree', 'banner')),
  summary text NOT NULL,
  description text NOT NULL,
  features jsonb NOT NULL DEFAULT '[]'::jsonb,
  image_id uuid REFERENCES media_assets(id) ON DELETE SET NULL,
  image_alt text,
  price_toman bigint NOT NULL CHECK (price_toman >= 0),
  status publish_status NOT NULL DEFAULT 'draft',
  stock_quantity integer CHECK (stock_quantity IS NULL OR stock_quantity >= 0),
  options_schema jsonb NOT NULL DEFAULT '{}'::jsonb,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX products_public_idx ON products (status, sort_order) WHERE status = 'published';

CREATE TABLE carts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE,
  guest_token_hash text UNIQUE,
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (user_id IS NOT NULL OR guest_token_hash IS NOT NULL)
);

CREATE TABLE cart_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cart_id uuid NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  quantity integer NOT NULL DEFAULT 1 CHECK (quantity > 0),
  configuration jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX cart_items_cart_idx ON cart_items (cart_id);

CREATE TABLE orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text NOT NULL UNIQUE,
  user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  customer_name text NOT NULL,
  customer_email text NOT NULL,
  customer_phone text,
  status order_status NOT NULL DEFAULT 'pending_payment',
  subtotal_toman bigint NOT NULL CHECK (subtotal_toman >= 0),
  total_toman bigint NOT NULL CHECK (total_toman >= 0),
  notes text,
  paid_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (total_toman = subtotal_toman)
);
CREATE INDEX orders_user_idx ON orders (user_id, created_at DESC);
CREATE INDEX orders_status_created_idx ON orders (status, created_at DESC);

CREATE TABLE order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,
  product_id uuid REFERENCES products(id) ON DELETE SET NULL,
  product_name_snapshot text NOT NULL,
  product_slug_snapshot text NOT NULL,
  unit_price_toman bigint NOT NULL CHECK (unit_price_toman >= 0),
  quantity integer NOT NULL CHECK (quantity > 0),
  configuration jsonb NOT NULL DEFAULT '{}'::jsonb,
  line_total_toman bigint NOT NULL CHECK (line_total_toman >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (line_total_toman = unit_price_toman * quantity)
);
CREATE INDEX order_items_order_idx ON order_items (order_id);

CREATE TABLE banner_deliveries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_item_id uuid NOT NULL UNIQUE REFERENCES order_items(id) ON DELETE RESTRICT,
  recipient_phone text NOT NULL,
  message_template text NOT NULL,
  display_name text NOT NULL,
  scheduled_at timestamptz NOT NULL,
  timezone text NOT NULL,
  status banner_delivery_status NOT NULL DEFAULT 'scheduled',
  sent_at timestamptz,
  provider_reference text,
  failure_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX banner_deliveries_schedule_idx ON banner_deliveries (status, scheduled_at);

CREATE TABLE payment_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  donation_id uuid REFERENCES donations(id) ON DELETE RESTRICT,
  order_id uuid REFERENCES orders(id) ON DELETE RESTRICT,
  subscription_invoice_id uuid REFERENCES subscription_invoices(id) ON DELETE RESTRICT,
  provider text NOT NULL,
  provider_reference text,
  provider_authority text,
  status payment_status NOT NULL DEFAULT 'created',
  amount_toman bigint NOT NULL CHECK (amount_toman > 0),
  checkout_url text,
  failure_code text,
  failure_message text,
  idempotency_key text NOT NULL UNIQUE,
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (num_nonnulls(donation_id, order_id, subscription_invoice_id) = 1)
);
CREATE UNIQUE INDEX payment_provider_reference_unique
  ON payment_transactions (provider, provider_reference) WHERE provider_reference IS NOT NULL;
CREATE INDEX payment_transactions_status_idx ON payment_transactions (status, created_at DESC);

CREATE TABLE payment_webhook_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL,
  provider_event_id text NOT NULL,
  event_type text NOT NULL,
  payload jsonb NOT NULL,
  processed_at timestamptz,
  processing_error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (provider, provider_event_id)
);

CREATE TABLE articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  category text NOT NULL,
  excerpt text NOT NULL,
  body jsonb NOT NULL DEFAULT '[]'::jsonb,
  image_id uuid REFERENCES media_assets(id) ON DELETE SET NULL,
  image_alt text,
  status publish_status NOT NULL DEFAULT 'draft',
  published_at timestamptz,
  seo_title text,
  seo_description text,
  created_by uuid REFERENCES users(id) ON DELETE SET NULL,
  updated_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX articles_public_idx ON articles (status, published_at DESC) WHERE status = 'published';

CREATE TABLE archive_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL,
  category text NOT NULL,
  media_id uuid NOT NULL REFERENCES media_assets(id) ON DELETE RESTRICT,
  image_alt text NOT NULL,
  status publish_status NOT NULL DEFAULT 'draft',
  sort_order integer NOT NULL DEFAULT 0,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX archive_entries_public_idx ON archive_entries (status, sort_order) WHERE status = 'published';

CREATE TABLE activity_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  activity_id uuid NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
  user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  display_name text NOT NULL,
  rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body text NOT NULL,
  status review_status NOT NULL DEFAULT 'pending',
  moderated_by uuid REFERENCES users(id) ON DELETE SET NULL,
  moderated_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX activity_reviews_public_idx ON activity_reviews (activity_id, created_at DESC) WHERE status = 'approved';

CREATE TABLE contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  subject text,
  body text NOT NULL,
  status contact_status NOT NULL DEFAULT 'new',
  assigned_to uuid REFERENCES users(id) ON DELETE SET NULL,
  admin_notes text,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX contact_messages_inbox_idx ON contact_messages (status, created_at DESC);

CREATE TABLE noncash_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind noncash_kind NOT NULL,
  category text NOT NULL,
  name text NOT NULL,
  phone text NOT NULL,
  location text,
  details text NOT NULL,
  availability text,
  status contact_status NOT NULL DEFAULT 'new',
  assigned_to uuid REFERENCES users(id) ON DELETE SET NULL,
  admin_notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX noncash_inbox_idx ON noncash_submissions (status, created_at DESC);

CREATE TABLE community_missions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  description text NOT NULL,
  certificate_title text NOT NULL,
  related_activity_id uuid REFERENCES activities(id) ON DELETE SET NULL,
  points integer NOT NULL CHECK (points >= 0),
  icon text,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE member_missions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  mission_id uuid NOT NULL REFERENCES community_missions(id) ON DELETE RESTRICT,
  completed_at timestamptz NOT NULL DEFAULT now(),
  points_awarded integer NOT NULL CHECK (points_awarded >= 0),
  UNIQUE (user_id, mission_id)
);
CREATE INDEX member_missions_user_idx ON member_missions (user_id, completed_at DESC);

CREATE TABLE campaign_ideas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  title text NOT NULL CHECK (char_length(title) BETWEEN 5 AND 70),
  description text NOT NULL CHECK (char_length(description) BETWEEN 12 AND 1000),
  category text NOT NULL,
  status idea_status NOT NULL DEFAULT 'pending',
  admin_notes text,
  reviewed_by uuid REFERENCES users(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX campaign_ideas_public_idx ON campaign_ideas (status, created_at DESC) WHERE status = 'approved';

CREATE TABLE campaign_idea_votes (
  idea_id uuid NOT NULL REFERENCES campaign_ideas(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (idea_id, user_id)
);
CREATE INDEX campaign_idea_votes_user_idx ON campaign_idea_votes (user_id, created_at DESC);

CREATE TABLE community_achievements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  description text NOT NULL,
  icon text,
  rule jsonb NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0
);

CREATE TABLE member_achievements (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  achievement_id uuid NOT NULL REFERENCES community_achievements(id) ON DELETE RESTRICT,
  earned_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, achievement_id)
);

CREATE TABLE certificates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  serial text NOT NULL UNIQUE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  mission_id uuid NOT NULL REFERENCES community_missions(id) ON DELETE RESTRICT,
  member_name_snapshot text NOT NULL,
  issued_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz,
  UNIQUE (user_id, mission_id)
);
CREATE INDEX certificates_user_idx ON certificates (user_id, issued_at DESC);

CREATE TABLE admin_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  before_data jsonb,
  after_data jsonb,
  ip_address inet,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX admin_audit_logs_created_idx ON admin_audit_logs (created_at DESC);
CREATE INDEX admin_audit_logs_entity_idx ON admin_audit_logs (entity_type, entity_id, created_at DESC);
```

### Schema behavior and data rules

- For campaigns and poyeshes, expose raised amount as `SUM(amount_toman - refunded_amount_toman)` from donations where `status = 'confirmed'`; exclude failed, pending, cancelled and fully refunded records. Count distinct confirmed donations for donor count. For leaderboards/public donor lists, exclude `is_anonymous = true` and omit email/phone/user ID.
- Treat poyesh goal as optional. A campaign normally has a goal, but the API must validate that a public fundraising campaign has a valid goal if the UI uses goal progress.
- A `payment_transactions` row has exactly one owner: donation, order or subscription invoice. Use the `idempotency_key` to prevent duplicate payment initiation and the webhook unique key to prevent duplicate provider events.
- Only a verified provider callback (or a provider status verification performed server-to-server) may mark payment successful and the associated donation/order/invoice paid. Never trust a browser success redirect.
- Create the order and immutable `order_items` price/name/configuration snapshots in one transaction. Recalculate prices from active database products on the server; ignore client-submitted prices/totals.
- Tree/banner selections are stored in `order_items.configuration`; validate allowed values against the product's `options_schema`. For banner items create a `banner_deliveries` record with a server-validated future UTC time and timezone.
- Maintain `updated_at` consistently in the application or via a shared database trigger. Add a trigger only if the chosen migration style uses one consistently.
- Never hard-delete paid donations, payment attempts, orders, invoices, certificates or audit logs. Use statuses and explicit refund/revocation workflows.
- Set up the initial recurring plan at 100,000 Toman/month only after an administrator confirms that amount. Subscription availability does not imply a gateway exists.

## 4. API conventions

Base path: `/api/v1`.

### Response and pagination

Successful single-resource response:

```json
{ "data": { "id": "uuid", "..." : "..." } }
```

List response:

```json
{
  "data": [],
  "meta": { "nextCursor": null, "hasMore": false }
}
```

Error response:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "details": [{ "field": "amountToman", "message": "Must be at least 1000" }]
  }
}
```

- Use appropriate HTTP codes: `200/201`, `204`, `400`, `401`, `403`, `404`, `409`, `422`, `429`, and `500`.
- List endpoints accept `limit` (default 20, maximum 100), `cursor`, supported filters, and a documented stable sort. Return `nextCursor` and `hasMore`.
- Accept `Idempotency-Key` on donation/order/subscription/payment-creation endpoints. Return the original result for the same key and payload; return `409` if the same key is reused with a different payload.
- Use ISO-8601 timestamps in UTC and integer Toman amounts in JSON.
- Validate all request bodies server-side and reject unknown enum values. Validate uploaded file type/size and authorize each operation.

## 5. Public API — website content and actions

Public read APIs return only published/active content and safe, public fields.

| Method and path | Purpose |
|---|---|
| `GET /public/site` | Site identity, contact/public settings, navigation, footer and SEO defaults |
| `GET /public/pages/{slug}` | Published about/programs/home page section content and SEO |
| `GET /public/home` | Active hero slides, visible impact stats, featured activities and featured products |
| `GET /public/programs` | Published programs; supports category and pagination filters |
| `GET /public/programs/{slug}` | Program detail and related published activities |
| `GET /public/activities?kind=campaign\|poyesh` | Published campaigns or poyeshes; filter by category/workgroup/status |
| `GET /public/activities/{slug}` | Activity detail, derived financial totals/progress, published updates and review summary |
| `GET /public/activities/{slug}/updates` | Published activity updates |
| `GET /public/activities/{slug}/donors` | Paginated public donor entries; anonymized/anonymous donors must not expose identity |
| `GET /public/activities/{slug}/reviews` | Approved reviews only |
| `GET /public/workgroups` | Active workgroups and their active published campaigns |
| `GET /public/articles` | Published articles; supports category/search/pagination |
| `GET /public/articles/{slug}` | Published article detail |
| `GET /public/archive` | Published gallery entries with media URL and alt text |
| `GET /public/products` | Published products with current price and validated option schema |
| `GET /public/products/{slug}` | Product detail/options |
| `POST /public/contact-messages` | Validate and persist a website contact message; return its tracking ID |
| `POST /public/noncash-submissions` | Persist a goods/skills offer for staff follow-up |
| `POST /public/activities/{slug}/reviews` | Submit a review for moderation; require authentication or a verified, rate-limited policy |
| `POST /public/donations` | Create pending donation and initiate provider checkout; may be unavailable until a payment provider is configured |
| `POST /public/payment-webhooks/{provider}` | Verify provider signature, deduplicate event, verify payment server-to-server and update payment/domain records atomically |
| `POST /public/payment-return/{provider}` | Optional server-side provider return handler; must verify payment with provider, never trust query parameters |

For activity detail, include `goalAmountToman`, `raisedAmountToman`, `remainingAmountToman`, `progressPercent` (clamped 0–100), and `donorCount`. If the activity has no goal, return `progressPercent: null`. Do not include an invented ETA unless it is explicitly calculated from a documented and approved reporting rule.

### Donation flow

1. `POST /public/donations` validates activity slug (optional for general support), amount (minimum 1,000 Toman), email/name requirements, anonymous flag, and one-time/recurring option.
2. Create a pending donation and a `payment_transactions` record within one transaction. A recurring intent must create/attach the subscription and invoice instead of pretending that a one-time transaction repeats.
3. Ask the configured payment adapter for a checkout URL. Persist the provider authority/reference before returning.
4. On webhook/verified server callback, atomically update payment and donation/invoice/order states. Handle retries idempotently.
5. Return the payment URL and pending donation ID. The browser redirects to the provider and later displays server-verified status.
6. Until a provider is configured, return an explicit `503 PAYMENT_PROVIDER_NOT_CONFIGURED`; do not store a donation as confirmed or show a fake success page.

## 6. Member API — login, profile and community

| Method and path | Purpose |
|---|---|
| `POST /auth/otp/request` | Normalize Iranian phone numbers to E.164, rate-limit and send OTP via configured provider |
| `POST /auth/otp/verify` | Verify hashed, unexpired, unused OTP with attempt limits; create/refresh secure session |
| `POST /auth/logout` | Revoke current session |
| `GET /auth/me` | Return current user's safe profile and role |
| `PATCH /me` | Update own name/email/preferences only |
| `GET /me/summary` | Member dashboard totals, activity participation, active subscription and recent content |
| `GET /me/donations` | Own donation history and verified payment state |
| `GET /me/orders` | Own orders and order items |
| `GET /me/subscription` | Current plan, status, period and invoices |
| `POST /me/subscription` | Start membership subscription/payment using an active plan |
| `POST /me/subscription/cancel` | Cancel at period end or per supported provider contract |
| `GET /me/community` | Points/level, achievements, membership-gated missions, ideas and the user's votes |
| `POST /me/missions/{missionId}/complete` | Complete an eligible mission once; award configured points once and issue certificate when configured |
| `GET /me/certificates` | List certificates belonging to current user |
| `GET /me/certificates/{serial}` | View/verify one of the current user's certificates |
| `POST /me/ideas` | Submit a campaign idea for moderation; enforce length limits and per-user rate limit |
| `PUT /me/ideas/{ideaId}/vote` | Cast one vote; voting is idempotent and only allowed for approved ideas |
| `DELETE /me/ideas/{ideaId}/vote` | Remove the current user's vote |

Enforce subscription entitlement on the server for member-only community routes; hiding a link in the UI is not authorization. Calculate points/levels from durable rows or a transactionally updated ledger, not browser-supplied values. Prevent repeated mission completion/points/certificate issuance.

## 7. Store API

| Method and path | Purpose |
|---|---|
| `GET /store/cart` | Load current authenticated or secure guest cart |
| `POST /store/cart/items` | Add a product by ID/slug, quantity and validated configuration |
| `PATCH /store/cart/items/{itemId}` | Update quantity/configuration |
| `DELETE /store/cart/items/{itemId}` | Remove cart item |
| `POST /store/orders` | Validate cart/prices/options, create order and immutable item snapshots, initiate payment |
| `GET /store/orders/{orderNumber}` | Return safe order receipt; require owner session or high-entropy receipt access token |
| `POST /store/orders/{orderNumber}/cancel` | Cancel only if order/payment state permits; initiate refund when already paid |

For tree products, validate the selected species and display name. For banners, validate template, message/display name, Iranian recipient phone, delivery date/time and timezone. Do not expose recipient phone in public product/order lookup. Admins can update order status and banner delivery state only through explicit transitions with an audit record.

## 8. Admin API — dashboard and management

All paths in this section require `admin` or `super_admin`. `super_admin` can manage staff and roles. Log every mutation to `admin_audit_logs`, including actor, entity, action and relevant before/after fields; redact secrets and sensitive payment payload fields.

### Overview, financial records and reports

| Method and path | Purpose |
|---|---|
| `GET /admin/dashboard/summary?from=&to=` | KPIs: confirmed donations, donation count, active activities, pending contact/non-cash inbox, unpaid/pending orders, active subscriptions |
| `GET /admin/dashboard/activity` | Time-series totals by day/month for chart widgets |
| `GET /admin/donations` | Search/filter donations by date/status/activity/anonymity and paginate |
| `GET /admin/donations/{id}` | Donation, payment attempts and status history |
| `POST /admin/donations/{id}/refund` | Initiate provider refund; record result and update refunded amount/status |
| `GET /admin/payments` | Payment transactions with provider/status/date filters |
| `GET /admin/reports/donations?from=&to=&format=csv` | Authorized export of donations; mask personal fields unless explicitly needed |
| `GET /admin/reports/orders?from=&to=&format=csv` | Authorized order export |
| `GET /admin/audit-logs` | Filter and paginate immutable admin activity |

Dashboard financial cards must show confirmed/settled figures only and clearly label pending values separately. Never let an admin edit a computed raised total or change a payment to succeeded without verified provider evidence.

### Editorial content

| Method and path | Purpose |
|---|---|
| `GET, POST /admin/pages` | List/create CMS pages |
| `GET, PATCH, DELETE /admin/pages/{id}` | Read/update/archive a page and its JSON content sections |
| `GET, POST /admin/home-slides` | List/create hero slides |
| `PATCH, DELETE /admin/home-slides/{id}` | Edit, enable/disable, order or archive slide |
| `GET, POST /admin/impact-stats` | List/create homepage impact metrics |
| `PATCH, DELETE /admin/impact-stats/{id}` | Edit, enable/disable, order or archive metric |
| `GET, POST /admin/programs` | List/create programs |
| `GET, PATCH, DELETE /admin/programs/{id}` | Read/update/archive program |
| `GET, POST /admin/articles` | List/create blog posts; include draft/scheduled/published |
| `GET, PATCH, DELETE /admin/articles/{id}` | Read/update/archive article |
| `GET, POST /admin/archive` | List/create gallery entries |
| `PATCH, DELETE /admin/archive/{id}` | Edit/reorder/archive gallery entry |
| `POST /admin/media/presign` | Authorize a constrained upload and return short-lived storage upload URL |
| `POST /admin/media` | Register completed upload metadata |
| `GET /admin/media` | Search/paginate media metadata |
| `DELETE /admin/media/{id}` | Delete only if no content references the asset |
| `GET, PATCH /admin/site-settings` | Read/update allow-listed public settings, navigation, footer and SEO defaults |

Use an allow-list for configurable page blocks and public settings; do not allow arbitrary server-side code, scripts, or unsafe HTML through CMS fields. Sanitize rich text at render time.

### Campaigns, poyeshes, programs and supporter content

| Method and path | Purpose |
|---|---|
| `GET, POST /admin/workgroups` | List/create donation workgroups |
| `GET, PATCH, DELETE /admin/workgroups/{id}` | Edit, disable or archive workgroup |
| `GET, POST /admin/activities` | List/create campaigns or poyeshes |
| `GET, PATCH, DELETE /admin/activities/{id}` | Edit, publish, pause, complete or archive activity |
| `GET, POST /admin/activities/{id}/updates` | List/create progress/news updates |
| `PATCH, DELETE /admin/activity-updates/{id}` | Edit, publish or archive an update |
| `GET /admin/activities/{id}/donations` | Paginated restricted donor/payment records |
| `GET, PATCH /admin/reviews` | Moderate reviews; approve/reject and audit |
| `GET, POST /admin/subscription-plans` | View/create recurring membership plans |
| `PATCH /admin/subscription-plans/{id}` | Edit plan price/availability; preserve plan snapshots for existing members |
| `GET /admin/subscriptions` | Search/filter members and subscription status |
| `GET /admin/subscriptions/{id}` | Subscription history and invoices |

Use explicit status transitions and require confirmation for publish, complete, refund, cancel and archive actions. Activity slug changes must preserve a redirect or be blocked when already published.

### Store operations

| Method and path | Purpose |
|---|---|
| `GET, POST /admin/products` | List/create store products |
| `GET, PATCH, DELETE /admin/products/{id}` | Edit price/options/stock and publish/archive product |
| `GET /admin/orders` | Search by order number/customer/status/date and paginate |
| `GET /admin/orders/{id}` | View order, immutable items, payment and delivery details |
| `PATCH /admin/orders/{id}` | Apply valid fulfillment/status transitions with audit |
| `GET /admin/banner-deliveries` | List scheduled/failed banner jobs |
| `PATCH /admin/banner-deliveries/{id}` | Retry, cancel, or record completion of delivery |

### Contact, non-cash, members and community

| Method and path | Purpose |
|---|---|
| `GET /admin/contact-messages` | Search/filter/paginate inbox |
| `GET, PATCH /admin/contact-messages/{id}` | Read, assign, add internal note, resolve or mark spam |
| `GET /admin/noncash-submissions` | Search/filter/paginate goods/skills submissions |
| `GET, PATCH /admin/noncash-submissions/{id}` | Read, assign, add internal note, resolve or mark spam |
| `GET /admin/users` | Search members by phone/name/email/status with limited PII |
| `GET /admin/users/{id}` | Member profile, donations, orders, subscription and community activity |
| `PATCH /admin/users/{id}` | Block/unblock member or correct permitted profile fields |
| `GET, POST /admin/missions` | List/create member missions |
| `PATCH, DELETE /admin/missions/{id}` | Edit, disable or archive mission |
| `GET, POST /admin/achievements` | List/create achievement definitions/rules |
| `PATCH, DELETE /admin/achievements/{id}` | Edit or disable achievement |
| `GET /admin/ideas` | Filter and paginate community proposals |
| `PATCH /admin/ideas/{id}` | Approve/reject/convert idea and save moderation note |
| `GET /admin/certificates` | Search issued certificates |
| `POST /admin/certificates/{id}/revoke` | Revoke a certificate with a required reason and audit record |
| `GET /admin/staff` | `super_admin` only: list admin accounts |
| `POST /admin/staff` | `super_admin` only: grant admin role through an approved invitation flow |
| `PATCH /admin/staff/{id}` | `super_admin` only: change role/block access; prevent removing the last super-admin |

## 9. Admin dashboard screens

Build the admin interface around these modules:

1. **Overview:** date range, confirmed donation total/count, activity progress, orders awaiting fulfillment, active subscriptions, inbox counts and trend charts.
2. **Campaigns & poyeshes:** searchable table, kind/status/workgroup filters, create/edit form, media, goal (campaign only), publication controls, updates, real donations and review moderation.
3. **Programs & workgroups:** create/edit/reorder, publish/disable, connect relevant activities.
4. **Donations & payments:** filters, donor privacy, payment attempts, provider references, status history, refund initiation and CSV export.
5. **Store:** product CRUD/options/price/stock and order fulfillment, banner schedule/retry.
6. **Content:** articles, archive gallery, editable page sections (home/about/programs), hero slides, impact stats, navigation/footer/SEO and media library.
7. **Member services:** subscription plans/memberships, member lookup, mission/achievement definitions, ideas moderation and certificates.
8. **Inbox:** contact messages and non-cash offers, assignment/status/internal notes.
9. **Administration:** staff access (super-admin only) and audit log.

Tables should include loading, empty, error, pagination and confirmation states. Forms need server validation messages, save feedback, RTL labels, and clear unsaved-change behavior. Hide actions the signed-in admin cannot perform.

## 10. Suggested frontend-to-API migration order

1. Add the PostgreSQL migration, server-only database client, seed only approved non-financial editorial data and add a health/readiness check.
2. Implement OTP/session authentication and admin role authorization before exposing management endpoints.
3. Implement admin CRUD and audit logging for pages, slides/stats, workgroups, programs, activities, updates, articles, products, archive/media, settings and inbox.
4. Replace frontend imports from static `lib/*` arrays with public API/server data. Preserve SEO metadata, `generateStaticParams`/dynamic route behavior as appropriate, and set caching/revalidation rules for published content.
5. Replace localStorage cart with server cart/order APIs; keep a secure anonymous guest cart token where needed.
6. Add verified payment-provider adapter, signed/idempotent webhook processing and real donation/subscription/order transitions. Do not activate real payments until provider credentials, refund rules and operational ownership are configured.
7. Replace localStorage profile/community state with authenticated member APIs and enforce entitlements, uniqueness and point awarding server-side.
8. Replace contact/non-cash `mailto:` behavior with persisted submissions and admin inbox; add spam/rate-limit controls.
9. Add integration tests for permissions, pagination, status transitions, duplicate webhooks/idempotency, anonymous donor privacy, financial totals, order price recalculation, and community uniqueness.

## 11. Acceptance checklist

- [ ] An admin can sign in securely and unauthenticated/non-admin users receive `401/403` for admin APIs.
- [ ] Admin can create, edit, publish, pause and archive homepage content, programs, campaigns, poyeshes, updates, articles, products and archive entries.
- [ ] Existing public pages render content from the database/API and maintain their current routes, RTL layout, metadata and media alt text.
- [ ] All money uses integer Toman; campaign totals are based only on verified successful payments minus refunds.
- [ ] Anonymous supporter identity is hidden in all public responses and leaderboard views.
- [ ] Contact and non-cash forms save submissions, return an ID, and appear in the admin inbox.
- [ ] Store cart/order prices and options are validated/recalculated server-side; order receipt is owner-authorized.
- [ ] Payment callbacks are signature-verified, server-verified, idempotent and safe under duplicate/reordered events.
- [ ] Member profile, subscription, votes, ideas, missions and certificates are stored server-side and scoped to the logged-in user.
- [ ] Audit events exist for all admin mutations and high-impact financial/moderation actions.
- [ ] No demo OTP, fake payment, fake donor, fake raised amount, fake review or fake member progress is presented as real data.
