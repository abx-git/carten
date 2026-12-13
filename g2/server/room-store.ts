import { randomBytes } from "node:crypto";
import { getDeck, parseDeckId } from "@/lib/cards/decks";
import type { DeckId } from "@/lib/cards/types";
import type { PlayingCard } from "@/lib/cards/types";
import { removeCardFromHand } from "@/lib/game/crazy-eights";
import type {
  PlayerPrivate,
  PlayerPublic,
  RoomPhase,
  RoomPrivateState,
} from "@/lib/game/types";
import { generateSecret, secretsEqual } from "@/server/crypto";
import { normalizeRoomId } from "@/server/room-id";

const MAX_PLAYERS = 6;
const MAX_ROOMS = 400;
const MAX_LOG = 40;
const DEFAULT_DEAL_SIZE = 5;
const EMPTY_ROOM_GRACE_MS = 10 * 60 * 1000;

type InternalPlayer = {
  id: string;
  seatToken: string;
  name: string;
  socketId: string;
  hand: PlayingCard[];
  connected: boolean;
};

export type Room = {
  id: string;
  deckId: DeckId;
  hostId: string;
  dealerId: string | null;
  phase: RoomPhase;
  dealSize: number;
  players: InternalPlayer[];
  stock: PlayingCard[];
  open: PlayingCard[];
  log: string[];
};

function createPlayerId(): string {
  return randomBytes(16).toString("hex");
}

function pushLog(room: Room, line: string) {
  room.log = [line, ...room.log].slice(0, MAX_LOG);
}

function playerSlot(room: Room, playerId: string): number {
  return room.players.findIndex((p) => p.id === playerId);
}

function toPublicPlayer(
  p: InternalPlayer,
  room: Room,
  slot: number,
): PlayerPublic {
  return {
    slot,
    name: p.name,
    connected: p.connected,
    handCount: p.hand.length,
    isHost: p.id === room.hostId,
    isDealer: room.dealerId !== null && p.id === room.dealerId,
  };
}

export function projectRoom(
  room: Room,
  viewerPlayerId: string | null,
): RoomPrivateState {
  const players = room.players.map((p, slot) => toPublicPlayer(p, room, slot));
  const dealerSlot =
    room.dealerId === null ? null : playerSlot(room, room.dealerId);
  const topOpen =
    room.open.length > 0 ? room.open[room.open.length - 1]! : null;

  const base = {
    id: room.id,
    phase: room.phase,
    deckId: room.deckId,
    players,
    topOpen,
    openCount: room.open.length,
    stockCount: room.stock.length,
    dealerSlot: dealerSlot !== null && dealerSlot < 0 ? null : dealerSlot,
    dealSize: room.dealSize,
    log: room.log,
  };

  const viewer = viewerPlayerId
    ? room.players.find((p) => p.id === viewerPlayerId)
    : undefined;
  const you: PlayerPrivate | null =
    viewer && viewerPlayerId
      ? {
          ...toPublicPlayer(viewer, room, playerSlot(room, viewerPlayerId)),
          hand: [...viewer.hand],
        }
      : null;

  return { ...base, you };
}

export class RoomStore {
  private rooms = new Map<string, Room>();
  private socketToPlayer = new Map<
    string,
    { roomId: string; playerId: string }
  >();
  private roomCleanupTimers = new Map<string, ReturnType<typeof setTimeout>>();

  getRoom(roomId: string): Room | undefined {
    return this.rooms.get(roomId.toUpperCase());
  }

  releaseSocket(socketId: string) {
    const link = this.socketToPlayer.get(socketId);
    if (link) {
      this.markPlayerOffline(link.roomId, link.playerId, socketId);
      this.socketToPlayer.delete(socketId);
    }
    for (const room of this.rooms.values()) {
      for (const player of room.players) {
        if (player.socketId === socketId) {
          player.connected = false;
          player.socketId = "";
        }
      }
      this.scheduleRoomCleanupIfEmpty(room.id);
    }
  }

