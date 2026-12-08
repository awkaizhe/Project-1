-- Run ONCE after 001 schema and 002 document-alignment migration.
-- Aligns physical MySQL table names with the Chapter 4 data-layer terminology.
USE perstyle_ai;

RENAME TABLE wardrobe_items TO clothing_items;
RENAME TABLE listings TO products;
RENAME TABLE carts TO cart;
RENAME TABLE wishlists TO wishlist;

-- The PDF identifies Customer, Seller and Administrator data components.
-- These subtype tables hold only role-specific identity, avoiding duplicate profile data.
CREATE TABLE customers (
  user_id CHAR(36) PRIMARY KEY,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE sellers (
  user_id CHAR(36) PRIMARY KEY,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE administrators (
  user_id CHAR(36) PRIMARY KEY,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

INSERT INTO customers (user_id) SELECT id FROM users WHERE role = 'customer';
INSERT INTO sellers (user_id) SELECT id FROM users WHERE role = 'seller';
INSERT INTO administrators (user_id) SELECT id FROM users WHERE role = 'admin';

-- One wardrobe belongs to one user; clothing items are stored inside that wardrobe.
CREATE TABLE wardrobe (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL UNIQUE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

ALTER TABLE clothing_items ADD COLUMN wardrobe_id CHAR(36) NULL AFTER user_id;
INSERT INTO wardrobe (id, user_id)
SELECT UUID(), id FROM users;
UPDATE clothing_items ci
JOIN wardrobe w ON w.user_id = ci.user_id
SET ci.wardrobe_id = w.id;
ALTER TABLE clothing_items MODIFY wardrobe_id CHAR(36) NOT NULL;
ALTER TABLE clothing_items ADD CONSTRAINT fk_clothing_wardrobe
  FOREIGN KEY (wardrobe_id) REFERENCES wardrobe(id) ON DELETE CASCADE;

-- The current user_id stays temporarily to allow the existing React/Node code
-- to continue working during the backend migration. It will be removed only
-- after all API routes query wardrobe_id through the wardrobe table.
