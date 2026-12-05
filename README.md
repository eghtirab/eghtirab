# اغتراب (Eghtirab)

Arabic literary web app. Static front end (GitHub Pages) + Supabase (Postgres, Auth, Storage, row-level security).

- Site: https://ibraheemqaisi12.github.io/eghtirab/
- Admin: https://ibraheemqaisi12.github.io/eghtirab/admin (single admin login; writes enforced by RLS: only user ids in `public.admins`; public sign-up is disabled)
- Supabase project ref: bughdqqzisvmptllqkfi (the public publishable key in app.js is public by design; all writes are protected by RLS)

## Backup / export
- In the admin panel: "نسخة احتياطية (JSON)" downloads all texts, worlds, topics and settings.
- Supabase dashboard > Database > Backups, or `pg_dump` using the DB connection string (reset the DB password in Project Settings > Database).

## Ownership
Supabase project and this repo belong to the GitHub account ibraheemqaisi12. Supabase: Organization Settings > transfer project; GitHub: Settings > Transfer.

## Add the first admin
Public sign-up is disabled. Create the owner in Supabase Dashboard > Authentication > Users (Invite user), he sets his password from the email link, then run in Supabase SQL editor:
`insert into public.admins(user_id) select id from auth.users where email = 'OWNER_EMAIL';`
