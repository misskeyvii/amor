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
