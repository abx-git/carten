# Deployment

Quellcode: [github.com/abx-git/carten](https://github.com/abx-git/carten)

## GitHub Pages (Carten-UI)

Die **Weboberfläche** von Carten (`g2`) wird bei jedem Push auf `main` gebaut und unter **GitHub Pages** veröffentlicht:

**https://abx-git.github.io/carten/**

Der Workflow ist [`.github/workflows/pages.yml`](.github/workflows/pages.yml). GitHub Pages liefert nur **statische Dateien** — kein Node, keine WebSockets auf `github.io` selbst.

### Mehrspieler aktivieren

1. **Server** einmal hosten (Docker-Image aus CI: `ghcr.io/abx-git/carten-g2:latest`, oder Render-Blueprint `render.yaml`).
2. Im GitHub-Repo **Settings → Secrets and variables → Actions → Variables** die Variable **`SOCKET_URL`** setzen (z. B. `https://carten-g2.onrender.com`, ohne Slash am Ende).
3. Workflow **Deploy GitHub Pages** erneut ausführen (Push auf `main` oder manuell unter Actions).

Die gebaute Seite verbindet sich dann mit diesem Server für Echtzeit-Spiel.

### Lokal mit Server

```bash
cd g2
npm install
npm run dev
```

## Optional: nur Server (ohne Pages)

```bash
docker pull ghcr.io/abx-git/carten-g2:latest
docker run --rm -p 3852:3852 -e PORT=3852 ghcr.io/abx-git/carten-g2:latest
```

## Karteikarten (Repo-Root)

Die App im Repo-Root (`Cards`) ist rein lokal im Browser — für GitHub Pages ist nicht vorgesehen; lokal: `npm run dev` im Root.

## CI

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) baut Root und `g2` bei jedem Push.  
[`.github/workflows/publish-g2-container.yml`](.github/workflows/publish-g2-container.yml) pusht das Docker-Image nach GHCR.