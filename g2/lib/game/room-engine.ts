import { getDeck, parseDeckId } from "@/lib/cards/decks";
import type { DeckId, PlayingCard } from "@/lib/cards/types";
import { removeCardFromHand } from "@/lib/game/crazy-eights";
import type {
  PlayerPrivate,
  PlayerPublic,
  RoomPhase,
  RoomPrivateState,
} from "@/lib/game/types";
import { generateSecret, secretsEqual } from "@/lib/game/secrets";

export const MAX_PLAYERS = 6;
const DEFAULT_DEAL_SIZE = 5;

export type InternalPlayer = {
  id: string;
  seatToken: string;
  name: string;
  hand: PlayingCard[];
  connected: boolean;
};

export type RoomSnapshot = {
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
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function pushLog(room: RoomSnapshot, line: string) {
  room.log = [line, ...room.log].slice(0, 40);
}

function playerSlot(room: RoomSnapshot, playerId: string): number {
  return room.players.findIndex((p) => p.id === playerId);
}

function toPublicPlayer(
  p: InternalPlayer,
  room: RoomSnapshot,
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
  room: RoomSnapshot,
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

function addPlayerInternal(name: string, id: string): InternalPlayer {
  return {
    id,
    seatToken: generateSecret(),
    name: name.trim().slice(0, 24) || "Spieler",
    hand: [],
    connected: true,
  };
}

export function enterRoom(
  room: RoomSnapshot | null,
  rawRoomId: string,
  name: string,
  deckId: DeckId = "french-52",
  seatToken?: string,
): { room: RoomSnapshot; player: InternalPlayer; created: boolean } {
  const id = rawRoomId;

  if (seatToken) {
    if (!room) throw new Error("ROOM_NOT_FOUND");
    const existing = room.players.find((p) =>
      secretsEqual(p.seatToken, seatToken),
    );
    if (existing) {
      existing.name = name.trim().slice(0, 24) || existing.name;
      existing.connected = true;
      return { room, player: existing, created: false };
    }
    throw new Error("INVALID_SEAT");
  }

  if (!room) {
    const hostId = createPlayerId();
    const createdRoom: RoomSnapshot = {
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
    pushLog(createdRoom, `${name} hat den Raum eröffnet.`);
    const host = addPlayerInternal(name, hostId);
    createdRoom.players.push(host);
    return { room: createdRoom, player: host, created: true };
  }

  if (room.phase !== "lobby") {
    throw new Error("GAME_STARTED");
  }
  if (room.players.length >= MAX_PLAYERS) throw new Error("ROOM_FULL");

  const player = addPlayerInternal(name, createPlayerId());
  room.players.push(player);
  pushLog(room, `${player.name} ist beigetreten.`);
  return { room, player, created: false };
}

export function setDeck(
  room: RoomSnapshot,
  hostPlayerId: string,
  deckId: string,
) {
  if (room.hostId !== hostPlayerId) throw new Error("NOT_HOST");
  if (room.phase !== "lobby") throw new Error("NOT_LOBBY");
  room.deckId = parseDeckId(deckId);
  pushLog(room, `Deck: ${getDeck(room.deckId).name}.`);
}

export function beginDealing(room: RoomSnapshot, hostPlayerId: string) {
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

export function dealCards(
  room: RoomSnapshot,
  dealerPlayerId: string,
  cardsPerPlayer: number,
) {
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

export function revealFromStock(
  room: RoomSnapshot,
  playerId: string,
  count: number,
) {
  if (room.phase !== "playing") throw new Error("NOT_PLAYING");
  if (room.dealerId !== playerId) throw new Error("NOT_DEALER");

  const n = Math.min(room.stock.length, Math.max(1, Math.floor(count)));
  if (n === 0) throw new Error("STOCK_EMPTY");

  const revealed = room.stock.splice(-n);
  room.open.push(...revealed);
  const dealer = room.players.find((p) => p.id === playerId);
  pushLog(
    room,
    `${dealer?.name ?? "Geber"} deckt ${n} Karte${n === 1 ? "" : "n"} auf.`,
  );
}

export function playToOpen(
  room: RoomSnapshot,
  playerId: string,
  cardId: string,
) {
  if (room.phase !== "playing") throw new Error("NOT_PLAYING");

  const player = room.players.find((p) => p.id === playerId);
  if (!player) throw new Error("PLAYER_NOT_FOUND");

  const { nextHand, card } = removeCardFromHand(player.hand, cardId);
  if (!card) throw new Error("CARD_NOT_FOUND");

  player.hand = nextHand;
  room.open.push(card);
  pushLog(room, `${player.name} legt ${card.rank} auf den Stapel.`);
}

export function resetToLobby(room: RoomSnapshot, hostPlayerId: string) {
  if (room.hostId !== hostPlayerId) throw new Error("NOT_HOST");
  room.phase = "lobby";
  room.dealerId = null;
  room.stock = [];
  room.open = [];
  for (const p of room.players) p.hand = [];
  pushLog(room, "Neue Runde — Raum bereit.");
}

export function findPlayerBySeat(
  room: RoomSnapshot,
  seatToken: string,
): InternalPlayer | undefined {
  return room.players.find((p) => secretsEqual(p.seatToken, seatToken));
}