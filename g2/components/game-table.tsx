"use client";

import { CardBack, OpponentHandStack } from "@/components/card-back";
import { PlayingCardView } from "@/components/playing-card";
import { Badge } from "@/components/ui/badge";
import type { PlayingCard } from "@/lib/cards/types";
import type { PlayerPublic, RoomPrivateState } from "@/lib/game/types";
import { cn } from "@/lib/utils";

type GameTableProps = {
  state: RoomPrivateState;
  isYourTurn: boolean;
  playableIds: Set<string>;
  onPlayCard: (cardId: string) => void;
  onDraw: () => void;
};

export function GameTable({
  state,
  isYourTurn,
  playableIds,
  onPlayCard,
  onDraw,
}: GameTableProps) {
  const youSlot = state.you?.slot;
  const ordered = orderSeats(state.players, youSlot);
  const currentName =
    state.players.find((p) => p.slot === state.currentPlayerSlot)?.name ??
    "—";

  const statusLine =
    state.phase === "lobby"
      ? "Warte auf den Start …"
      : state.phase === "finished"
        ? `${state.players.find((p) => p.slot === state.winnerSlot)?.name ?? "Jemand"} gewinnt!`
        : isYourTurn
          ? "Du bist am Zug"
          : `${currentName} ist am Zug`;

  return (
    <div className="flex flex-col gap-4">
      <div className="game-felt relative mx-auto w-full max-w-3xl overflow-hidden rounded-[2.5rem] border-[8px] border-amber-700/80 bg-gradient-to-b from-emerald-600 via-emerald-800 to-emerald-950 px-4 pb-6 pt-4 shadow-[0_20px_50px_rgba(0,0,0,0.45),inset_0_2px_0_rgba(255,255,255,0.08)] ring-2 ring-amber-400/20 sm:px-8 sm:pb-8">
        <div
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              "radial-gradient(circle at 50% 45%, rgba(255,255,255,0.12) 0%, transparent 55%)",
          }}
        />
        <div className="relative mb-2 flex flex-wrap items-center justify-between gap-2 px-2">
          <Badge
            variant="secondary"
            className="border-0 bg-black/25 text-emerald-50"
          >
            {statusLine}
          </Badge>
          {state.phase === "playing" ? (
            <span className="text-xs text-emerald-100/80">
              Nachziehstapel: {state.drawPileCount}
            </span>
          ) : null}
        </div>

        <SeatRow seats={ordered.top} state={state} />

        <div className="relative flex min-h-[200px] items-center justify-center gap-6 py-4 sm:min-h-[220px] sm:gap-10">
          <SideSeats seats={ordered.left} state={state} side="left" />
          <TableCenter
            phase={state.phase}
            topDiscard={state.topDiscard}
            drawCount={state.drawPileCount}
            isYourTurn={isYourTurn}
            onDraw={onDraw}
          />
          <SideSeats seats={ordered.right} state={state} side="right" />
        </div>

        {ordered.bottom ? (
          <SeatAnchor
            player={ordered.bottom}
            state={state}
            position="bottom"
            className="mt-2"
          />
        ) : null}
      </div>

      <PlayerHand
        phase={state.phase}
        hand={state.you?.hand ?? []}
        isYourTurn={isYourTurn}
        playableIds={playableIds}
        onPlayCard={onPlayCard}
      />
    </div>
  );
}

function TableCenter({
  phase,
  topDiscard,
  drawCount,
  isYourTurn,
  onDraw,
}: {
  phase: RoomPrivateState["phase"];
  topDiscard: PlayingCard | null;
  drawCount: number;
  isYourTurn: boolean;
  onDraw: () => void;
}) {
  if (phase === "lobby") {
    return (
      <div className="rounded-2xl border border-dashed border-emerald-400/40 bg-black/15 px-8 py-10 text-center text-sm text-emerald-100/90">
        Karten liegen bereit.
        <br />
        Der Gastgeber startet das Spiel.
      </div>
    );
  }

  return (
    <div className="flex items-center gap-4 sm:gap-6">
      <div className="flex flex-col items-center gap-2">
        <p className="text-[10px] font-medium uppercase tracking-wider text-emerald-200/70">
          Ziehen
        </p>
        {phase === "playing" && isYourTurn ? (
          <button
            type="button"
            onClick={onDraw}
            className="transition hover:scale-105 hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300"
            aria-label="Karte vom Nachziehstapel ziehen"
          >
            <CardBack count={drawCount} />
          </button>
        ) : (
          <CardBack count={drawCount} />
        )}
      </div>
      <div className="flex flex-col items-center gap-2">
        <p className="text-[10px] font-medium uppercase tracking-wider text-emerald-200/70">
          Ablage
        </p>
        {topDiscard ? (
          <PlayingCardView card={topDiscard} size="lg" disabled />
        ) : (
          <div className="flex h-32 w-24 items-center justify-center rounded-xl border border-dashed border-emerald-400/30 text-emerald-200/50">
            —
          </div>
        )}
      </div>
    </div>
  );
}

