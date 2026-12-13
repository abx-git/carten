const ROOM_ID_PATTERN = /^[A-Z0-9]{4,8}$/;

export function normalizeRoomId(raw: string): string {
  const id = raw.trim().toUpperCase();
  if (!ROOM_ID_PATTERN.test(id)) {
    throw new Error("INVALID_ROOM_ID");
  }
  return id;
}