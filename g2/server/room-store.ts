import { getDeck } from "@/lib/cards/decks";
import type { DeckId } from "@/lib/cards/types";
import type { PlayingCard } from "@/lib/cards/types";
import {
  canPlayCard,
  findPlayableCard,
  recycleDiscardPile,
  removeCardFromHand,
} from "@/lib/game/crazy-eights";
import type {
  PlayerPrivate,
  PlayerPublic,
  RoomPhase,
  RoomPrivateState,
  RoomPublicState,
} from "@/lib/game/types";

const MAX_PLAYERS = 6;
const CARDS_PER_PLAYER = 7;
const MAX_LOG = 30;

type InternalPlayer = {
  id: string;
  name: string;
  socketId: string;
  hand: PlayingCard[];
  connected: boolean;
};

export type Room = {
  id: string;
  deckId: DeckId;
  hostId: string;
  phase: RoomPhase;
  players: InternalPlayer[];
  drawPile: PlayingCard[];
  discardPile: PlayingCard[];
  currentPlayerId: string | null;
  winnerId: string | null;
  log: string[];
};

function createPlayerId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `p-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function pushLog(room: Room, line: string) {
  room.log = [line, ...room.log].slice(0, MAX_LOG);
}

function nextPlayerId(room: Room, fromId: string): string {
  const index = room.players.findIndex((p) => p.id === fromId);
  if (index === -1) return room.players[0]?.id ?? fromId;
  const next = (index + 1) % room.players.length;
  return room.players[next].id;
}

function toPublicPlayer(p: InternalPlayer, room: Room): PlayerPublic {
  return {
    id: p.id,
    name: p.name,
    connected: p.connected,
    handCount: p.hand.length,
    isHost: p.id === room.hostId,
  };
}

export function projectRoom(
  room: Room,
  viewerPlayerId: string | null,
): RoomPrivateState {
  const topDiscard =
    room.discardPile.length > 0
      ? room.discardPile[room.discardPile.length - 1]
      : null;
  const base: RoomPublicState = {
    id: room.id,
    phase: room.phase,
    deckId: room.deckId,
    players: room.players.map((p) => toPublicPlayer(p, room)),
    hostId: room.hostId,
    topDiscard,
    drawPileCount: room.drawPile.length,
    currentPlayerId: room.currentPlayerId,
    winnerId: room.winnerId,
    log: room.log,
  };
  const viewer = viewerPlayerId
    ? room.players.find((p) => p.id === viewerPlayerId)
    : undefined;
  const you: PlayerPrivate | null = viewer
  ? {
      ...toPublicPlayer(viewer, room),
      hand: [...viewer.hand],
    }
  : null;
  return { ...base, you };
}

export class RoomStore {
  private rooms = new Map<string, Room>();
  private socketToPlayer = new Map<string, { roomId: string; playerId: string }>();

  getRoom(roomId: string): Room | undefined {
    return this.rooms.get(roomId.toUpperCase());
  }

  attachSocket(roomId: string, playerId: string, socketId: string) {
    this.socketToPlayer.set(socketId, {
      roomId: roomId.toUpperCase(),
      playerId,
    });
    const room = this.getRoom(roomId);
    const player = room?.players.find((p) => p.id === playerId);
    if (player) {
      player.socketId = socketId;
      player.connected = true;
    }
  }

  detachSocket(socketId: string) {
    const link = this.socketToPlayer.get(socketId);
    if (!link) return;
    this.socketToPlayer.delete(socketId);
    const room = this.getRoom(link.roomId);
    const player = room?.players.find((p) => p.id === link.playerId);
    if (player) player.connected = false;
  }

  lookupSocket(socketId: string) {
    return this.socketToPlayer.get(socketId);
  }

  createRoom(roomId: string, deckId: DeckId, hostName: string): Room {
    const id = roomId.toUpperCase();
    if (this.rooms.has(id)) {
      throw new Error("ROOM_EXISTS");
    }
    const hostId = createPlayerId();
    const room: Room = {
      id,
      deckId,
      hostId,
      phase: "lobby",
      players: [],
      drawPile: [],
      discardPile: [],
      currentPlayerId: null,
      winnerId: null,
      log: [],
    };
    pushLog(room, `Raum ${id} erstellt.`);
    const host = this.addPlayerInternal(room, hostName, "");
    host.id = hostId;
    room.hostId = hostId;
    room.players.push(host);
    this.rooms.set(id, room);
    return room;
  }

  private addPlayerInternal(
    room: Room,
    name: string,
    socketId: string,
  ): InternalPlayer {
    return {
      id: createPlayerId(),
      name: name.trim().slice(0, 24) || "Spieler",
      socketId,
      hand: [],
      connected: Boolean(socketId),
    };
  }

  joinRoom(roomId: string, name: string, existingPlayerId?: string): Room {
    const room = this.getRoom(roomId);
    if (!room) throw new Error("ROOM_NOT_FOUND");

    if (existingPlayerId) {
      const existing = room.players.find((p) => p.id === existingPlayerId);
      if (existing) {
        existing.name = name.trim().slice(0, 24) || existing.name;
        return room;
      }
    }

    if (room.phase !== "lobby") throw new Error("GAME_STARTED");

    if (room.players.length >= MAX_PLAYERS) throw new Error("ROOM_FULL");
    const player = this.addPlayerInternal(room, name, "");
    room.players.push(player);
    pushLog(room, `${player.name} ist dem Raum beigetreten.`);
    return room;
  }

  setDeck(roomId: string, hostPlayerId: string, deckId: DeckId) {
    const room = this.getRoom(roomId);
    if (!room) throw new Error("ROOM_NOT_FOUND");
    if (room.hostId !== hostPlayerId) throw new Error("NOT_HOST");
    if (room.phase !== "lobby") throw new Error("GAME_STARTED");
    room.deckId = deckId;
    pushLog(room, `Kartendeck gewechselt: ${getDeck(deckId).name}.`);
  }

  startGame(roomId: string, hostPlayerId: string) {
    const room = this.getRoom(roomId);
    if (!room) throw new Error("ROOM_NOT_FOUND");
    if (room.hostId !== hostPlayerId) throw new Error("NOT_HOST");
    if (room.phase !== "lobby") throw new Error("GAME_STARTED");
    if (room.players.length < 2) throw new Error("NEED_PLAYERS");

    const deck = getDeck(room.deckId).createShuffledDeck();
    if (deck.length < room.players.length * CARDS_PER_PLAYER + 1) {
      throw new Error("DECK_TOO_SMALL");
    }

    for (const player of room.players) {
      player.hand = deck.splice(0, CARDS_PER_PLAYER);
    }

    let starter = deck.pop();
    while (starter && starter.rank === "8") {
      deck.unshift(starter);
      starter = deck.pop();
    }
    if (!starter) throw new Error("DECK_EMPTY");

    room.drawPile = deck;
    room.discardPile = [starter];
    room.phase = "playing";
    room.winnerId = null;
    room.currentPlayerId = room.players[0].id;
    pushLog(
      room,
      `Spiel gestartet (${getDeck(room.deckId).name}). Auf dem Stapel: ${starter.rank} ${starter.suit}.`,
    );
  }

  playCard(roomId: string, playerId: string, cardId: string) {
    const room = this.getRoom(roomId);
    if (!room) throw new Error("ROOM_NOT_FOUND");
    if (room.phase !== "playing") throw new Error("NOT_PLAYING");
    if (room.currentPlayerId !== playerId) throw new Error("NOT_YOUR_TURN");

    const player = room.players.find((p) => p.id === playerId);
    if (!player) throw new Error("PLAYER_NOT_FOUND");

    const top = room.discardPile[room.discardPile.length - 1] ?? null;
    const { nextHand, card } = removeCardFromHand(player.hand, cardId);
    if (!card) throw new Error("CARD_NOT_FOUND");
    if (!canPlayCard(card, top)) throw new Error("ILLEGAL_PLAY");

    player.hand = nextHand;
    room.discardPile.push(card);
    pushLog(room, `${player.name} legt ${card.rank}${card.suit === "hearts" ? "♥" : ""}.`);

    if (player.hand.length === 0) {
      room.phase = "finished";
      room.winnerId = player.id;
      room.currentPlayerId = null;
      pushLog(room, `${player.name} hat gewonnen!`);
      return;
    }

    room.currentPlayerId = nextPlayerId(room, playerId);
  }

  drawCard(roomId: string, playerId: string) {
    const room = this.getRoom(roomId);
    if (!room) throw new Error("ROOM_NOT_FOUND");
    if (room.phase !== "playing") throw new Error("NOT_PLAYING");
    if (room.currentPlayerId !== playerId) throw new Error("NOT_YOUR_TURN");

    const player = room.players.find((p) => p.id === playerId);
    if (!player) throw new Error("PLAYER_NOT_FOUND");
    const top = room.discardPile[room.discardPile.length - 1] ?? null;

    if (findPlayableCard(player.hand, top)) {
      throw new Error("MUST_PLAY");
    }

    if (room.drawPile.length === 0) {
      const recycled = recycleDiscardPile(room.discardPile, room.drawPile);
      room.discardPile = recycled.discard;
      room.drawPile = recycled.draw;
    }

    if (room.drawPile.length === 0) {
      pushLog(room, "Keine Karten mehr zum Ziehen — Zug wird übersprungen.");
      room.currentPlayerId = nextPlayerId(room, playerId);
      return;
    }

    const drawn = room.drawPile.pop()!;
    player.hand.push(drawn);
    pushLog(room, `${player.name} zieht eine Karte.`);

    if (!findPlayableCard(player.hand, top)) {
      room.currentPlayerId = nextPlayerId(room, playerId);
    }
  }

  resetToLobby(roomId: string, hostPlayerId: string) {
    const room = this.getRoom(roomId);
    if (!room) throw new Error("ROOM_NOT_FOUND");
    if (room.hostId !== hostPlayerId) throw new Error("NOT_HOST");
    room.phase = "lobby";
    room.drawPile = [];
    room.discardPile = [];
    room.currentPlayerId = null;
    room.winnerId = null;
    for (const p of room.players) p.hand = [];
    pushLog(room, "Neue Runde — zurück in die Lobby.");
  }
}

export const roomStore = new RoomStore();

export function generateRoomCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i += 1) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}