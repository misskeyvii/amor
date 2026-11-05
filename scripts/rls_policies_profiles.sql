BEGIN;

-- 1) Ensure amor@ent.com is an admin profile
INSERT INTO public.profiles (id, name, role, shop_id)
VALUES ('295dbf24-1ca4-458e-b5f4-2d039c25f60a', 'Amor Admin', 'admin', NULL)
ON CONFLICT (id) DO UPDATE
  SET name = EXCLUDED.name,
      role = EXCLUDED.role,
      shop_id = EXCLUDED.shop_id;

-- 2) Enable RLS on profiles and apply safe policies
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS select_own_profile ON public.profiles;
DROP POLICY IF EXISTS update_own_profile ON public.profiles;
DROP POLICY IF EXISTS admin_manage_profiles ON public.profiles;

CREATE POLICY select_own_profile ON public.profiles
  FOR SELECT
  USING ( id = auth.uid()::text );

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()::text
      AND role = 'admin'
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

CREATE POLICY admin_manage_profiles ON public.profiles
  FOR ALL TO authenticated
  USING ( public.is_admin() )
  WITH CHECK ( public.is_admin() );

-- 3) Ensure the expected shops exist for user assignment
INSERT INTO public.shops (id, name, has_gas_delivery, color)
VALUES
  ('shop-1', 'Amor Enterprise', true, '#10b981'),
  ('shop-2', 'All Stuff Thrift', true, '#f59e0b'),
  ('shop-3', 'Phone Accessories Shop', false, '#6366f1')
ON CONFLICT (id) DO UPDATE
  SET name = EXCLUDED.name,
      has_gas_delivery = EXCLUDED.has_gas_delivery,
      color = EXCLUDED.color;

INSERT INTO public.categories (id, name, shop_id)
VALUES
  ('cat-1', 'Gas', 'shop-1'),
  ('cat-2', 'Phone Accessories', 'shop-1'),
  ('cat-3', 'Drinks', 'shop-1'),
  ('cat-4', 'Phone Charging', 'shop-1'),
  ('cat-5', 'Clothing', 'shop-2'),
  ('cat-6', 'Gas', 'shop-2'),
  ('cat-7', 'Phone Cases', 'shop-3'),
  ('cat-8', 'Chargers & Cables', 'shop-3'),
  ('cat-9', 'Audio & Earphones', 'shop-3'),
  ('cat-10', 'Screen Protection', 'shop-3')
ON CONFLICT (id) DO UPDATE
  SET name = EXCLUDED.name,
      shop_id = EXCLUDED.shop_id;

-- 4) Let admins see/manage setup data and employees see their assigned shop data
ALTER TABLE public.shops ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gas_deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.refill_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales
  ADD COLUMN IF NOT EXISTS employee_id text REFERENCES public.profiles(id) ON DELETE SET NULL;

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS full_cylinders integer;
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS empty_cylinders integer;
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS brand text;

UPDATE public.products
SET is_gas = true,
    full_cylinders = COALESCE(full_cylinders, stock),
    empty_cylinders = COALESCE(empty_cylinders, 0),
    brand = COALESCE(brand, name)
WHERE COALESCE(is_gas, false) = false
  AND (
    lower(name) LIKE '%gas%'
    OR lower(name) LIKE '%cylinder%'
    OR lower(name) LIKE '%cyl%'
    OR brand IS NOT NULL
  );

DROP POLICY IF EXISTS select_assigned_shop ON public.shops;
DROP POLICY IF EXISTS admin_manage_shops ON public.shops;
DROP POLICY IF EXISTS select_assigned_categories ON public.categories;
DROP POLICY IF EXISTS admin_manage_categories ON public.categories;
DROP POLICY IF EXISTS select_assigned_products ON public.products;
DROP POLICY IF EXISTS admin_manage_products ON public.products;
DROP POLICY IF EXISTS select_assigned_sales ON public.sales;
DROP POLICY IF EXISTS select_own_sales ON public.sales;
DROP POLICY IF EXISTS employee_insert_assigned_sales ON public.sales;
DROP POLICY IF EXISTS admin_manage_sales ON public.sales;
DROP POLICY IF EXISTS select_assigned_gas_deliveries ON public.gas_deliveries;
DROP POLICY IF EXISTS employee_insert_assigned_gas_deliveries ON public.gas_deliveries;
DROP POLICY IF EXISTS admin_manage_gas_deliveries ON public.gas_deliveries;
DROP POLICY IF EXISTS admin_manage_refill_logs ON public.refill_logs;

CREATE POLICY select_assigned_shop ON public.shops
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = auth.uid()::text
        AND p.shop_id = shops.id
    )
  );

CREATE POLICY admin_manage_shops ON public.shops
  FOR ALL TO authenticated
  USING ( public.is_admin() )
  WITH CHECK ( public.is_admin() );

CREATE POLICY select_assigned_categories ON public.categories
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = auth.uid()::text
        AND p.shop_id = categories.shop_id
    )
  );

CREATE POLICY admin_manage_categories ON public.categories
  FOR ALL TO authenticated
  USING ( public.is_admin() )
  WITH CHECK ( public.is_admin() );

CREATE POLICY select_assigned_products ON public.products
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = auth.uid()::text
        AND p.shop_id = products.shop_id
    )
  );

CREATE POLICY admin_manage_products ON public.products
  FOR ALL TO authenticated
  USING ( public.is_admin() )
  WITH CHECK ( public.is_admin() );

CREATE POLICY select_own_sales ON public.sales
  FOR SELECT TO authenticated
  USING ( employee_id = auth.uid()::text OR public.is_admin() );

CREATE POLICY admin_manage_sales ON public.sales
  FOR ALL TO authenticated
  USING ( public.is_admin() )
  WITH CHECK ( public.is_admin() );

