"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PlayingCardView } from "@/components/playing-card";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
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
import {
  loadPlayerId,
  loadPlayerName,
  savePlayerId,
  savePlayerName,
} from "@/lib/session";

export function RoomClient({ roomId }: { roomId: string }) {
  const code = roomId.toUpperCase();
  const [state, setState] = useState<RoomPrivateState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);

  const you = state?.you;
  const isHost = you?.isHost ?? false;
  const isYourTurn =
    state?.phase === "playing" && state.currentPlayerId === you?.id;

  const playableIds = new Set<string>();
  if (you && state?.topDiscard) {
    for (const card of you.hand) {
      if (canPlayCard(card, state.topDiscard)) playableIds.add(card.id);
    }
  }

  useEffect(() => {
    const socket = getSocket();
    const playerName = loadPlayerName() || "Spieler";
    const playerId = loadPlayerId();

    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);
    const onState = (s: RoomPrivateState) => setState(s);
    const onError = (message: string) => setError(message);
    const onJoined = ({ playerId: id }: { playerId: string }) => {
      savePlayerId(id);
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("room:state", onState);
    socket.on("room:error", onError);
    socket.on("room:joined", onJoined);

    if (!socket.connected) socket.connect();
    savePlayerName(playerName);
    socket.emit("room:join", {
      roomId: code,
      playerName,
      playerId: playerId || undefined,
    });

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("room:state", onState);
      socket.off("room:error", onError);
      socket.off("room:joined", onJoined);
    };
  }, [code]);

  const socket = getSocket();

  if (!state) {
    return (
      <div className="flex flex-1 items-center justify-center p-8">
        <p className="text-muted-foreground">
          {connected ? "Verbinde mit Raum …" : "Stelle Verbindung her …"}
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">Raum</p>
          <h1 className="font-mono text-3xl font-bold tracking-widest">
            {state.id}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {getDeck(state.deckId).name} · Crazy Eights
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge variant={connected ? "default" : "secondary"}>
            {connected ? "Verbunden" : "Getrennt"}
          </Badge>
          <Badge variant="outline">{state.phase}</Badge>
          <Link href="/" className={buttonVariants({ variant: "outline", size: "sm" })}>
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
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Spieltisch</CardTitle>
              <CardDescription>
                {state.phase === "lobby"
                  ? "Warte auf Mitspieler, dann startet der Gastgeber."
                  : state.phase === "finished"
                    ? `${state.players.find((p) => p.id === state.winnerId)?.name ?? "Jemand"} hat gewonnen.`
                    : `Am Zug: ${
                        state.players.find(
                          (p) => p.id === state.currentPlayerId,
                        )?.name ?? "—"
                      }`}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center gap-6">
              <div>
                <p className="mb-2 text-xs text-muted-foreground">Ablage</p>
                {state.topDiscard ? (
                  <PlayingCardView card={state.topDiscard} size="lg" disabled />
                ) : (
                  <div className="flex h-32 w-24 items-center justify-center rounded-xl border border-dashed text-sm text-muted-foreground">
                    —
                  </div>
                )}
              </div>
              <div className="text-sm text-muted-foreground">
                <p>
                  Nachziehstapel:{" "}
                  <span className="font-medium text-foreground">
                    {state.drawPileCount}
                  </span>
                </p>
                {state.phase === "playing" && isYourTurn ? (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="mt-3"
                    onClick={() => socket.emit("game:draw")}
                  >
                    Karte ziehen
                  </Button>
                ) : null}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Deine Hand</CardTitle>
              <CardDescription>
                {you
                  ? `${you.hand.length} Karten`
                  : "Du bist noch nicht im Spiel."}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {you?.hand.length ? (
                you.hand.map((card) => {
                  const playable =
                    state.phase === "playing" &&
                    isYourTurn &&
                    playableIds.has(card.id);
                  return (
                    <PlayingCardView
                      key={card.id}
                      card={card}
                      disabled={!playable}
                      onClick={() =>
                        playable && socket.emit("game:play", { cardId: card.id })
                      }
                    />
                  );
                })
              ) : (
                <p className="text-sm text-muted-foreground">
                  {state.phase === "lobby"
                    ? "Karten werden nach Start ausgeteilt."
                    : "Keine Karten auf der Hand."}
                </p>
              )}
            </CardContent>
          </Card>

          {isHost && state.phase === "lobby" ? (
            <Card>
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
                  onClick={() => socket.emit("game:start")}
                  disabled={state.players.length < 2}
                >
                  Spiel starten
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
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Spieler</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {state.players.map((p) => (
                <div
                  key={p.id}
                  className={`flex items-center justify-between rounded-lg border px-3 py-2 text-sm ${
                    p.id === state.currentPlayerId
                      ? "border-primary bg-primary/5"
                      : ""
                  }`}
                >
                  <span>
                    {p.name}
                    {p.isHost ? " · Host" : ""}
                  </span>
                  <span className="text-muted-foreground">
                    {p.handCount}
                    {!p.connected ? " · offline" : ""}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Protokoll</CardTitle>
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