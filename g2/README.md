# g2

**g2** ist eine Online-Karten-SPA: Mehrere Spieler treten per **Raum-ID** einem Raum bei und spielen gemeinsam **Crazy Eights** in Echtzeit (WebSockets). Jeder Raum wählt ein **Kartendeck**; neue Decks legst du in `lib/cards/decks.ts` an.

## Ablauf

1. Lobby: Namen eingeben, Raum erstellen oder mit **Raum-ID + geheimem Raum-Token** beitreten  
2. Gastgeber wählt das Kartendeck (32 oder 52 Karten) und startet bei mindestens zwei Spielern  
3. Am Zug: passende Karte legen (Farbe oder Wert, 8 = Joker) oder ziehen  
4. Wer zuerst alle Karten abgelegt hat, gewinnt  

Jeder Raum hat einen **geheimen Join-Token** (vom Gastgeber weitergeben). Jeder Spieler erhält einen **Sitz-Token** nur für sich (lokal gespeichert) zum Wiederverbinden.

Raumzustand liegt im Server-Arbeitsspeicher; leere Räume werden entfernt, wenn niemand verbunden ist.

## Starten

```bash
cd g2
npm install
npm run dev
```

Standard: [http://127.0.0.1:3852](http://127.0.0.1:3852) (`PORT` und `HOST` sind per Umgebungsvariable änderbar).

## Struktur

| Pfad | Zweck |
|------|--------|
| `server.ts` | HTTP + Next.js + Socket.io |
| `server/room-store.ts` | Räume, Spieler, Spielzustand |
| `lib/cards/decks.ts` | Erweiterbare Deck-Registry |
| `lib/game/crazy-eights.ts` | Spielregeln |

## Produktion

```bash
npm run build
npm start
```