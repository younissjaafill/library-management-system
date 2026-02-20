/**
 * Seed script — fetches 10 real books from Open Library (free, wide coverage)
 * and inserts them into the books table with cover images.
 *
 * Usage:  node db/seed-books.js
 */

require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

// Well-known ISBNs — Open Library has full coverage for all of these
const BOOKS = [
  { isbn: '9780439708180', fallbackGenre: 'Fantasy' },         // Harry Potter & the Sorcerer's Stone
  { isbn: '9780743273565', fallbackGenre: 'Fiction' },         // The Great Gatsby
  { isbn: '9780062316097', fallbackGenre: 'History' },         // Sapiens
  { isbn: '9780441013593', fallbackGenre: 'Science Fiction' }, // Dune
  { isbn: '9780345391803', fallbackGenre: 'Science Fiction' }, // The Hitchhiker's Guide to the Galaxy
  { isbn: '9780735211292', fallbackGenre: 'Non-Fiction' },     // Atomic Habits
  { isbn: '9780061935466', fallbackGenre: 'Fiction' },         // To Kill a Mockingbird
  { isbn: '9780451524935', fallbackGenre: 'Fiction' },         // 1984
  { isbn: '9780062315007', fallbackGenre: 'Fiction' },         // The Alchemist
  { isbn: '9780553380163', fallbackGenre: 'Science' },         // A Brief History of Time
];

async function fetchOpenLibrary(isbn) {
  const url = `https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Open Library request failed: ${res.status}`);
  const data = await res.json();
  const book = data[`ISBN:${isbn}`];
  if (!book) throw new Error(`Not found in Open Library: ISBN ${isbn}`);
  return book;
}

function buildCoverUrl(isbn, olData) {
  if (olData.cover?.large)  return olData.cover.large;
  if (olData.cover?.medium) return olData.cover.medium;
  return `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg`;
}

async function insertBook(client, isbn, olBook, fallbackGenre) {
  const existing = await client.query('SELECT id FROM books WHERE isbn = $1', [isbn]);
  if (existing.rows.length > 0) {
    console.log(`  skip (exists): ${olBook.title}`);
    return null;
  }

  const title        = olBook.title || 'Unknown Title';
  const author       = (olBook.authors || []).map(a => a.name).join(', ') || 'Unknown Author';
  const genre        = olBook.subjects?.[0]?.name || fallbackGenre;
  const description  = olBook.excerpts?.[0]?.text || null;
  const cover_url    = buildCoverUrl(isbn, olBook);
  const published_year = olBook.publish_date
    ? parseInt(olBook.publish_date.match(/\d{4}/)?.[0]) || null
    : null;

  const result = await client.query(
    `INSERT INTO books
       (title, author, isbn, genre, description, cover_url, total_copies, available_copies, published_year)
     VALUES ($1,$2,$3,$4,$5,$6,3,3,$7)
     RETURNING id, title`,
    [title, author, isbn, genre, description, cover_url, published_year]
  );
  return result.rows[0];
}

async function main() {
  const client = await pool.connect();
  try {
    console.log('Starting seed — Open Library…\n');
    for (const { isbn, fallbackGenre } of BOOKS) {
      try {
        process.stdout.write(`ISBN ${isbn} … `);
        const olBook = await fetchOpenLibrary(isbn);
        process.stdout.write(`"${olBook.title}" … `);
        const inserted = await insertBook(client, isbn, olBook, fallbackGenre);
        if (inserted) console.log(`inserted [${inserted.id}]`);
      } catch (err) {
        console.error(`ERROR: ${err.message}`);
      }
      await new Promise(r => setTimeout(r, 250));
    }
    console.log('\nDone!');
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch(err => { console.error(err); process.exit(1); });
