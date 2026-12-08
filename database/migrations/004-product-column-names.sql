-- Run ONCE after 003-pdf-table-names.sql.
-- Aligns columns with the PDF's Products terminology.
USE perstyle_ai;
ALTER TABLE cart_items RENAME COLUMN listing_id TO product_id;
ALTER TABLE order_items RENAME COLUMN listing_id TO product_id;
ALTER TABLE wishlist RENAME COLUMN listing_id TO product_id;
