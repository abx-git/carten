import type { Server, Socket } from "socket.io";
import type { ClientToServerEvents } from "@/lib/socket-events";
import { parseDeckId } from "@/lib/cards/decks";
import { assertRoomCreateAllowed, clearRateLimit } from "@/server/rate-limit";
import { normalizeRoomId } from "@/server/room-id";
import { generateRoomCode, projectRoom, roomStore } from "@/server/room-store";

function emitError(socket: Socket, message: string) {
  socket.emit("room:error", message);
}

function broadcastRoom(io: Server, roomId: string) {
  const room = roomStore.getRoom(roomId);
  if (!room) return;
  for (const player of room.players) {
    if (!player.socketId) continue;
    const state = projectRoom(room, player.id);
    io.to(player.socketId).emit("room:state", state);
  }
}

function withPlayer(socket: Socket) {
  return roomStore.lookupSocket(socket.id);
}

function leaveSocketRooms(socket: Socket) {
  for (const room of socket.rooms) {
    if (room !== socket.id) socket.leave(room);
  }
}

export function registerSocketHandlers(io: Server) {
  io.on("connection", (socket) => {
    socket.on(
      "room:enter",
      (payload: ClientToServerEvents["room:enter"] extends (
        p: infer P,
      ) => void
        ? P
        : never) => {
        try {
          const roomId = normalizeRoomId(
            payload.roomId.trim() || generateRoomCode(),
          );
          if (!payload.seatToken && !roomStore.getRoom(roomId)) {
            assertRoomCreateAllowed(socket.id);
          }
          const deckId = payload.deckId
            ? parseDeckId(payload.deckId)
            : "french-52";
          const { room, player } = roomStore.enterRoom(
            roomId,
            payload.playerName,
            deckId,
            payload.seatToken,
          );

          leaveSocketRooms(socket);
          roomStore.attachSocket(roomId, player.id, socket.id);
          socket.join(roomId);
          socket.emit("room:joined", {
            roomId,
            seatToken: player.seatToken,
          });
          broadcastRoom(io, roomId);
        } catch (e) {
          emitError(socket, mapError(e));
        }
      },
    );

    socket.on("room:set-deck", (payload) => {
      try {
        const link = withPlayer(socket);
        if (!link) throw new Error("NOT_IN_ROOM");
        roomStore.setDeck(link.roomId, link.playerId, payload.deckId);
        broadcastRoom(io, link.roomId);
      } catch (e) {
        emitError(socket, mapError(e));
      }
    });

    socket.on("game:begin-dealing", () => {
      try {
        const link = withPlayer(socket);
        if (!link) throw new Error("NOT_IN_ROOM");
        roomStore.beginDealing(link.roomId, link.playerId);
        broadcastRoom(io, link.roomId);
      } catch (e) {
        emitError(socket, mapError(e));
      }
    });

    socket.on("game:deal", (payload) => {
      try {
        const link = withPlayer(socket);
        if (!link) throw new Error("NOT_IN_ROOM");
        roomStore.dealCards(
          link.roomId,
          link.playerId,
          payload.cardsPerPlayer,
        );
        broadcastRoom(io, link.roomId);
      } catch (e) {
        emitError(socket, mapError(e));
      }
    });

    socket.on("game:reveal", (payload) => {
      try {
        const link = withPlayer(socket);
        if (!link) throw new Error("NOT_IN_ROOM");
        roomStore.revealFromStock(
          link.roomId,
          link.playerId,
          payload.count,
        );
        broadcastRoom(io, link.roomId);
      } catch (e) {
        emitError(socket, mapError(e));
      }
    });

    socket.on("game:play", (payload) => {
      try {
        const link = withPlayer(socket);
        if (!link) throw new Error("NOT_IN_ROOM");
        roomStore.playToOpen(link.roomId, link.playerId, payload.cardId);
        broadcastRoom(io, link.roomId);
      } catch (e) {
        emitError(socket, mapError(e));
      }
    });

    socket.on("game:reset", () => {
      try {
        const link = withPlayer(socket);
        if (!link) throw new Error("NOT_IN_ROOM");
        roomStore.resetToLobby(link.roomId, link.playerId);
        broadcastRoom(io, link.roomId);
      } catch (e) {
        emitError(socket, mapError(e));
      }
    });

    socket.on("disconnect", () => {
      const link = roomStore.lookupSocket(socket.id);
      roomStore.detachSocket(socket.id);
      clearRateLimit(socket.id);
      if (link) broadcastRoom(io, link.roomId);
    });
  });
}

function mapError(e: unknown): string {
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
    DECK_TOO_SMALL: "Deck zu klein für diese Verteilung.",
    STOCK_EMPTY: "Der verdeckte Stapel ist leer.",
    INVALID_SEAT: "Wiedererkennung fehlgeschlagen — neuem Namen beitreten.",
    INVALID_ROOM_ID: "Raumname: 4–8 Buchstaben oder Ziffern.",
    RATE_LIMIT: "Zu viele neue Räume — bitte kurz warten.",
    TOO_MANY_ROOMS: "Server voll — später erneut versuchen.",
    INVALID_DECK: "Unbekanntes Kartendeck.",
  };
  return messages[code] ?? "Etwas ist schiefgelaufen.";
}