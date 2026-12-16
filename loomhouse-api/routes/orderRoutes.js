const express = require('express');
const pool = require('../db');
const verifyToken = require('../middleware/authMiddleware');

const router = express.Router();

// Helper to format PostgreSQL timestamps like "15 Dec, 12:15"
function formatOrderDate(timestamp) {
  return new Date(timestamp).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// 1. GET /api/orders — Fetch all orders belonging to the logged-in customer
router.get('/', verifyToken, async (req, res) => {
  try {
    const ordersResult = await pool.query(
      `SELECT id, order_number, status, created_at
       FROM orders
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [req.user.id]
    );

    if (ordersResult.rows.length === 0) {
      return res.json([]);
    }

    const orderIds = ordersResult.rows.map((o) => o.id);
    const itemsResult = await pool.query(
      `SELECT order_id, product_id, product_name, size, quantity, unit_price
       FROM order_items
       WHERE order_id = ANY($1::int[])`,
      [orderIds]
    );

    const formattedOrders = ordersResult.rows.map((order) => ({
      id: order.id,
      orderNumber: order.order_number,
      status: order.status,
      createdAt: formatOrderDate(order.created_at),
      items: itemsResult.rows
        .filter((item) => item.order_id === order.id)
        .map((item) => ({
          productName: item.product_name,
          size: item.size,
          quantity: item.quantity,
          unitPrice: item.unit_price,
        })),
    }));

    res.json(formattedOrders);
  } catch (err) {
    console.error('Error fetching orders:', err.message);
    res.status(500).json({ message: 'Failed to load orders.' });
  }
});

// 2. POST /api/orders — Place a new order and deduct stock using a SQL Transaction
router.post('/', verifyToken, async (req, res) => {
  const { productId, size, quantity } = req.body;
  const qty = Number(quantity);

  if (!productId || !size || !qty || qty < 1) {
    return res.status(400).json({ message: 'Valid product, size, and quantity are required.' });
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Lock the size row so two buyers cannot purchase the last shirt at the same time
    const stockResult = await client.query(
      `SELECT available FROM product_sizes
       WHERE product_id = $1 AND size = $2
       FOR UPDATE`,
      [productId, size]
    );

    if (stockResult.rows.length === 0 || stockResult.rows[0].available < qty) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Selected size is out of stock or insufficient.' });
    }

    // Fetch trusted product name & price directly from database
    const productResult = await client.query(
      'SELECT name, price FROM products WHERE id = $1',
      [productId]
    );

    if (productResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Product not found.' });
    }

    const product = productResult.rows[0];

    // Deduct available stock
    await client.query(
      `UPDATE product_sizes
       SET available = available - $1
       WHERE product_id = $2 AND size = $3`,
      [qty, productId, size]
    );

    // Create order record
    const orderNumber = `TL-${Math.floor(1050 + Math.random() * 8950)}`;
    const orderInsert = await client.query(
      `INSERT INTO orders (order_number, user_id, status)
       VALUES ($1, $2, 'Pending')
       RETURNING id, order_number, status, created_at`,
      [orderNumber, req.user.id]
    );

    const createdOrder = orderInsert.rows[0];

    // Insert order line item
    await client.query(
      `INSERT INTO order_items (order_id, product_id, product_name, size, quantity, unit_price)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [createdOrder.id, productId, product.name, size, qty, product.price]
    );

    await client.query('COMMIT');

    res.status(201).json({
      id: createdOrder.id,
      orderNumber: createdOrder.order_number,
      status: createdOrder.status,
      createdAt: formatOrderDate(createdOrder.created_at),
      items: [
        {
          productName: product.name,
          size,
          quantity: qty,
          unitPrice: product.price,
        },
      ],
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error placing order:', err.message);
    res.status(500).json({ message: 'Server error while placing order.' });
  } finally {
    client.release();
  }
});

// 3. PUT /api/orders/:id/cancel — Cancel a Pending order and restore stock
router.put('/:id/cancel', verifyToken, async (req, res) => {
  const orderId = req.params.id;
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const orderResult = await client.query(
      'SELECT id, status FROM orders WHERE id = $1 AND user_id = $2 FOR UPDATE',
      [orderId, req.user.id]
    );

    if (orderResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Order not found.' });
    }

    if (orderResult.rows[0].status !== 'Pending') {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Only Pending orders can be cancelled.' });
    }

    // Mark order as Cancelled
    await client.query("UPDATE orders SET status = 'Cancelled' WHERE id = $1", [orderId]);

    // Restore stock for each item in the cancelled order
    const itemsResult = await client.query(
      'SELECT product_id, size, quantity FROM order_items WHERE order_id = $1',
      [orderId]
    );

    for (const item of itemsResult.rows) {
      await client.query(
        `UPDATE product_sizes
         SET available = available + $1
         WHERE product_id = $2 AND size = $3`,
        [item.quantity, item.product_id, item.size]
      );
    }

    await client.query('COMMIT');
    res.json({ message: 'Order cancelled and stock restored.' });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error cancelling order:', err.message);
    res.status(500).json({ message: 'Server error while cancelling order.' });
  } finally {
    client.release();
  }
});

module.exports = router;