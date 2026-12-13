# Carten (g2)

Mobiler **Kartentisch** für mehrere Spieler: Ihr betretet denselben **Raumnamen** (kein verstecktes Passwort — nur ein gemeinsames Codewort), der Erste wählt das **Deck**, ein **Geber** verteilt Karten; danach legt jeder frei von der Hand auf den **offenen Stapel**. Restliche Karten liegen **verdeckt**; der Geber kann 1–n davon aufdecken.

## Ablauf

1. **Lobby:** Spielername + Raumname (z. B. `BERLIN`) — erster Besucher ist Gastgeber und kann das Kartendeck wählen.  
2. Ab **zwei Spielern:** Gastgeber startet → zufälliger **Geber**.  
3. **Geber:** Legt pro Spieler 1–13 Karten ab, Rest = verdeckter Stapel; optional Karten vom Stapel auf den offenen Stapel legen.  
4. **Spielen:** Jeder tippt Karten aus der Hand auf den offenen Stapel (ohne feste Kartenspiel-Regeln — ihr macht eure Hausregeln am Tisch).  

**Sitz-Token** (nur lokal) erlaubt Wiederverbinden im selben Raum. Raumzustand liegt im Server-RAM; leere Räume werden aufgeräumt, wenn niemand verbunden ist.

## Starten

```bash
cd g2
npm install
npm run dev
```

Standard: [http://127.0.0.1:3852](http://127.0.0.1:3852) (`PORT` und `HOST` per Umgebungsvariable).

## Struktur

| Pfad | Zweck |
|------|--------|
| `server.ts` | HTTP + Next.js + Socket.io |
| `server/room-store.ts` | Räume, Geber, Stapel, Spielzüge |
| `lib/cards/decks.ts` | Erweiterbare Deck-Registry |
| `components/game-table.tsx` | Tisch-UI (smartphone-first) |

## GitHub Pages

Statischer Build (wie in CI):

```bash
GITHUB_PAGES=true npm run build
```

Ausgabe in `out/` — siehe [DEPLOY.md](../DEPLOY.md) im Repo-Root.

## Produktion (mit Socket-Server)

```bash
npm run build
npm start
```