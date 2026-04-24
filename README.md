# Dhaka English Lab - Next.js + Supabase

This project is the backend-connected version of your English learning website, built with:

- Next.js App Router
- Supabase Postgres
- API Route Handlers for content CRUD

## Project Routes

- `/` - Public homepage (database-driven content)
- `/admin/login` - Admin login page
- `/admin` - Protected admin dashboard for editing course content and managing admissions
- `/api/content` - GET/PUT API for site content storage

## Setup

1. Copy environment file:

```bash
cp .env.example .env.local
```

2. Add your Supabase keys in `.env.local`:

```env
SUPABASE_URL=...
SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
ADMIN_USERNAME=your-admin-username
ADMIN_PASSWORD_HASH=pbkdf2:120000:sha256:your-salt-hex:your-hash-hex
# Optional fallback if hash is not set:
# ADMIN_PASSWORD=use-a-very-strong-password
ADMIN_SESSION_SECRET=use-a-long-random-secret-at-least-32-chars
```

Security notes for admin login:

- Never put real credentials in `.env.example`; keep real values only in `.env.local` or hosting secrets.
- Use a long random `ADMIN_SESSION_SECRET` and rotate credentials periodically.
- Login API uses rate limiting and temporary lockout for repeated failed attempts.
- Prefer `ADMIN_PASSWORD_HASH` over plain `ADMIN_PASSWORD`.

Generate admin password hash quickly:

```bash
npm run admin:hash -- "YourStrongPassword"
```

Then copy the output to `.env.local` as `ADMIN_PASSWORD_HASH=...`.

3. Run SQL schema in Supabase SQL Editor:

- `supabase/schema.sql`

4. Start development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Backend Design

- `site_content` table stores the whole website content as `jsonb`.
- `src/app/api/content/route.ts` handles read/write operations.
- `src/lib/content-repository.ts` provides server data access with fallback defaults.

## Notes

- If Supabase env vars are missing, the homepage falls back to default content so UI still works.
- Admin dashboard saves directly to Supabase through the API route.
