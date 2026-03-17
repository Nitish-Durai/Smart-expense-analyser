-- Smart Expense Analyzer — MySQL Schema
-- Run this against your expense_analyzer database if synchronize: false

CREATE DATABASE IF NOT EXISTS expense_analyzer
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE expense_analyzer;

CREATE TABLE IF NOT EXISTS transactions (
  id          INT           NOT NULL AUTO_INCREMENT,
  date        DATE          NOT NULL,
  description VARCHAR(255)  NOT NULL,
  amount      FLOAT         NOT NULL,
  type        ENUM('DEBIT','CREDIT') NOT NULL,
  category    VARCHAR(100)  NOT NULL DEFAULT 'others',
  created_at  TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_date     (date),
  INDEX idx_type     (type),
  INDEX idx_category (category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
