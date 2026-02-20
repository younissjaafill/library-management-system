# Copilot Instructions — Library Management System

## Architecture Overview
Monorepo with two independent apps — no shared package manager root:
- **`client/`** — Vite 5 + React, Tailwind CSS v3, Clerk React, Axios
- **`server/`** — Node.js + Express (CommonJS), PostgreSQL via `pg`, Clerk Express, OpenAI

The server runs on port **4000**, the client on port **5173** (Vite default). They communicate exclusively through the REST API at `/api/*`.

## Dev Workflow
```bash
# Terminal 1 — backend
cd server && npm run dev        # nodemon index.js, hot-reloads on change

# Terminal 2 — frontend
cd client && npm run dev        # Vite HMR

# Run DB migration (no psql CLI needed — uses pg + dotenv)
cd server && node -e "
  const {Pool}=require('pg'); const fs=require('fs'); require('dotenv').config();
  const pool=new Pool({connectionString:process.env.DATABASE_URL,ssl:{rejectUnauthorized:false}});
  pool.query(fs.readFileSync('./db/schema.sql','utf8')).then(()=>{console.log('done');pool.end()});
"
```

## Authentication & Authorization Pattern
Every protected Express route uses a **three-middleware chain**:
```js
router.post('/', authenticate, syncUser, requireRole('admin', 'librarian'), handler)
```
- `authenticate` — Clerk session verification, attaches `req.auth.userId`
- `syncUser` — upserts the Clerk user into the local `users` table; sets `req.userRole` and `req.clerkUser`
- `requireRole(...roles)` — checks `user.publicMetadata.role` from Clerk

Roles (`admin`, `librarian`, `member`) live in **Clerk `publicMetadata`** as the source of truth. The local `users` table mirrors them but is never the authority — `syncUser` overwrites it on every request.

On the client, roles are read from `user?.publicMetadata?.role` via `useUser()`. Never assume a role from local state alone.

## API Client Pattern
All API calls go through `client/src/lib/api.js` (Axios instance). Use the `useApi()` hook — it wires the Clerk JWT interceptor:
```js
const api = useApi()              // inside any component
const { data } = await api.get('/api/books', { params })
```
Never import the Axios instance directly; always use `useApi()` so the Bearer token is attached.

## Database Conventions
- **No ORM** — raw parameterized SQL with `$1, $2` placeholders everywhere
- Pool singleton: `require('../db')` → `server/db/index.js`
- Transactions use manual `BEGIN` / `COMMIT` via `pool.query('BEGIN')`
- Schema source of truth: `server/db/schema.sql`
- SSL required: `ssl: { rejectUnauthorized: false }` on the Pool

## Error Handling
`express-async-errors` is loaded in `server/index.js` — all thrown errors in async route handlers bubble to the global handler automatically. Add `throw` or reject a promise; never call `next(err)` manually.

## AI Routes (`/api/ai`)
Three endpoints, all calling `gpt-4o-mini`:
- `POST /summarize/:bookId` — generates and **saves** summary to `books.ai_summary`
- `POST /recommend` — RAG-style: fetches up to 100 books from DB, sends full catalog as system context, returns `[{id, reason}]`
- `POST /chat` — stateless chat; client sends full `messages[]` history each request

## Key Environment Variables
Server (`server/.env`): `DATABASE_URL`, `CLIENT_URL`, `PORT`, `CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `OPENAI_API_KEY`, `AWS_*` / `S3_*` (for future cover image uploads to S3 bucket `athena-ai-leb`).  
Client (`client/.env`): `VITE_CLERK_PUBLISHABLE_KEY`, `VITE_API_URL`.

## File Map
```
server/
  index.js              # Express bootstrap, global error handler
  db/index.js           # pg Pool singleton
  db/schema.sql         # canonical DB schema + GIN indexes
  middleware/auth.js    # authenticate / syncUser / requireRole
  routes/books.js       # CRUD + search (public GET, auth POST/PUT/DELETE)
  routes/checkouts.js   # checkout, return, /my, /all
  routes/ai.js          # summarize, recommend, chat
  routes/users.js       # admin: list users, update Clerk role

client/src/
  lib/api.js            # Axios instance + interceptor setup
  hooks/useApi.js       # useApi() hook — always use this for requests
  components/Navbar.jsx # role-aware nav, UserButton
  pages/BooksPage.jsx   # catalog with search/filter/checkout
  pages/AdminPage.jsx   # tabbed: books CRUD, all checkouts, user roles
  pages/AIChatPage.jsx  # chat + parallel recommendations
```
