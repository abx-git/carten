"use client";

const NAME_KEY = "g2-player-name";
const ROOM_SECRETS_KEY = "g2-room-secrets";
const SEAT_TOKENS_KEY = "g2-seat-tokens";

export function loadPlayerName(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem(NAME_KEY) ?? "";
}

export function savePlayerName(name: string) {
  localStorage.setItem(NAME_KEY, name);
}

type TokenMap = Record<string, string>;

function loadMap(key: string): TokenMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as TokenMap;
    return typeof parsed === "object" && parsed ? parsed : {};
  } catch {
    return {};
  }
}

function saveMap(key: string, map: TokenMap) {
  localStorage.setItem(key, JSON.stringify(map));
}

export function saveRoomSecret(roomId: string, secret: string) {
  const map = loadMap(ROOM_SECRETS_KEY);
  map[roomId.toUpperCase()] = secret;
  saveMap(ROOM_SECRETS_KEY, map);
}

export function loadRoomSecret(roomId: string): string {
  const map = loadMap(ROOM_SECRETS_KEY);
  return map[roomId.toUpperCase()] ?? "";
}

export function saveSeatToken(roomId: string, token: string) {
  const map = loadMap(SEAT_TOKENS_KEY);
  map[roomId.toUpperCase()] = token;
  saveMap(SEAT_TOKENS_KEY, map);
}

export function loadSeatToken(roomId: string): string {
  const map = loadMap(SEAT_TOKENS_KEY);
  return map[roomId.toUpperCase()] ?? "";
}