"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { GameTable } from "@/components/game-table";
import { RoomInvite } from "@/components/room-invite";
import { RoomJoinGate } from "@/components/room-join-gate";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getDeck, listDeckOptions } from "@/lib/cards/decks";
import type { DeckId } from "@/lib/cards/types";
import { canPlayCard } from "@/lib/game/crazy-eights";
import type { RoomPrivateState } from "@/lib/game/types";
import { getSocket } from "@/lib/socket-client";
import { whenSocketReady } from "@/lib/socket-connect";
import {
  loadPlayerName,
  loadRoomSecret,
  loadSeatToken,
  savePlayerName,
  saveRoomSecret,
  saveSeatToken,
} from "@/lib/session";

export function RoomClient({
  roomId,
  initialRoomSecret = "",
}: {
  roomId: string;
  initialRoomSecret?: string;
}) {
  const code = roomId.toUpperCase();
  const [state, setState] = useState<RoomPrivateState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const [joinAttempt, setJoinAttempt] = useState(0);
  const canAutoJoin =
    Boolean(initialRoomSecret) ||
    (typeof window !== "undefined" &&
      (Boolean(loadSeatToken(code)) || Boolean(loadRoomSecret(code))));

  const you = state?.you;
  const isHost = you?.isHost ?? false;
  const isYourTurn =
    state?.phase === "playing" &&
    state.currentPlayerSlot !== null &&
    state.currentPlayerSlot === you?.slot;

  const playableIds = new Set<string>();
  if (you && state?.topDiscard) {
    for (const card of you.hand) {
      if (canPlayCard(card, state.topDiscard)) playableIds.add(card.id);
    }
  }

  useEffect(() => {
    const socket = getSocket();

    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);
    const onState = (s: RoomPrivateState) => {
      setState(s);
      setError(null);
    };
    const onError = (message: string) => setError(message);
    const onJoined = ({
      seatToken: nextSeat,
      roomSecret: nextRoom,
    }: {
      seatToken: string;
      roomSecret?: string;
    }) => {
      saveSeatToken(code, nextSeat);
      if (nextRoom) saveRoomSecret(code, nextRoom);
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("room:state", onState);
    socket.on("room:error", onError);
    socket.on("room:joined", onJoined);

    if (canAutoJoin) {
      const seatToken = loadSeatToken(code);
      const storedSecret = loadRoomSecret(code);
      const roomSecret = storedSecret || initialRoomSecret;
      if (initialRoomSecret && !storedSecret) {
        saveRoomSecret(code, initialRoomSecret);
      }
      const playerName = loadPlayerName() || "Spieler";
      savePlayerName(playerName);

      void (async () => {
        try {
          const ready = await whenSocketReady();
          ready.emit("room:join", {
            roomId: code,
            playerName,
            roomSecret: roomSecret || "",
            seatToken: seatToken || undefined,
          });
        } catch {
          setError("Verbindung zum Spiel-Server fehlgeschlagen.");
        }
      })();
    }

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("room:state", onState);
      socket.off("room:error", onError);
      socket.off("room:joined", onJoined);
    };
  }, [canAutoJoin, code, initialRoomSecret, joinAttempt]);

  const socket = getSocket();

  if (!canAutoJoin) {
    return (
      <RoomJoinGate
        roomId={code}
        initialRoomSecret={initialRoomSecret}
        onJoined={() => {
          setJoinAttempt((n) => n + 1);
        }}
      />
    );
  }

  if (!state) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 p-8">
        <p className="text-lg font-medium text-emerald-100">Tisch wird gedeckt …</p>
        <p className="text-sm text-muted-foreground">
          {connected ? "Raum wird geladen …" : "Verbindung zum Server …"}
        </p>
        {error ? (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-amber-200/80">
            Spieltisch
          </p>
          <h1 className="font-mono text-3xl font-bold tracking-widest text-emerald-50">
            {state.id}
          </h1>
          <p className="mt-1 text-sm text-emerald-100/70">
            {getDeck(state.deckId).name} · Crazy Eights
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge
            variant={connected ? "default" : "secondary"}
            className={connected ? "bg-emerald-600" : ""}
          >
            {connected ? "Live" : "Offline"}
          </Badge>
          <Badge variant="outline" className="border-amber-400/40 capitalize">
            {state.phase}
          </Badge>
          <Link
            href="/"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Lobby
          </Link>
        </div>
      </div>

      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <div className="space-y-6">
          <GameTable
            state={state}
            isYourTurn={isYourTurn}
            playableIds={playableIds}
            onPlayCard={(cardId) => socket.emit("game:play", { cardId })}
            onDraw={() => socket.emit("game:draw")}
          />

          {isHost && state.phase === "lobby" ? (
            <Card className="game-panel">
              <CardHeader>
                <CardTitle className="text-base">Gastgeber</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap items-end gap-4">
                <div className="grid gap-2">
                  <p className="text-sm font-medium">Kartendeck</p>
                  <Select
                    value={state.deckId}
                    onValueChange={(v) =>
                      socket.emit("room:set-deck", { deckId: v as DeckId })
                    }
                  >
                    <SelectTrigger className="w-[240px]">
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
                </div>
                <Button
                  type="button"
                  className="game-cta"
                  onClick={() => socket.emit("game:start")}
                  disabled={state.players.length < 2}
                >
                  Karten geben & starten
                </Button>
              </CardContent>
            </Card>
          ) : null}

          {isHost && state.phase === "finished" ? (
            <Button type="button" onClick={() => socket.emit("game:reset")}>
              Zurück zur Lobby
            </Button>
          ) : null}
        </div>

        <aside className="space-y-4">
          {isHost && state.phase === "lobby" ? (
            <RoomInvite roomId={state.id} />
          ) : null}
          <Card className="game-panel">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Spieler</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {state.players.map((p) => (
                <div
                  key={p.slot}
                  className={`flex items-center justify-between rounded-lg border px-3 py-2 text-sm ${
                    p.slot === state.currentPlayerSlot
                      ? "border-amber-400/60 bg-amber-500/15"
                      : "border-white/10"
                  }`}
                >
                  <span>
                    {p.name}
                    {p.isHost ? " ★" : ""}
                  </span>
                  <span className="text-muted-foreground">
                    {p.handCount}
                    {!p.connected ? " · …" : ""}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
          <Card className="game-panel">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Log</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="max-h-64 space-y-1 overflow-y-auto text-xs text-muted-foreground">
                {state.log.map((line, i) => (
                  <li key={`${line}-${i}`}>{line}</li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}