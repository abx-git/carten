"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type FlashCardProps = {
  front: string;
  back: string;
  flipped: boolean;
  onFlip: () => void;
  className?: string;
};

export function FlashCard({
  front,
  back,
  flipped,
  onFlip,
  className,
}: FlashCardProps) {
  return (
    <button
      type="button"
      onClick={onFlip}
      className={cn(
        "group relative h-56 w-full max-w-lg cursor-pointer perspective-[1200px] text-left sm:h-64",
        className,
      )}
      aria-label={flipped ? "Karte zur Vorderseite drehen" : "Karte umdrehen"}
    >
      <FlipInner
        className={cn(
          "relative h-full w-full transition-transform duration-500 [transform-style:preserve-3d]",
          flipped && "[transform:rotateY(180deg)]",
        )}
      >
        <CardFace label="Vorne" text={front} />
        <CardFace label="Hinten" text={back} isBack />
      </FlipInner>
      <span className="pointer-events-none absolute bottom-3 right-4 text-xs text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">
        Tippen zum Umdrehen
      </span>
    </button>
  );
}

function FlipInner({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return <div className={className}>{children}</div>;
}

function CardFace({
  label,
  text,
  isBack,
}: {
  label: string;
  text: string;
  isBack?: boolean;
}) {
  return (
    <div
      className={cn(
        "absolute inset-0 flex flex-col rounded-2xl border bg-card p-6 shadow-sm [backface-visibility:hidden]",
        isBack && "[transform:rotateY(180deg)]",
      )}
    >
      <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      <p className="mt-4 flex flex-1 items-center text-lg font-medium leading-snug text-card-foreground sm:text-xl">
        {text || (
          <span className="text-muted-foreground italic">Noch leer …</span>
        )}
      </p>
    </div>
  );
}