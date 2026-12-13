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
import { loadRoomSecret } from "@/lib/session";

export function RoomInvite({ roomId }: { roomId: string }) {
  const secret = loadRoomSecret(roomId);
  const [copied, setCopied] = useState(false);

  if (!secret) return null;

  const inviteText = `Raum ${roomId} — Token: ${secret}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(inviteText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Einladung</CardTitle>
        <CardDescription>
          Teile Raum-ID und geheimen Raum-Token — ohne Token kann niemand
          beitreten.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="break-all font-mono text-xs text-muted-foreground">
          {inviteText}
        </p>
        <Button type="button" variant="secondary" size="sm" onClick={copy}>
          {copied ? "Kopiert" : "Einladung kopieren"}
        </Button>
      </CardContent>
    </Card>
  );
}