require('dotenv').config();
const express = require('express');
const cors = require('cors');
const pool = require('./db');
const booksRouter = require('./routes/books');
const authRouter = require('./routes/auth');

const app = express();

app.use(cors());
app.use(express.json());

// Test route — just to confirm the server and database both work
app.get('/api/test', async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW()');
    res.json({ message: 'Database connected!', time: result.rows[0].now });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database connection failed' });
  }
});

app.use('/api/books', booksRouter);
app.use('/api/auth', authRouter);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

const authorsRouter = require('./routes/authors');
app.use('/api/authors', authorsRouter);

const publishersRouter = require('./routes/publishers');
app.use('/api/publishers', publishersRouter);

const copiesRouter = require('./routes/copies');
app.use('/api/copies', copiesRouter);

const transactionsRouter = require('./routes/transactions');
app.use('/api/transactions', transactionsRouter);

const branchesRouter = require('./routes/branches');
app.use('/api/branches', branchesRouter);

const staffRouter = require('./routes/staffroutes');
app.use('/api/staff', staffRouter);


const usersRouter = require('./routes/users');
app.use('/api/users', usersRouter);

const noticesRouter = require('./routes/notices');
app.use('/api/notices', noticesRouter);