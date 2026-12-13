"use client";

import { io, type Socket } from "socket.io-client";
import type {
  ClientToServerEvents,
  ServerToClientEvents,
} from "@/lib/socket-events";
import type { RoomPrivateState } from "@/lib/game/types";

type G2Socket = Socket<ServerToClientEvents, ClientToServerEvents>;

let socket: G2Socket | null = null;

export function getSocket(): G2Socket {
  if (!socket) {
    socket = io({
      path: "/socket.io",
      autoConnect: false,
      transports: ["websocket", "polling"],
    });
  }
  return socket;
}

export type { RoomPrivateState };