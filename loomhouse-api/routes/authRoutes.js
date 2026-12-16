const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db');
const verifyToken = require('../middleware/authMiddleware');

const router = express.Router();

// Helper to create a 7-day JWT token
function createToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

// 1. SIGN UP: POST /api/auth/signup
router.post('/signup', async (req, res) => {
  const { username, email, phone, password } = req.body;

  if (!username || !email || !phone || !password) {
    return res.status(400).json({ message: 'All fields are required.' });
  }

  try {
    // Hash password with 10 salt rounds so plain text is never stored
    const passwordHash = await bcrypt.hash(password, 10);

    const result = await pool.query(
      `INSERT INTO users (username, email, phone, password_hash)
       VALUES ($1, $2, $3, $4)
       RETURNING id, username, email, phone`,
      [username.trim(), email.trim().toLowerCase(), phone.trim(), passwordHash]
    );

    const newUser = result.rows[0];
    const token = createToken(newUser);

    res.status(201).json({ token, user: newUser });
  } catch (err) {
    // PostgreSQL error code 23505 = duplicate unique value (email already exists)
    if (err.code === '23505') {
      return res.status(400).json({ message: 'An account with this email already exists.' });
    }
    console.error('Signup error:', err.message);
    res.status(500).json({ message: 'Server error during sign up.' });
  }
});

// 2. LOG IN: POST /api/auth/login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required.' });
  }

  try {
    const result = await pool.query(
      'SELECT id, username, email, phone, password_hash FROM users WHERE email = $1',
      [email.trim().toLowerCase()]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const userRecord = result.rows[0];
    const isMatch = await bcrypt.compare(password, userRecord.password_hash);

    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const user = {
      id: userRecord.id,
      username: userRecord.username,
      email: userRecord.email,
      phone: userRecord.phone,
    };
    const token = createToken(user);

    res.json({ token, user });
  } catch (err) {
    console.error('Login error:', err.message);
    res.status(500).json({ message: 'Server error during login.' });
  }
});

// 3. UPDATE PROFILE: PUT /api/auth/profile (Protected)
router.put('/profile', verifyToken, async (req, res) => {
  const { username, email, phone } = req.body;

  if (!username || !email || !phone) {
    return res.status(400).json({ message: 'Username, email, and phone are required.' });
  }

  try {
    const result = await pool.query(
      `UPDATE users
       SET username = $1, email = $2, phone = $3
       WHERE id = $4
       RETURNING id, username, email, phone`,
      [username.trim(), email.trim().toLowerCase(), phone.trim(), req.user.id]
    );

    res.json({ user: result.rows[0] });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(400).json({ message: 'That email is already in use by another account.' });
    }
    console.error('Profile update error:', err.message);
    res.status(500).json({ message: 'Server error updating profile.' });
  }
});

// 4. CHANGE PASSWORD: PUT /api/auth/password (Protected)
router.put('/password', verifyToken, async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ message: 'Current and new password are required.' });
  }

  try {
    const result = await pool.query('SELECT password_hash FROM users WHERE id = $1', [
      req.user.id,
    ]);

    const isMatch = await bcrypt.compare(currentPassword, result.rows[0].password_hash);
    if (!isMatch) {
      return res.status(400).json({ message: 'Current password is incorrect.' });
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    await pool.query('UPDATE users SET password_hash = $1 WHERE id = $2', [
      newHash,
      req.user.id,
    ]);

    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    console.error('Password update error:', err.message);
    res.status(500).json({ message: 'Server error changing password.' });
  }
});

module.exports = router;