  private markPlayerOffline(
    roomId: string,
    playerId: string,
    socketId: string,
  ) {
    const room = this.getRoom(roomId);
    const player = room?.players.find((p) => p.id === playerId);
    if (player && player.socketId === socketId) {
      player.connected = false;
      player.socketId = "";
    }
  }

  private scheduleRoomCleanupIfEmpty(roomKey: string) {
    const room = this.rooms.get(roomKey);
    if (!room || room.players.some((p) => p.connected)) return;
    if (this.roomCleanupTimers.has(roomKey)) return;
    const timer = setTimeout(() => {
      const current = this.rooms.get(roomKey);
      if (current && !current.players.some((p) => p.connected)) {
        this.rooms.delete(roomKey);
      }
      this.roomCleanupTimers.delete(roomKey);
    }, EMPTY_ROOM_GRACE_MS);
    this.roomCleanupTimers.set(roomKey, timer);
  }

  attachSocket(roomId: string, playerId: string, socketId: string) {
    this.releaseSocket(socketId);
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
    const timer = this.roomCleanupTimers.get(roomId.toUpperCase());
    if (timer) {
      clearTimeout(timer);
      this.roomCleanupTimers.delete(roomId.toUpperCase());
    }
  }

  detachSocket(socketId: string) {
    const link = this.socketToPlayer.get(socketId);
    if (!link) {
      this.releaseSocket(socketId);
      return;
    }
    this.socketToPlayer.delete(socketId);
    this.markPlayerOffline(link.roomId, link.playerId, socketId);
    this.scheduleRoomCleanupIfEmpty(link.roomId);
  }

  lookupSocket(socketId: string) {
    return this.socketToPlayer.get(socketId);
  }

  enterRoom(
    rawRoomId: string,
    name: string,
    deckId: DeckId = "french-52",
    seatToken?: string,
  ): { room: Room; player: InternalPlayer; created: boolean } {
    const id = normalizeRoomId(rawRoomId);

    if (seatToken) {
      const room = this.getRoom(id);
      if (!room) throw new Error("ROOM_NOT_FOUND");
      const existing = room.players.find((p) =>
        secretsEqual(p.seatToken, seatToken),
      );
      if (existing) {
        existing.name = name.trim().slice(0, 24) || existing.name;
        return { room, player: existing, created: false };
      }
      throw new Error("INVALID_SEAT");
    }

    let room = this.getRoom(id);
    if (!room) {
      if (this.rooms.size >= MAX_ROOMS) throw new Error("TOO_MANY_ROOMS");
      const hostId = createPlayerId();
      room = {
        id,
        deckId: parseDeckId(deckId),
        hostId,
        dealerId: null,
        phase: "lobby",
        dealSize: DEFAULT_DEAL_SIZE,
        players: [],
        stock: [],
        open: [],
        log: [],
      };
      pushLog(room, `${name} hat den Raum eröffnet.`);
      const host = this.addPlayerInternal(name, hostId);
      room.players.push(host);
      this.rooms.set(id, room);
      return { room, player: host, created: true };
    }

    if (room.phase !== "lobby") {
      throw new Error("GAME_STARTED");
    }
    if (room.players.length >= MAX_PLAYERS) throw new Error("ROOM_FULL");

    const player = this.addPlayerInternal(name, createPlayerId());
    room.players.push(player);
    pushLog(room, `${player.name} ist beigetreten.`);
    return { room, player, created: false };
  }

  private addPlayerInternal(name: string, id: string): InternalPlayer {
    return {
      id,
      seatToken: generateSecret(),
      name: name.trim().slice(0, 24) || "Spieler",
      socketId: "",
      hand: [],
      connected: false,
    };
  }

  setDeck(roomId: string, hostPlayerId: string, deckId: string) {
    const room = this.getRoom(roomId);
    if (!room) throw new Error("ROOM_NOT_FOUND");
    if (room.hostId !== hostPlayerId) throw new Error("NOT_HOST");
    if (room.phase !== "lobby") throw new Error("NOT_LOBBY");
    room.deckId = parseDeckId(deckId);
    pushLog(room, `Deck: ${getDeck(room.deckId).name}.`);
  }

