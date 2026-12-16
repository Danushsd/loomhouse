require('dotenv').config();
const bcrypt = require('bcryptjs');
const pool = require('./db');

const FULL_PERMISSIONS = JSON.stringify({
  dashboard: true,
  products: true,
  categories: true,
  orders: true,
  inventory: true,
  employees: true,
  reports: true,
  settings: true,
});

async function seedOwner() {
  const name = process.env.OWNER_NAME || 'Loomhouse Owner';
  const email = (process.env.OWNER_EMAIL || 'owner@loomhouse.in').trim().toLowerCase();
  const password = process.env.OWNER_PASSWORD || 'Admin@1234';

  try {
    const passwordHash = await bcrypt.hash(password, 10);
    const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);

    if (existing.rows.length > 0) {
      await pool.query(
        `UPDATE users
         SET role = 'Admin', is_active = TRUE, staff_status = 'Active', permissions = $1
         WHERE email = $2`,
        [FULL_PERMISSIONS, email]
      );
      console.log(`Promoted existing account (${email}) to Admin.`);
    } else {
      await pool.query(
        `INSERT INTO users (username, email, phone, password_hash, role, is_active, staff_status, permissions)
         VALUES ($1, $2, $3, $4, 'Admin', TRUE, 'Active', $5)`,
        [name, email, '+91 90000 00000', passwordHash, FULL_PERMISSIONS]
      );
      console.log(`Created new Owner Admin account: ${email}`);
    }
  } catch (err) {
    console.error('Failed to seed owner:', err.message);
  } finally {
    await pool.end();
  }
}

seedOwner();