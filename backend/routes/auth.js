const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../db');

// REGISTER a new user (student/faculty)
router.post('/register', async (req, res) => {
  const { name, email, password, phone, address, user_type } = req.body;

  try {
    const password_hash = await bcrypt.hash(password, 10);

    const result = await pool.query(
      `INSERT INTO app_user (name, email, password_hash, phone, address, user_type)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING user_id, name, email, user_type`,
      [name, email, password_hash, phone, address, user_type]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    if (err.code === '23505') {
      return res.status(400).json({ error: 'Email already registered' });
    }
    res.status(500).json({ error: 'Registration failed' });
  }
});

// LOGIN for users
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    const result = await pool.query('SELECT * FROM app_user WHERE email = $1', [email]);
    const user = result.rows[0];

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = jwt.sign(
      { id: user.user_id, email: user.email, role: 'user' },
      process.env.JWT_SECRET,
      { expiresIn: '2h' }
    );

    res.json({ token, name: user.name, role: 'user' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Login failed' });
  }
});

// LOGIN for staff
router.post('/staff-login', async (req, res) => {
  const { email, password } = req.body;

  try {
    const result = await pool.query('SELECT * FROM staff WHERE email = $1', [email]);
    const staff = result.rows[0];

    if (!staff) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const match = await bcrypt.compare(password, staff.password_hash);
    if (!match) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = jwt.sign(
      { id: staff.staff_id, email: staff.email, role: 'staff' },
      process.env.JWT_SECRET,
      { expiresIn: '2h' }
    );

    res.json({ token, name: staff.name, role: 'staff' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Staff login failed' });
  }
});

module.exports = router;