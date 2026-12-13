import type { PlayingCard, Rank } from "@/lib/cards/types";

const EIGHT_RANKS: Rank[] = ["8"];

export function canPlayCard(
  card: PlayingCard,
  top: PlayingCard | null,
): boolean {
  if (!top) return true;
  if (EIGHT_RANKS.includes(card.rank)) return true;
  if (EIGHT_RANKS.includes(top.rank)) return true;
  return card.suit === top.suit || card.rank === top.rank;
}

export function findPlayableCard(
  hand: PlayingCard[],
  top: PlayingCard | null,
): PlayingCard | undefined {
  return hand.find((c) => canPlayCard(c, top));
}

export function removeCardFromHand(
  hand: PlayingCard[],
  cardId: string,
): { nextHand: PlayingCard[]; card: PlayingCard | null } {
  const index = hand.findIndex((c) => c.id === cardId);
  if (index === -1) return { nextHand: hand, card: null };
  const card = hand[index];
  const nextHand = [...hand.slice(0, index), ...hand.slice(index + 1)];
  return { nextHand, card };
}

/** Reshuffle discard into draw pile, keep top card on discard. */
export function recycleDiscardPile(
  discard: PlayingCard[],
  draw: PlayingCard[],
): { discard: PlayingCard[]; draw: PlayingCard[] } {
  if (discard.length <= 1) return { discard, draw };
  const top = discard[discard.length - 1];
  const under = discard.slice(0, -1);
  const shuffled = [...under];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return {
    discard: [top],
    draw: [...draw, ...shuffled],
  };
}