CREATE POLICY select_assigned_gas_deliveries ON public.gas_deliveries
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = auth.uid()::text
        AND p.shop_id = gas_deliveries.shop_id
    )
  );

CREATE POLICY employee_insert_assigned_gas_deliveries ON public.gas_deliveries
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = auth.uid()::text
        AND p.role = 'employee'
        AND p.shop_id = gas_deliveries.shop_id
    )
  );

CREATE POLICY admin_manage_gas_deliveries ON public.gas_deliveries
  FOR ALL TO authenticated
  USING ( public.is_admin() )
  WITH CHECK ( public.is_admin() );

CREATE POLICY admin_manage_refill_logs ON public.refill_logs
  FOR ALL TO authenticated
  USING ( public.is_admin() )
  WITH CHECK ( public.is_admin() );

ALTER TABLE public.sales
  ADD COLUMN IF NOT EXISTS gas_sale_type text;
ALTER TABLE public.sales
  ADD COLUMN IF NOT EXISTS employee_id text REFERENCES public.profiles(id) ON DELETE SET NULL;

WITH uniquely_named_employees AS (
  SELECT lower(btrim(name)) AS name_key, min(id) AS employee_id
  FROM public.profiles
  WHERE role = 'employee'
    AND NULLIF(btrim(name), '') IS NOT NULL
  GROUP BY lower(btrim(name))
  HAVING count(*) = 1
)
UPDATE public.sales AS s
SET employee_id = e.employee_id
FROM uniquely_named_employees AS e
WHERE s.employee_id IS NULL
  AND NULLIF(btrim(s.employee_name), '') IS NOT NULL
  AND lower(btrim(s.employee_name)) = e.name_key;

CREATE OR REPLACE FUNCTION public.record_sale(
  p_shop_id text,
  p_shop_name text,
  p_product_id text,
  p_product_name text,
  p_category text,
  p_brand text,
  p_quantity integer,
  p_original_price numeric,
  p_price numeric,
  p_total numeric,
  p_employee_name text,
  p_payment_method text,
  p_is_bargained boolean,
  p_gas_sale_type text DEFAULT 'swap'
)
RETURNS public.sales
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_profile public.profiles%ROWTYPE;
  v_product public.products%ROWTYPE;
  v_sale public.sales%ROWTYPE;
  v_sale_id text;
BEGIN
  SELECT *
  INTO v_profile
  FROM public.profiles
  WHERE id = auth.uid()::text;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Profile not found';
  END IF;

  IF v_profile.role IS DISTINCT FROM 'admin' AND v_profile.shop_id IS DISTINCT FROM p_shop_id THEN
    RAISE EXCEPTION 'Employees can only record sales for their assigned shop';
  END IF;

  IF p_quantity IS NULL OR p_quantity <= 0 THEN
    RAISE EXCEPTION 'Sale quantity must be greater than zero';
  END IF;

  IF p_payment_method IS NULL OR p_payment_method NOT IN ('cash', 'mpesa') THEN
    RAISE EXCEPTION 'Unsupported payment method';
  END IF;

  IF p_gas_sale_type IS NULL OR p_gas_sale_type NOT IN ('swap', 'outright') THEN
    RAISE EXCEPTION 'Unsupported gas sale type';
  END IF;

  IF p_product_id IS NOT NULL THEN
    SELECT *
    INTO v_product
    FROM public.products
    WHERE id = p_product_id
    FOR UPDATE;

    IF NOT FOUND OR v_product.shop_id IS DISTINCT FROM p_shop_id THEN
      RAISE EXCEPTION 'Product not found in the selected shop';
    END IF;

    IF COALESCE(v_product.is_gas, false) THEN
      IF COALESCE(v_product.full_cylinders, v_product.stock, 0) < p_quantity THEN
        RAISE EXCEPTION 'Not enough full cylinders for %', v_product.name;
      END IF;

      UPDATE public.products
      SET full_cylinders = GREATEST(0, COALESCE(full_cylinders, stock, 0) - p_quantity),
          empty_cylinders = CASE
            WHEN p_gas_sale_type = 'swap' THEN COALESCE(empty_cylinders, 0) + p_quantity
            ELSE COALESCE(empty_cylinders, 0)
          END,
          stock = GREATEST(0, COALESCE(full_cylinders, stock, 0) - p_quantity)
      WHERE id = p_product_id;
    ELSE
      IF COALESCE(v_product.stock, 0) < p_quantity THEN
        RAISE EXCEPTION 'Not enough stock for %', v_product.name;
      END IF;

      UPDATE public.products
      SET stock = GREATEST(0, stock - p_quantity)
      WHERE id = p_product_id;
    END IF;
  END IF;

  v_sale_id := 'sale-' || gen_random_uuid()::text;

  INSERT INTO public.sales (
    id, employee_id, shop_id, shop_name, product_id, product_name, category, brand, quantity,
    original_price, price, total, employee_name, sale_date, payment_method, is_bargained, gas_sale_type
  )
  VALUES (
    v_sale_id, auth.uid()::text, p_shop_id, p_shop_name, p_product_id, p_product_name, p_category, p_brand, p_quantity,
    p_original_price, p_price, p_total, v_profile.name, now(), p_payment_method, p_is_bargained, p_gas_sale_type
  )
  RETURNING * INTO v_sale;

  RETURN v_sale;
END;
$$;

GRANT EXECUTE ON FUNCTION public.record_sale(
  text, text, text, text, text, text, integer, numeric, numeric, numeric, text, text, boolean, text
) TO authenticated;
REVOKE ALL ON FUNCTION public.record_sale(
  text, text, text, text, text, text, integer, numeric, numeric, numeric, text, text, boolean, text
) FROM PUBLIC, anon;

COMMIT;
