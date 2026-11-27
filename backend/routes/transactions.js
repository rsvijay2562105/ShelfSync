const express = require('express');
const router = express.Router();
const pool = require('../db');
const { requireAuth, requireStaff } = require('../middleware/auth');

// ISSUE a book to a user — staff only
router.post('/issue', requireAuth, requireStaff, async (req, res) => {
  const { user_id, copy_id, due_date } = req.body;

  try {
    // check the copy is actually available
    const copyCheck = await pool.query('SELECT status FROM book_copy WHERE copy_id = $1', [copy_id]);
    if (copyCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Copy not found' });
    }
    if (copyCheck.rows[0].status !== 'available') {
      return res.status(400).json({ error: 'This copy is not available' });
    }

    const result = await pool.query(
      `INSERT INTO transaction (user_id, copy_id, staff_id, due_date)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [user_id, copy_id, req.user.id, due_date]
    );

    await pool.query(`UPDATE book_copy SET status = 'borrowed' WHERE copy_id = $1`, [copy_id]);

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to issue book' });
  }
});

// RETURN a book — staff only
router.put('/return/:trans_id', requireAuth, requireStaff, async (req, res) => {
  const { trans_id } = req.params;

  try {
    const transResult = await pool.query('SELECT * FROM transaction WHERE trans_id = $1', [trans_id]);
    if (transResult.rows.length === 0) {
      return res.status(404).json({ error: 'Transaction not found' });
    }
    const trans = transResult.rows[0];

    const today = new Date();
    const due = new Date(trans.due_date);
    let fine = 0;
    if (today > due) {
      const daysLate = Math.ceil((today - due) / (1000 * 60 * 60 * 24));
      fine = daysLate * 5; // ₹5 per day late, adjust as you like
    }

    const result = await pool.query(
      `UPDATE transaction SET return_date = CURRENT_DATE, fine_amount = $1
       WHERE trans_id = $2 RETURNING *`,
      [fine, trans_id]
    );

    await pool.query(`UPDATE book_copy SET status = 'available' WHERE copy_id = $1`, [trans.copy_id]);

    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to return book' });
  }
});

// GET the logged-in user's own transaction history
router.get('/my-loans', requireAuth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT t.*, b.title FROM transaction t
       JOIN book_copy bc ON t.copy_id = bc.copy_id
       JOIN book b ON bc.book_id = b.book_id
       WHERE t.user_id = $1 AND t.return_date IS NULL
       ORDER BY t.due_date ASC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch your loans' });
  }
});

// GET all transactions with unpaid fines — staff only
router.get('/pending-fines', requireAuth, requireStaff, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT t.trans_id, t.fine_amount, t.due_date, u.name AS user_name, b.title
       FROM transaction t
       JOIN app_user u ON t.user_id = u.user_id
       JOIN book_copy bc ON t.copy_id = bc.copy_id
       JOIN book b ON bc.book_id = b.book_id
       WHERE t.fine_amount > 0
       ORDER BY t.fine_amount DESC`
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch pending fines' });
  }
});

// GET full transaction history — staff only
router.get('/', requireAuth, requireStaff, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT t.*, u.name AS user_name, b.title
       FROM transaction t
       JOIN app_user u ON t.user_id = u.user_id
       JOIN book_copy bc ON t.copy_id = bc.copy_id
       JOIN book b ON bc.book_id = b.book_id
       ORDER BY t.trans_id DESC`
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch transactions' });
  }
});

// GET all currently active (unreturned) loans — staff only
router.get('/active', requireAuth, requireStaff, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT t.trans_id, t.due_date, t.issue_date, u.name AS user_name, b.title
       FROM transaction t
       JOIN app_user u ON t.user_id = u.user_id
       JOIN book_copy bc ON t.copy_id = bc.copy_id
       JOIN book b ON bc.book_id = b.book_id
       WHERE t.return_date IS NULL
       ORDER BY t.due_date ASC`
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch active loans' });
  }
});

// GET all transactions with unpaid fines — staff only
router.get('/pending-fines', requireAuth, requireStaff, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT t.trans_id, t.fine_amount, t.due_date, u.name AS user_name, b.title
       FROM transaction t
       JOIN app_user u ON t.user_id = u.user_id
       JOIN book_copy bc ON t.copy_id = bc.copy_id
       JOIN book b ON bc.book_id = b.book_id
       WHERE t.fine_amount > 0
       ORDER BY t.fine_amount DESC`
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch pending fines' });
  }
});

// GET full transaction history — staff only
router.get('/', requireAuth, requireStaff, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT t.*, u.name AS user_name, b.title
       FROM transaction t
       JOIN app_user u ON t.user_id = u.user_id
       JOIN book_copy bc ON t.copy_id = bc.copy_id
       JOIN book b ON bc.book_id = b.book_id
       ORDER BY t.trans_id DESC`
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch transactions' });
  }
});

// GET one user's full transaction history — staff only
router.get('/user/:user_id', requireAuth, async (req, res) => {
  if (req.user.role !== 'staff' && req.user.id != req.params.user_id) {
    return res.status(403).json({ error: 'You can only view your own history' });
  }
  const { user_id } = req.params;
  try {
    const result = await pool.query(
      `SELECT t.*, b.title
       FROM transaction t
       JOIN book_copy bc ON t.copy_id = bc.copy_id
       JOIN book b ON bc.book_id = b.book_id
       WHERE t.user_id = $1
       ORDER BY t.trans_id DESC`,
      [user_id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch user history' });
  }
});

module.exports = router;