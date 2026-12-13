# Supabase-Backend für Carten

Carten speichert Tischzustand in **Postgres** und nutzt **Realtime** + eine **Edge Function** für Spielzüge. Die GitHub-Pages-App spricht nur mit Supabase (kein eigener Node-Server nötig).

## 1. Projekt anlegen

1. [supabase.com](https://supabase.com) → neues Projekt.
2. Unter **Project Settings → API** notieren:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public** key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`

## 2. Datenbank

Im **SQL Editor** die Migration ausführen:

`supabase/migrations/20251213180000_carten.sql`

(Oder mit CLI: `supabase db push` im Ordner `g2`.)

## 3. Edge Function deployen

```bash
cd g2
npx supabase login
npx supabase link --project-ref <DEIN_PROJECT_REF>
npx supabase functions deploy carten --no-verify-jwt
```

`SUPABASE_URL` und `SUPABASE_SERVICE_ROLE_KEY` werden in der Cloud automatisch gesetzt.

`--no-verify-jwt` erlaubt Aufrufe mit dem **anon key** (Raumzugang über Sitz-Token in der Function, nicht über Supabase Auth).

## 4. GitHub Pages

Repo **Settings → Secrets and variables → Actions → Variables**:

| Variable | Wert |
|----------|------|
| `SUPABASE_URL` | Project URL |
| `SUPABASE_ANON_KEY` | anon public key |

Der Workflow mappt sie auf `NEXT_PUBLIC_*` beim Build.

## 5. Lokal

Datei `g2/.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
```

```bash
cd g2
npm run dev
```

Ohne diese Variablen startet `npm run dev` weiterhin den **lokalen Socket-Server** (`server.ts`).