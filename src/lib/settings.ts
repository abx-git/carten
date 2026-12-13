const PROXY_KEY = "feed-guard-cors-proxy";

const DEFAULT_PROXY = "https://api.allorigins.win/raw?url=";

export function getCorsProxy(): string {
  if (typeof window === "undefined") return DEFAULT_PROXY;
  const fromEnv = import.meta.env.VITE_CORS_PROXY?.trim();
  if (fromEnv) return fromEnv;
  const stored = localStorage.getItem(PROXY_KEY)?.trim();
  return stored || DEFAULT_PROXY;
}

export function setCorsProxy(value: string) {
  localStorage.setItem(PROXY_KEY, value.trim());
}