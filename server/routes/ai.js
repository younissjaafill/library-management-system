const router = require('express').Router();
const OpenAI = require('openai');
const db = require('../db');
const { authenticate, syncUser } = require('../middleware/auth');

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// Generate AI summary for a book and save it
router.post('/summarize/:bookId', authenticate, syncUser, async (req, res) => {
  const book = await db.query('SELECT * FROM books WHERE id = $1', [req.params.bookId]);
  if (!book.rows[0]) return res.status(404).json({ error: 'Not found' });
  const { title, author, description } = book.rows[0];

  const completion = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [{
      role: 'user',
      content: `Write a concise 2-3 sentence library catalog summary for the book "${title}" by ${author}. ${description ? `Description: ${description}` : ''} Focus on who would enjoy this book.`
    }]
  });

  const summary = completion.choices[0].message.content;
  await db.query('UPDATE books SET ai_summary = $1 WHERE id = $2', [summary, req.params.bookId]);
  res.json({ summary });
});

// AI-powered book recommendations
router.post('/recommend', authenticate, syncUser, async (req, res) => {
  const { prompt } = req.body;
  // Get all books from DB to feed context
  const books = await db.query('SELECT id, title, author, genre, ai_summary FROM books LIMIT 100');
  const bookList = books.rows.map(b => `ID:${b.id} | ${b.title} by ${b.author} | ${b.genre || ''} | ${b.ai_summary || ''}`).join('\n');

  const completion = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      {
        role: 'system',
        content: `You are a helpful library assistant. Here are the available books:\n${bookList}\n\nRecommend books from this list based on the user's request. Return a JSON array of book IDs and reasons: [{"id": 1, "reason": "..."}]`
      },
      { role: 'user', content: prompt }
    ]
  });

  const text = completion.choices[0].message.content;
  const jsonMatch = text.match(/\[[\s\S]*\]/);
  const recommendations = jsonMatch ? JSON.parse(jsonMatch[0]) : [];

  // Fetch actual book data
  if (recommendations.length) {
    const ids = recommendations.map(r => r.id);
    const result = await db.query('SELECT * FROM books WHERE id = ANY($1)', [ids]);
    const enriched = recommendations.map(r => ({
      ...result.rows.find(b => b.id === r.id),
      reason: r.reason
    })).filter(Boolean);
    return res.json(enriched);
  }
  res.json([]);
});

// AI chat assistant for the library
router.post('/chat', authenticate, syncUser, async (req, res) => {
  const { messages } = req.body; // Full conversation history

  const completion = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      {
        role: 'system',
        content: 'You are a friendly library assistant. Help users find books, understand genres, get reading recommendations, and answer questions about library policies (14-day checkout periods, no renewals currently). Be concise and helpful.'
      },
      ...messages
    ]
  });

  res.json({ reply: completion.choices[0].message.content });
});

module.exports = router;
