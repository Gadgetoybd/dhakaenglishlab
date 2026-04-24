# Data-Safe Deploy Checklist

Use this checklist before every production deploy to avoid data loss.

## 1) Environment Variables (Vercel)

Confirm these are set correctly in **Production**:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `ADMIN_USERNAME`
- `ADMIN_PASSWORD_HASH` (or `ADMIN_PASSWORD`)
- `ADMIN_SESSION_SECRET`
- `STUDENT_SESSION_SECRET`

Rules:

- Always point to the same production Supabase project.
- Never expose `SUPABASE_SERVICE_ROLE_KEY` in client code.

## 2) Database Safety Rules

Before applying schema changes:

- Do not run destructive SQL in production:
  - `DROP TABLE`
  - `TRUNCATE`
  - mass `DELETE` without strict `WHERE`
- Prefer additive changes:
  - add table
  - add column
  - add index
- Keep a rollback note for each migration.

## 3) Pre-Deploy Data Health Check

Run in Supabase SQL Editor:

```sql
select count(*) as admissions_count from admissions;
select count(*) as student_users_count from student_users;
select count(*) as live_courses_count from live_courses;
select count(*) as newsletter_count from newsletter_subscriptions;
```

If counts are unexpectedly `0`, stop deploy and verify env/project mapping.

## 4) Backup and Export

Before major updates:

- Ensure Supabase backups are enabled.
- Export critical data as CSV from admin panel:
  - student registrations
  - newsletter subscribers
- Keep timestamped backup notes.

## 5) Post-Deploy Verification

After deploy, verify these flows:

- Home page loads
- Admin login works
- Student registration works
- Student login/dashboard works
- Admission submit works
- Admin dashboard shows existing records (not empty unexpectedly)

## 6) Emergency Recovery Plan

If data appears missing:

1. Check Vercel env values (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`).
2. Confirm app points to correct Supabase project ref.
3. Run table count queries in Supabase.
4. Restore from backup if actual data loss occurred.

---

Owner note:

- Never rotate production keys without updating Vercel immediately.
- Always redeploy after env changes.
