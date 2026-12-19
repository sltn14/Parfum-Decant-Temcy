-- Isi harga 10 ml untuk produk yang masih NULL.
-- Rumus bawaan dari migration_add_10ml.sql: harga 5 ml x 2, diskon 10%, dibulatkan ke ratusan.
-- Ini harga sementara. Sesuaikan lewat halaman admin Produk bila kebijakan harga berbeda.
-- Aman dijalankan berulang: hanya mengisi yang masih NULL.

ALTER TABLE products ADD COLUMN IF NOT EXISTS price_10ml INTEGER;

UPDATE products
SET price_10ml = ROUND(price_5ml * 2 * 0.9, -2)
WHERE price_10ml IS NULL AND price_5ml IS NOT NULL AND price_5ml > 0;

-- Cek hasil:
-- SELECT product_id, product_name, price_5ml, price_10ml FROM products ORDER BY product_id;
