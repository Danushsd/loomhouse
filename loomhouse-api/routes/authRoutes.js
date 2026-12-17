const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db');
const verifyToken = require('../middleware/authMiddleware');

const router = express.Router();

// In-memory OTP stores: email -> { otp, expiresAt, verified }
// (In production, store these in Redis or a database table and send via Nodemailer/Resend)
const otpStore = new Map();       // For forgot-password OTPs
const signupOtpStore = new Map(); // For signup email-verification OTPs

function createToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

function normalizePhone(phone) {
  return String(phone || '').replace(/\D/g, '');
}

// 1a. SIGN UP - SEND MOBILE VERIFICATION OTP: POST /api/auth/signup/send-otp
router.post('/signup/send-otp', async (req, res) => {
  const cleanPhone = normalizePhone(req.body.phone);

  if (!/^\d{10}$/.test(cleanPhone)) {
    return res.status(400).json({ message: 'Please enter a valid 10-digit mobile number.' });
  }

  try {
    const existing = await pool.query('SELECT id FROM users WHERE phone = $1', [cleanPhone]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ message: 'An account with this mobile number already exists.' });
    }

    const otp = String(Math.floor(100000 + Math.random() * 900000)); // 6 digits
    const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes
    signupOtpStore.set(cleanPhone, { otp, expiresAt, verified: false });

    console.log(`[LOOMHOUSE SIGNUP SMS OTP] Phone: ${cleanPhone} | OTP: ${otp}`);

    res.json({
      message: 'Verification OTP sent to your mobile number.',
      devOtp: otp,
    });
  } catch (err) {
    console.error('Signup send OTP error:', err.message);
    res.status(500).json({ message: 'Server error generating verification OTP.' });
  }
});

// 1b. SIGN UP - VERIFY MOBILE OTP: POST /api/auth/signup/verify-otp
router.post('/signup/verify-otp', (req, res) => {
  const cleanPhone = normalizePhone(req.body.phone);
  const otp = String(req.body.otp || '').trim();

  if (!/^\d{10}$/.test(cleanPhone) || !/^\d{6}$/.test(otp)) {
    return res.status(400).json({ message: 'Please enter a valid 10-digit mobile number and 6-digit OTP.' });
  }

  const record = signupOtpStore.get(cleanPhone);
  if (!record) {
    return res.status(400).json({ message: 'No OTP found. Please request a new OTP.' });
  }

  if (Date.now() > record.expiresAt) {
    signupOtpStore.delete(cleanPhone);
    return res.status(400).json({ message: 'OTP expired. Please request a new OTP.' });
  }

  if (record.otp !== otp) {
    return res.status(400).json({ message: 'Invalid OTP. Please check and try again.' });
  }

  record.verified = true;
  signupOtpStore.set(cleanPhone, record);
  res.json({ message: 'Mobile number verified successfully.' });
});

// 1c. SIGN UP: POST /api/auth/signup
router.post('/signup', async (req, res) => {
  const { username, email, phone, password, confirmPassword } = req.body;
  const cleanEmail = (email || '').trim().toLowerCase();
  const cleanPhone = normalizePhone(phone);

  if (!username || !cleanEmail || !phone || !password) {
    return res.status(400).json({ message: 'All fields are required.' });
  }

  if (!/^\d{10}$/.test(cleanPhone)) {
    return res.status(400).json({ message: 'Mobile number must be exactly 10 digits.' });
  }

  if (password.length < 8) {
    return res.status(400).json({ message: 'Password must be at least 8 characters long.' });
  }

  if (!/\d/.test(password)) {
    return res.status(400).json({ message: 'Password must include at least one number.' });
  }

  if (confirmPassword !== undefined && password !== confirmPassword) {
    return res.status(400).json({ message: 'Password and Confirm Password do not match.' });
  }

  // Mandatory mobile OTP check
  const otpRecord = signupOtpStore.get(cleanPhone);
  if (!otpRecord || !otpRecord.verified) {
    return res.status(400).json({ message: 'Please verify your mobile number with OTP before signing up.' });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 10);

    const result = await pool.query(
      `INSERT INTO users (username, email, phone, password_hash)
       VALUES ($1, $2, $3, $4)
       RETURNING id, username, email, phone`,
      [username.trim(), cleanEmail, cleanPhone, passwordHash]
    );

    signupOtpStore.delete(cleanPhone);

    const newUser = result.rows[0];
    const token = createToken(newUser);

    res.status(201).json({ token, user: newUser });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(400).json({ message: 'An account with this email or mobile number already exists.' });
    }
    console.error('Signup error:', err.message);
    res.status(500).json({ message: 'Server error during sign up.' });
  }
});
// 2. LOG IN (Email OR 10-digit Mobile Number): POST /api/auth/login
router.post('/login', async (req, res) => {
  const { email, identifier, password } = req.body;
  const loginValue = (identifier || email || '').trim();

  if (!loginValue || !password) {
    return res.status(400).json({ message: 'Email or mobile number and password are required.' });
  }

  const isPhone = /^\d+$/.test(loginValue.replace(/[\s\-+]/g, ''));
  const cleanPhone = normalizePhone(loginValue);

  if (isPhone && cleanPhone.length !== 10) {
    return res.status(400).json({ message: 'Mobile number must be exactly 10 digits.' });
  }

  try {
    const result = isPhone
      ? await pool.query(
          'SELECT id, username, email, phone, password_hash FROM users WHERE phone = $1',
          [cleanPhone]
        )
      : await pool.query(
          'SELECT id, username, email, phone, password_hash FROM users WHERE email = $1',
          [loginValue.toLowerCase()]
        );

    if (result.rows.length === 0) {
      return res.status(401).json({ message: 'Invalid email/mobile number or password.' });
    }

    const userRecord = result.rows[0];
    const isMatch = await bcrypt.compare(password, userRecord.password_hash);

    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email/mobile number or password.' });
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

// 3. FORGOT PASSWORD - GENERATE 6-DIGIT OTP: POST /api/auth/forgot-password/send-otp
router.post('/forgot-password/send-otp', async (req, res) => {
  const email = (req.body.email || '').trim().toLowerCase();

  if (!email) {
    return res.status(400).json({ message: 'Please enter your email address.' });
  }

  try {
    const result = await pool.query('SELECT id, email FROM users WHERE email = $1', [email]);
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'No account found with this email address.' });
    }

    const otp = String(Math.floor(100000 + Math.random() * 900000)); // 6 digits
    const expiresAt = Date.now() + 5 * 60 * 1000; // 5 minutes
    otpStore.set(email, { otp, expiresAt, verified: false });

    console.log(`[LOOMHOUSE OTP] Email: ${email} | OTP: ${otp}`);

    res.json({
      message: '6-digit OTP generated successfully.',
      ...(process.env.NODE_ENV !== 'production' ? { devOtp: otp } : {}),
    });
  } catch (err) {
    console.error('Send OTP error:', err.message);
    res.status(500).json({ message: 'Server error generating OTP.' });
  }
});

