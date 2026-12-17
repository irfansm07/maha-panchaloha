-- ============================================================================
-- MAHA PANCHALOHA JEWELLERY — Permanent Supabase Schema & Photo Storage Setup
-- Run this once in Supabase Dashboard -> SQL Editor -> New Query -> Run
-- ============================================================================

-- 1. Permanent Storefront Catalog, Categories, Jewellery Slots & Site Photos
CREATE TABLE IF NOT EXISTS public.maison_store (
  id text PRIMARY KEY,
  data jsonb NOT NULL,
  updated_at bigint NOT NULL DEFAULT (extract(epoch from now()) * 1000)::bigint
);

ALTER TABLE public.maison_store ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read maison_store" ON public.maison_store;
CREATE POLICY "Allow public read maison_store"
  ON public.maison_store FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Allow write maison_store" ON public.maison_store;
CREATE POLICY "Allow write maison_store"
  ON public.maison_store FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- 2. Permanent Customer Orders
CREATE TABLE IF NOT EXISTS public.maison_orders (
  id text PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  customer_name text NOT NULL,
  phone text NOT NULL,
  address text NOT NULL,
  note text DEFAULT '',
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  total_inr numeric NOT NULL DEFAULT 0,
  total_usd numeric NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'New'
);

ALTER TABLE public.maison_orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public insert maison_orders" ON public.maison_orders;
CREATE POLICY "Allow public insert maison_orders"
  ON public.maison_orders FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Allow read maison_orders" ON public.maison_orders;
CREATE POLICY "Allow read maison_orders"
  ON public.maison_orders FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Allow update maison_orders" ON public.maison_orders;
CREATE POLICY "Allow update maison_orders"
  ON public.maison_orders FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow delete maison_orders" ON public.maison_orders;
CREATE POLICY "Allow delete maison_orders"
  ON public.maison_orders FOR DELETE TO anon, authenticated USING (true);

-- 3. Permanent Customer Messages, Queries & Complaints
CREATE TABLE IF NOT EXISTS public.maison_inquiries (
  id text PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  type text NOT NULL DEFAULT 'Message',
  name text NOT NULL,
  phone text NOT NULL,
  order_ref text DEFAULT '',
  message text NOT NULL,
  status text NOT NULL DEFAULT 'Open',
  admin_reply text DEFAULT ''
);

ALTER TABLE public.maison_inquiries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public insert maison_inquiries" ON public.maison_inquiries;
CREATE POLICY "Allow public insert maison_inquiries"
  ON public.maison_inquiries FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Allow read maison_inquiries" ON public.maison_inquiries;
CREATE POLICY "Allow read maison_inquiries"
  ON public.maison_inquiries FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Allow update maison_inquiries" ON public.maison_inquiries;
CREATE POLICY "Allow update maison_inquiries"
  ON public.maison_inquiries FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow delete maison_inquiries" ON public.maison_inquiries;
CREATE POLICY "Allow delete maison_inquiries"
  ON public.maison_inquiries FOR DELETE TO anon, authenticated USING (true);

-- 4. Public Storage Bucket for Jewellery & Brand Photos
INSERT INTO storage.buckets (id, name, public)
VALUES ('maha-photos', 'maha-photos', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Public read maha-photos" ON storage.objects;
CREATE POLICY "Public read maha-photos"
  ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = 'maha-photos');

DROP POLICY IF EXISTS "Public upload maha-photos" ON storage.objects;
CREATE POLICY "Public upload maha-photos"
  ON storage.objects FOR INSERT TO anon, authenticated WITH CHECK (bucket_id = 'maha-photos');

DROP POLICY IF EXISTS "Public update maha-photos" ON storage.objects;
CREATE POLICY "Public update maha-photos"
  ON storage.objects FOR UPDATE TO anon, authenticated USING (bucket_id = 'maha-photos');

DROP POLICY IF EXISTS "Public delete maha-photos" ON storage.objects;
CREATE POLICY "Public delete maha-photos"
  ON storage.objects FOR DELETE TO anon, authenticated USING (bucket_id = 'maha-photos');
