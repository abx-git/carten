import type { Server, Socket } from "socket.io";
import type { ClientToServerEvents } from "@/lib/socket-events";
import { parseDeckId } from "@/lib/cards/decks";
import { assertRoomCreateAllowed, clearRateLimit } from "@/server/rate-limit";
import { normalizeRoomId } from "@/server/room-id";
import {
  generateRoomCode,
  projectRoom,
  roomStore,
} from "@/server/room-store";

function leaveSocketRooms(socket: Socket) {
  for (const room of socket.rooms) {
    if (room !== socket.id) {
      socket.leave(room);
    }
  }
}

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

export function registerSocketHandlers(io: Server) {
  io.on("connection", (socket) => {
    socket.on(
      "room:create",
      (payload: ClientToServerEvents["room:create"] extends (
        p: infer P,
      ) => void
        ? P
        : never) => {
        try {
          assertRoomCreateAllowed(socket.id);
          const roomId = normalizeRoomId(payload.roomId ?? generateRoomCode());
          if (roomStore.getRoom(roomId)) {
            throw new Error("ROOM_EXISTS");
          }
          const deckId = parseDeckId(payload.deckId);
          const { room, host } = roomStore.createRoom(
            roomId,
            deckId,
            payload.playerName,
          );

          leaveSocketRooms(socket);
          roomStore.attachSocket(roomId, host.id, socket.id);
          socket.join(roomId);
          socket.emit("room:joined", {
            roomId,
            seatToken: host.seatToken,
            roomSecret: room.joinSecret,
          });
          broadcastRoom(io, roomId);
        } catch (e) {
          emitError(socket, mapError(e));
        }
      },
    );

    socket.on("room:join", (payload) => {
      try {
        const roomId = normalizeRoomId(payload.roomId);
        const { player } = roomStore.joinRoom(
          roomId,
          payload.playerName,
          payload.roomSecret,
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
    });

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

    socket.on("game:start", () => {
      try {
        const link = withPlayer(socket);
        if (!link) throw new Error("NOT_IN_ROOM");
        roomStore.startGame(link.roomId, link.playerId);
        broadcastRoom(io, link.roomId);
      } catch (e) {
        emitError(socket, mapError(e));
      }
    });

    socket.on("game:play", (payload) => {
      try {
        const link = withPlayer(socket);
        if (!link) throw new Error("NOT_IN_ROOM");
        roomStore.playCard(link.roomId, link.playerId, payload.cardId);
        broadcastRoom(io, link.roomId);
      } catch (e) {
        emitError(socket, mapError(e));
      }
    });

    socket.on("game:draw", () => {
      try {
        const link = withPlayer(socket);
        if (!link) throw new Error("NOT_IN_ROOM");
        roomStore.drawCard(link.roomId, link.playerId);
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
    ROOM_EXISTS: "Dieser Raum existiert bereits.",
    ROOM_NOT_FOUND: "Raum nicht gefunden.",
    ROOM_FULL: "Der Raum ist voll (max. 6 Spieler).",
    GAME_STARTED:
      "Das Spiel läuft bereits — du brauchst deinen Sitz-Token zum Wiedereinstieg.",
    NOT_HOST: "Nur der Gastgeber darf das.",
    NEED_PLAYERS: "Mindestens zwei Spieler nötig.",
    NOT_PLAYING: "Es läuft gerade kein Spiel.",
    NOT_YOUR_TURN: "Du bist nicht am Zug.",
    CARD_NOT_FOUND: "Karte nicht auf der Hand.",
    ILLEGAL_PLAY: "Diese Karte darf nicht gespielt werden.",
    MUST_PLAY: "Du hast eine passende Karte — spiele zuerst.",
    NOT_IN_ROOM: "Du bist in keinem Raum.",
    DECK_TOO_SMALL: "Das Kartendeck ist zu klein für diese Spieleranzahl.",
    DECK_EMPTY: "Keine Karten mehr im Stapel.",
    PLAYER_NOT_FOUND: "Spieler nicht gefunden.",
    INVALID_ROOM_SECRET: "Der Raum-Token ist falsch.",
    INVALID_SEAT:
      "Dein Sitz-Token passt nicht — mit Raum-Token neu beitreten.",
    INVALID_DECK: "Dieses Kartendeck gibt es nicht.",
    TOO_MANY_ROOMS: "Gerade sind zu viele Räume aktiv. Bitte später erneut.",
    INVALID_ROOM_ID: "Ungültige Raum-ID (4–8 Zeichen, nur Buchstaben und Ziffern).",
    RATE_LIMIT: "Zu viele neue Räume — bitte kurz warten.",
  };
  return messages[code] ?? "Etwas ist schiefgelaufen.";
}