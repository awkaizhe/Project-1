CREATE DATABASE IF NOT EXISTS perstyle_ai
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE perstyle_ai;

CREATE TABLE users (
  id CHAR(36) PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  email VARCHAR(254) NOT NULL UNIQUE,
  phone VARCHAR(25) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('customer','seller','admin') NOT NULL DEFAULT 'customer',
  status ENUM('active','suspended','pending') NOT NULL DEFAULT 'active',
  avatar_url VARCHAR(500) NULL,
  bio VARCHAR(500) NULL,
  style_preferences JSON NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE wardrobe_items (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  name VARCHAR(100) NOT NULL,
  category VARCHAR(40) NOT NULL,
  colour VARCHAR(40) NOT NULL,
  season VARCHAR(30) NOT NULL,
  occasion VARCHAR(30) NOT NULL,
  image_url VARCHAR(500) NOT NULL,
  brand VARCHAR(80) NULL,
  size VARCHAR(20) NULL,
  material VARCHAR(80) NULL,
  notes VARCHAR(500) NULL,
  wear_count INT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_wardrobe_owner (user_id, category, colour)
);

CREATE TABLE outfits (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  name VARCHAR(100) NOT NULL,
  occasion VARCHAR(30) NOT NULL,
  season VARCHAR(30) NOT NULL,
  preview_image VARCHAR(500) NULL,
  tags JSON NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE outfit_items (
  outfit_id CHAR(36) NOT NULL,
  wardrobe_item_id CHAR(36) NOT NULL,
  PRIMARY KEY (outfit_id, wardrobe_item_id),
  FOREIGN KEY (outfit_id) REFERENCES outfits(id) ON DELETE CASCADE,
  FOREIGN KEY (wardrobe_item_id) REFERENCES wardrobe_items(id) ON DELETE CASCADE
);

CREATE TABLE calendar_entries (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  outfit_id CHAR(36) NOT NULL,
  planned_date DATE NOT NULL,
  notes VARCHAR(500) NULL,
  UNIQUE KEY uq_calendar_date (user_id, planned_date),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (outfit_id) REFERENCES outfits(id) ON DELETE CASCADE
);

CREATE TABLE listings (
  id CHAR(36) PRIMARY KEY,
  seller_id CHAR(36) NOT NULL,
  name VARCHAR(100) NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  original_price DECIMAL(10,2) NULL,
  category VARCHAR(40) NOT NULL,
  size VARCHAR(20) NOT NULL,
  colour VARCHAR(40) NOT NULL,
  item_condition VARCHAR(30) NOT NULL,
  description VARCHAR(1000) NOT NULL,
  image_url VARCHAR(500) NOT NULL,
  status ENUM('pending','active','sold','removed') NOT NULL DEFAULT 'pending',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (seller_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_listing_filters (status, category, size, colour, price)
);

CREATE TABLE carts (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL UNIQUE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE cart_items (
  cart_id CHAR(36) NOT NULL,
  product_id CHAR(36) NOT NULL,
  quantity INT UNSIGNED NOT NULL DEFAULT 1,
  PRIMARY KEY (cart_id, product_id),
  FOREIGN KEY (cart_id) REFERENCES carts(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES listings(id) ON DELETE CASCADE
);

CREATE TABLE orders (
  id CHAR(36) PRIMARY KEY,
  order_number VARCHAR(30) NOT NULL UNIQUE,
  buyer_id CHAR(36) NOT NULL,
  status ENUM('processing','shipped','delivered','cancelled') NOT NULL DEFAULT 'processing',
  subtotal DECIMAL(10,2) NOT NULL,
  shipping_fee DECIMAL(10,2) NOT NULL DEFAULT 0,
  total_amount DECIMAL(10,2) NOT NULL,
  payment_method VARCHAR(60) NOT NULL,
  delivery_address JSON NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (buyer_id) REFERENCES users(id)
);
CREATE TABLE order_items (
  id CHAR(36) PRIMARY KEY,
  order_id CHAR(36) NOT NULL,
  product_id CHAR(36) NULL,
  seller_id CHAR(36) NOT NULL,
  item_name VARCHAR(100) NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  quantity INT UNSIGNED NOT NULL,
  image_url VARCHAR(500) NULL,
  size VARCHAR(20) NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES listings(id) ON DELETE SET NULL,
  FOREIGN KEY (seller_id) REFERENCES users(id)
);

CREATE TABLE wishlists (
  user_id CHAR(36) NOT NULL,
  product_id CHAR(36) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, product_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES listings(id) ON DELETE CASCADE
);

CREATE TABLE posts (
  id CHAR(36) PRIMARY KEY,
  author_id CHAR(36) NOT NULL,
  image_url VARCHAR(500) NOT NULL,
  caption VARCHAR(1000) NOT NULL,
  tags JSON NULL,
  sentiment ENUM('positive','neutral','mixed') NOT NULL DEFAULT 'neutral',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_post_trending (created_at)
);
CREATE TABLE post_likes (
  post_id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (post_id, user_id),
  FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE comments (
  id CHAR(36) PRIMARY KEY,
  post_id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  body VARCHAR(500) NOT NULL,
  sentiment ENUM('positive','neutral','negative') NOT NULL DEFAULT 'neutral',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE follows (
  follower_id CHAR(36) NOT NULL,
  following_id CHAR(36) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (follower_id, following_id),
  FOREIGN KEY (follower_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (following_id) REFERENCES users(id) ON DELETE CASCADE,
  CHECK (follower_id <> following_id)
);

CREATE TABLE moderation_cases (
  id CHAR(36) PRIMARY KEY,
  reporter_id CHAR(36) NULL,
  target_type ENUM('post','comment','listing') NOT NULL,
  target_id CHAR(36) NOT NULL,
  reason VARCHAR(500) NOT NULL,
  status ENUM('pending','reviewed','removed') NOT NULL DEFAULT 'pending',
  reviewed_by CHAR(36) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed_at DATETIME NULL,
  FOREIGN KEY (reporter_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE ai_usage_logs (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  service ENUM('chat','recommendation','visual_search','sentiment') NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_ai_usage_date (service, created_at)
);

CREATE TABLE reports (
  id CHAR(36) PRIMARY KEY,
  generated_by CHAR(36) NOT NULL,
  report_type ENUM('user_activity','marketplace_activity','ai_service_usage') NOT NULL,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  summary_data JSON NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (generated_by) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_report_type_date (report_type, created_at)
);

CREATE TABLE ai_recommendations (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  recommendation_type ENUM('outfit','marketplace','wardrobe_gap') NOT NULL,
  request_context JSON NULL,
  response_data JSON NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_recommendation_user_date (user_id, created_at)
);

CREATE TABLE chatbot_sessions (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_chat_session_user (user_id, updated_at)
);

CREATE TABLE chatbot_messages (
  id CHAR(36) PRIMARY KEY,
  session_id CHAR(36) NOT NULL,
  sender ENUM('user','ai') NOT NULL,
  message_text TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (session_id) REFERENCES chatbot_sessions(id) ON DELETE CASCADE,
  INDEX idx_chat_message_session (session_id, created_at)
);
