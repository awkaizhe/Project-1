-- Safe migration for an already-created perstyle_ai database.
-- It adds the data components explicitly listed in Chapter 4 of the fixed FYP report.
USE perstyle_ai;

CREATE TABLE IF NOT EXISTS reports (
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

CREATE TABLE IF NOT EXISTS ai_recommendations (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  recommendation_type ENUM('outfit','marketplace','wardrobe_gap') NOT NULL,
  request_context JSON NULL,
  response_data JSON NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_recommendation_user_date (user_id, created_at)
);

CREATE TABLE IF NOT EXISTS chatbot_sessions (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_chat_session_user (user_id, updated_at)
);

CREATE TABLE IF NOT EXISTS chatbot_messages (
  id CHAR(36) PRIMARY KEY,
  session_id CHAR(36) NOT NULL,
  sender ENUM('user','ai') NOT NULL,
  message_text TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (session_id) REFERENCES chatbot_sessions(id) ON DELETE CASCADE,
  INDEX idx_chat_message_session (session_id, created_at)
);
