export type FlashCard = {
  id: string;
  front: string;
  back: string;
};

export type Deck = {
  id: string;
  name: string;
  description: string;
  cards: FlashCard[];
  createdAt: number;
  updatedAt: number;
};

export type DeckInput = Pick<Deck, "name" | "description">;

export const STORAGE_KEY = "cards-app-decks-v1";