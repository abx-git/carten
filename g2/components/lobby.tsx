"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { listDeckOptions } from "@/lib/cards/decks";
import type { DeckId } from "@/lib/cards/types";
import { getSocket } from "@/lib/socket-client";
import {
  loadPlayerName,
  savePlayerName,
  saveRoomSecret,
  saveSeatToken,
} from "@/lib/session";

function randomRoomCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i += 1) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function Lobby() {
  const router = useRouter();
  const decks = listDeckOptions();
  const [name, setName] = useState(() =>
    typeof window === "undefined" ? "" : loadPlayerName(),
  );
  const [deckId, setDeckId] = useState<DeckId>("french-52");
  const [joinId, setJoinId] = useState("");
  const [joinToken, setJoinToken] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const socket = getSocket();
    const onError = (message: string) => {
      setError(message);
      setPending(false);
    };
    const onJoined = ({
      roomId,
      seatToken,
      roomSecret,
    }: {
      roomId: string;
      seatToken: string;
      roomSecret?: string;
    }) => {
      saveSeatToken(roomId, seatToken);
      if (roomSecret) saveRoomSecret(roomId, roomSecret);
      setPending(false);
      router.push(`/room/${roomId}`);
    };
    socket.on("room:error", onError);
    socket.on("room:joined", onJoined);
    return () => {
      socket.off("room:error", onError);
      socket.off("room:joined", onJoined);
    };
  }, [router]);

  const ensureName = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Bitte gib deinen Namen ein.");
      return null;
    }
    savePlayerName(trimmed);
    return trimmed;
  };

  const connect = () => {
    const socket = getSocket();
    if (!socket.connected) socket.connect();
    return socket;
  };

  const createRoom = () => {
    const playerName = ensureName();
    if (!playerName) return;
    setError(null);
    setPending(true);
    connect().emit("room:create", {
      playerName,
      deckId,
      roomId: randomRoomCode(),
    });
  };

  const joinRoom = () => {
    const playerName = ensureName();
    if (!playerName) return;
    const code = joinId.trim().toUpperCase();
    if (code.length < 4) {
      setError("Gib eine gültige Raum-ID ein.");
      return;
    }
    const token = joinToken.trim();
    if (token.length < 8) {
      setError("Gib den geheimen Raum-Token vom Gastgeber ein.");
      return;
    }
    setError(null);
    setPending(true);
    connect().emit("room:join", {
      roomId: code,
      playerName,
      roomSecret: token,
    });
  };

  return (
    <div className="mx-auto grid max-w-4xl flex-1 gap-6 px-4 py-10 sm:px-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Raum erstellen</CardTitle>
          <CardDescription>
            Du bist Gastgeber und teilst Raum-ID plus geheimen Token.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-2">
            <Label htmlFor="name-create">Dein Name</Label>
            <Input
              id="name-create"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="z. B. Alex"
            />
          </div>
          <div className="grid gap-2">
            <Label>Kartendeck für den Raum</Label>
            <Select
              value={deckId}
              onValueChange={(v) => setDeckId(v as DeckId)}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {decks.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {d.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              {decks.find((d) => d.id === deckId)?.description}
            </p>
          </div>
          <Button
            type="button"
            className="w-full"
            disabled={pending}
            onClick={createRoom}
          >
            Raum öffnen
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Raum beitreten</CardTitle>
          <CardDescription>
            Raum-ID und geheimen Token vom Gastgeber eingeben.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-2">
            <Label htmlFor="name-join">Dein Name</Label>
            <Input
              id="name-join"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="room-id">Raum-ID</Label>
            <Input
              id="room-id"
              value={joinId}
              onChange={(e) => setJoinId(e.target.value.toUpperCase())}
              placeholder="z. B. H7K2M9"
              className="font-mono tracking-widest uppercase"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="room-token">Raum-Token</Label>
            <Input
              id="room-token"
              value={joinToken}
              onChange={(e) => setJoinToken(e.target.value)}
              placeholder="Geheimer Einladungs-Token"
              className="font-mono text-sm"
              autoComplete="off"
            />
          </div>
          <Button
            type="button"
            variant="secondary"
            className="w-full"
            disabled={pending}
            onClick={joinRoom}
          >
            Beitreten
          </Button>
        </CardContent>
      </Card>

      <div className="lg:col-span-2">
        <Card className="border-dashed bg-muted/30">
          <CardContent className="flex flex-wrap items-center gap-3 pt-6 text-sm text-muted-foreground">
            <Badge variant="outline">Live</Badge>
            <p>
              g2 ist eine Online-Karten-SPA: bis zu sechs Spieler pro Raum,
              Echtzeit über WebSockets. Regeln:{" "}
              <span className="text-foreground">Crazy Eights</span> (Farbe oder
              Wert passen, 8er sind Joker). Weitere Kartendecks lassen sich in{" "}
              <code className="rounded bg-muted px-1">lib/cards/decks.ts</code>{" "}
              ergänzen.
            </p>
          </CardContent>
        </Card>
        {error ? (
          <p className="mt-3 text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </div>
  );
}