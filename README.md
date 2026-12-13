# Feed Guard (Shopify · Merchant Center Diagnose)

Automatischer **Prüf- und Reparatur-Prototyp** für Shopify-Händler: Erkennt Abweichungen zwischen **JSON-LD** im HTML, **sichtbarem Endpreis** und Pflichtfeldern für **Google Shopping** — Vorbereitung für Feed-/Theme-Korrekturen und spätere 301-Reparatur defekter URLs.

## MVP (dieses Repository)

- **Statische SPA** (Preact + Vite), hostbar auf **GitHub Pages**
- Keine Shopify-/Google-Secrets im Client — Abruf über konfigurierbaren **CORS-Proxy** / Serverless-Worker-URL
- **URL-Scanner**, JSON-LD-Parser, regelbasierter Prüf-Agent mit Merchant-Fehlercodes (`price_mismatch`, `availability_mismatch`, …)
- **Patch-Generator** mit kopierbarem JSON-LD-Soll-Snippet
- **Beispiel-Testfälle** für typische Theme-/Rabatt-App-Probleme
- **Demo-Ansicht** für künftige Shopify OAuth, Webhooks, Theme App Extension, Merchant API, 404-Redirects

Live (nach Pages-Aktivierung): **https://abx-git.github.io/carten/**

## Lokal entwickeln

```bash
npm install
npm run dev
```

GitHub-Pages-Build lokal:

```bash
GITHUB_PAGES=true npm run build
npm run preview
```

## CORS-Proxy

Shopify-Produktseiten blockieren direkte Browser-Requests von anderen Origins. In der App unter **CORS-Proxy** eine URL hinterlegen, z. B.:

- `https://api.allorigins.win/raw?url=` (Standard, nur für Tests)
- eigener **Cloudflare Worker** mit Platzhalter `{url}`

Optional in `.env` (nicht committen):

```
VITE_CORS_PROXY=https://dein-worker.example/?url={url}
```

## Vollversion (Roadmap)

- Shopify OAuth, Webhooks, Theme App Extension (App Embed)
- Google Merchant API (`productstatuses`)
- Automatische 301-Weiterleitungen bei 404-Produkt-URLs

**Handbuch (Demo-Liste → echte App-Architektur):** [docs/SHOPIFY-HANDBUCH.md](./docs/SHOPIFY-HANDBUCH.md)

## Lizenz

Privates Projekt — siehe Repository-Inhaber.
