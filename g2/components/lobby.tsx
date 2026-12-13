"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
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
import { getSocket, isSocketConfigured } from "@/lib/socket-client";
import { whenSocketReady } from "@/lib/socket-connect";
import { loadPlayerName, savePlayerName, saveSeatToken } from "@/lib/session";

function suggestRoom(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 6; i += 1) {
    s += chars[Math.floor(Math.random() * chars.length)];
  }
  return s;
}

export function Lobby() {
  const router = useRouter();
  const decks = listDeckOptions();
  const [name, setName] = useState(() =>
    typeof window === "undefined" ? "" : loadPlayerName(),
  );
  const [roomId, setRoomId] = useState("");
  useEffect(() => {
    setRoomId((prev) => (prev ? prev : suggestRoom()));
  }, []);
  const [deckId, setDeckId] = useState<DeckId>("french-52");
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

  const enter = async () => {
    const playerName = name.trim();
    const room = roomId.trim().toUpperCase();
    if (!playerName) {
      setError("Wie heißt du am Tisch?");
      return;
    }
    if (room.length < 4) {
      setError("Raumname: mindestens 4 Zeichen.");
      return;
    }
    setError(null);
    setPending(true);
    savePlayerName(playerName);

    try {
      const socket = await whenSocketReady();
      await new Promise<void>((resolve, reject) => {
        const onErr = (msg: string) => {
          cleanup();
          reject(new Error(msg));
        };
        const onJoined = ({
          roomId: id,
          seatToken,
        }: {
          roomId: string;
          seatToken: string;
        }) => {
          saveSeatToken(id, seatToken);
          cleanup();
          resolve();
        };
        const cleanup = () => {
          socket.off("room:error", onErr);
          socket.off("room:joined", onJoined);
        };
        socket.on("room:error", onErr);
        socket.on("room:joined", onJoined);
        socket.emit("room:enter", {
          roomId: room,
          playerName,
          deckId,
        });
      });
      router.push(`/room?code=${encodeURIComponent(room)}`);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Konnte den Raum nicht betreten.",
      );
      setPending(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-[calc(100dvh-4.5rem)] max-w-md flex-col justify-center gap-8 px-4 py-8">
      <div className="text-center">
        <p className="text-4xl" aria-hidden>
          🃏
        </p>
        <h1 className="font-heading mt-2 text-2xl font-bold text-emerald-50">
          Carten
        </h1>
        <p className="mt-1 text-sm text-emerald-100/70">
          Raum wählen, Platz nehmen, Karten spielen.
        </p>
      </div>

      {!isSocketConfigured() ? (
        <p
          className="rounded-xl border border-amber-500/35 bg-amber-950/45 px-3 py-2 text-sm text-amber-100"
          role="status"
        >
          Mehrspieler braucht einen Carten-Server. Trage unter GitHub{" "}
          <span className="font-mono text-xs">Settings → Variables → SOCKET_URL</span>{" "}
          die URL deines Node-Servers ein (z. B. von Render, siehe DEPLOY.md) und
          deploye erneut — oder spiele lokal mit{" "}
          <span className="font-mono text-xs">npm run dev</span> in{" "}
          <span className="font-mono text-xs">g2</span>.
        </p>
      ) : null}

      <div className="game-panel space-y-4 rounded-2xl p-5">
        <div className="grid gap-2">
          <Label htmlFor="player">Dein Name</Label>
          <Input
            id="player"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="border-white/10 bg-black/30 text-base"
            placeholder="Spielername"
            autoComplete="nickname"
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="room">Raum</Label>
          <Input
            id="room"
            value={roomId}
            onChange={(e) => setRoomId(e.target.value.toUpperCase())}
            className="font-mono text-lg tracking-[0.25em] uppercase border-white/10 bg-black/30"
          />
          <p className="text-xs text-muted-foreground">
            Gleicher Name = gleicher Tisch. Wer zuerst kommt, wählt das Deck.
          </p>
        </div>
        <div className="grid gap-2">
          <Label>Deck (wenn du der Erste bist)</Label>
          <Select
            value={deckId}
            onValueChange={(v) => setDeckId(v as DeckId)}
          >
            <SelectTrigger className="border-white/10 bg-black/30">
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
        {error ? (
          <p className="text-sm text-red-300" role="alert">
            {error}
          </p>
        ) : null}
        <Button
          type="button"
          className="game-cta h-12 w-full text-base"
          disabled={pending}
          onClick={enter}
        >
          {pending ? "Betrete Raum …" : "Am Tisch einloggen"}
        </Button>
        <Button
          type="button"
          variant="ghost"
          className="w-full text-muted-foreground"
          onClick={() => setRoomId(suggestRoom())}
        >
          Neuen Raumcode vorschlagen
        </Button>
      </div>
    </main>
  );
}