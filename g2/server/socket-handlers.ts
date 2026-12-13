import type { Server, Socket } from "socket.io";
import type { ClientToServerEvents } from "@/lib/socket-events";
import {
  generateRoomCode,
  projectRoom,
  roomStore,
} from "@/server/room-store";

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
  const link = roomStore.lookupSocket(socket.id);
  return link;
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
          const roomId = (payload.roomId ?? generateRoomCode()).toUpperCase();
          if (roomStore.getRoom(roomId)) {
            throw new Error("ROOM_EXISTS");
          }
          const room = roomStore.createRoom(
            roomId,
            payload.deckId,
            payload.playerName,
          );
          const playerId = room.hostId;

          roomStore.attachSocket(roomId, playerId!, socket.id);
          socket.join(roomId);
          socket.emit("room:joined", { roomId, playerId: playerId! });
          broadcastRoom(io, roomId);
        } catch (e) {
          emitError(socket, mapError(e));
        }
      },
    );

    socket.on("room:join", (payload) => {
      try {
        const roomId = payload.roomId.toUpperCase();
        const room = roomStore.joinRoom(
          roomId,
          payload.playerName,
          payload.playerId,
        );
        const player =
          room.players.find((p) => p.id === payload.playerId) ??
          room.players[room.players.length - 1];
        roomStore.attachSocket(roomId, player.id, socket.id);
        socket.join(roomId);
        socket.emit("room:joined", { roomId, playerId: player.id });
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
    GAME_STARTED: "Das Spiel läuft bereits — du kannst nicht mehr beitreten.",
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
  };
  return messages[code] ?? "Etwas ist schiefgelaufen.";
}