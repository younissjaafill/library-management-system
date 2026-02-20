const router = require('express').Router();
const db = require('../db');
const { authenticate, requireRole, syncUser } = require('../middleware/auth');

// GET all books with search
router.get('/', async (req, res) => {
  const { q, genre, available } = req.query;
  let query = `SELECT b.*, 
    (SELECT COUNT(*) FROM checkouts WHERE book_id = b.id AND status = 'active') as active_checkouts
    FROM books b WHERE 1=1`;
  const params = [];

  if (q) {
    params.push(`%${q}%`);
    query += ` AND (title ILIKE $${params.length} OR author ILIKE $${params.length} OR isbn ILIKE $${params.length})`;
  }
  if (genre) {
    params.push(genre);
    query += ` AND genre = $${params.length}`;
  }
  if (available === 'true') {
    query += ` AND available_copies > 0`;
  }

  query += ` ORDER BY created_at DESC`;
  const result = await db.query(query, params);
  res.json(result.rows);
});

// GET search external books via Big Book API (admin/librarian only)
router.get('/external/search', authenticate, syncUser, requireRole('admin', 'librarian'), async (req, res) => {
  const { q } = req.query;
  if (!q || !q.trim()) return res.json({ books: [] });

  const url = `https://api.bigbookapi.com/search-books?query=${encodeURIComponent(q)}&number=12&group-results=true&api-key=${process.env.BOOK_API}`;
  const response = await fetch(url);
  if (!response.ok) return res.status(502).json({ error: 'Big Book API error', status: response.status });
  const data = await response.json();

  // Flatten grouped results (each group is an array of editions)
  const books = (data.books || []).map(group => {
    const b = Array.isArray(group) ? group[0] : group;
    return {
      id: b.id,
      title: b.title,
      subtitle: b.subtitle || '',
      cover_url: b.image || '',
      authors: (b.authors || []).map(a => a.name),
      rating: b.rating?.average ?? null,
    };
  });
  res.json({ available: data.available || 0, books });
});

// GET full book details from Big Book API by external id (admin/librarian only)
router.get('/external/:bookApiId', authenticate, syncUser, requireRole('admin', 'librarian'), async (req, res) => {
  const url = `https://api.bigbookapi.com/${req.params.bookApiId}?api-key=${process.env.BOOK_API}`;
  const response = await fetch(url);
  if (!response.ok) return res.status(502).json({ error: 'Big Book API error', status: response.status });
  const b = await response.json();

  res.json({
    title: b.title || '',
    subtitle: b.subtitle || '',
    author: (b.authors || []).map(a => a.name).join(', '),
    isbn: b.isbn13 || b.isbn || '',
    cover_url: b.image || '',
    description: b.description || '',
    genre: b.genres?.[0] || '',
    published_year: b.publish_date ? new Date(b.publish_date).getFullYear() : '',
    rating: b.rating?.average ?? null,
  });
});

// GET single book
router.get('/:id', async (req, res) => {
  const result = await db.query(
    `SELECT b.*, 
      json_agg(json_build_object('user_id', c.user_id, 'due_date', c.due_date)) 
        FILTER (WHERE c.id IS NOT NULL) as active_borrowers
     FROM books b
     LEFT JOIN checkouts c ON b.id = c.book_id AND c.status = 'active'
     WHERE b.id = $1 GROUP BY b.id`,
    [req.params.id]
  );
  if (!result.rows[0]) return res.status(404).json({ error: 'Book not found' });
  res.json(result.rows[0]);
});

// POST create book (admin/librarian only)
router.post('/', authenticate, syncUser, requireRole('admin', 'librarian'), async (req, res) => {
  const { title, author, isbn, genre, description, cover_url, total_copies, published_year } = req.body;
  const result = await db.query(
    `INSERT INTO books (title, author, isbn, genre, description, cover_url, total_copies, available_copies, published_year)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$7,$8) RETURNING *`,
    [title, author, isbn, genre, description, cover_url, total_copies || 1, published_year]
  );
  res.status(201).json(result.rows[0]);
});

// PUT update book (admin/librarian only)
router.put('/:id', authenticate, syncUser, requireRole('admin', 'librarian'), async (req, res) => {
  const { title, author, isbn, genre, description, cover_url, total_copies, published_year } = req.body;
  const result = await db.query(
    `UPDATE books SET title=$1, author=$2, isbn=$3, genre=$4, description=$5, 
     cover_url=$6, total_copies=$7, published_year=$8, updated_at=NOW()
     WHERE id=$9 RETURNING *`,
    [title, author, isbn, genre, description, cover_url, total_copies, published_year, req.params.id]
  );
  res.json(result.rows[0]);
});

// DELETE book (admin only)
router.delete('/:id', authenticate, syncUser, requireRole('admin'), async (req, res) => {
  await db.query('DELETE FROM books WHERE id = $1', [req.params.id]);
  res.json({ success: true });
});

module.exports = router;
