const express = require('express');
const router = express.Router();
const pool = require('../db');
const { requireAuth, requireStaff } = require('../middleware/auth');

router.get('/', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM author ORDER BY author_id');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch authors' });
  }
});

router.post('/', requireAuth, requireStaff, async (req, res) => {
  const { name, bio } = req.body;
  try {
    const result = await pool.query(
      'INSERT INTO author (name, bio) VALUES ($1, $2) RETURNING *',
      [name, bio]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to add author' });
  }
});

router.put('/:id', requireAuth, requireStaff, async (req, res) => {
  const { id } = req.params;
  const { name, bio } = req.body;
  try {
    const result = await pool.query(
      'UPDATE author SET name = $1, bio = $2 WHERE author_id = $3 RETURNING *',
      [name, bio, id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Author not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update author' });
  }
});

router.delete('/:id', requireAuth, requireStaff, async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query('DELETE FROM author WHERE author_id = $1 RETURNING *', [id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Author not found' });
    res.json({ message: 'Author deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete author' });
  }
});

module.exports = router;