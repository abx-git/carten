"use client";

import { getSocket } from "@/lib/socket-client";

export function whenSocketReady(
  timeoutMs = 12_000,
): Promise<ReturnType<typeof getSocket>> {
  const socket = getSocket();
  if (socket.connected) return Promise.resolve(socket);

  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      socket.off("connect", onConnect);
      reject(new Error("SOCKET_TIMEOUT"));
    }, timeoutMs);

    const onConnect = () => {
      window.clearTimeout(timer);
      resolve(socket);
    };

    socket.once("connect", onConnect);
    socket.connect();
  });
}