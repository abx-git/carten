"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { RoomClient } from "@/components/room-client";

export function RoomPageClient() {
  const searchParams = useSearchParams();
  const roomId = (searchParams.get("code") ?? "").trim();

  if (!roomId) {
    return (
      <p className="p-8 text-center text-muted-foreground">
        Kein Raum angegeben. Geh zur{" "}
        <Link href="/" className="text-emerald-300 underline">
          Lobby
        </Link>
        .
      </p>
    );
  }

  return <RoomClient roomId={roomId} />;
}