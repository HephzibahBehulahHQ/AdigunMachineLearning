-- Reviewed exercises adapted from the existing Bicycle SQL notebook.
-- © Hephzibah Behulah. Personal non-commercial study with attribution.
-- Use ONLY the included synthetic bicycle-practice.db.

-- Inspect orders by date
SELECT order_id, order_date, store_id FROM orders ORDER BY order_date, order_id LIMIT 5;

-- Find products containing a word
SELECT product_id, product_name, list_price FROM products WHERE product_name LIKE '%Frameset%' ORDER BY product_id;

-- Select by numeric identifier
SELECT customer_id, city, state FROM customers WHERE customer_id = 1;

-- Filter a set of regions
SELECT customer_id, city, state FROM customers WHERE state IN ('NP', 'SP') ORDER BY customer_id LIMIT 5;

-- Distinguish a missing value
SELECT customer_id, state FROM customers WHERE phone IS NOT NULL ORDER BY customer_id;

-- Return all maximum-price ties
SELECT order_id, item_id, list_price FROM order_items WHERE list_price = (SELECT MAX(list_price) FROM order_items) ORDER BY order_id;

-- Count daily orders
SELECT order_date, COUNT(*) AS order_count FROM orders GROUP BY order_date ORDER BY order_date;

-- Join orders to customer regions
SELECT customers.state, COUNT(orders.order_id) AS order_count FROM orders JOIN customers ON orders.customer_id=customers.customer_id GROUP BY customers.state ORDER BY customers.state;

-- Join three tables
SELECT customers.state, stores.city, COUNT(*) AS order_count FROM orders JOIN customers ON orders.customer_id=customers.customer_id JOIN stores ON orders.store_id=stores.store_id GROUP BY customers.state, stores.city ORDER BY customers.state, stores.city;

-- Use a nested query
SELECT order_id, store_id FROM orders WHERE store_id=(SELECT store_id FROM stores WHERE store_id=1) ORDER BY order_id;

-- Name an intermediate result
WITH StoreOrders AS (SELECT * FROM orders WHERE store_id=1) SELECT order_id, order_date FROM StoreOrders ORDER BY order_id;

-- Inspect declared foreign keys
PRAGMA foreign_key_list(orders);
