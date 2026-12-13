"use client";

import { isRedSuit, suitGlyph } from "@/lib/cards/decks";
import type { PlayingCard } from "@/lib/cards/types";
import { cn } from "@/lib/utils";

type PlayingCardViewProps = {
  card: PlayingCard;
  selected?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  size?: "phone" | "table" | "lg";
};

export function PlayingCardView({
  card,
  selected,
  disabled,
  onClick,
  size = "phone",
}: PlayingCardViewProps) {
  const red = isRedSuit(card.suit);
  const sizeClass =
    size === "lg"
      ? "h-28 w-20 text-lg"
      : size === "table"
        ? "h-[4.25rem] w-[3.1rem] text-sm"
        : "h-[3.75rem] w-[2.65rem] text-xs";

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "relative flex shrink-0 flex-col justify-between rounded-lg border bg-gradient-to-b from-white to-zinc-100 p-1.5 font-bold shadow-[0_3px_8px_rgba(0,0,0,0.35)] transition active:scale-95 disabled:opacity-40",
        red ? "text-red-600" : "text-zinc-900",
        selected
          ? "-translate-y-2 border-amber-400 ring-2 ring-amber-300/50"
          : "border-zinc-300/80",
        sizeClass,
      )}
    >
      <span className="leading-none">{card.rank}</span>
      <span
        className={cn(
          "self-center leading-none",
          size === "lg" ? "text-3xl" : "text-xl",
        )}
      >
        {suitGlyph(card.suit)}
      </span>
      <span className="self-end rotate-180 leading-none opacity-80">
        {card.rank}
      </span>
    </button>
  );
}