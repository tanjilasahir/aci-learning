# Setting up ACI Learning

ACI Learning needs two things: a place to run (hosting) and a PostgreSQL database. Choose one of the two ways below. Way A needs no server knowledge. Way B keeps everything on ACI's own server, which IT may prefer because the system holds employee records.

Before you put real employees in, ask IT and HR which way they approve.

## Way A: Vercel with a hosted database

You need a GitHub account that holds this code and a Vercel account. Vercel's free Hobby plan is for personal, non-commercial use, so a company site needs a paid plan. Check the current price on their site. Button names can change a little over time.

1. **Import the code.** In Vercel choose *Add New, Project*, pick the `aci-learning` repository and press *Import*.
2. **Add two settings.** Open *Environment Variables* before you deploy and add:

   | Name | Value |
   |---|---|
   | `ADMIN_PASSWORD` | a strong password for the first account |
   | `CRON_SECRET` | any 30 or more random letters and numbers |

3. **Deploy.** The page will show an error until the database is connected. That is expected.
4. **Connect the database.** In the project open *Storage*, create a *Neon* Postgres database, choose the Singapore region and connect it to this project. Then check under *Settings, Environment Variables* that `DATABASE_URL` is listed. If you use Supabase or another provider, add `DATABASE_URL` yourself with its connection string (in Supabase, the *pooler* one).
5. **Deploy again.** Open *Deployments*, then the menu beside the newest one, then *Redeploy*. The tables, 25 courses and first account are created the first time someone opens the site.
6. **Sign in** with Staff ID `ADMIN` and your `ADMIN_PASSWORD`. You are asked to choose a new one.
7. **Use your own address.** In Vercel open *Settings, Domains*, add the address, and ask IT to create the DNS record shown. Add `APP_URL` with that address, such as `https://learning.example.com`, and redeploy.

Optional settings: `ANTHROPIC_API_KEY` turns on the AI assistant. `SKIP_DEMO_DATA` set to `1` before the first visit starts without sample employees.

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

### Locked out of the ADMIN account

`ADMIN_PASSWORD` is only used the first time the site starts. To get back in later, add a setting named `RESET_ADMIN_PASSWORD` with a new password of at least 12 characters and redeploy. Sign in as `ADMIN` with it, choose your own password, then delete the setting. Each value works once. Any lock-out ends too, and the reset is written to the activity log.

## For developers

Next.js (App Router), TypeScript, Tailwind and PostgreSQL. The schema is in `src/lib/schema.ts` and is applied on first start. Every change goes through `src/lib/actions/run.ts`, which checks the role on the server. Row level security is enabled on every table with no policies, so a public Supabase key can read nothing. For native iPhone and Android apps later, keep this server and add a token sign-in beside the cookie one in `src/lib/auth.ts`.

The opening film is rendered from `tools/drone` with `node tools/drone/render.js`.
