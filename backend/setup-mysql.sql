-- Car Rental Tracker: creates the database and the app's own MySQL account.
-- 1. Replace PUT-DB_PASSWORD-FROM-.env-HERE (4 times) with the DB_PASSWORD you chose in backend/.env.
-- 2. Run it once in MySQL Workbench, connected as root (your "localhost" connection). Safe to run again.
CREATE DATABASE IF NOT EXISTS car_rental;

CREATE USER IF NOT EXISTS 'car_rental_app'@'localhost' IDENTIFIED BY 'PUT-DB_PASSWORD-FROM-.env-HERE';
CREATE USER IF NOT EXISTS 'car_rental_app'@'127.0.0.1' IDENTIFIED BY 'PUT-DB_PASSWORD-FROM-.env-HERE';
ALTER USER 'car_rental_app'@'localhost' IDENTIFIED BY 'PUT-DB_PASSWORD-FROM-.env-HERE';
ALTER USER 'car_rental_app'@'127.0.0.1' IDENTIFIED BY 'PUT-DB_PASSWORD-FROM-.env-HERE';

-- Only the car_rental database: this account cannot see or change your other databases
GRANT ALL PRIVILEGES ON car_rental.* TO 'car_rental_app'@'localhost';
GRANT ALL PRIVILEGES ON car_rental.* TO 'car_rental_app'@'127.0.0.1';
FLUSH PRIVILEGES;

SELECT 'Done! Go back to Claude and say done.' AS result;
