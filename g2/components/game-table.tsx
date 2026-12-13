"use client";

import { useState } from "react";
import { CardBack } from "@/components/card-back";
import { PlayingCardView } from "@/components/playing-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { PlayerPublic, RoomPrivateState } from "@/lib/game/types";
import { cn } from "@/lib/utils";

type GameTableProps = {
  state: RoomPrivateState;
  isDealer: boolean;
  onPlayCard: (cardId: string) => void;
  onReveal: (count: number) => void;
  onDeal: (cardsPerPlayer: number) => void;
};

export function GameTable({
  state,
  isDealer,
  onPlayCard,
  onReveal,
  onDeal,
}: GameTableProps) {
  const you = state.you;
  const [revealCount, setRevealCount] = useState(1);
  const [dealSize, setDealSize] = useState(state.dealSize);

  return (
    <div className="flex flex-col gap-3">
      <div className="game-felt relative mx-auto w-full max-w-lg overflow-hidden rounded-3xl border-[6px] border-amber-800/80 px-3 pb-4 pt-3 shadow-xl">
        <div className="mb-2 flex flex-wrap gap-2">
          {state.players.map((p) => (
            <PlayerChip key={p.slot} player={p} state={state} />
          ))}
        </div>

        <div className="flex items-center justify-center gap-4 py-4">
          <Pile
            label="Verdeckt"
            count={state.stockCount}
            faceDown
            highlight={isDealer && state.phase === "playing"}
          />
          <Pile
            label="Offen"
            count={state.openCount}
            card={state.topOpen}
            highlight={state.openCount > 0}
          />
        </div>

        {state.phase === "dealing" && isDealer ? (
          <div className="mx-auto max-w-xs space-y-2 rounded-xl bg-black/35 p-3">
            <p className="text-center text-sm font-medium text-amber-100">
              Du bist Geber — Karten verteilen
            </p>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                min={1}
                max={13}
                value={dealSize}
                onChange={(e) => setDealSize(Number(e.target.value))}
                className="border-white/15 bg-black/40"
              />
              <Button
                type="button"
                className="game-cta shrink-0"
                onClick={() => onDeal(dealSize)}
              >
                Geben
              </Button>
            </div>
          </div>
        ) : null}

        {state.phase === "playing" && isDealer ? (
          <div className="mx-auto flex max-w-xs flex-wrap items-center justify-center gap-2 rounded-xl bg-black/30 p-2">
            <span className="w-full text-center text-xs text-emerald-100/80">
              Vom Stapel aufdecken
            </span>
            {[1, 2, 3].map((n) => (
              <Button
                key={n}
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => onReveal(n)}
                disabled={state.stockCount < n}
              >
                {n}
              </Button>
            ))}
            <Input
              type="number"
              min={1}
              max={state.stockCount || 1}
              value={revealCount}
              onChange={(e) => setRevealCount(Number(e.target.value))}
              className="h-8 w-14 border-white/15 bg-black/40 px-2 text-center text-sm"
            />
            <Button
              type="button"
              size="sm"
              onClick={() => onReveal(revealCount)}
              disabled={state.stockCount === 0}
            >
              OK
            </Button>
          </div>
        ) : null}

        {state.phase === "lobby" ? (
          <p className="text-center text-sm text-emerald-100/75">
            Warte auf Mitspieler …
          </p>
        ) : null}
      </div>

      <section className="rounded-2xl border border-white/10 bg-black/25 p-2 pb-3 backdrop-blur-sm">
        <p className="mb-2 px-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Deine Hand ({you?.hand.length ?? 0})
        </p>
        {state.phase === "playing" && you?.hand.length ? (
          <div className="flex gap-1 overflow-x-auto pb-1 [-webkit-overflow-scrolling:touch]">
            {you.hand.map((card) => (
              <PlayingCardView
                key={card.id}
                card={card}
                size="phone"
                onClick={() => onPlayCard(card.id)}
              />
            ))}
          </div>
        ) : (
          <p className="px-1 text-sm text-muted-foreground">
            {state.phase === "playing"
              ? "Keine Karten."
              : "Karten kommen nach dem Austeilen."}
          </p>
        )}
        {state.phase === "playing" ? (
          <p className="mt-2 text-center text-[11px] text-muted-foreground">
            Tippe eine Karte, um sie auf den offenen Stapel zu legen.
          </p>
        ) : null}
      </section>
    </div>
  );
}

function PlayerChip({
  player,
  state,
}: {
  player: PlayerPublic;
  state: RoomPrivateState;
}) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "border-white/15 bg-black/30 text-emerald-50",
        !player.connected && "opacity-50",
        player.isHost && "border-emerald-400/50",
        player.isDealer && "border-amber-400/60 bg-amber-500/20",
      )}
    >
      {player.name}
      {player.isHost ? " · Host" : ""}
      {player.isDealer ? " · Geber" : ""}
      {state.phase !== "lobby" ? ` (${player.handCount})` : ""}
    </Badge>
  );
}

function Pile({
  label,
  count,
  faceDown,
  card,
  highlight,
}: {
  label: string;
  count: number;
  faceDown?: boolean;
  card?: RoomPrivateState["topOpen"];
  highlight?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-1",
        highlight && "scale-105",
      )}
    >
      <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-200/70">
        {label}
      </span>
      {faceDown ? (
        <CardBack count={count} className="!h-[4.25rem] !w-[3.1rem]" />
      ) : card ? (
        <PlayingCardView card={card} size="table" disabled />
      ) : (
        <div className="flex h-[4.25rem] w-[3.1rem] items-center justify-center rounded-lg border border-dashed border-white/25 text-xs text-white/40">
          leer
        </div>
      )}
    </div>
  );
}