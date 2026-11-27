const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const pool = require('../db');
const { requireAuth, requireStaff } = require('../middleware/auth');

// SEARCH / LIST users — staff only
router.get('/', requireAuth, requireStaff, async (req, res) => {
  const { search } = req.query;
  try {
    let result;
    if (search) {
      result = await pool.query(
        `SELECT user_id, name, email, phone, address, user_type, join_date
         FROM app_user
         WHERE name ILIKE $1 OR email ILIKE $1
         ORDER BY user_id`,
        [`%${search}%`]
      );
    } else {
      result = await pool.query(
        `SELECT user_id, name, email, phone, address, user_type, join_date
         FROM app_user ORDER BY user_id`
      );
    }
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// GET / UPDATE the logged-in user's own profile
router.get('/me', requireAuth, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT user_id, name, email, phone, address, user_type FROM app_user WHERE user_id = $1',
      [req.user.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'User not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

// GET one user's detail — staff only
router.get('/:id', requireAuth, requireStaff, async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query(
      `SELECT user_id, name, email, phone, address, user_type, join_date
       FROM app_user WHERE user_id = $1`,
      [id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'User not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

// EDIT a user's profile fields — staff can edit anyone, a user can edit only themselves
router.put('/:id', requireAuth, async (req, res) => {
  if (req.user.role !== 'staff' && req.user.id != req.params.id) {
    return res.status(403).json({ error: 'You can only edit your own profile' });
  }
  const { id } = req.params;
  const { name, email, phone, address, user_type, password } = req.body;
  try {
    let result;
    if (password) {
      const password_hash = await bcrypt.hash(password, 10);
      result = await pool.query(
        `UPDATE app_user SET name = $1, email = $2, phone = $3, address = $4, user_type = $5, password_hash = $6
         WHERE user_id = $7
         RETURNING user_id, name, email, phone, address, user_type`,
        [name, email, phone, address, user_type, password_hash, id]
      );
    } else {
      result = await pool.query(
        `UPDATE app_user SET name = $1, email = $2, phone = $3, address = $4, user_type = $5
         WHERE user_id = $6
         RETURNING user_id, name, email, phone, address, user_type`,
        [name, email, phone, address, user_type, id]
      );
    }
    if (result.rows.length === 0) return res.status(404).json({ error: 'User not found' });
    res.json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(400).json({ error: 'Email already in use' });
    res.status(500).json({ error: 'Failed to update user' });
  }
});

module.exports = router;