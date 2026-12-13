"use client";

import { io, type Socket } from "socket.io-client";
import type {
  ClientToServerEvents,
  ServerToClientEvents,
} from "@/lib/socket-events";
import type { RoomPrivateState } from "@/lib/game/types";

type G2Socket = Socket<ServerToClientEvents, ClientToServerEvents>;

let socket: G2Socket | null = null;

function socketServerOrigin(): string | undefined {
  const configured = process.env.NEXT_PUBLIC_SOCKET_URL?.trim();
  if (configured) return configured.replace(/\/$/, "");
  if (typeof window === "undefined") return undefined;
  if (process.env.NODE_ENV === "development") return undefined;
  return window.location.origin;
}

export function getSocket(): G2Socket {
  if (!socket) {
    const origin = socketServerOrigin();
    socket = io(origin, {
      path: "/socket.io",
      autoConnect: false,
      transports: ["websocket", "polling"],
    });
  }
  return socket;
}

export function isSocketConfigured(): boolean {
  if (process.env.NEXT_PUBLIC_SOCKET_URL?.trim()) return true;
  return process.env.NODE_ENV === "development";
}

export type { RoomPrivateState };