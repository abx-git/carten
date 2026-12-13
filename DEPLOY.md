# Deployment (GitHub)

Quellcode: [github.com/abx-git/carten](https://github.com/abx-git/carten)

## Was automatisch läuft

Bei jedem Push auf `main` startet **GitHub Actions**:

- **CI** — baut die Karteikarten-App (Root) und **Carten** (`g2/`).
- **Container** — baut ein Docker-Image und legt es unter  
  `ghcr.io/abx-git/carten-g2:latest` ab (GitHub Container Registry).

## Carten (`g2`) öffentlich hosten

`g2` braucht einen **Node-Prozess mit WebSockets** (kein reines GitHub Pages).

### Option A — Render (empfohlen, gratis Tier)

1. [Render Dashboard](https://dashboard.render.com/) → **New** → **Blueprint**.
2. Repository `abx-git/carten` verbinden.
3. `render.yaml` im Repo wird erkannt; Service **carten-g2** deployen.
4. Öffentliche URL kopieren (z. B. `https://carten-g2.onrender.com`).

### Option B — Docker überall

```bash
docker pull ghcr.io/abx-git/carten-g2:latest
docker run --rm -p 3852:3852 -e PORT=3852 ghcr.io/abx-git/carten-g2:latest
```

Auf PaaS (Railway, Fly.io, etc.): Root-Verzeichnis `g2`, Build per `g2/Dockerfile`,  
`HOST=0.0.0.0`, `PORT` vom Anbieter setzen lassen.

## Grok Build

Die private Vorschau **https://g2.apps.grok.bot** wird weiter aus dem Cursor-Repo gebaut  
und ist unabhängig von GitHub Actions. Beide können parallel laufen.

## Cards (Root) lokal / statisch

Die Karteikarten-App im Repo-Root ist rein clientseitig (`localStorage`).  
Für Produktion: `npm run build && npm start` im Root, oder eigener Static-Host nach `next build`.