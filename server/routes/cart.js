const router = require('express').Router();
const db = require('../db');
const { authenticate, syncUser } = require('../middleware/auth');

// Borrow period → days/price map (single source of truth on the server)
const BORROW_PLANS = {
  '2_weeks': { days: 14,  price: 2.00  },
  '1_month':  { days: 30,  price: 5.00  },
  '2_months': { days: 60,  price: 9.00  },
  '3_months': { days: 90,  price: 12.00 },
};

// GET /api/cart  — returns current user's cart with book details
router.get('/', authenticate, syncUser, async (req, res) => {
  const result = await db.query(
    `SELECT c.id, c.book_id, c.borrow_period, c.price, c.added_at,
            b.title, b.author, b.cover_url, b.available_copies
     FROM cart c
     JOIN books b ON b.id = c.book_id
     WHERE c.user_id = $1
     ORDER BY c.added_at ASC`,
    [req.auth.userId]
  );
  res.json(result.rows);
});

// POST /api/cart/add  — add or update a book in the cart
router.post('/add', authenticate, syncUser, async (req, res) => {
  const { bookId, borrowPeriod } = req.body;
  const userId = req.auth.userId;

  if (!BORROW_PLANS[borrowPeriod]) {
    return res.status(400).json({ error: 'Invalid borrow period' });
  }
  const { price } = BORROW_PLANS[borrowPeriod];

  // Check the book exists
  const book = await db.query('SELECT * FROM books WHERE id = $1', [bookId]);
  if (!book.rows[0]) return res.status(404).json({ error: 'Book not found' });

  // Upsert: if already in cart, update the period/price
  const result = await db.query(
    `INSERT INTO cart (user_id, book_id, borrow_period, price)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (user_id, book_id)
     DO UPDATE SET borrow_period = EXCLUDED.borrow_period, price = EXCLUDED.price, added_at = NOW()
     RETURNING *`,
    [userId, bookId, borrowPeriod, price]
  );
  res.status(201).json(result.rows[0]);
});

// DELETE /api/cart/remove/:bookId
router.delete('/remove/:bookId', authenticate, syncUser, async (req, res) => {
  await db.query(
    'DELETE FROM cart WHERE user_id = $1 AND book_id = $2',
    [req.auth.userId, req.params.bookId]
  );
  res.json({ success: true });
});

// POST /api/cart/checkout  — confirms all cart items → creates checkouts, clears cart
router.post('/checkout', authenticate, syncUser, async (req, res) => {
  const userId = req.auth.userId;

  const cartItems = await db.query(
    `SELECT c.*, b.title, b.author, b.available_copies
     FROM cart c JOIN books b ON b.id = c.book_id
     WHERE c.user_id = $1`,
    [userId]
  );

  if (cartItems.rows.length === 0) {
    return res.status(400).json({ error: 'Cart is empty' });
  }

  // Validate availability for all items upfront
  const unavailable = cartItems.rows.filter(item => item.available_copies < 1);
  if (unavailable.length > 0) {
    return res.status(409).json({
      error: 'Some books are unavailable',
      unavailable: unavailable.map(i => ({ bookId: i.book_id, title: i.title })),
    });
  }

  await db.query('BEGIN');
  const checkouts = [];
  for (const item of cartItems.rows) {
    const plan = BORROW_PLANS[item.borrow_period] || BORROW_PLANS['2_weeks'];
    const co = await db.query(
      `INSERT INTO checkouts (book_id, user_id, borrow_period, price, due_date)
       VALUES ($1, $2, $3, $4, NOW() + ($5 || ' days')::INTERVAL)
       RETURNING *`,
      [item.book_id, userId, item.borrow_period, item.price, plan.days]
    );
    await db.query(
      'UPDATE books SET available_copies = available_copies - 1 WHERE id = $1',
      [item.book_id]
    );
    checkouts.push({ ...co.rows[0], title: item.title, author: item.author });
  }
  // Clear the cart
  await db.query('DELETE FROM cart WHERE user_id = $1', [userId]);
  await db.query('COMMIT');

  res.status(201).json({ checkouts });
});

module.exports = router;
