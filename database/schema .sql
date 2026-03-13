-- ============================================================
-- Sales Forecasting Database Schema (FIXED)
-- ============================================================
 
CREATE DATABASE IF NOT EXISTS sales_forecasting;
USE sales_forecasting;
 
-- ============================================================
-- USERS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
    id            INT PRIMARY KEY AUTO_INCREMENT,
    name          VARCHAR(100)  NOT NULL,
    email         VARCHAR(150)  UNIQUE NOT NULL,
    password      VARCHAR(255)  NOT NULL,
    role          ENUM('ADMIN', 'USER') DEFAULT 'USER',  -- FIX: was VARCHAR with inconsistent default
    created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
 
-- ============================================================
-- SALES DATASET TABLE (one row per uploaded CSV)
-- ============================================================
CREATE TABLE IF NOT EXISTS sales_dataset (
    id            INT PRIMARY KEY AUTO_INCREMENT,
    user_id       INT NOT NULL,
    dataset_name  VARCHAR(255) NOT NULL,
    row_count     INT DEFAULT 0,
    uploaded_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
 
-- ============================================================
-- SALES RECORDS TABLE (individual rows from CSV)
-- ============================================================
CREATE TABLE IF NOT EXISTS sales_records (
    id            INT PRIMARY KEY AUTO_INCREMENT,
    dataset_id    INT NOT NULL,
    sale_date     DATE NOT NULL,
    product_name  VARCHAR(255) DEFAULT NULL,
    quantity      INT          DEFAULT NULL,
    revenue       DECIMAL(10,2) NOT NULL,
    FOREIGN KEY (dataset_id) REFERENCES sales_dataset(id) ON DELETE CASCADE
);
 
-- FIX: Add index on sale_date for fast time-series queries
CREATE INDEX idx_sale_date     ON sales_records(sale_date);
CREATE INDEX idx_dataset_id    ON sales_records(dataset_id);
 
-- ============================================================
-- FORECAST RESULTS TABLE
-- FIX: Renamed forecast_date → forecast_month (matches backend)
--      Added model_used column (was missing from inserts)
-- ============================================================
CREATE TABLE IF NOT EXISTS forecast_results (
    id                 INT PRIMARY KEY AUTO_INCREMENT,
    dataset_id         INT NOT NULL,
    forecast_month     DATE NOT NULL,           -- FIX: was "forecast_date", caused crash
    predicted_revenue  DECIMAL(10,2) NOT NULL,
    model_used         VARCHAR(100) DEFAULT NULL, -- FIX: now properly stored
    created_at         TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (dataset_id) REFERENCES sales_dataset(id) ON DELETE CASCADE
);
 
-- Index for fast forecast lookups
CREATE INDEX idx_forecast_dataset ON forecast_results(dataset_id);
 
-- ============================================================
-- DEFAULT ADMIN USER
-- Password: admin123 (bcrypt hashed — change in production)
-- ============================================================
INSERT INTO users (name, email, password, role)
VALUES (
    'Admin',
    'admin@salesforecast.com',
    '$2b$12$KIXqW1234567890ABCDEFGHIJKLMNOabcdefghijklmnopqrstuvwx',
    'admin'
) ON DUPLICATE KEY UPDATE id = id;
select * from sales_dataset;

USE sales_forecasting;
UPDATE users SET role = 'admin' WHERE email = 'ABC@gmail.com';

USE sales_forecasting;
ALTER TABLE sales_dataset ADD COLUMN row_count INT DEFAULT 0;

USE sales_forecasting;
ALTER TABLE forecast_results CHANGE forecast_date forecast_month DATE;