// 4. FORGOT PASSWORD - VERIFY 6-DIGIT OTP: POST /api/auth/forgot-password/verify-otp
router.post('/forgot-password/verify-otp', async (req, res) => {
  const email = (req.body.email || '').trim().toLowerCase();
  const otp = String(req.body.otp || '').trim();

  if (!email || !/^\d{6}$/.test(otp)) {
    return res.status(400).json({ message: 'Please enter a valid 6-digit OTP.' });
  }

  const record = otpStore.get(email);
  if (!record) {
    return res.status(400).json({ message: 'No OTP found. Please generate a new OTP.' });
  }

  if (Date.now() > record.expiresAt) {
    otpStore.delete(email);
    return res.status(400).json({ message: 'OTP expired. Please generate a new OTP.' });
  }

  if (record.otp !== otp) {
    return res.status(400).json({ message: 'Invalid OTP. Please check and try again.' });
  }

  record.verified = true;
  otpStore.set(email, record);
  res.json({ message: 'OTP verified successfully.' });
});

// 5. FORGOT PASSWORD - RESET PASSWORD: POST /api/auth/forgot-password/reset
router.post('/forgot-password/reset', async (req, res) => {
  const email = (req.body.email || '').trim().toLowerCase();
  const { newPassword } = req.body;

  if (!email || !newPassword || newPassword.length < 6) {
    return res.status(400).json({ message: 'New password must be at least 6 characters.' });
  }

  const record = otpStore.get(email);
  if (!record || !record.verified) {
    return res.status(400).json({ message: 'Please verify your OTP before resetting password.' });
  }

  try {
    const newHash = await bcrypt.hash(newPassword, 10);
    await pool.query('UPDATE users SET password_hash = $1 WHERE email = $2', [newHash, email]);
    otpStore.delete(email);
    res.json({ message: 'Password reset successfully. You can now log in.' });
  } catch (err) {
    console.error('Reset password error:', err.message);
    res.status(500).json({ message: 'Server error resetting password.' });
  }
});

// 6. UPDATE PROFILE: PUT /api/auth/profile (Protected)
router.put('/profile', verifyToken, async (req, res) => {
  const { username, email, phone } = req.body;
  const cleanPhone = normalizePhone(phone);

  if (!username || !email || !phone) {
    return res.status(400).json({ message: 'Username, email, and phone are required.' });
  }

  if (!/^\d{10}$/.test(cleanPhone)) {
    return res.status(400).json({ message: 'Mobile number must be exactly 10 digits.' });
  }

  try {
    const result = await pool.query(
      `UPDATE users
       SET username = $1, email = $2, phone = $3
       WHERE id = $4
       RETURNING id, username, email, phone`,
      [username.trim(), email.trim().toLowerCase(), cleanPhone, req.user.id]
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

// 7. CHANGE PASSWORD: PUT /api/auth/password (Protected)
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