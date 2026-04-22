# Dhaka English Lab

English / IELTS learning site: static marketing pages, optional admin editor, and a **Next.js** app.

**Repository:** [github.com/advanceseoacademy/dhakaenglishlab](https://github.com/advanceseoacademy/dhakaenglishlab)

## What’s in this repo

| Path | Purpose |
|------|--------|
| `index.html`, `styles.css`, `script.js`, `site-data.js` | Static homepage + content |
| `admin/` | Standalone admin UI for `site-data`-style content |
| `assets/` | Shared assets (e.g. logo) |
| `next-app/` | Next.js site (App Router), `/admin`, `/api/content` |

## Next.js app

```bash
cd next-app
npm install
npm run dev    # http://localhost:3000
npm run build
npm run lint
```

Optional Supabase / env is configured in `next-app` if you use hosted content (see `next-app/README.md` and env examples there).

## Git

```bash
git add -A
git commit -m "Describe change"
git push origin main
```
