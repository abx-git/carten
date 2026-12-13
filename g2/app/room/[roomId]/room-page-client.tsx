"use client";

import { useParams } from "next/navigation";
import { RoomClient } from "@/components/room-client";

export function RoomPageClient() {
  const params = useParams<{ roomId: string }>();
  const roomId = params.roomId ?? "";
  if (!roomId) {
    return (
      <p className="p-8 text-muted-foreground">Ungültige Raum-Adresse.</p>
    );
  }
  return <RoomClient roomId={roomId} />;
}