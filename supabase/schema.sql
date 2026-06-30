-- ============================================================
-- CLUTTERFREENG — SUPABASE DATABASE SCHEMA
-- Run this entire file inside your Supabase SQL Editor
-- (Project → SQL Editor → New Query → Paste → Run)
-- ============================================================

-- Enable UUID extension (usually already on in Supabase)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";


-- ============================================================
-- 1. PROFILES
--    Extended user data beyond Supabase auth.users
-- ============================================================
CREATE TABLE IF NOT EXISTS profiles (
  id              UUID         PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name            TEXT         NOT NULL,
  email           TEXT,
  phone           TEXT         DEFAULT '',
  role            TEXT         NOT NULL DEFAULT 'buyer' CHECK (role IN ('buyer','seller','admin')),
  status          TEXT         NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended','blacklisted')),
  verified        BOOLEAN      NOT NULL DEFAULT FALSE,
  suspend_reason  TEXT         DEFAULT '',
  created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Auto-create profile on sign-up
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO profiles (id, name, email, role, phone)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'role', 'buyer'),
    COALESCE(NEW.raw_user_meta_data->>'phone', '')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();


-- ============================================================
-- 2. LISTINGS
-- ============================================================
CREATE TABLE IF NOT EXISTS listings (
  id                  UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
  seller_id           UUID         NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  seller_name         TEXT         NOT NULL,
  title               TEXT         NOT NULL,
  description         TEXT         NOT NULL DEFAULT '',
  category            TEXT         NOT NULL,
  condition           TEXT         NOT NULL CHECK (condition IN ('new','excellent','good','fair')),
  price               NUMERIC(12,2) NOT NULL CHECK (price > 0),
  location            TEXT         NOT NULL,
  images              TEXT[]       NOT NULL DEFAULT '{}',
  status              TEXT         NOT NULL DEFAULT 'pending_review'
                        CHECK (status IN ('pending_review','approved','rejected','reserved','suspended','sold')),
  admin_note          TEXT         DEFAULT '',
  is_featured         BOOLEAN      NOT NULL DEFAULT FALSE,
  views               INTEGER      NOT NULL DEFAULT 0,
  reserved_order_id   UUID,
  approved_at         TIMESTAMPTZ,
  sold_at             TIMESTAMPTZ,
  created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_listings_status     ON listings(status);
CREATE INDEX IF NOT EXISTS idx_listings_seller     ON listings(seller_id);
CREATE INDEX IF NOT EXISTS idx_listings_category   ON listings(category);
CREATE INDEX IF NOT EXISTS idx_listings_featured   ON listings(is_featured);
CREATE INDEX IF NOT EXISTS idx_listings_created    ON listings(created_at DESC);


-- ============================================================
-- 3. ORDERS
--
--  Status flow:
--  pending_payment → payment_confirmed → completed
--                  ↘ cancelled         ↘ refunded / disputed
-- ============================================================
CREATE TABLE IF NOT EXISTS orders (
  id                      UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
  buyer_id                UUID         NOT NULL REFERENCES profiles(id),
  buyer_name              TEXT         NOT NULL,
  buyer_phone             TEXT         DEFAULT '',
  seller_id               UUID         NOT NULL REFERENCES profiles(id),
  seller_name             TEXT         NOT NULL,
  listing_id              UUID         NOT NULL REFERENCES listings(id),
  listing_title           TEXT         NOT NULL,
  item_price              NUMERIC(12,2) NOT NULL,
  service_fee             NUMERIC(12,2) NOT NULL,
  seller_payout           NUMERIC(12,2) NOT NULL,
  status                  TEXT         NOT NULL DEFAULT 'pending_payment'
                            CHECK (status IN (
                              'pending_payment','payment_confirmed',
                              'delivery_in_progress','completed',
                              'cancelled','refunded','disputed'
                            )),
  payment_ref             TEXT,
  payment_method          TEXT,
  cancel_reason           TEXT,
  payment_confirmed_at    TIMESTAMPTZ,
  delivery_confirmed_at   TIMESTAMPTZ,
  escrow_released_at      TIMESTAMPTZ,
  created_at              TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at              TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_buyer     ON orders(buyer_id);
CREATE INDEX IF NOT EXISTS idx_orders_seller    ON orders(seller_id);
CREATE INDEX IF NOT EXISTS idx_orders_status    ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_listing   ON orders(listing_id);
CREATE INDEX IF NOT EXISTS idx_orders_created   ON orders(created_at DESC);


-- ============================================================
-- 4. NOTIFICATIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS notifications (
  id          UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID         NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type        TEXT         NOT NULL,
  message     TEXT         NOT NULL,
  ref_id      UUID,
  read        BOOLEAN      NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifs_user    ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifs_unread  ON notifications(user_id, read) WHERE read = FALSE;


-- ============================================================
-- 5. ROW LEVEL SECURITY (RLS)
--    This is critical — prevents users from reading/writing
--    other users' private data via the public anon key.
-- ============================================================

-- Enable RLS on all tables
ALTER TABLE profiles      ENABLE ROW LEVEL SECURITY;
ALTER TABLE listings      ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders        ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- ── PROFILES policies ─────────────────────────────────────

-- Anyone can read profiles (needed to show seller name etc.)
CREATE POLICY "profiles_public_read"  ON profiles FOR SELECT USING (TRUE);

-- Users can update only their own profile
CREATE POLICY "profiles_self_update"  ON profiles FOR UPDATE
  USING (auth.uid() = id);

-- Admin can do anything on profiles
CREATE POLICY "profiles_admin_all"    ON profiles FOR ALL
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- ── LISTINGS policies ─────────────────────────────────────

-- Anyone can read approved listings
CREATE POLICY "listings_public_read"  ON listings FOR SELECT
  USING (status = 'approved' OR seller_id = auth.uid()
         OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- Sellers can insert their own listings
CREATE POLICY "listings_seller_insert" ON listings FOR INSERT
  WITH CHECK (auth.uid() = seller_id);

-- Sellers can update their own pending listings
CREATE POLICY "listings_seller_update" ON listings FOR UPDATE
  USING (auth.uid() = seller_id AND status = 'pending_review');

-- Admin can do anything on listings
CREATE POLICY "listings_admin_all"     ON listings FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- ── ORDERS policies ───────────────────────────────────────

-- Buyers and sellers can read their own orders; admin reads all
CREATE POLICY "orders_participant_read" ON orders FOR SELECT
  USING (buyer_id = auth.uid() OR seller_id = auth.uid()
         OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- Authenticated users can create orders
CREATE POLICY "orders_auth_insert" ON orders FOR INSERT
  WITH CHECK (auth.uid() = buyer_id);

-- Buyers can update their own orders (e.g. confirm delivery)
CREATE POLICY "orders_buyer_update" ON orders FOR UPDATE
  USING (auth.uid() = buyer_id);

-- Admin can update any order (payment confirmation etc.)
CREATE POLICY "orders_admin_all" ON orders FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- ── NOTIFICATIONS policies ────────────────────────────────

-- Users read only their own notifications
CREATE POLICY "notifs_own_read"   ON notifications FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "notifs_own_update" ON notifications FOR UPDATE USING (user_id = auth.uid());

-- Admin can insert notifications for anyone (and read all)
CREATE POLICY "notifs_admin_all"  ON notifications FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- Service role can insert notifications (for triggers/functions)
CREATE POLICY "notifs_service_insert" ON notifications FOR INSERT WITH CHECK (TRUE);


-- ============================================================
-- 6. UPDATED_AT TRIGGER
-- ============================================================
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_profiles_updated   BEFORE UPDATE ON profiles      FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_listings_updated   BEFORE UPDATE ON listings      FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_orders_updated     BEFORE UPDATE ON orders        FOR EACH ROW EXECUTE FUNCTION set_updated_at();


-- ============================================================
-- 7. SEED: ADMIN ACCOUNT
--
--  After running this schema:
--  1. Register normally at /pages/register.html with your admin email
--  2. Confirm the email
--  3. Run the UPDATE below, replacing the email:
-- ============================================================

-- Run this AFTER creating your admin account via the registration form:
-- UPDATE profiles SET role = 'admin' WHERE email = 'admin@clutterfreeng.com';


-- ============================================================
-- DONE. Your database is ready.
-- Next steps:
-- 1. Set up Supabase Auth → Site URL: your GitHub Pages URL
-- 2. Set up Supabase Auth → Redirect URLs: add /pages/email-confirmed.html and /pages/reset-password.html
-- 3. Copy your project URL + anon key into js/config.js
-- ============================================================
