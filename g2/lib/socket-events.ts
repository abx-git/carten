import type { DeckId } from "@/lib/cards/types";
import type { RoomPrivateState } from "@/lib/game/types";

export type ClientToServerEvents = {
  "room:create": (payload: {
    playerName: string;
    deckId: DeckId;
    roomId?: string;
  }) => void;
  "room:join": (payload: {
    roomId: string;
    playerName: string;
    roomSecret: string;
    seatToken?: string;
  }) => void;
  "room:set-deck": (payload: { deckId: DeckId }) => void;
  "game:start": () => void;
  "game:play": (payload: { cardId: string }) => void;
  "game:draw": () => void;
  "game:reset": () => void;
};

export type ServerToClientEvents = {
  "room:state": (state: RoomPrivateState) => void;
  "room:error": (message: string) => void;
  "room:joined": (payload: {
    roomId: string;
    seatToken: string;
    roomSecret?: string;
  }) => void;
};