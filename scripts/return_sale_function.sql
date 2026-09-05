-- SQL function to return a sale (restore stock)
-- Run this in Supabase SQL Editor

CREATE OR REPLACE FUNCTION return_sale(p_sale_id TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_sale RECORD;
  v_product RECORD;
BEGIN
  -- Get the sale record
  SELECT * INTO v_sale FROM sales WHERE id = p_sale_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Sale not found';
  END IF;

  -- Get the product
  SELECT * INTO v_product FROM products WHERE id = v_sale.product_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Product not found';
  END IF;

  -- Restore stock based on product type
  IF v_product.is_gas THEN
    IF v_sale.gas_sale_type = 'swap' THEN
      -- Swap: customer gave empty, got full. Reverse: reduce empty, increase full
      UPDATE products
      SET full_cylinders = COALESCE(full_cylinders, 0) + v_sale.quantity,
          empty_cylinders = GREATEST(COALESCE(empty_cylinders, 0) - v_sale.quantity, 0),
          stock = COALESCE(full_cylinders, 0) + v_sale.quantity
      WHERE id = v_sale.product_id;
    ELSE
      -- Outright: customer bought full. Reverse: increase full
      UPDATE products
      SET full_cylinders = COALESCE(full_cylinders, 0) + v_sale.quantity,
          stock = COALESCE(full_cylinders, 0) + v_sale.quantity
      WHERE id = v_sale.product_id;
    END IF;
  ELSE
    -- Regular product: restore stock
    UPDATE products
    SET stock = stock + v_sale.quantity
    WHERE id = v_sale.product_id;
  END IF;

  -- Delete the sale record
  DELETE FROM sales WHERE id = p_sale_id;
END;
$$;