import type { DeckId } from "@/lib/cards/types";
import type { RoomPrivateState } from "@/lib/game/types";

export type ClientToServerEvents = {
  "room:enter": (payload: {
    roomId: string;
    playerName: string;
    deckId?: DeckId;
    seatToken?: string;
  }) => void;
  "room:set-deck": (payload: { deckId: DeckId }) => void;
  "game:begin-dealing": () => void;
  "game:deal": (payload: { cardsPerPlayer: number }) => void;
  "game:reveal": (payload: { count: number }) => void;
  "game:play": (payload: { cardId: string }) => void;
  "game:reset": () => void;
};

export type ServerToClientEvents = {
  "room:state": (state: RoomPrivateState) => void;
  "room:error": (message: string) => void;
  "room:joined": (payload: { roomId: string; seatToken: string }) => void;
};