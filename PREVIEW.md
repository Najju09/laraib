# Preview LaRaib locally

Run the full app on your computer in under 2 minutes.
**No external services required** — no Postgres, no S3, no email provider.

## Requirements

- **Node.js 20 or later** ([download](https://nodejs.org))
- That's it.

## Run it

```bash
unzip LaRaib-Map-QR-improved.zip
cd LaRaib-Map-QR
npm install
npm run preview
```

When you see `serving on port 5050`, open **http://localhost:5050** in your browser.

## What "preview mode" does

Preview mode is enabled automatically when `PREVIEW_MODE=true`:

| Component | Production | Preview mode |
|---|---|---|
| Database | Postgres via `DATABASE_URL` | **PGlite** (embedded Postgres in-process). Data persists in `./.preview-data/pgdata/` |
| File uploads | S3 / R2 / etc. | **Local disk** under `./.preview-data/uploads/`, served by the Node server |
| Sessions | Postgres-backed (`connect-pg-simple`) | **In-memory** (lost on restart) |
| Email (verification, etc.) | Resend API | **Logged to console** so you can copy verification links |
| AI features | OpenAI API | Disabled unless `OPENAI_API_KEY` is set |

The schema is created automatically on first run via the SQL files in `./migrations/`. Demo data is seeded automatically.

## Demo accounts (already seeded)

- **Admin**: `admin@laraib.com` / `Mafaz@9`
- Or click "Sign up" to create your own account. Watch the terminal — the verification link will be printed there.

## Reset the preview data

```bash
rm -rf .preview-data
```

Then run `npm run preview` again — fresh database, no uploaded files.

## Use a different port

```bash
PORT=3000 npm run preview
```

## Try the new media features

1. Sign in as admin (above).
2. Open your portfolio editor.
3. Drag-and-drop several images into a section, or click **Add media**.
4. Watch the per-file upload progress in the button.
5. Drag the tiles to reorder them.
6. Click any tile to open the new full-screen lightbox.
7. Try the keyboard: ← / → / `+` / `-` / `0` / `Esc`.
8. View the public portfolio (the eye icon) and see the new gallery layout.

---

When you're ready to deploy for real, see `MEDIA_CHANGES.md` and `.env.example` for the production env vars you'll need (Postgres connection, S3 credentials, Resend API key, etc.).
