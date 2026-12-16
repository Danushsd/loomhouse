const pool = require('../db');

const STAFF_ROLES = ['Admin', 'Order staff', 'Warehouse', 'Support'];

function parsePermissions(raw) {
  if (!raw) return {};
  if (typeof raw === 'object') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

async function requireStaff(req, res, next) {
  try {
    const result = await pool.query(
      'SELECT id, username, email, role, is_active, permissions FROM users WHERE id = $1',
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ message: 'User account not found.' });
    }

    const staff = result.rows[0];
    if (!staff.is_active || !STAFF_ROLES.includes(staff.role)) {
      return res.status(403).json({ message: 'Access denied. Staff privileges required.' });
    }

    req.staff = {
      ...staff,
      permissions: parsePermissions(staff.permissions),
    };
    next();
  } catch (err) {
    console.error('Admin middleware error:', err.message);
    res.status(500).json({ message: 'Server error verifying staff access.' });
  }
}

function requirePermission(moduleKey) {
  return (req, res, next) => {
    if (!req.staff) {
      return res.status(403).json({ message: 'Staff context missing.' });
    }
    if (req.staff.role === 'Admin' || req.staff.permissions[moduleKey] === true) {
      return next();
    }
    return res.status(403).json({
      message: `Access denied. Missing '${moduleKey}' permission.`,
    });
  };
}

module.exports = { requireStaff, requirePermission };