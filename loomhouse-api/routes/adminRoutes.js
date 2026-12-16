const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../db');
const verifyToken = require('../middleware/authMiddleware');
const { requireStaff, requirePermission } = require('../middleware/adminMiddleware');

const router = express.Router();

// Protect all /api/admin/* endpoints
router.use(verifyToken, requireStaff);

// ============================================================
// 1. DASHBOARD KPIs, 7-DAY SALES, TOP SELLERS & RECENT ORDERS
// ============================================================
router.get('/dashboard', requirePermission('dashboard'), async (req, res) => {
  try {
    const [
      salesTodayRes,
      ordersTodayRes,
      pendingRes,
      productsRes,
      categoriesRes,
      lowStockRes,
      dailySalesRes,
      topSellersRes,
      recentOrdersRes,
    ] = await Promise.all([
      pool.query(`
        SELECT COALESCE(SUM(oi.quantity * oi.unit_price), 0)::int AS sales_today
        FROM orders o
        JOIN order_items oi ON oi.order_id = o.id
        WHERE o.status != 'Cancelled' AND DATE(o.created_at) = CURRENT_DATE
      `),
      pool.query(`SELECT COUNT(*)::int AS new_orders FROM orders WHERE DATE(created_at) = CURRENT_DATE`),
      pool.query(`SELECT COUNT(*)::int AS pending_orders FROM orders WHERE status = 'Pending'`),
      pool.query(`SELECT COUNT(*)::int AS total_products FROM products WHERE is_active = TRUE`),
      pool.query(`SELECT COUNT(*)::int AS total_categories FROM categories WHERE is_active = TRUE`),
      pool.query(`
        SELECT COUNT(*)::int AS low_stock
        FROM product_sizes ps
        JOIN products p ON p.id = ps.product_id
        WHERE p.is_active = TRUE AND ps.available <= ps.reorder_at
      `),
      pool.query(`
        SELECT TO_CHAR(d.day, 'Dy') AS day_label,
               COALESCE(SUM(oi.quantity * oi.unit_price), 0)::int AS revenue
        FROM generate_series(CURRENT_DATE - INTERVAL '6 days', CURRENT_DATE, '1 day') AS d(day)
        LEFT JOIN orders o ON DATE(o.created_at) = DATE(d.day) AND o.status != 'Cancelled'
        LEFT JOIN order_items oi ON oi.order_id = o.id
        GROUP BY d.day
        ORDER BY d.day ASC
      `),
      pool.query(`
        SELECT oi.product_name, COALESCE(SUM(oi.quantity), 0)::int AS sold_count
        FROM order_items oi
        JOIN orders o ON o.id = oi.order_id
        WHERE o.status != 'Cancelled'
        GROUP BY oi.product_name
        ORDER BY sold_count DESC
        LIMIT 5
      `),
      pool.query(`
        SELECT o.id, o.order_number, o.status, o.created_at,
               u.username AS customer_name,
               COALESCE(SUM(oi.quantity), 0)::int AS item_count,
               COALESCE(SUM(oi.quantity * oi.unit_price), 0)::int AS total_amount
        FROM orders o
        LEFT JOIN users u ON u.id = o.user_id
        LEFT JOIN order_items oi ON oi.order_id = o.id
        GROUP BY o.id, u.username
        ORDER BY o.created_at DESC
        LIMIT 5
      `),
    ]);

    res.json({
      kpis: {
        salesToday: salesTodayRes.rows[0].sales_today,
        newOrders: ordersTodayRes.rows[0].new_orders,
        pendingOrders: pendingRes.rows[0].pending_orders,
        totalProducts: productsRes.rows[0].total_products,
        totalCategories: categoriesRes.rows[0].total_categories,
        lowStock: lowStockRes.rows[0].low_stock,
      },
      dailySales: dailySalesRes.rows,
      topSellers: topSellersRes.rows,
      recentOrders: recentOrdersRes.rows,
    });
  } catch (err) {
    console.error('Dashboard error:', err.message);
    res.status(500).json({ message: 'Failed to load dashboard data.' });
  }
});

