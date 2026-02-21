-- ============================================================
-- Library Management System — Database Schema (PostgreSQL)
-- ============================================================

-- 1. Users (synced from Clerk on first authenticated request)
CREATE TABLE IF NOT EXISTS users (
  id         VARCHAR(255) PRIMARY KEY,            -- Clerk user ID
  email      VARCHAR(255) UNIQUE NOT NULL,
  role       VARCHAR(50)  DEFAULT 'member',       -- 'admin' | 'librarian' | 'member'
  created_at TIMESTAMP    DEFAULT NOW()
);

-- 2. Books catalog
CREATE TABLE IF NOT EXISTS books (
  id               SERIAL        PRIMARY KEY,
  title            VARCHAR(500)  NOT NULL,
  author           VARCHAR(255)  NOT NULL,
  isbn             VARCHAR(20)   UNIQUE,
  genre            VARCHAR(100),
  description      TEXT,
  cover_url        VARCHAR(500),
  total_copies     INTEGER       DEFAULT 1,
  available_copies INTEGER       DEFAULT 1,
  published_year   INTEGER,
  ai_summary       TEXT,
  created_at       TIMESTAMP     DEFAULT NOW(),
  updated_at       TIMESTAMP     DEFAULT NOW()
);

-- 3. Checkouts (borrows)
--    Borrow plans: '2_weeks' ($2), '1_month' ($5), '2_months' ($9), '3_months' ($12)
CREATE TABLE IF NOT EXISTS checkouts (
  id              SERIAL        PRIMARY KEY,
  book_id         INTEGER       NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  user_id         VARCHAR(255)  NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  borrow_period   VARCHAR(20)   DEFAULT '2_weeks',
  price           NUMERIC(10,2) DEFAULT 2.00,
  checked_out_at  TIMESTAMP     DEFAULT NOW(),
  due_date        TIMESTAMP     DEFAULT NOW() + INTERVAL '14 days',
  returned_at     TIMESTAMP,
  status          VARCHAR(50)   DEFAULT 'active'   -- 'active' | 'returned' | 'overdue'
);

-- 4. Waitlist (when no copies are available)
CREATE TABLE IF NOT EXISTS waitlist (
  id        SERIAL       PRIMARY KEY,
  book_id   INTEGER      NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  user_id   VARCHAR(255) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  joined_at TIMESTAMP    DEFAULT NOW(),
  UNIQUE (book_id, user_id)
);

-- 5. Cart (items pending checkout confirmation)
CREATE TABLE IF NOT EXISTS cart (
  id            SERIAL        PRIMARY KEY,
  user_id       VARCHAR(255)  NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  book_id       INTEGER       NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  borrow_period VARCHAR(20)   NOT NULL DEFAULT '2_weeks',
  price         NUMERIC(10,2) NOT NULL DEFAULT 2.00,
  added_at      TIMESTAMP     DEFAULT NOW(),
  UNIQUE (user_id, book_id)
);

-- ============================================================
-- Indexes
-- ============================================================

-- Full-text search on title and author
CREATE INDEX IF NOT EXISTS idx_books_title  ON books USING gin(to_tsvector('english', title));
CREATE INDEX IF NOT EXISTS idx_books_author ON books USING gin(to_tsvector('english', author));

-- Fast lookups for active checkouts per user / book
CREATE INDEX IF NOT EXISTS idx_checkouts_user   ON checkouts(user_id);
CREATE INDEX IF NOT EXISTS idx_checkouts_book   ON checkouts(book_id);
CREATE INDEX IF NOT EXISTS idx_checkouts_status ON checkouts(status);

-- Cart lookups per user
CREATE INDEX IF NOT EXISTS idx_cart_user ON cart(user_id);
