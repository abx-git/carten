export function buildRoomPath(roomId: string, roomSecret: string): string {
  const code = roomId.toUpperCase();
  const params = new URLSearchParams({ key: roomSecret });
  return `/room/${code}?${params.toString()}`;
}

/** Parse pasted invite text or token-only strings. */
export function parseInviteInput(raw: string): {
  roomId?: string;
  roomSecret?: string;
} {
  const text = raw.trim();
  if (!text) return {};

  const tokenFromLabel = text.match(/Token:\s*(\S+)/i);
  if (tokenFromLabel) {
    const roomFromLabel = text.match(/Raum\s+([A-Z0-9]+)/i);
    return {
      roomId: roomFromLabel?.[1]?.toUpperCase(),
      roomSecret: tokenFromLabel[1],
    };
  }

  if (text.includes("key=")) {
    try {
      const url = new URL(text, "https://g2.local");
      const roomMatch = url.pathname.match(/\/room\/([A-Za-z0-9]+)/);
      const key = url.searchParams.get("key") ?? url.searchParams.get("token");
      return {
        roomId: roomMatch?.[1]?.toUpperCase(),
        roomSecret: key ?? undefined,
      };
    } catch {
      return {};
    }
  }

  return { roomSecret: text };
}