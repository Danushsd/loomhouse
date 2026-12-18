const express = require('express');
const pool = require('../db');
const verifyToken = require('../middleware/authMiddleware');

const router = express.Router();

// 1. GET /api/cart — Fetch the logged-in user's cart items with product details
router.get('/', verifyToken, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
         c.id,
         c.product_id AS "productId",
         p.name AS "productName",
         p.sku,
         p.category,
         p.price AS "unitPrice",
         c.size,
         c.quantity
       FROM cart_items c
       JOIN products p ON p.id = c.product_id
       WHERE c.user_id = $1
       ORDER BY c.created_at DESC`,
      [req.user.id]
    );

    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching cart:', err.message);
    res.status(500).json({ message: 'Failed to load cart.' });
  }
});

// 2. POST /api/cart — Add an item (or increment quantity if same product + size exists)
router.post('/', verifyToken, async (req, res) => {
  const { productId, size, quantity = 1 } = req.body;
  const qty = Number(quantity);

  if (!productId || !size || !qty || qty < 1) {
    return res.status(400).json({ message: 'Valid product, size, and quantity are required.' });
  }

  try {
    await pool.query(
      `INSERT INTO cart_items (user_id, product_id, size, quantity)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, product_id, size)
       DO UPDATE SET quantity = cart_items.quantity + EXCLUDED.quantity`,
      [req.user.id, productId, size, qty]
    );

    const updated = await pool.query(
      `SELECT
         c.id,
         c.product_id AS "productId",
         p.name AS "productName",
         p.sku,
         p.category,
         p.price AS "unitPrice",
         c.size,
         c.quantity
       FROM cart_items c
       JOIN products p ON p.id = c.product_id
       WHERE c.user_id = $1
       ORDER BY c.created_at DESC`,
      [req.user.id]
    );

    res.status(201).json(updated.rows);
  } catch (err) {
    console.error('Error adding to cart:', err.message);
    res.status(500).json({ message: 'Failed to update cart.' });
  }
});

// 3. PUT /api/cart/:productId/:size — Set an exact quantity (or remove if <= 0)
router.put('/:productId/:size', verifyToken, async (req, res) => {
  const { productId, size } = req.params;
  const qty = Number(req.body.quantity);

  try {
    if (qty <= 0) {
      await pool.query(
        'DELETE FROM cart_items WHERE user_id = $1 AND product_id = $2 AND size = $3',
        [req.user.id, productId, size]
      );
    } else {
      await pool.query(
        `UPDATE cart_items
         SET quantity = $1
         WHERE user_id = $2 AND product_id = $3 AND size = $4`,
        [qty, req.user.id, productId, size]
      );
    }

    res.json({ message: 'Cart updated.' });
  } catch (err) {
    console.error('Error updating cart item:', err.message);
    res.status(500).json({ message: 'Failed to update cart item.' });
  }
});

// 4. DELETE /api/cart/:productId/:size — Remove a single item
router.delete('/:productId/:size', verifyToken, async (req, res) => {
  const { productId, size } = req.params;

  try {
    await pool.query(
      'DELETE FROM cart_items WHERE user_id = $1 AND product_id = $2 AND size = $3',
      [req.user.id, productId, size]
    );
    res.json({ message: 'Item removed from cart.' });
  } catch (err) {
    console.error('Error removing cart item:', err.message);
    res.status(500).json({ message: 'Failed to remove item.' });
  }
});

// 5. DELETE /api/cart — Clear the entire cart (e.g., after checkout)
router.delete('/', verifyToken, async (req, res) => {
  try {
    await pool.query('DELETE FROM cart_items WHERE user_id = $1', [req.user.id]);
    res.json({ message: 'Cart cleared.' });
  } catch (err) {
    console.error('Error clearing cart:', err.message);
    res.status(500).json({ message: 'Failed to clear cart.' });
  }
});

module.exports = router;