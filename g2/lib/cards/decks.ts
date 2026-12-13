import type { DeckId, PlayingCard, Rank, Suit } from "./types";

export type DeckDefinition = {
  id: DeckId;
  name: string;
  description: string;
  ranks: Rank[];
  createShuffledDeck: () => PlayingCard[];
};

const SUITS: Suit[] = ["hearts", "diamonds", "clubs", "spades"];

function cardId(suit: Suit, rank: Rank): string {
  return `${suit}-${rank}`;
}

function buildDeck(ranks: Rank[]): PlayingCard[] {
  const cards: PlayingCard[] = [];
  for (const suit of SUITS) {
    for (const rank of ranks) {
      cards.push({ id: cardId(suit, rank), suit, rank });
    }
  }
  return cards;
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const FRENCH_RANKS: Rank[] = [
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "J",
  "Q",
  "K",
  "A",
];

const GERMAN_RANKS: Rank[] = ["7", "8", "9", "10", "J", "Q", "K", "A"];

export const DECK_CATALOG: Record<DeckId, DeckDefinition> = {
  "french-52": {
    id: "french-52",
    name: "Französisches Blatt (52)",
    description: "Klassisches Skat-/Pokerblatt mit 2 bis Ass.",
    ranks: FRENCH_RANKS,
    createShuffledDeck: () => shuffle(buildDeck(FRENCH_RANKS)),
  },
  "german-32": {
    id: "german-32",
    name: "Deutsches Blatt (32)",
    description: "Skat-Blatt: 7 bis Ass in vier Farben.",
    ranks: GERMAN_RANKS,
    createShuffledDeck: () => shuffle(buildDeck(GERMAN_RANKS)),
  },
};

export function listDeckOptions(): DeckDefinition[] {
  return Object.values(DECK_CATALOG);
}

export function getDeck(id: DeckId): DeckDefinition {
  const deck = DECK_CATALOG[id];
  if (!deck) throw new Error(`Unbekanntes Kartendeck: ${id}`);
  return deck;
}

export function parseDeckId(id: string): DeckId {
  if (Object.prototype.hasOwnProperty.call(DECK_CATALOG, id)) {
    return id as DeckId;
  }
  throw new Error("INVALID_DECK");
}

export function suitGlyph(suit: Suit): string {
  const map: Record<Suit, string> = {
    hearts: "♥",
    diamonds: "♦",
    clubs: "♣",
    spades: "♠",
  };
  return map[suit];
}

export function isRedSuit(suit: Suit): boolean {
  return suit === "hearts" || suit === "diamonds";
}