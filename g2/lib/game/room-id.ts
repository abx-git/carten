const ROOM_ID_PATTERN = /^[A-Z0-9]{4,8}$/;

export function normalizeRoomId(raw: string): string {
  const id = raw.trim().toUpperCase();
  if (!ROOM_ID_PATTERN.test(id)) {
    throw new Error("INVALID_ROOM_ID");
  }
  return id;
}

export function generateRoomCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let code = "";
  for (let i = 0; i < 6; i += 1) {
    code += chars[bytes[i]! % chars.length];
  }
  return code;
}