  beginDealing(roomId: string, hostPlayerId: string) {
    const room = this.getRoom(roomId);
    if (!room) throw new Error("ROOM_NOT_FOUND");
    if (room.hostId !== hostPlayerId) throw new Error("NOT_HOST");
    if (room.phase !== "lobby") throw new Error("NOT_LOBBY");
    if (room.players.length < 2) throw new Error("NEED_PLAYERS");

    const index = Math.floor(Math.random() * room.players.length);
    room.dealerId = room.players[index]!.id;
    room.phase = "dealing";
    for (const p of room.players) p.hand = [];
    room.stock = [];
    room.open = [];
    const dealer = room.players[index]!;
    pushLog(room, `${dealer.name} ist Geber.`);
  }

  dealCards(
    roomId: string,
    dealerPlayerId: string,
    cardsPerPlayer: number,
  ) {
    const room = this.getRoom(roomId);
    if (!room) throw new Error("ROOM_NOT_FOUND");
    if (room.phase !== "dealing") throw new Error("NOT_DEALING");
    if (room.dealerId !== dealerPlayerId) throw new Error("NOT_DEALER");

    const count = Math.min(13, Math.max(1, Math.floor(cardsPerPlayer)));
    room.dealSize = count;
    const needed = room.players.length * count;
    const deck = getDeck(room.deckId).createShuffledDeck();
    if (deck.length < needed) throw new Error("DECK_TOO_SMALL");

    for (const player of room.players) {
      player.hand = deck.splice(0, count);
    }
    room.stock = deck;
    room.open = [];
    room.phase = "playing";
    pushLog(
      room,
      `${count} Karten pro Spieler — ${room.stock.length} im verdeckten Stapel.`,
    );
  }

  revealFromStock(
    roomId: string,
    playerId: string,
    count: number,
  ) {
    const room = this.getRoom(roomId);
    if (!room) throw new Error("ROOM_NOT_FOUND");
    if (room.phase !== "playing") throw new Error("NOT_PLAYING");
    if (room.dealerId !== playerId) throw new Error("NOT_DEALER");

    const n = Math.min(
      room.stock.length,
      Math.max(1, Math.floor(count)),
    );
    if (n === 0) throw new Error("STOCK_EMPTY");

    const revealed = room.stock.splice(-n);
    room.open.push(...revealed);
    const dealer = room.players.find((p) => p.id === playerId);
    pushLog(
      room,
      `${dealer?.name ?? "Geber"} deckt ${n} Karte${n === 1 ? "" : "n"} auf.`,
    );
  }

  playToOpen(roomId: string, playerId: string, cardId: string) {
    const room = this.getRoom(roomId);
    if (!room) throw new Error("ROOM_NOT_FOUND");
    if (room.phase !== "playing") throw new Error("NOT_PLAYING");

    const player = room.players.find((p) => p.id === playerId);
    if (!player) throw new Error("PLAYER_NOT_FOUND");

    const { nextHand, card } = removeCardFromHand(player.hand, cardId);
    if (!card) throw new Error("CARD_NOT_FOUND");

    player.hand = nextHand;
    room.open.push(card);
    pushLog(room, `${player.name} legt ${card.rank} auf den Stapel.`);
  }

  resetToLobby(roomId: string, hostPlayerId: string) {
    const room = this.getRoom(roomId);
    if (!room) throw new Error("ROOM_NOT_FOUND");
    if (room.hostId !== hostPlayerId) throw new Error("NOT_HOST");
    room.phase = "lobby";
    room.dealerId = null;
    room.stock = [];
    room.open = [];
    for (const p of room.players) p.hand = [];
    pushLog(room, "Neue Runde — Raum bereit.");
  }
}

export const roomStore = new RoomStore();

export function generateRoomCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(6);
  let code = "";
  for (let i = 0; i < 6; i += 1) {
    code += chars[bytes[i]! % chars.length];
  }
  return code;
}