const express = require('express');
const router = express.Router();
const pool = require('../db');
const { requireAuth, requireStaff } = require('../middleware/auth');

// GET all staff — staff only (internal info)
router.get('/', requireAuth, requireStaff, async (req, res) => {
  try {
    const result = await pool.query('SELECT staff_id, name, email, role, branch_id FROM staff ORDER BY staff_id');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch staff' });
  }
});

// ADD a new staff member — staff only (you creating colleagues' accounts)
router.post('/', requireAuth, requireStaff, async (req, res) => {
  const { name, email, password, role, branch_id } = req.body;
  try {
    const password_hash = await bcrypt.hash(password, 10);
    const result = await pool.query(
      `INSERT INTO staff (name, email, password_hash, role, branch_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING staff_id, name, email, role`,
      [name, email, password_hash, role, branch_id]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(400).json({ error: 'Email already registered' });
    res.status(500).json({ error: 'Failed to add staff' });
  }
});

const bcrypt = require('bcrypt');

// GET / UPDATE the logged-in staff member's own profile
router.get('/me', requireAuth, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT staff_id, name, email, role, branch_id FROM staff WHERE staff_id = $1',
      [req.user.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Staff not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

router.put('/me', requireAuth, async (req, res) => {
  const { name, email, password } = req.body;
  try {
    let result;
    if (password) {
      const password_hash = await bcrypt.hash(password, 10);
      result = await pool.query(
        'UPDATE staff SET name = $1, email = $2, password_hash = $3 WHERE staff_id = $4 RETURNING staff_id, name, email, role',
        [name, email, password_hash, req.user.id]
      );
    } else {
      result = await pool.query(
        'UPDATE staff SET name = $1, email = $2 WHERE staff_id = $3 RETURNING staff_id, name, email, role',
        [name, email, req.user.id]
      );
    }
    res.json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(400).json({ error: 'Email already in use' });
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

module.exports = router;