// ============================================================
// 2. PRODUCTS & PRICE UPDATES (LIST, ADD, EDIT, DELETE)
// ============================================================
router.get('/products', requirePermission('products'), async (req, res) => {
  try {
    const productsRes = await pool.query('SELECT * FROM products ORDER BY id ASC');
    const sizesRes = await pool.query('SELECT * FROM product_sizes ORDER BY id ASC');

    const sizeMap = {};
    for (const s of sizesRes.rows) {
      if (!sizeMap[s.product_id]) sizeMap[s.product_id] = [];
      sizeMap[s.product_id].push(s);
    }

    const products = productsRes.rows.map((p) => {
      const sizes = sizeMap[p.id] || [];
      const stock = sizes.reduce((sum, s) => sum + s.available, 0);
      const minReorder = sizes.reduce((max, s) => Math.max(max, s.reorder_at || 10), 10);
      let stockStatus = 'In stock';
      if (stock === 0) stockStatus = 'Out of stock';
      else if (stock <= minReorder) stockStatus = 'Low stock';

      return { ...p, sizes, stock, stockStatus };
    });

    res.json({ products });
  } catch (err) {
    console.error('Get products error:', err.message);
    res.status(500).json({ message: 'Failed to load products.' });
  }
});

router.post('/products', requirePermission('products'), async (req, res) => {
  const {
    sku,
    name,
    category,
    price,
    stock = 0,
    sizes = 'S, M, L, XL',
    colours = '',
    fabric = '',
    fit = '',
    description = '',
    image_url = '',
  } = req.body;

  if (!name || !category || price == null) {
    return res.status(400).json({ message: 'Product name, category, and price are required.' });
  }

  const finalSku =
    sku && sku.trim()
      ? sku.trim().toUpperCase()
      : `${category.slice(0, 3).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const prodRes = await client.query(
      `INSERT INTO products (sku, name, category, price, colours, fabric, fit, description, image_url, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, TRUE)
       RETURNING *`,
      [finalSku, name.trim(), category.trim(), Number(price), colours, fabric, fit, description, image_url]
    );
    const product = prodRes.rows[0];

    await client.query(
  `INSERT INTO categories (name)
   SELECT $1::text WHERE NOT EXISTS (SELECT 1 FROM categories WHERE name = $1::text)`,
  [category.trim()]
);

    const sizeList = Array.isArray(sizes)
      ? sizes
      : String(sizes)
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

    const activeSizes = sizeList.length > 0 ? sizeList : ['M', 'L'];
    const totalStock = Math.max(0, Number(stock) || 0);
    const perSize = Math.floor(totalStock / activeSizes.length);
    let remainder = totalStock % activeSizes.length;

    for (const sz of activeSizes) {
      const qty =
        typeof sz === 'object' ? Number(sz.available) || 0 : perSize + (remainder-- > 0 ? 1 : 0);
      const label = typeof sz === 'object' ? sz.size : sz;
      await client.query(
        `INSERT INTO product_sizes (product_id, size, available, reorder_at) VALUES ($1, $2, $3, 10)`,
        [product.id, label, qty]
      );
    }

    await client.query('COMMIT');
    res.status(201).json({ product });
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') {
      return res.status(400).json({ message: 'SKU already exists.' });
    }
    console.error('Create product error:', err.message);
    res.status(500).json({ message: 'Failed to create product.' });
  } finally {
    client.release();
  }
});

router.put('/products/:id', requirePermission('products'), async (req, res) => {
  const { id } = req.params;
  const { sku, name, category, price, stock, sizes, colours, fabric, fit, description, image_url } =
    req.body;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const prodRes = await client.query(
      `UPDATE products
       SET sku = COALESCE(NULLIF(TRIM($1), ''), sku),
           name = COALESCE(NULLIF(TRIM($2), ''), name),
           category = COALESCE(NULLIF(TRIM($3), ''), category),
           price = COALESCE($4, price),
           colours = COALESCE($5, colours),
           fabric = COALESCE($6, fabric),
           fit = COALESCE($7, fit),
           description = COALESCE($8, description),
           image_url = COALESCE($9, image_url)
       WHERE id = $10
       RETURNING *`,
      [
        sku || '',
        name || '',
        category || '',
        price != null ? Number(price) : null,
        colours,
        fabric,
        fit,
        description,
        image_url,
        id,
      ]
    );

    if (prodRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Product not found.' });
    }

    if (sizes !== undefined) {
      const sizeList = Array.isArray(sizes)
        ? sizes
        : String(sizes)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);

      await client.query('DELETE FROM product_sizes WHERE product_id = $1', [id]);
      const totalStock = Math.max(0, Number(stock) || 0);
      const perSize = sizeList.length > 0 ? Math.floor(totalStock / sizeList.length) : 0;
      let remainder = sizeList.length > 0 ? totalStock % sizeList.length : 0;

      for (const sz of sizeList) {
        const qty =
          typeof sz === 'object' ? Number(sz.available) || 0 : perSize + (remainder-- > 0 ? 1 : 0);
        const label = typeof sz === 'object' ? sz.size : sz;
        await client.query(
          `INSERT INTO product_sizes (product_id, size, available, reorder_at) VALUES ($1, $2, $3, 10)`,
          [id, label, qty]
        );
      }
    }

    await client.query('COMMIT');
    res.json({ product: prodRes.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Update product error:', err.message);
    res.status(500).json({ message: 'Failed to update product.' });
  } finally {
    client.release();
  }
});

router.delete('/products/:id', requirePermission('products'), async (req, res) => {
  try {
    await pool.query('DELETE FROM products WHERE id = $1', [req.params.id]);
    res.json({ message: 'Product deleted.' });
  } catch (err) {
    console.error('Delete product error:', err.message);
    res
      .status(500)
      .json({ message: 'Failed to delete product (it may be linked to past orders).' });
  }
});

// ============================================================
// 3. CATEGORIES
// ============================================================
router.get('/categories', requirePermission('categories'), async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT c.*, COUNT(p.id)::int AS product_count
      FROM categories c
      LEFT JOIN products p ON p.category = c.name
      GROUP BY c.id
      ORDER BY c.id ASC
    `);
    res.json({ categories: result.rows });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load categories.' });
  }
});

