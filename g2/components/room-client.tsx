"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { GameTable } from "@/components/game-table";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getDeck, listDeckOptions } from "@/lib/cards/decks";
import type { DeckId } from "@/lib/cards/types";
import type { RoomPrivateState } from "@/lib/game/types";
import { getSocket } from "@/lib/socket-client";
import { whenSocketReady } from "@/lib/socket-connect";
import {
  loadPlayerName,
  loadSeatToken,
  savePlayerName,
  saveSeatToken,
} from "@/lib/session";

export function RoomClient({ roomId }: { roomId: string }) {
  const code = roomId.toUpperCase();
  const [state, setState] = useState<RoomPrivateState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const [retry, setRetry] = useState(0);

  const you = state?.you;
  const isHost = you?.isHost ?? false;
  const isDealer = you?.isDealer ?? false;

  useEffect(() => {
    const socket = getSocket();
    const playerName = loadPlayerName() || "Spieler";
    const seatToken = loadSeatToken(code);

    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);
    const onState = (s: RoomPrivateState) => {
      setState(s);
      setError(null);
    };
    const onError = (message: string) => setError(message);
    const onJoined = ({ seatToken: token }: { seatToken: string }) => {
      saveSeatToken(code, token);
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("room:state", onState);
    socket.on("room:error", onError);
    socket.on("room:joined", onJoined);

    savePlayerName(playerName);
    void (async () => {
      try {
        const ready = await whenSocketReady();
        ready.emit("room:enter", {
          roomId: code,
          playerName,
          seatToken: seatToken || undefined,
        });
      } catch {
        setError("Keine Verbindung zum Server.");
      }
    })();

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("room:state", onState);
      socket.off("room:error", onError);
      socket.off("room:joined", onJoined);
    };
  }, [code, retry]);

  const socket = getSocket();

  if (!state) {
    return (
      <div className="flex min-h-[50dvh] flex-col items-center justify-center gap-2 p-6">
        <p className="text-emerald-100">Tisch {code}</p>
        <p className="text-sm text-muted-foreground">
          {connected ? "Lade Spiel …" : "Verbinde …"}
        </p>
        {error ? (
          <>
            <p className="text-sm text-red-300" role="alert">
              {error}
            </p>
            <Link href="/" className={buttonVariants({ variant: "outline" })}>
              Zur Lobby
            </Link>
          </>
        ) : null}
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-3 px-3 py-4 pb-8">
      <header className="flex items-center justify-between gap-2">
        <div>
          <p className="font-mono text-lg font-bold tracking-widest text-emerald-50">
            {state.id}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {getDeck(state.deckId).name}
          </p>
        </div>
        <Link href="/" className={buttonVariants({ variant: "ghost", size: "sm" })}>
          Lobby
        </Link>
      </header>

      {error ? (
        <p className="text-sm text-red-300" role="alert">
          {error}
        </p>
      ) : null}

      {state.phase === "lobby" && isHost ? (
        <HostPanel
          deckId={state.deckId}
          playerCount={state.players.length}
          onDeck={(id) => socket.emit("room:set-deck", { deckId: id })}
          onStart={() => socket.emit("game:begin-dealing")}
        />
      ) : null}

      <GameTable
        state={state}
        isDealer={isDealer}
        onPlayCard={(cardId) => socket.emit("game:play", { cardId })}
        onReveal={(count) => socket.emit("game:reveal", { count })}
        onDeal={(cardsPerPlayer) =>
          socket.emit("game:deal", { cardsPerPlayer })
        }
      />

      {isHost && state.phase !== "lobby" ? (
        <Button
          type="button"
          variant="outline"
          className="w-full"
          onClick={() => socket.emit("game:reset")}
        >
          Neue Runde
        </Button>
      ) : null}

      <details className="text-xs text-muted-foreground">
        <summary className="cursor-pointer">Protokoll</summary>
        <ul className="mt-2 max-h-32 space-y-1 overflow-y-auto">
          {state.log.map((line, i) => (
            <li key={`${line}-${i}`}>{line}</li>
          ))}
        </ul>
      </details>
    </div>
  );
}

function HostPanel({
  deckId,
  playerCount,
  onDeck,
  onStart,
}: {
  deckId: DeckId;
  playerCount: number;
  onDeck: (id: DeckId) => void;
  onStart: () => void;
}) {
  return (
    <div className="game-panel space-y-3 rounded-xl p-3">
      <p className="text-sm font-medium text-amber-100">
        Du hast den Raum eröffnet — wähle das Kartendeck
      </p>
      <Select value={deckId} onValueChange={(v) => onDeck(v as DeckId)}>
        <SelectTrigger className="border-white/10 bg-black/30">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {listDeckOptions().map((d) => (
            <SelectItem key={d.id} value={d.id}>
              {d.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button
        type="button"
        className="game-cta w-full"
        disabled={playerCount < 2}
        onClick={onStart}
      >
        Geber wählen & austeilen
      </Button>
      {playerCount < 2 ? (
        <p className="text-center text-xs text-muted-foreground">
          Warte auf mindestens einen Mitspieler …
        </p>
      ) : null}
    </div>
  );
}