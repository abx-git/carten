export function mapCartenError(e: unknown): string {
  const code = e instanceof Error ? e.message : "UNKNOWN";
  const messages: Record<string, string> = {
    ROOM_NOT_FOUND: "Raum nicht gefunden — prüfe den Namen.",
    ROOM_FULL: "Der Raum ist voll (max. 6 Spieler).",
    GAME_STARTED:
      "Das Spiel läuft — nur bekannte Spieler können wieder einsteigen.",
    NOT_HOST: "Nur der Raum-Eröffner darf das.",
    NOT_DEALER: "Nur der Geber darf das.",
    NOT_LOBBY: "Das geht nur in der Wartephase.",
    NOT_DEALING: "Gerade ist niemand am Austeilen.",
    NOT_PLAYING: "Es läuft noch kein Spiel am Tisch.",
    NEED_PLAYERS: "Mindestens zwei Spieler nötig.",
    CARD_NOT_FOUND: "Diese Karte hast du nicht.",
    NOT_IN_ROOM: "Du bist in keinem Raum.",
    PLAYER_NOT_FOUND: "Spieler nicht gefunden.",
    DECK_TOO_SMALL: "Deck zu klein für diese Verteilung.",
    STOCK_EMPTY: "Der verdeckte Stapel ist leer.",
    INVALID_SEAT: "Wiedererkennung fehlgeschlagen — neuem Namen beitreten.",
    INVALID_ROOM_ID: "Raumname: 4–8 Buchstaben oder Ziffern.",
    RATE_LIMIT: "Zu viele neue Räume — bitte kurz warten.",
    TOO_MANY_ROOMS: "Server voll — später erneut versuchen.",
    INVALID_DECK: "Unbekanntes Kartendeck.",
    SUPABASE_NOT_CONFIGURED: "Supabase ist nicht konfiguriert.",
    BACKEND_ERROR: "Serverfehler — bitte erneut versuchen.",
  };
  return messages[code] ?? "Etwas ist schiefgelaufen.";
}