# Deploy LaRaib to Render

Total time: ~15 minutes once you've signed up for the three services below.

## What you'll need

- **GitHub account** (for code hosting) — you have this
- **Render account** — free signup at https://render.com (sign in with GitHub for one-click)
- **Cloudflare account** — free signup at https://cloudflare.com (for R2 object storage)

## Cost summary

| Service | Free tier | Paid |
|---|---|---|
| Render web service | Free (sleeps after 15 min idle, 30s cold start) | $7/mo for always-on (Starter) |
| Render Postgres | None — paid only | $7/mo (Basic 256MB) |
| Cloudflare R2 storage | 10 GB free | $0.015/GB after |

**Cheapest path to a working deploy: ~$7/mo** (Render Postgres only, free web service). You can swap Render Postgres for **Neon** (https://neon.tech, free 0.5GB tier) if you want truly $0 — instructions below.

---

## Step 1 — Push code to GitHub

You should already have your project on disk. From PowerShell, in the project folder:

```powershell
git init
git add .
git commit -m "Initial commit"
```

Then create an empty private repo at https://github.com/new (don't check any of the init checkboxes), and:

```powershell
git remote add origin https://github.com/<your-username>/laraib.git
git branch -M main
git push -u origin main
```

If git asks for a password, use a **Personal Access Token** from https://github.com/settings/tokens (classic, scope: `repo`).

---

## Step 2 — Set up Cloudflare R2 (5 min)

R2 is S3-compatible storage with **zero egress fees**. The free tier covers far more than you'll need at launch.

1. Go to https://dash.cloudflare.com → **R2 Object Storage** in the sidebar.
2. First-time users will need to add a payment method (R2 stays free up to 10GB, but Cloudflare requires billing setup).
3. Click **Create bucket**. Name: `laraib-media`. Click **Create bucket**.
4. In the R2 sidebar → **Manage R2 API Tokens** → **Create API token**.
   - Token name: `laraib-deploy`
   - Permissions: **Object Read & Write**
   - Specify bucket: `laraib-media`
   - TTL: forever
   - Click **Create API Token**
5. **Copy these three values to a notepad — you'll need them in Step 4:**
   - **Access Key ID**
   - **Secret Access Key**
   - **Endpoint** — looks like `https://<account-id>.r2.cloudflarestorage.com`

   You won't be able to see the secret again after closing this page.

---

## Step 3 — Create the Render service (3 min)

1. Go to https://dashboard.render.com.
2. Click **New +** (top right) → **Blueprint**.
3. **Connect a repository** → authorize GitHub access if asked → pick your `laraib` repo.
4. Render reads `render.yaml` from your repo and shows you what it'll create:
   - A web service (`laraib`)
   - A Postgres database (`laraib-db`)
5. Click **Apply**.

Render starts provisioning. The Postgres takes 1-2 minutes; the web service starts building. **The first build will fail** because the S3 env vars aren't set yet — that's expected.

---

## Step 4 — Add the R2 env vars (2 min)

1. In Render dashboard → click the **`laraib`** service (not the database).
2. Click **Environment** in the left sidebar.
3. You'll see the variables from `render.yaml`. Five of them say `Sync: false` — those need to be set:
   - `S3_ENDPOINT` → paste your R2 endpoint (`https://<account-id>.r2.cloudflarestorage.com`)
   - `S3_REGION` → `auto`
   - `S3_ACCESS_KEY_ID` → from your Cloudflare notepad
   - `S3_SECRET_ACCESS_KEY` → from your Cloudflare notepad
   - `S3_BUCKET` → `laraib-media`
4. Click **Save Changes**. Render redeploys automatically.

---

## Step 5 — Wait for the deploy

In the Render dashboard → **`laraib`** service → **Logs**.
You'll see (in this order):
```
==> Cloning from GitHub...
==> Running build command 'npm install && npm run build && npm run db:migrate'
   ... npm install output ...
   ... vite build output ...
   ... drizzle migrate output ...
==> Build successful 🎉
==> Starting service with 'npm start'
   [db] connected to Postgres
   serving on port 10000
==> Your service is live 🎉
```

Click the URL at the top of the page — something like `https://laraib-xxxx.onrender.com`. The app is live.

**Login:** `admin@laraib.com` / `Mafaz@9` (auto-seeded on first boot).

---

## Step 6 — (Optional) Custom domain

1. Render dashboard → **`laraib`** service → **Settings** → **Custom Domains** → **+ Add Custom Domain** → enter `laraibah.com`.
2. Render shows you a CNAME record. Add it at your DNS provider.
3. Once DNS resolves (1-30 min), Render auto-provisions HTTPS.
4. Update `APP_URL` env var to `https://laraibah.com` and redeploy so verification email links are correct.

---

## Step 7 — (Optional) Email & AI

For verification emails to actually send (instead of being logged to stdout):

1. Sign up at https://resend.com (free tier: 100 emails/day, 3k/mo).
2. Verify your domain in Resend (`laraibah.com`).
3. Get an API key from the dashboard.
4. In Render → `laraib` → Environment → add:
   - `RESEND_API_KEY` = `re_xxx`
   - `EMAIL_FROM` = `LaRaib <noreply@laraibah.com>`
5. Save. Render redeploys.

For AI features (bio writer, case study generator):
- `OPENAI_API_KEY` = `sk_xxx` from https://platform.openai.com/api-keys

---

## Going completely free (skip Render Postgres, use Neon)

If you don't want to pay for Render Postgres:

1. Go to https://neon.tech and sign up (free tier: 0.5GB, more than enough to start).
2. Create a project → copy the **connection string** (looks like `postgresql://user:pass@host/db?sslmode=require`).
3. In `render.yaml`, **delete** the `databases:` section entirely.
4. In `render.yaml`, change the `DATABASE_URL` env var from `fromDatabase:` to `sync: false`.
5. After deploying, in the Render dashboard → Environment → set `DATABASE_URL` to your Neon connection string.

The first deploy will fail because the schema isn't yet applied to Neon — run `npm run db:migrate` once locally with the Neon `DATABASE_URL` set, then trigger a manual redeploy on Render.

---

## Troubleshooting

**Build fails with "DATABASE_URL is not set"** during `db:migrate`
→ Make sure the Postgres database is fully provisioned before the web service builds. If using Neon, set `DATABASE_URL` env var manually in Render before the first deploy.

**App boots but media uploads return 500**
→ Check the S3 env vars. In Render → `laraib` service → Logs, look for the actual error. Most often: typo in the endpoint URL, or the API token lacks Read+Write permission on the bucket.

**Cold start is slow on free tier**
→ Render's free web tier sleeps after 15 minutes of no traffic; first request after that takes ~30 seconds. Upgrade to Starter ($7/mo) to keep it always-on.

**Need to roll back**
→ Render dashboard → service → Deploys → click any green deploy → **Redeploy**.

**Logs / metrics**
→ Render dashboard → service → Logs tab (live tail) and Metrics tab.

---

## What you've got

- Real Postgres with automatic backups
- Real S3-compatible storage on R2 (effectively free at small scale)
- HTTPS automatic
- Auto-deploy on every `git push origin main`
- Health check on `/`
- Logs, metrics, rollback in dashboard

Total cost at low traffic: **$7/mo** (Render Postgres only, free web service & R2 storage).
