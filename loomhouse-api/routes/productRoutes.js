const express = require('express');
const router = express.Router();
const pool = require('../db');

// 1. GET /api/products — all active products + sizes
router.get('/', async (req, res) => {
  try {
    const productsRes = await pool.query(
      'SELECT * FROM products WHERE is_active = TRUE ORDER BY id ASC'
    );
    const sizesRes = await pool.query('SELECT * FROM product_sizes ORDER BY id ASC');

    const sizesByProduct = {};
    for (const s of sizesRes.rows) {
      if (!sizesByProduct[s.product_id]) sizesByProduct[s.product_id] = [];
      sizesByProduct[s.product_id].push(s);
    }

    const products = productsRes.rows.map((p) => ({
      ...p,
      sizes: sizesByProduct[p.id] || [],
    }));
    res.json(products);
  } catch (err) {
    console.error('Error fetching products:', err.message);
    res.status(500).json({ message: 'Failed to load products' });
  }
});

// 2. GET /api/products/categories — MUST be BEFORE /:id
router.get('/categories', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, name, description FROM categories WHERE is_active = TRUE ORDER BY id ASC'
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching categories:', err.message);
    res.status(500).json({ message: 'Failed to load categories' });
  }
});

// 3. GET /api/products/:id — single product details
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const prodRes = await pool.query('SELECT * FROM products WHERE id = $1', [id]);
    if (prodRes.rows.length === 0) {
      return res.status(404).json({ message: 'Product not found' });
    }
    const sizesRes = await pool.query(
      'SELECT * FROM product_sizes WHERE product_id = $1 ORDER BY id ASC',
      [id]
    );
    res.json({ ...prodRes.rows[0], sizes: sizesRes.rows });
  } catch (err) {
    console.error('Error fetching product:', err.message);
    res.status(500).json({ message: 'Failed to load product' });
  }
});

module.exports = router;