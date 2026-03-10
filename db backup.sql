CREATE database sales_forecasting;
USE sales_forecasting;

#Create users table
CREATE TABLE users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(50) DEFAULT 'user',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

#Create sales_dataset table
CREATE TABLE sales_dataset (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT,
    dataset_name VARCHAR(255),
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

#Create sales_records table
CREATE TABLE sales_records (
    id INT PRIMARY KEY AUTO_INCREMENT,
    dataset_id INT,
    sale_date DATE,
    product_name VARCHAR(255),
    quantity INT,
    revenue DECIMAL(10,2),
    FOREIGN KEY (dataset_id) REFERENCES sales_dataset(id) ON DELETE CASCADE
);

#Create forecast_results Table
CREATE TABLE forecast_results (
    id INT PRIMARY KEY AUTO_INCREMENT,
    dataset_id INT,
    forecast_date DATE,
    predicted_revenue DECIMAL(10,2),
    model_used VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (dataset_id) REFERENCES sales_dataset(id) ON DELETE CASCADE
);

#show tables;
SELECT * FROM sales_dataset;
SELECT * FROM sales_records;