function PlayerHand({
  phase,
  hand,
  isYourTurn,
  playableIds,
  onPlayCard,
}: {
  phase: RoomPrivateState["phase"];
  hand: PlayingCard[];
  isYourTurn: boolean;
  playableIds: Set<string>;
  onPlayCard: (cardId: string) => void;
}) {
  return (
    <div className="rounded-2xl border bg-card/80 p-4 shadow-sm backdrop-blur-sm">
      <p className="mb-3 text-sm font-medium">Deine Hand</p>
      {hand.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {phase === "lobby"
            ? "Karten werden nach Start ausgeteilt."
            : "Keine Karten."}
        </p>
      ) : (
        <div className="flex flex-wrap justify-center gap-1 sm:flex-nowrap sm:justify-center sm:overflow-x-auto sm:pb-1">
          {hand.map((card, index) => {
            const playable =
              phase === "playing" && isYourTurn && playableIds.has(card.id);
            return (
              <div
                key={card.id}
                className={cn(
                  "transition-transform sm:-ml-6 sm:first:ml-0",
                  playable && "z-10 -translate-y-2",
                )}
                style={
                  hand.length > 1
                    ? { zIndex: playable ? 20 : index }
                    : undefined
                }
              >
                <PlayingCardView
                  card={card}
                  selected={playable}
                  disabled={!playable}
                  onClick={() => playable && onPlayCard(card.id)}
                />
              </div>
            );
          })}
        </div>
      )}
      {phase === "playing" && isYourTurn ? (
        <p className="mt-2 text-center text-xs text-muted-foreground">
          Lege eine passende Karte ab oder tippe auf den Nachziehstapel.
        </p>
      ) : null}
    </div>
  );
}

function orderSeats(players: PlayerPublic[], youSlot: number | undefined) {
  if (youSlot === undefined) {
    return {
      top: players,
      left: [] as PlayerPublic[],
      right: [] as PlayerPublic[],
      bottom: null as PlayerPublic | null,
    };
  }
  const idx = players.findIndex((p) => p.slot === youSlot);
  const rotated = [...players.slice(idx), ...players.slice(0, idx)];
  const [bottom, ...others] = rotated;
  const top: PlayerPublic[] = [];
  const left: PlayerPublic[] = [];
  const right: PlayerPublic[] = [];
  others.forEach((p, i) => {
    if (others.length <= 3) {
      top.push(p);
      return;
    }
    if (i < 2) top.push(p);
    else if (i % 2 === 0) left.push(p);
    else right.push(p);
  });
  return { top, left, right, bottom };
}

function SeatRow({
  seats,
  state,
}: {
  seats: PlayerPublic[];
  state: RoomPrivateState;
}) {
  if (seats.length === 0) return <div className="min-h-2" />;
  return (
    <div className="flex flex-wrap items-end justify-center gap-8 px-2 pb-2 pt-1">
      {seats.map((p) => (
        <SeatAnchor key={p.slot} player={p} state={state} position="top" />
      ))}
    </div>
  );
}

function SideSeats({
  seats,
  state,
  side,
}: {
  seats: PlayerPublic[];
  state: RoomPrivateState;
  side: "left" | "right";
}) {
  if (seats.length === 0) return null;
  return (
    <div
      className={cn(
        "hidden w-24 shrink-0 flex-col gap-6 sm:flex",
        side === "left" ? "items-end" : "items-start",
      )}
    >
      {seats.map((p) => (
        <SeatAnchor key={p.slot} player={p} state={state} position={side} />
      ))}
    </div>
  );
}

function SeatAnchor({
  player,
  state,
  position,
  className,
}: {
  player: PlayerPublic;
  state: RoomPrivateState;
  position: "top" | "bottom" | "left" | "right";
  className?: string;
}) {
  const active =
    state.currentPlayerSlot === player.slot && state.phase === "playing";
  const showHand = state.phase !== "lobby" && player.handCount > 0;

  return (
    <div
      className={cn(
        "flex flex-col items-center gap-1",
        position === "bottom" && "w-full",
        className,
      )}
    >
      <div
        className={cn(
          "rounded-full border px-3 py-1 text-xs font-medium shadow-sm",
          active
            ? "border-amber-300 bg-amber-400/95 text-amber-950"
            : "border-white/10 bg-black/30 text-emerald-50",
          !player.connected && "opacity-60",
        )}
      >
        {player.name}
        {player.isHost ? " ★" : ""}
        {!player.connected ? " (offline)" : ""}
      </div>
      {showHand ? (
        <OpponentHandStack count={player.handCount} />
      ) : state.phase === "lobby" ? (
        <span className="text-[10px] text-emerald-200/60">bereit</span>
      ) : null}
    </div>
  );
}
