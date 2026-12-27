# Setting up ACI Learning

ACI Learning needs two things: a place to run (hosting) and a PostgreSQL database. Choose one of the two ways below. Way A needs no server knowledge. Way B keeps everything on ACI's own server, which IT may prefer because the system holds employee records.

Before you put real employees in, ask IT and HR which way they approve.

## Way A: Vercel with a hosted database

You need a GitHub account, a Vercel account and a Neon or Supabase account. Vercel's free Hobby plan is for personal, non-commercial use, so a company site needs a paid plan. Check the current prices on their sites.

1. **Put the code on GitHub.** Create a private repository and upload this folder.
2. **Create the database.** In Neon or Supabase, create a project in a region near Bangladesh, such as Singapore. Copy the connection string that starts with `postgres://` or `postgresql://`. In Supabase, copy the *pooler* one.
3. **Create the site.** In Vercel choose *Add New, Project* and pick the GitHub repository. Do not press Deploy yet.
4. **Add the settings.** Open *Environment Variables* and add:

   | Name | Value |
   |---|---|
   | `DATABASE_URL` | the connection string from step 2 |
   | `ADMIN_PASSWORD` | a strong password for the first account |
   | `CRON_SECRET` | any long random text |
   | `APP_URL` | the site's address, such as `https://learning.example.com` |
   | `ANTHROPIC_API_KEY` | optional, for the AI assistant |
   | `SKIP_DEMO_DATA` | optional, `1` to start without sample employees |

5. **Deploy.** Press Deploy. The tables, 25 courses and first account are created the first time someone opens the site.
6. **Sign in** with Staff ID `ADMIN` and your `ADMIN_PASSWORD`. You are asked to choose a new one.
7. **Use your own address.** In Vercel open *Settings, Domains*, add the address, and ask IT to create the DNS record shown. Update `APP_URL` and redeploy.

Vercel limits each upload to about 4 MB. Host longer videos on YouTube (unlisted) or Vimeo and paste the link. Share larger documents by link.

## Way B: ACI's own server with Docker

For IT. Needs Docker with Compose and a reverse proxy that provides HTTPS.

```bash
cp .env.example .env
```

Fill in `ADMIN_PASSWORD`, `DB_PASSWORD`, `CRON_SECRET` and `APP_URL`. Set `MAX_UPLOAD_MB` to what you need.

```bash
docker compose up -d --build
```

Point the reverse proxy at `127.0.0.1:3000`, and have it pass `X-Forwarded-Host` and `X-Forwarded-Proto` and allow bodies as large as `MAX_UPLOAD_MB`. The site must use HTTPS: browsers refuse the camera without it, and sign-in cookies are only sent over it.

Add a daily job for reminders:

```bash
curl -fsS -H "Authorization: Bearer YOUR_CRON_SECRET" https://learning.example.com/api/cron
```

Back up the database every day:

```bash
docker compose exec -T db pg_dump -U postgres aci > aci-backup.sql
```

## Trying it on one computer

Needs Node.js 22. No database is needed: records are saved in the `data` folder.

```bash
npm install
```

```bash
npm run build
```

```bash
npm run demo
```

Open http://localhost:3000. The sign-in page lists the sample accounts. This demo mode is for trying the system only. Never set `DEMO_MODE` on the real site.

## Before launch

- Settings, Remove demo data.
- Upload the ACI Formulations logo, which was not among the files supplied.
- Replace the demonstration video in each course and add real examinations.
- Have HR and legal approve the privacy notice. Saving camera pictures is off until a Super Admin turns it on.
- Check that YouTube plays on the office network.
- Turn on database backups. Everything is in the database, uploaded files included.
- Create a second Super Admin, so one lost password does not lock everyone out.

## If something goes wrong

| What you see | What to do |
|---|---|
| "ADMIN_PASSWORD is not set" in the logs | Add it in the hosting settings and redeploy |
| "DATABASE_URL is not set" in the logs | Add the connection string and redeploy |
| Camera button does nothing | The site must use https:// and the person must allow the camera |
| The video says it will not play here | The video's owner has blocked embedding, or the network blocks YouTube |
| Assistant says it is not switched on | Add `ANTHROPIC_API_KEY` and turn it on in Settings |

## For developers

Next.js (App Router), TypeScript, Tailwind and PostgreSQL. The schema is in `src/lib/schema.ts` and is applied on first start. Every change goes through `src/lib/actions/run.ts`, which checks the role on the server. Row level security is enabled on every table with no policies, so a public Supabase key can read nothing. For native iPhone and Android apps later, keep this server and add a token sign-in beside the cookie one in `src/lib/auth.ts`.

The opening film is rendered from `tools/drone` with `node tools/drone/render.js`.
