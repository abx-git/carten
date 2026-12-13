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
import { parseInviteInput } from "@/lib/invite";
import { getSocket } from "@/lib/socket-client";
import { whenSocketReady } from "@/lib/socket-connect";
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
  const [invitePaste, setInvitePaste] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const socket = getSocket();
    const onError = (message: string) => {
      setError(message);
      setPending(false);
    };
    socket.on("room:error", onError);
    return () => {
      socket.off("room:error", onError);
    };
  }, []);

  const ensureName = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Bitte gib deinen Namen ein.");
      return null;
    }
    savePlayerName(trimmed);
    return trimmed;
  };

  const waitForJoined = (
    socket: ReturnType<typeof getSocket>,
    roomId: string,
  ) =>
    new Promise<void>((resolve, reject) => {
      const onErr = (msg: string) => {
        cleanup();
        reject(new Error(msg));
      };
      const onJoined = ({
        seatToken,
        roomSecret,
      }: {
        roomId: string;
        seatToken: string;
        roomSecret?: string;
      }) => {
        saveSeatToken(roomId, seatToken);
        if (roomSecret) saveRoomSecret(roomId, roomSecret);
        cleanup();
        resolve();
      };
      const cleanup = () => {
        socket.off("room:error", onErr);
        socket.off("room:joined", onJoined);
      };
      socket.on("room:error", onErr);
      socket.on("room:joined", onJoined);
    });

  const createRoom = async () => {
    const playerName = ensureName();
    if (!playerName) return;
    setError(null);
    setPending(true);
    try {
      const socket = await whenSocketReady();
      const roomId = randomRoomCode();
      const joined = waitForJoined(socket, roomId);
      socket.emit("room:create", {
        playerName,
        deckId,
        roomId,
      });
      await joined;
      router.push(`/room/${roomId}`);
    } catch (e) {
      const msg =
        e instanceof Error && e.message === "SOCKET_TIMEOUT"
          ? "Server antwortet nicht. Bitte Seite neu laden."
          : e instanceof Error
            ? e.message
            : "Raum konnte nicht erstellt werden.";
      setError(msg);
      setPending(false);
    }
  };

  const joinRoom = async () => {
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
    try {
      const socket = await whenSocketReady();
      const joined = waitForJoined(socket, code);
      socket.emit("room:join", {
        roomId: code,
        playerName,
        roomSecret: token,
      });
      await joined;
      router.push(`/room/${code}`);
    } catch (e) {
      const msg =
        e instanceof Error && e.message === "SOCKET_TIMEOUT"
          ? "Server antwortet nicht. Bitte Seite neu laden."
          : e instanceof Error
            ? e.message
            : "Beitritt fehlgeschlagen.";
      setError(msg);
      setPending(false);
    }
  };

  const applyInvitePaste = () => {
    const parsed = parseInviteInput(invitePaste);
    if (parsed.roomId) setJoinId(parsed.roomId);
    if (parsed.roomSecret) setJoinToken(parsed.roomSecret);
    setInvitePaste("");
  };

  return (
    <div className="mx-auto grid max-w-4xl flex-1 gap-6 px-4 py-10 sm:px-6 lg:grid-cols-2">
      <Card className="game-panel border-emerald-500/25">
        <CardHeader>
          <CardTitle className="font-heading text-xl">🎴 Neuer Tisch</CardTitle>
          <CardDescription>
            Eröffne einen Raum und lade Freunde mit ID und Token ein.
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
              className="border-emerald-500/20 bg-black/20"
            />
          </div>
          <div className="grid gap-2">
            <Label>Kartendeck</Label>
            <Select
              value={deckId}
              onValueChange={(v) => setDeckId(v as DeckId)}
            >
              <SelectTrigger className="w-full border-emerald-500/20 bg-black/20">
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
          </div>
          <Button
            type="button"
            className="game-cta w-full"
            disabled={pending}
            onClick={createRoom}
          >
            Tisch eröffnen
          </Button>
        </CardContent>
      </Card>

      <Card className="game-panel border-amber-500/25">
        <CardHeader>
          <CardTitle className="font-heading text-xl">🃏 Mitspielen</CardTitle>
          <CardDescription>
            Raum-ID und Token vom Gastgeber — oder Einladung einfügen.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-2">
            <Label htmlFor="invite-paste">Einladung einfügen</Label>
            <div className="flex gap-2">
              <Input
                id="invite-paste"
                value={invitePaste}
                onChange={(e) => setInvitePaste(e.target.value)}
                placeholder="Raum … Token: …"
                className="border-amber-500/20 bg-black/20 text-sm"
              />
              <Button type="button" variant="outline" onClick={applyInvitePaste}>
                OK
              </Button>
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="room-id">Raum-ID</Label>
            <Input
              id="room-id"
              value={joinId}
              onChange={(e) => setJoinId(e.target.value.toUpperCase())}
              placeholder="H7K2M9"
              className="font-mono tracking-[0.2em] uppercase border-amber-500/20 bg-black/20"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="room-token">Raum-Token</Label>
            <Input
              id="room-token"
              value={joinToken}
              onChange={(e) => setJoinToken(e.target.value)}
              className="font-mono text-sm border-amber-500/20 bg-black/20"
              autoComplete="off"
            />
          </div>
          <Button
            type="button"
            variant="secondary"
            className="w-full border-amber-400/40 bg-amber-500/15 hover:bg-amber-500/25"
            disabled={pending}
            onClick={joinRoom}
          >
            Platz nehmen
          </Button>
        </CardContent>
      </Card>

      <div className="lg:col-span-2">
        <Card className="game-panel border-dashed border-white/10 bg-black/20">
          <CardContent className="flex flex-wrap items-center gap-3 pt-6 text-sm text-muted-foreground">
            <Badge variant="outline" className="border-emerald-400/40 text-emerald-200">
              Crazy Eights
            </Badge>
            <p>
              Bis zu sechs Spieler, Echtzeit am grünen Tisch. Farbe oder Wert
              passen — die 8 ist der Joker.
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