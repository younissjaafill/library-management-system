const router = require('express').Router();
const db = require('../db');
const { authenticate, syncUser } = require('../middleware/auth');

const BORROW_PLANS = {
  '2_weeks': { days: 14,  price: 2.00  },
  '1_month':  { days: 30,  price: 5.00  },
  '2_months': { days: 60,  price: 9.00  },
  '3_months': { days: 90,  price: 12.00 },
};

// Checkout a book (direct, not via cart)
router.post('/checkout/:bookId', authenticate, syncUser, async (req, res) => {
  const { bookId } = req.params;
  const userId = req.auth.userId;
  const borrowPeriod = req.body.borrowPeriod || '2_weeks';
  const plan = BORROW_PLANS[borrowPeriod] || BORROW_PLANS['2_weeks'];

  const book = await db.query('SELECT * FROM books WHERE id = $1', [bookId]);
  if (!book.rows[0]) return res.status(404).json({ error: 'Book not found' });
  if (book.rows[0].available_copies < 1) {
    // Add to waitlist
    await db.query(
      'INSERT INTO waitlist (book_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
      [bookId, userId]
    );
    return res.status(409).json({ error: 'No copies available. Added to waitlist.' });
  }

  await db.query('BEGIN');
  const checkout = await db.query(
    `INSERT INTO checkouts (book_id, user_id, borrow_period, price, due_date)
     VALUES ($1, $2, $3, $4, NOW() + ($5 || ' days')::INTERVAL)
     RETURNING *`,
    [bookId, userId, borrowPeriod, plan.price, plan.days]
  );
  await db.query(
    'UPDATE books SET available_copies = available_copies - 1 WHERE id = $1',
    [bookId]
  );
  await db.query('COMMIT');
  res.status(201).json(checkout.rows[0]);
});

// Return a book
router.post('/return/:checkoutId', authenticate, syncUser, async (req, res) => {
  const checkout = await db.query(
    'SELECT * FROM checkouts WHERE id = $1 AND user_id = $2',
    [req.params.checkoutId, req.auth.userId]
  );
  if (!checkout.rows[0]) return res.status(404).json({ error: 'Checkout not found' });

  await db.query('BEGIN');
  await db.query(
    `UPDATE checkouts SET status='returned', returned_at=NOW() WHERE id = $1`,
    [req.params.checkoutId]
  );
  await db.query(
    'UPDATE books SET available_copies = available_copies + 1 WHERE id = $1',
    [checkout.rows[0].book_id]
  );
  await db.query('COMMIT');
  res.json({ success: true });
});

// Get my checkouts
router.get('/my', authenticate, syncUser, async (req, res) => {
  const result = await db.query(
    `SELECT c.*, b.title, b.author, b.cover_url,
      CASE WHEN c.due_date < NOW() AND c.status = 'active' THEN true ELSE false END as overdue
     FROM checkouts c JOIN books b ON c.book_id = b.id
     WHERE c.user_id = $1 ORDER BY c.checked_out_at DESC`,
    [req.auth.userId]
  );
  res.json(result.rows);
});

// Get all checkouts (librarian/admin)
router.get('/all', authenticate, syncUser, async (req, res) => {
  if (!['admin', 'librarian'].includes(req.userRole)) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  const result = await db.query(
    `SELECT c.*, b.title, b.author, u.email,
      CASE WHEN c.due_date < NOW() AND c.status = 'active' THEN true ELSE false END as overdue
     FROM checkouts c 
     JOIN books b ON c.book_id = b.id
     JOIN users u ON c.user_id = u.id
     ORDER BY c.checked_out_at DESC`
  );
  res.json(result.rows);
});

module.exports = router;
