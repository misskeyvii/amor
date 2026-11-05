BEGIN;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shops ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gas_deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.refill_logs ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.sales
  ADD COLUMN IF NOT EXISTS employee_id text REFERENCES public.profiles(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS sales_employee_id_sale_date_idx
  ON public.sales (employee_id, sale_date DESC);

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

DROP POLICY IF EXISTS update_own_profile ON public.profiles;
DROP POLICY IF EXISTS admin_manage_profiles ON public.profiles;
CREATE POLICY admin_manage_profiles ON public.profiles
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS admin_manage_shops ON public.shops;
CREATE POLICY admin_manage_shops ON public.shops
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS admin_manage_categories ON public.categories;
CREATE POLICY admin_manage_categories ON public.categories
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS admin_manage_products ON public.products;
CREATE POLICY admin_manage_products ON public.products
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS admin_manage_sales ON public.sales;
DROP POLICY IF EXISTS select_assigned_sales ON public.sales;
DROP POLICY IF EXISTS employee_insert_assigned_sales ON public.sales;
CREATE POLICY select_own_sales ON public.sales
  FOR SELECT TO authenticated
  USING (employee_id = auth.uid()::text OR public.is_admin());
CREATE POLICY admin_manage_sales ON public.sales
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS admin_manage_gas_deliveries ON public.gas_deliveries;
CREATE POLICY admin_manage_gas_deliveries ON public.gas_deliveries
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS admin_manage_refill_logs ON public.refill_logs;
CREATE POLICY admin_manage_refill_logs ON public.refill_logs
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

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

  IF p_quantity IS NULL OR p_quantity <= 0 THEN
    RAISE EXCEPTION 'Sale quantity must be greater than zero';
  END IF;

  IF p_payment_method IS NULL OR p_payment_method NOT IN ('cash', 'mpesa') THEN
    RAISE EXCEPTION 'Unsupported payment method';
  END IF;

  IF p_gas_sale_type IS NULL OR p_gas_sale_type NOT IN ('swap', 'outright') THEN
    RAISE EXCEPTION 'Unsupported gas sale type';
  END IF;

  IF v_profile.role IS DISTINCT FROM 'admin' AND v_profile.shop_id IS DISTINCT FROM p_shop_id THEN
    RAISE EXCEPTION 'Employees can only record sales for their assigned shop';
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
      SET stock = stock - p_quantity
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

REVOKE ALL ON FUNCTION public.record_sale(text, text, text, text, text, text, integer, numeric, numeric, numeric, text, text, boolean, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_sale(text, text, text, text, text, text, integer, numeric, numeric, numeric, text, text, boolean, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.return_sale(p_sale_id text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_profile public.profiles%ROWTYPE;
  v_sale public.sales%ROWTYPE;
  v_product public.products%ROWTYPE;
BEGIN
  SELECT *
  INTO v_profile
  FROM public.profiles
  WHERE id = auth.uid()::text;

  IF NOT FOUND OR v_profile.role <> 'admin' THEN
    RAISE EXCEPTION 'Only administrators can return a sale';
  END IF;

  SELECT *
  INTO v_sale
  FROM public.sales
  WHERE id = p_sale_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Sale not found';
  END IF;

  SELECT *
  INTO v_product
  FROM public.products
  WHERE id = v_sale.product_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Product not found';
  END IF;

  IF COALESCE(v_product.is_gas, false) THEN
    UPDATE public.products
    SET full_cylinders = COALESCE(full_cylinders, stock, 0) + v_sale.quantity,
        empty_cylinders = CASE
          WHEN v_sale.gas_sale_type = 'swap' THEN GREATEST(COALESCE(empty_cylinders, 0) - v_sale.quantity, 0)
          ELSE COALESCE(empty_cylinders, 0)
        END,
        stock = COALESCE(full_cylinders, stock, 0) + v_sale.quantity
    WHERE id = v_sale.product_id;
  ELSE
    UPDATE public.products
    SET stock = COALESCE(stock, 0) + v_sale.quantity
    WHERE id = v_sale.product_id;
  END IF;

  DELETE FROM public.sales WHERE id = p_sale_id;
END;
$$;

REVOKE ALL ON FUNCTION public.return_sale(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.return_sale(text) TO authenticated;

COMMIT;
