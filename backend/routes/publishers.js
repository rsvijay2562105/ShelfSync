const express = require('express');
const router = express.Router();
const pool = require('../db');
const { requireAuth, requireStaff } = require('../middleware/auth');

router.get('/', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM publisher ORDER BY pub_id');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch publishers' });
  }
});

router.post('/', requireAuth, requireStaff, async (req, res) => {
  const { name, address } = req.body;
  try {
    const result = await pool.query(
      'INSERT INTO publisher (name, address) VALUES ($1, $2) RETURNING *',
      [name, address]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to add publisher' });
  }
});

router.put('/:id', requireAuth, requireStaff, async (req, res) => {
  const { id } = req.params;
  const { name, address } = req.body;
  try {
    const result = await pool.query(
      'UPDATE publisher SET name = $1, address = $2 WHERE pub_id = $3 RETURNING *',
      [name, address, id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Publisher not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update publisher' });
  }
});

router.delete('/:id', requireAuth, requireStaff, async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query('DELETE FROM publisher WHERE pub_id = $1 RETURNING *', [id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Publisher not found' });
    res.json({ message: 'Publisher deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete publisher' });
  }
});

module.exports = router;