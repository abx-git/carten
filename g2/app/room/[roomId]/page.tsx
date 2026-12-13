import { Suspense } from "react";
import { RoomPageClient } from "./room-page-client";

export default function RoomPage() {
  return (
    <Suspense
      fallback={
        <p className="flex flex-1 items-center justify-center p-8 text-muted-foreground">
          Raum wird geladen …
        </p>
      }
    >
      <RoomPageClient />
    </Suspense>
  );
}