router.post('/categories', requirePermission('categories'), async (req, res) => {
  const { name, description = '', is_active = true } = req.body;
  if (!name) return res.status(400).json({ message: 'Category name is required.' });

  try {
    const result = await pool.query(
      `INSERT INTO categories (name, description, is_active) VALUES ($1, $2, $3) RETURNING *`,
      [name.trim(), description.trim(), Boolean(is_active)]
    );
    res.status(201).json({ category: result.rows[0] });
  } catch (err) {
    if (err.code === '23505') return res.status(400).json({ message: 'Category already exists.' });
    res.status(500).json({ message: 'Failed to save category.' });
  }
});

router.put('/categories/:id', requirePermission('categories'), async (req, res) => {
  const { name, description, is_active } = req.body;
  try {
    const result = await pool.query(
      `UPDATE categories
       SET name = COALESCE($1, name),
           description = COALESCE($2, description),
           is_active = COALESCE($3, is_active)
       WHERE id = $4 RETURNING *`,
      [name, description, is_active, req.params.id]
    );
    res.json({ category: result.rows[0] });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update category.' });
  }
});

router.delete('/categories/:id', requirePermission('categories'), async (req, res) => {
  try {
    await pool.query('DELETE FROM categories WHERE id = $1', [req.params.id]);
    res.json({ message: 'Category deleted.' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete category.' });
  }
});

// ============================================================
// 4. ORDERS & ORDER DETAILS
// ============================================================
router.get('/orders', requirePermission('orders'), async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT o.id, o.order_number, o.status, o.assigned_to, o.city, o.created_at,
             u.username AS customer_name, u.email AS customer_email, u.phone AS customer_phone,
             COALESCE(SUM(oi.quantity), 0)::int AS item_count,
             COALESCE(SUM(oi.quantity * oi.unit_price), 0)::int AS total_amount
      FROM orders o
      LEFT JOIN users u ON u.id = o.user_id
      LEFT JOIN order_items oi ON oi.order_id = o.id
      GROUP BY o.id, u.username, u.email, u.phone
      ORDER BY o.created_at DESC
    `);
    res.json({ orders: result.rows });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load orders.' });
  }
});

router.get('/orders/:id', requirePermission('orders'), async (req, res) => {
  try {
    const orderRes = await pool.query(
      `SELECT o.*, u.username AS customer_name, u.email AS customer_email, u.phone AS customer_phone,
              (SELECT COUNT(*)::int FROM orders WHERE user_id = o.user_id) AS customer_order_count
       FROM orders o
       LEFT JOIN users u ON u.id = o.user_id
       WHERE o.id = $1`,
      [req.params.id]
    );
    if (orderRes.rows.length === 0) return res.status(404).json({ message: 'Order not found.' });

    const itemsRes = await pool.query('SELECT * FROM order_items WHERE order_id = $1', [
      req.params.id,
    ]);
    res.json({ order: orderRes.rows[0], items: itemsRes.rows });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load order details.' });
  }
});

router.patch('/orders/:id/status', requirePermission('orders'), async (req, res) => {
  const { status, note, assigned_to } = req.body;
  const allowed = ['Pending', 'Processing', 'Packed', 'Shipped', 'Delivered', 'Cancelled'];
  if (!allowed.includes(status)) {
    return res.status(400).json({ message: 'Invalid status.' });
  }

  try {
    const result = await pool.query(
      `UPDATE orders
       SET status = $1,
           status_note = COALESCE($2, status_note),
           assigned_to = COALESCE($3, assigned_to),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $4 RETURNING *`,
      [status, note || null, assigned_to || req.staff.username, req.params.id]
    );
    res.json({ order: result.rows[0] });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update order status.' });
  }
});

// ============================================================
// 5. INVENTORY & STOCK ADJUSTMENT
// ============================================================
router.get('/inventory', requirePermission('inventory'), async (req, res) => {
  try {
    const [stockRes, logsRes] = await Promise.all([
      pool.query(`
        SELECT ps.id AS size_id, ps.product_id, ps.size, ps.available, ps.reorder_at,
               p.sku, p.name AS product_name, p.category
        FROM product_sizes ps
        JOIN products p ON p.id = ps.product_id
        ORDER BY p.id ASC, ps.id ASC
      `),
      pool.query(`
        SELECT il.*, p.name AS product_name, p.sku, u.username AS staff_name
        FROM inventory_logs il
        LEFT JOIN products p ON p.id = il.product_id
        LEFT JOIN users u ON u.id = il.changed_by
        ORDER BY il.created_at DESC
        LIMIT 25
      `),
    ]);

    const items = stockRes.rows.map((r) => ({
      ...r,
      full_sku: `${r.sku}-${r.size}`,
      status:
        r.available === 0
          ? 'Out of stock'
          : r.available <= r.reorder_at
            ? 'Low stock'
            : 'In stock',
    }));

    const totalUnits = items.reduce((s, r) => s + r.available, 0);
    const lowStock = items.filter((r) => r.available > 0 && r.available <= r.reorder_at).length;
    const outOfStock = items.filter((r) => r.available === 0).length;

    res.json({
      summary: { totalUnits, lowStock, outOfStock },
      inventory: items,
      logs: logsRes.rows,
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load inventory.' });
  }
});

router.post('/inventory/adjust', requirePermission('inventory'), async (req, res) => {
  const { size_id, change_amount, reason = 'Manual adjustment' } = req.body;
  const delta = Number(change_amount);

  if (!size_id || Number.isNaN(delta) || delta === 0) {
    return res.status(400).json({ message: 'Valid size_id and non-zero adjustment required.' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const lockRes = await client.query('SELECT * FROM product_sizes WHERE id = $1 FOR UPDATE', [
      size_id,
    ]);
    if (lockRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Size record not found.' });
    }

    const row = lockRes.rows[0];
    const newAvailable = row.available + delta;
    if (newAvailable < 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Stock cannot go below 0.' });
    }

    await client.query('UPDATE product_sizes SET available = $1 WHERE id = $2', [
      newAvailable,
      size_id,
    ]);
    await client.query(
      `INSERT INTO inventory_logs
         (product_id, product_size_id, size, change_amount, previous_available, new_available, reason, changed_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [row.product_id, row.id, row.size, delta, row.available, newAvailable, reason, req.staff.id]
    );

    await client.query('COMMIT');
    res.json({ size_id: row.id, new_available: newAvailable });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ message: 'Failed to update stock.' });
  } finally {
    client.release();
  }
});

