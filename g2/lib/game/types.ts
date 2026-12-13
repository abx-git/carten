import type { DeckId, PlayingCard } from "@/lib/cards/types";

export type RoomPhase = "lobby" | "playing" | "finished";

export type PlayerPublic = {
  slot: number;
  name: string;
  connected: boolean;
  handCount: number;
  isHost: boolean;
};

export type PlayerPrivate = PlayerPublic & {
  hand: PlayingCard[];
};

export type RoomPublicState = {
  id: string;
  phase: RoomPhase;
  deckId: DeckId;
  players: PlayerPublic[];
  topDiscard: PlayingCard | null;
  drawPileCount: number;
  currentPlayerSlot: number | null;
  winnerSlot: number | null;
  log: string[];
};

export type RoomPrivateState = RoomPublicState & {
  you: PlayerPrivate | null;
};