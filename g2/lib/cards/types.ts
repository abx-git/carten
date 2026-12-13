export type Suit = "hearts" | "diamonds" | "clubs" | "spades";

export type FrenchRank =
  | "2"
  | "3"
  | "4"
  | "5"
  | "6"
  | "7"
  | "8"
  | "9"
  | "10"
  | "J"
  | "Q"
  | "K"
  | "A";

export type GermanRank = "7" | "8" | "9" | "10" | "J" | "Q" | "K" | "A";

export type Rank = FrenchRank | GermanRank;

export type PlayingCard = {
  id: string;
  suit: Suit;
  rank: Rank;
};

export type DeckId = "french-52" | "german-32";