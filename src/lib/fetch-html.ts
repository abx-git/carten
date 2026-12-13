import { getCorsProxy } from "./settings";

export async function fetchProductHtml(
  productUrl: string,
): Promise<{ html: string; statusHint: number | null }> {
  let parsed: URL;
  try {
    parsed = new URL(productUrl.trim());
  } catch {
    throw new Error("Ungültige URL — bitte eine vollständige Shopify-Produkt-URL eingeben.");
  }
  if (!parsed.protocol.startsWith("http")) {
    throw new Error("Nur http(s)-URLs werden unterstützt.");
  }

  const proxy = getCorsProxy();
  const target = proxy.includes("{url}")
    ? proxy.replace("{url}", encodeURIComponent(parsed.toString()))
  : `${proxy}${encodeURIComponent(parsed.toString())}`;

  const res = await fetch(target, { headers: { Accept: "text/html" } });
  if (!res.ok) {
    throw new Error(
      `Abruf fehlgeschlagen (${res.status}). Proxy oder Serverless-URL prüfen.`,
    );
  }
  const html = await res.text();
  if (html.length < 200) {
    throw new Error("Antwort zu kurz — Proxy blockiert möglicherweise die Anfrage.");
  }
  const statusHint = html.includes("404") && /not found|seite nicht gefunden/i.test(html)
    ? 404
    : res.status;
  return { html, statusHint };
}