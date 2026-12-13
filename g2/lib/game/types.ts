import type { DeckId, PlayingCard } from "@/lib/cards/types";

export type RoomPhase = "lobby" | "playing" | "finished";

export type PlayerPublic = {
  id: string;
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
  hostId: string;
  topDiscard: PlayingCard | null;
  drawPileCount: number;
  currentPlayerId: string | null;
  winnerId: string | null;
  log: string[];
};

export type RoomPrivateState = RoomPublicState & {
  you: PlayerPrivate | null;
};