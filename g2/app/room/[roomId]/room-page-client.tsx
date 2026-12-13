"use client";

import { useParams, useSearchParams } from "next/navigation";
import { RoomClient } from "@/components/room-client";

export function RoomPageClient() {
  const params = useParams<{ roomId: string }>();
  const searchParams = useSearchParams();
  const roomId = params.roomId ?? "";
  const initialRoomSecret =
    searchParams.get("key") ?? searchParams.get("token") ?? "";

  if (!roomId) {
    return (
      <p className="p-8 text-muted-foreground">Ungültige Raum-Adresse.</p>
    );
  }
  return (
    <RoomClient roomId={roomId} initialRoomSecret={initialRoomSecret} />
  );
}