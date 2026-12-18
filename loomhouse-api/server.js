const express = require('express');
const cors = require('cors');
require('dotenv').config();
const pool = require('./db');
const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const orderRoutes = require('./routes/orderRoutes');
const cartRoutes = require('./routes/cartRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();
// Middleware (supports local dev + deployed frontends, and large base64 product images)
app.use(
  cors({
    origin: [
      'http://localhost:5173',
      'http://localhost:5174',
      process.env.WEB_URL,
      process.env.ADMIN_URL,
    ].filter(Boolean),
    credentials: true,
  })
);
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ limit: '25mb', extended: true }));

// Health check route
app.get('/api/health', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT NOW() AS server_time, COUNT(*) AS product_count FROM products'
    );
    res.json({
      status: 'OK',
      database: 'Connected',
      serverTime: result.rows[0].server_time,
      productsSeeded: Number(result.rows[0].product_count),
    });
  } catch (err) {
    console.error('Database connection error:', err.message);
    res.status(500).json({ status: 'Error', message: err.message });
  }
});

// Application API routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/admin', adminRoutes);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`LOOMHOUSE API running on http://localhost:${PORT}`);
});