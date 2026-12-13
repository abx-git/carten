# Deployment

Quellcode: [github.com/abx-git/carten](https://github.com/abx-git/carten)

## GitHub Pages + Supabase (empfohlen)

1. **Supabase** nach [g2/supabase/README.md](g2/supabase/README.md) einrichten (Migration + Edge Function `carten`).
2. GitHub-Variablen **`SUPABASE_URL`** und **`SUPABASE_ANON_KEY`** setzen.
3. **Pages** aktivieren (Settings → Pages → Source: GitHub Actions).

App-URL: **https://abx-git.github.io/carten/**

Mehrspieler läuft über Supabase (Postgres + Realtime + Edge Function), nicht über `github.io` selbst.

## Lokal

**Mit Supabase:** `g2/.env.local` mit URL + anon key, dann `cd g2 && npm run dev`.

**Ohne Supabase:** `cd g2 && npm run dev` — eingebauter Socket-Server auf Port 3852.

## Optional: Docker / Render

Legacy-Node-Server (`ghcr.io/abx-git/carten-g2`, `render.yaml`) nur nötig, wenn du **kein** Supabase nutzt.

## CI

- [`.github/workflows/pages.yml`](.github/workflows/pages.yml) — statischer Carten-Build für Pages  
- [`.github/workflows/ci.yml`](.github/workflows/ci.yml) — Builds  
- [`.github/workflows/publish-g2-container.yml`](.github/workflows/publish-g2-container.yml) — Docker (optional)