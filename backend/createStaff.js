require('dotenv').config();
const bcrypt = require('bcrypt');
const pool = require('./db');

async function createStaff() {
  const name = 'Vijay Librarian';
  const email = 'vijay@library.com';
  const plainPassword = '87654321'; // change this to whatever you want
  const role = 'Head Librarian';
  const branch_id = null; // set a real branch_id later if you have one

  const password_hash = await bcrypt.hash(plainPassword, 10);

  const result = await pool.query(
    `INSERT INTO staff (name, email, password_hash, role, branch_id)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING staff_id, name, email, role`,
    [name, email, password_hash, role, branch_id]
  );

  console.log('Staff created:', result.rows[0]);
  pool.end();
}

createStaff();