"use client";

const NAME_KEY = "carten-player-name";
const SEAT_TOKENS_KEY = "carten-seat-tokens";

export function loadPlayerName(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem(NAME_KEY) ?? "";
}

export function savePlayerName(name: string) {
  localStorage.setItem(NAME_KEY, name);
}

type TokenMap = Record<string, string>;

function loadMap(): TokenMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(SEAT_TOKENS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as TokenMap;
    return typeof parsed === "object" && parsed ? parsed : {};
  } catch {
    return {};
  }
}

export function saveSeatToken(roomId: string, token: string) {
  const map = loadMap();
  map[roomId.toUpperCase()] = token;
  localStorage.setItem(SEAT_TOKENS_KEY, JSON.stringify(map));
}

export function loadSeatToken(roomId: string): string {
  const map = loadMap();
  return map[roomId.toUpperCase()] ?? "";
}