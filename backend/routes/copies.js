const express = require('express');
const router = express.Router();
const pool = require('../db');
const { requireAuth, requireStaff } = require('../middleware/auth');

// GET all copies of a specific book
router.get('/book/:book_id', async (req, res) => {
  const { book_id } = req.params;
  try {
    const result = await pool.query(
      'SELECT * FROM book_copy WHERE book_id = $1 ORDER BY copy_id',
      [book_id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch copies' });
  }
});

// ADD a new copy — staff only
router.post('/', requireAuth, requireStaff, async (req, res) => {
  const { book_id, branch_id, condition } = req.body;
  try {
    const result = await pool.query(
      `INSERT INTO book_copy (book_id, branch_id, condition)
       VALUES ($1, $2, $3) RETURNING *`,
      [book_id, branch_id, condition]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to add copy' });
  }
});

// UPDATE a copy's status/condition — staff only
router.put('/:id', requireAuth, requireStaff, async (req, res) => {
  const { id } = req.params;
  const { status, condition, branch_id } = req.body;
  try {
    const result = await pool.query(
      `UPDATE book_copy SET status = $1, condition = $2, branch_id = $3
       WHERE copy_id = $4 RETURNING *`,
      [status, condition, branch_id, id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Copy not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update copy' });
  }
});


// GET all available copies (with book title) — staff only
router.get('/available', requireAuth, requireStaff, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT bc.copy_id, b.title
       FROM book_copy bc
       JOIN book b ON bc.book_id = b.book_id
       WHERE bc.status = 'available'
       ORDER BY b.title`
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch available copies' });
  }
});

module.exports = router;