CREATE TABLE users (
  id VARCHAR(255) PRIMARY KEY, -- Clerk user ID
  email VARCHAR(255) UNIQUE NOT NULL,
  role VARCHAR(50) DEFAULT 'member', -- 'admin', 'librarian', 'member'
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE books (
  id SERIAL PRIMARY KEY,
  title VARCHAR(500) NOT NULL,
  author VARCHAR(255) NOT NULL,
  isbn VARCHAR(20) UNIQUE,
  genre VARCHAR(100),
  description TEXT,
  cover_url VARCHAR(500),
  total_copies INTEGER DEFAULT 1,
  available_copies INTEGER DEFAULT 1,
  published_year INTEGER,
  ai_summary TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE checkouts (
  id SERIAL PRIMARY KEY,
  book_id INTEGER REFERENCES books(id) ON DELETE CASCADE,
  user_id VARCHAR(255) REFERENCES users(id),
  checked_out_at TIMESTAMP DEFAULT NOW(),
  due_date TIMESTAMP DEFAULT NOW() + INTERVAL '14 days',
  returned_at TIMESTAMP,
  status VARCHAR(50) DEFAULT 'active' -- 'active', 'returned', 'overdue'
);

CREATE TABLE waitlist (
  id SERIAL PRIMARY KEY,
  book_id INTEGER REFERENCES books(id) ON DELETE CASCADE,
  user_id VARCHAR(255) REFERENCES users(id),
  joined_at TIMESTAMP DEFAULT NOW()
);

-- Index for fast search
CREATE INDEX idx_books_title ON books USING gin(to_tsvector('english', title));
CREATE INDEX idx_books_author ON books USING gin(to_tsvector('english', author));