// ============================================================
// 6. EMPLOYEES & PERMISSIONS
// ============================================================
router.get('/employees', requirePermission('employees'), async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT id, username, email, phone, role, is_active, staff_status, permissions, created_at
      FROM users
      WHERE role != 'Customer'
      ORDER BY id ASC
    `);
    const employees = result.rows.map((u) => ({
      ...u,
      permissions:
        typeof u.permissions === 'string' ? JSON.parse(u.permissions) : u.permissions || {},
    }));
    res.json({ employees });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch employees.' });
  }
});

router.post('/employees', requirePermission('employees'), async (req, res) => {
  const {
    username,
    email,
    phone = '+91 90000 00000',
    password = 'password123',
    role = 'Order staff',
    staff_status = 'Active',
    permissions = {},
  } = req.body;
  if (!username || !email) {
    return res.status(400).json({ message: 'Full name and email are required.' });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 10);
    const result = await pool.query(
      `INSERT INTO users (username, email, phone, password_hash, role, is_active, staff_status, permissions)
       VALUES ($1, $2, $3, $4, $5, TRUE, $6, $7)
       RETURNING id, username, email, phone, role, is_active, staff_status, permissions`,
      [
        username.trim(),
        email.trim().toLowerCase(),
        phone.trim(),
        passwordHash,
        role,
        staff_status,
        JSON.stringify(permissions),
      ]
    );
    const emp = result.rows[0];
    res.status(201).json({ employee: { ...emp, permissions: JSON.parse(emp.permissions) } });
  } catch (err) {
    if (err.code === '23505') return res.status(400).json({ message: 'Email already exists.' });
    res.status(500).json({ message: 'Failed to create employee.' });
  }
});

router.put('/employees/:id', requirePermission('employees'), async (req, res) => {
  const { username, email, role, staff_status, permissions } = req.body;
  try {
    const result = await pool.query(
      `UPDATE users
       SET username = COALESCE($1, username),
           email = COALESCE($2, email),
           role = COALESCE($3, role),
           staff_status = COALESCE($4, staff_status),
           is_active = CASE WHEN COALESCE($4, staff_status) = 'Inactive' THEN FALSE ELSE TRUE END,
           permissions = COALESCE($5, permissions)
       WHERE id = $6
       RETURNING id, username, email, phone, role, is_active, staff_status, permissions`,
      [
        username,
        email,
        role,
        staff_status,
        permissions ? JSON.stringify(permissions) : null,
        req.params.id,
      ]
    );
    const emp = result.rows[0];
    res.json({
      employee: {
        ...emp,
        permissions:
          typeof emp.permissions === 'string' ? JSON.parse(emp.permissions) : emp.permissions,
      },
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update employee.' });
  }
});

router.delete('/employees/:id', requirePermission('employees'), async (req, res) => {
  try {
    await pool.query(`DELETE FROM users WHERE id = $1 AND role != 'Admin'`, [req.params.id]);
    res.json({ message: 'Employee removed.' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to remove employee.' });
  }
});

// ============================================================
// 7. SALES & REVENUE REPORTS
// ============================================================
router.get('/reports/sales', requirePermission('reports'), async (req, res) => {
  const { period = 'month' } = req.query;
  let intervalSql = `o.created_at >= CURRENT_DATE - INTERVAL '30 days'`;
  if (period === 'today') intervalSql = `DATE(o.created_at) = CURRENT_DATE`;
  else if (period === 'week') intervalSql = `o.created_at >= CURRENT_DATE - INTERVAL '7 days'`;
  else if (period === 'year') intervalSql = `o.created_at >= CURRENT_DATE - INTERVAL '365 days'`;

  try {
    const [kpiRes, returnsRes, categoryRes, weeklyRes] = await Promise.all([
      pool.query(`
        SELECT COUNT(DISTINCT o.id)::int AS orders_count,
               COALESCE(SUM(oi.quantity * oi.unit_price), 0)::int AS revenue
        FROM orders o
        LEFT JOIN order_items oi ON oi.order_id = o.id
        WHERE o.status != 'Cancelled' AND ${intervalSql}
      `),
      pool.query(
        `SELECT COUNT(*)::int AS returns_count FROM orders o WHERE o.status = 'Cancelled' AND ${intervalSql}`
      ),
      pool.query(`
        SELECT COALESCE(p.category, 'Other') AS category,
               COALESCE(SUM(oi.quantity * oi.unit_price), 0)::int AS revenue
        FROM orders o
        JOIN order_items oi ON oi.order_id = o.id
        LEFT JOIN products p ON p.id = oi.product_id
        WHERE o.status != 'Cancelled' AND ${intervalSql}
        GROUP BY COALESCE(p.category, 'Other')
        ORDER BY revenue DESC
      `),
      pool.query(`
        SELECT 'W' || EXTRACT(WEEK FROM o.created_at)::int AS week_label,
               COALESCE(SUM(oi.quantity * oi.unit_price), 0)::int AS revenue
        FROM orders o
        JOIN order_items oi ON oi.order_id = o.id
        WHERE o.status != 'Cancelled' AND o.created_at >= CURRENT_DATE - INTERVAL '28 days'
        GROUP BY EXTRACT(WEEK FROM o.created_at)
        ORDER BY EXTRACT(WEEK FROM o.created_at) ASC
      `),
    ]);

    const ordersCount = kpiRes.rows[0].orders_count;
    const revenue = kpiRes.rows[0].revenue;
    const avgOrderValue = ordersCount > 0 ? Math.round(revenue / ordersCount) : 0;

    res.json({
      kpis: {
        revenue,
        orders: ordersCount,
        avgOrderValue,
        returns: returnsRes.rows[0].returns_count,
      },
      byCategory: categoryRes.rows,
      byWeek: weeklyRes.rows,
    });
  } catch (err) {
    console.error('Reports error:', err.message);
    res.status(500).json({ message: 'Failed to load sales report.' });
  }
});

// ============================================================
// 8. STORE SETTINGS
// ============================================================
router.get('/settings', requirePermission('settings'), async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM store_settings WHERE id = 1');
    res.json({ settings: result.rows[0] });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load store settings.' });
  }
});

router.put('/settings', requirePermission('settings'), async (req, res) => {
  const { store_name, currency, low_stock_threshold, free_shipping_above } = req.body;
  try {
    const result = await pool.query(
      `UPDATE store_settings
       SET store_name = COALESCE($1, store_name),
           currency = COALESCE($2, currency),
           low_stock_threshold = COALESCE($3, low_stock_threshold),
           free_shipping_above = COALESCE($4, free_shipping_above),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = 1 RETURNING *`,
      [store_name, currency, low_stock_threshold, free_shipping_above]
    );
    res.json({ settings: result.rows[0] });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update settings.' });
  }
});

module.exports = router;