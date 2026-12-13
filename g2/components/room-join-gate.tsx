"use client";

import { useState } from "react";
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
import { parseInviteInput } from "@/lib/invite";
import { whenSocketReady } from "@/lib/socket-connect";
import {
  loadPlayerName,
  savePlayerName,
  saveRoomSecret,
  saveSeatToken,
} from "@/lib/session";

export function RoomJoinGate({
  roomId,
  initialRoomSecret = "",
  onJoined,
}: {
  roomId: string;
  initialRoomSecret?: string;
  onJoined: () => void;
}) {
  const code = roomId.toUpperCase();
  const [name, setName] = useState(() =>
    typeof window === "undefined" ? "" : loadPlayerName(),
  );
  const [token, setToken] = useState(initialRoomSecret);
  const [paste, setPaste] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const applyPaste = () => {
    const parsed = parseInviteInput(paste);
    if (parsed.roomSecret) setToken(parsed.roomSecret);
    setPaste("");
  };

  const submit = async () => {
    const playerName = name.trim();
    const roomSecret = token.trim();
    if (!playerName) {
      setError("Bitte deinen Namen eingeben.");
      return;
    }
    if (roomSecret.length < 8) {
      setError("Raum-Token fehlt oder ist zu kurz.");
      return;
    }
    setError(null);
    setPending(true);
    savePlayerName(playerName);
    saveRoomSecret(code, roomSecret);

    try {
      const socket = await whenSocketReady();
      await new Promise<void>((resolve, reject) => {
        const onErr = (msg: string) => {
          cleanup();
          reject(new Error(msg));
        };
        const onOk = ({
          seatToken,
          roomSecret: secret,
        }: {
          seatToken: string;
          roomSecret?: string;
        }) => {
          saveSeatToken(code, seatToken);
          if (secret) saveRoomSecret(code, secret);
          cleanup();
          resolve();
        };
        const cleanup = () => {
          socket.off("room:error", onErr);
          socket.off("room:joined", onOk);
        };
        socket.on("room:error", onErr);
        socket.on("room:joined", onOk);
        socket.emit("room:join", {
          roomId: code,
          playerName,
          roomSecret,
        });
      });
      onJoined();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Verbindung fehlgeschlagen.");
      setPending(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-md flex-1 flex-col justify-center px-4 py-12">
      <Card className="game-panel border-amber-500/30">
        <CardHeader>
          <CardTitle>Raum {code}</CardTitle>
          <CardDescription>
            Gib deinen Namen und den Einladungs-Token ein, um am Spiel teilzunehmen.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-2">
            <Label htmlFor="gate-name">Dein Name</Label>
            <Input
              id="gate-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Spielername"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="gate-token">Raum-Token</Label>
            <Input
              id="gate-token"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              className="font-mono text-sm"
              autoComplete="off"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="gate-paste">Oder Einladung einfügen</Label>
            <div className="flex gap-2">
              <Input
                id="gate-paste"
                value={paste}
                onChange={(e) => setPaste(e.target.value)}
                placeholder="Raum … Token: …"
                className="text-sm"
              />
              <Button type="button" variant="outline" onClick={applyPaste}>
                Übernehmen
              </Button>
            </div>
          </div>
          {error ? (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : null}
          <Button
            type="button"
            className="w-full game-cta"
            disabled={pending}
            onClick={submit}
          >
            {pending ? "Verbinde …" : "Am Tisch Platz nehmen"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}