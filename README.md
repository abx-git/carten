# Repository

Dieses Repository enthält zwei Web-Apps:

| Ordner | Beschreibung |
|--------|----------------|
| `/` (Root) | **Cards** — Karteikarten lokal im Browser |
| `g2/` | **g2** — Multiplayer-Karten per Raum-ID (Echtzeit) |

Details zu **g2** stehen in [g2/README.md](./g2/README.md).

**GitHub:** [abx-git/carten](https://github.com/abx-git/carten) — **Carten live:** [abx-git.github.io/carten](https://abx-git.github.io/carten/) (GitHub Pages). Mehrspieler-Server: [DEPLOY.md](./DEPLOY.md).

---

# Cards

**Cards** ist eine kleine Karteikarten-App: Stapel anlegen, Vorder- und Rückseiten pflegen und im Lernmodus üben. Alle Daten bleiben im Browser (`localStorage`) — kein Server, kein Login.

## Funktionen

- Mehrere Stapel mit Name und Beschreibung
- Karten hinzufügen und entfernen
- Lernmodus mit Umdrehen, „Gewusst“ / „Noch üben“ und zufälliger Reihenfolge
- Beim ersten Start ein Beispiel-Stapel (Deutsch → Englisch)

## Lokal starten

```bash
npm install
npm run dev
```

Die App läuft unter [http://127.0.0.1:3847](http://127.0.0.1:3847).

## Produktion

```bash
npm run build
npm start
```

## Technik

- [Next.js](https://nextjs.org/) (App Router)
- TypeScript, Tailwind CSS, [shadcn/ui](https://ui.shadcn.com/)