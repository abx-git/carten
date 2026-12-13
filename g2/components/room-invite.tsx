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
import { buildRoomPath } from "@/lib/invite";
import { loadRoomSecret } from "@/lib/session";

export function RoomInvite({ roomId }: { roomId: string }) {
  const secret = loadRoomSecret(roomId);
  const [copied, setCopied] = useState<"text" | "link" | null>(null);

  if (!secret) return null;

  const inviteText = `Raum ${roomId} — Token: ${secret}`;
  const invitePath = buildRoomPath(roomId, secret);
  const inviteLink =
    typeof window !== "undefined"
      ? `${window.location.origin}${invitePath}`
      : invitePath;

  const copy = async (mode: "text" | "link") => {
    try {
      await navigator.clipboard.writeText(
        mode === "link" ? inviteLink : inviteText,
      );
      setCopied(mode);
      window.setTimeout(() => setCopied(null), 2000);
    } catch {
      setCopied(null);
    }
  };

  return (
    <Card className="game-panel border-amber-500/35">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">🎟️ Einladung</CardTitle>
        <CardDescription>
          Link oder Text — ohne Token kein Beitritt.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="break-all font-mono text-[11px] text-muted-foreground">
          {inviteText}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => copy("link")}
          >
            {copied === "link" ? "Link kopiert" : "Einladungslink"}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => copy("text")}
          >
            {copied === "text" ? "Kopiert" : "Text kopieren"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}