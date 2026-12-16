-- 1. Customers table
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  phone VARCHAR(30) NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Main apparel catalog table
CREATE TABLE products (
  id SERIAL PRIMARY KEY,
  sku VARCHAR(30) UNIQUE NOT NULL,
  name VARCHAR(150) NOT NULL,
  category VARCHAR(60) NOT NULL,
  price INTEGER NOT NULL,
  colours VARCHAR(150),
  fabric VARCHAR(150),
  fit VARCHAR(60)
);

-- 3. Size-level stock table (linked to products)
CREATE TABLE product_sizes (
  id SERIAL PRIMARY KEY,
  product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
  size VARCHAR(20) NOT NULL,
  available INTEGER NOT NULL DEFAULT 0
);

-- 4. Customer orders table
CREATE TABLE orders (
  id SERIAL PRIMARY KEY,
  order_number VARCHAR(30) UNIQUE NOT NULL,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  status VARCHAR(30) NOT NULL DEFAULT 'Pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 5. Individual items inside each order
CREATE TABLE order_items (
  id SERIAL PRIMARY KEY,
  order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER REFERENCES products(id),
  product_name VARCHAR(150) NOT NULL,
  size VARCHAR(20) NOT NULL,
  quantity INTEGER NOT NULL,
  unit_price INTEGER NOT NULL
);

-- Seed the 8 LOOMHOUSE products
INSERT INTO products (id, sku, name, category, price, colours, fabric, fit) VALUES
  (1, 'TSH-001', 'Classic Crew T-Shirt', 'T-Shirts', 499, 'White, Black, Navy', '100% cotton', 'Regular'),
  (2, 'SHT-014', 'Oxford Cotton Shirt', 'Shirts', 1299, 'Sky Blue, White', '100% Oxford cotton', 'Tailored'),
  (3, 'POL-007', 'Slim Fit Polo', 'T-Shirts', 799, 'Forest Green, Charcoal', 'Pique cotton', 'Slim'),
  (4, 'SHT-022', 'Linen Summer Shirt', 'Shirts', 1499, 'Sand, Olive', '100% European linen', 'Relaxed'),
  (5, 'HOD-002', 'Relaxed Hoodie', 'Winterwear', 1799, 'Sage, Black', '380 GSM fleece', 'Relaxed'),
  (6, 'JNS-003', 'Straight Fit Jeans', 'Bottomwear', 1999, 'Indigo, Washed Black', '12oz selvedge denim', 'Straight'),
  (7, 'KRT-005', 'Printed Kurta', 'Ethnic', 1099, 'Ivory, Mustard', 'Handloom cotton', 'Regular'),
  (8, 'JKT-009', 'Denim Jacket', 'Winterwear', 2499, 'Classic Blue', '14oz rigid denim', 'Regular');

-- Seed available stock per size
INSERT INTO product_sizes (product_id, size, available) VALUES
  (1, 'S', 34), (1, 'M', 52), (1, 'L', 36), (1, 'XL', 6),
  (2, 'S', 12), (2, 'M', 18), (2, 'L', 16),
  (3, 'M', 4),  (3, 'L', 5),
  (4, 'M', 0),  (4, 'L', 0),
  (5, 'L', 14), (5, 'XL', 18),
  (6, '30', 3), (6, '32', 4),
  (7, 'M', 24), (7, 'L', 30),
  (8, 'M', 8),  (8, 'L', 10);