const express = require('express');
const router = express.Router();
const pool = require('../db');
const { requireAuth, requireStaff } = require('../middleware/auth');

router.get('/', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM branch ORDER BY branch_id');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch branches' });
  }
});

router.post('/', requireAuth, requireStaff, async (req, res) => {
  const { name, location, contact } = req.body;
  try {
    const result = await pool.query(
      'INSERT INTO branch (name, location, contact) VALUES ($1, $2, $3) RETURNING *',
      [name, location, contact]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to add branch' });
  }
});

router.put('/:id', requireAuth, requireStaff, async (req, res) => {
  const { id } = req.params;
  const { name, location, contact } = req.body;
  try {
    const result = await pool.query(
      'UPDATE branch SET name = $1, location = $2, contact = $3 WHERE branch_id = $4 RETURNING *',
      [name, location, contact, id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Branch not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update branch' });
  }
});

router.delete('/:id', requireAuth, requireStaff, async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query('DELETE FROM branch WHERE branch_id = $1 RETURNING *', [id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Branch not found' });
    res.json({ message: 'Branch deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete branch' });
  }
});

module.exports = router;