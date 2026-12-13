import type { DeckId, PlayingCard } from "@/lib/cards/types";

export type RoomPhase = "lobby" | "dealing" | "playing";

export type PlayerPublic = {
  slot: number;
  name: string;
  connected: boolean;
  handCount: number;
  isHost: boolean;
  isDealer: boolean;
};

export type PlayerPrivate = PlayerPublic & {
  hand: PlayingCard[];
};

export type RoomPublicState = {
  id: string;
  phase: RoomPhase;
  deckId: DeckId;
  players: PlayerPublic[];
  topOpen: PlayingCard | null;
  openCount: number;
  stockCount: number;
  dealerSlot: number | null;
  dealSize: number;
  log: string[];
};

export type RoomPrivateState = RoomPublicState & {
  you: PlayerPrivate | null;
};