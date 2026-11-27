// seed.js — resets the catalog (author, publisher, book, book_author, book_copy)
// and fills it with a large sample dataset. Does NOT touch app_user, staff,
// branch, or transaction, so your logins and history stay intact.
//
// Run once from your backend folder:  node seed.js

require('dotenv').config();
const pool = require('./db');
const seedData = require('./seedData');

async function seed() {
  console.log('Clearing existing catalog data...');

  // Order matters: clear child tables before parent tables (foreign keys)
  await pool.query('DELETE FROM transaction'); // loans reference book_copy
  await pool.query('DELETE FROM book_copy');
  await pool.query('DELETE FROM book_author');
  await pool.query('DELETE FROM book');
  await pool.query('DELETE FROM author');
  await pool.query('DELETE FROM publisher');

  console.log('Inserting authors...');
  const authorIdByName = {};
  for (const a of seedData.authors) {
    const result = await pool.query(
      'INSERT INTO author (name, bio) VALUES ($1, $2) RETURNING author_id',
      [a.name, a.bio]
    );
    authorIdByName[a.name] = result.rows[0].author_id;
  }

  console.log('Inserting publishers...');
  const publisherIdByName = {};
  for (const p of seedData.publishers) {
    const result = await pool.query(
      'INSERT INTO publisher (name, address) VALUES ($1, $2) RETURNING pub_id',
      [p.name, p.address]
    );
    publisherIdByName[p.name] = result.rows[0].pub_id;
  }

  console.log(`Inserting ${seedData.books.length} books (this takes a minute)...`);
  let count = 0;
  for (const b of seedData.books) {
    const publisherId = publisherIdByName[b.publisher] || null;
    const authorId = authorIdByName[b.author] || null;

    const isbn = '978' + String(Math.floor(1000000000 + Math.random() * 8999999999));

    const bookResult = await pool.query(
      `INSERT INTO book (isbn, title, year_published, genre, edition, status, publisher_id)
       VALUES ($1, $2, $3, $4, $5, 'available', $6)
       RETURNING book_id`,
      [isbn, b.title, b.year, b.genre, b.edition, publisherId]
    );
    const bookId = bookResult.rows[0].book_id;

    if (authorId) {
      await pool.query(
        'INSERT INTO book_author (book_id, author_id) VALUES ($1, $2)',
        [bookId, authorId]
      );
    }

    for (let i = 0; i < b.copies; i++) {
      await pool.query(
        `INSERT INTO book_copy (book_id, branch_id, condition, status)
         VALUES ($1, NULL, 'good', 'available')`,
        [bookId]
      );
    }

    count++;
    if (count % 100 === 0) console.log(`  ...${count} books inserted`);
  }

  console.log(`Done. Inserted ${seedData.authors.length} authors, ${seedData.publishers.length} publishers, ${seedData.books.length} books.`);
  pool.end();
}

seed().catch(err => {
  console.error('Seeding failed:', err);
  pool.end();
});
