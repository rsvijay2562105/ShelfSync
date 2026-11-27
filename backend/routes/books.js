const express = require('express');
const router = express.Router();
const pool = require('../db');
const { requireAuth, requireStaff } = require('../middleware/auth');

// GET all books
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT b.*,
        COUNT(bc.copy_id) FILTER (WHERE bc.status = 'available') AS available_copies,
        COUNT(bc.copy_id) AS total_copies
       FROM book b
       LEFT JOIN book_copy bc ON bc.book_id = b.book_id
       GROUP BY b.book_id
       ORDER BY b.book_id`
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch books' });
  }
});

// ADD a new book — staff only
router.post('/', requireAuth, requireStaff, async (req, res) => {
  const { isbn, title, year_published, genre, edition, publisher_id } = req.body;

  try {
    const result = await pool.query(
      `INSERT INTO book (isbn, title, year_published, genre, edition, publisher_id)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [isbn, title, year_published, genre, edition, publisher_id]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    if (err.code === '23505') {
      return res.status(400).json({ error: 'A book with this ISBN already exists' });
    }
    res.status(500).json({ error: 'Failed to add book' });
  }
});

// UPDATE a book — staff only
router.put('/:id', requireAuth, requireStaff, async (req, res) => {
  const { id } = req.params;
  const { isbn, title, year_published, genre, edition, publisher_id, status } = req.body;

  try {
    const result = await pool.query(
      `UPDATE book
       SET isbn = $1, title = $2, year_published = $3, genre = $4,
           edition = $5, publisher_id = $6, status = $7
       WHERE book_id = $8
       RETURNING *`,
      [isbn, title, year_published, genre, edition, publisher_id, status, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Book not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update book' });
  }
});

// DELETE a book — staff only
router.delete('/:id', requireAuth, requireStaff, async (req, res) => {
  const { id } = req.params;

  try {
    const result = await pool.query(
      'DELETE FROM book WHERE book_id = $1 RETURNING *',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Book not found' });
    }

    res.json({ message: 'Book deleted', book: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete book' });
  }
});



module.exports = router;