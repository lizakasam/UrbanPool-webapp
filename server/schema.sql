-- UrbanPool Database Schema
-- Run this file in MySQL: mysql -u root -p < schema.sql

CREATE DATABASE IF NOT EXISTS urbanpool CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE urbanpool;

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  first_name   VARCHAR(100) NOT NULL,
  last_name    VARCHAR(100) NOT NULL,
  email        VARCHAR(255) NOT NULL UNIQUE,
  password     VARCHAR(255) NOT NULL,
  phone        VARCHAR(20),
  role         ENUM('rider','driver','admin') DEFAULT 'rider',
  rating       DECIMAL(3,2) DEFAULT 5.00,
  total_rides  INT DEFAULT 0,
  created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_email (email)
);

-- Driver applications table
CREATE TABLE IF NOT EXISTS driver_applications (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  user_id         INT NOT NULL,
  license_number  VARCHAR(50) NOT NULL,
  license_expiry  DATE NOT NULL,
  license_image   VARCHAR(500),        -- path to uploaded file
  vehicle_model   VARCHAR(100) NOT NULL,
  vehicle_plate   VARCHAR(20) NOT NULL,
  vehicle_year    VARCHAR(10),
  status          ENUM('pending','approved','rejected') DEFAULT 'pending',
  admin_note      TEXT,
  submitted_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  reviewed_at     TIMESTAMP NULL,
  reviewed_by     INT,                  -- admin user_id
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Rides table
CREATE TABLE IF NOT EXISTS rides (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  driver_id       INT NOT NULL,
  origin          VARCHAR(255) NOT NULL,
  origin_lat      DECIMAL(10,8),
  origin_lng      DECIMAL(11,8),
  destination     VARCHAR(255) NOT NULL,
  dest_lat        DECIMAL(10,8),
  dest_lng        DECIMAL(11,8),
  departure_date  DATE NOT NULL,
  departure_time  TIME NOT NULL,
  seats_total     INT NOT NULL DEFAULT 2,
  seats_available INT NOT NULL DEFAULT 2,
  price_per_seat  DECIMAL(8,2) NOT NULL,
  vehicle_model   VARCHAR(100),
  vehicle_plate   VARCHAR(20),
  notes           TEXT,
  status          ENUM('active','full','cancelled','completed') DEFAULT 'active',
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (driver_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_status (status),
  INDEX idx_date (departure_date),
  INDEX idx_driver (driver_id)
);

-- Bookings table
CREATE TABLE IF NOT EXISTS bookings (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  ride_id         INT NOT NULL,
  passenger_id    INT NOT NULL,
  status          ENUM('pending','accepted','rejected','cancelled') DEFAULT 'pending',
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (ride_id) REFERENCES rides(id) ON DELETE CASCADE,
  FOREIGN KEY (passenger_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY unique_booking (ride_id, passenger_id),
  INDEX idx_ride (ride_id),
  INDEX idx_passenger (passenger_id)
);

-- Seed admin account (password: admin123)
INSERT IGNORE INTO users (first_name, last_name, email, password, role)
VALUES ('Admin', 'UrbanPool', 'admin@urbanpool.in',
  '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin');
