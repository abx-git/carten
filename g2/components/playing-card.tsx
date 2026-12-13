"use client";

import { isRedSuit, suitGlyph } from "@/lib/cards/decks";
import type { PlayingCard } from "@/lib/cards/types";
import { cn } from "@/lib/utils";

type PlayingCardViewProps = {
  card: PlayingCard;
  selected?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  size?: "sm" | "md" | "lg";
};

export function PlayingCardView({
  card,
  selected,
  disabled,
  onClick,
  size = "md",
}: PlayingCardViewProps) {
  const red = isRedSuit(card.suit);
  const sizeClass =
    size === "sm"
      ? "h-20 w-14 text-sm"
      : size === "lg"
        ? "h-32 w-24 text-xl"
        : "h-24 w-[4.5rem] text-base";

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex flex-col items-start justify-between rounded-xl border-2 bg-white p-2 font-semibold shadow-sm transition hover:-translate-y-0.5 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-950",
        red ? "text-red-600" : "text-zinc-900 dark:text-zinc-100",
        selected ? "border-primary ring-2 ring-primary/30" : "border-border",
        sizeClass,
      )}
    >
      <span>{card.rank}</span>
      <span className="text-2xl leading-none">{suitGlyph(card.suit)}</span>
    </button>
  );
}