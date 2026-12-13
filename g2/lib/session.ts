"use client";

const NAME_KEY = "g2-player-name";
const ID_KEY = "g2-player-id";

export function loadPlayerName(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem(NAME_KEY) ?? "";
}

export function savePlayerName(name: string) {
  localStorage.setItem(NAME_KEY, name);
}

export function loadPlayerId(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem(ID_KEY) ?? "";
}

export function savePlayerId(id: string) {
  localStorage.setItem(ID_KEY, id);
}