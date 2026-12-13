import { useState } from "preact/hooks";
import { FIXTURE_CASES } from "./lib/fixtures";
import { scanFixtureHtml, scanProductUrl } from "./lib/scan";
import { getCorsProxy, setCorsProxy } from "./lib/settings";
import type { ScanResult } from "./types";
import "./styles.css";

type Tab = "diagnose" | "export" | "roadmap";

export function App() {
  const [url, setUrl] = useState("");
  const [proxy, setProxy] = useState(getCorsProxy);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [tab, setTab] = useState<Tab>("diagnose");
  const [copied, setCopied] = useState(false);

  const runUrl = async () => {
    setLoading(true);
    setError(null);
    try {
      setResult(await scanProductUrl(url));
      setTab("export");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Scan fehlgeschlagen.");
    } finally {
      setLoading(false);
    }
  };

  const runFixture = (id: string) => {
    const fx = FIXTURE_CASES.find((f) => f.id === id);
    if (!fx) return;
    setError(null);
    setResult(scanFixtureHtml(fx.html, fx.label));
    setTab("export");
  };

  const saveProxy = () => {
    setCorsProxy(proxy);
    setError(null);
  };

  const copyPatch = async () => {
    if (!result?.patchJsonLd) return;
    await navigator.clipboard.writeText(result.patchJsonLd);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const primary = result?.sources.products[0];

  return (
    <div class="wrap">
      <header class="hero">
        <p class="badge">MVP · GitHub Pages</p>
        <h1>Feed Guard</h1>
        <p>
          Diagnose für Shopify-Händler: JSON-LD, sichtbarer Preis und
          Merchant-Center-Pflichtfelder — ohne Secrets im Browser.
        </p>
      </header>

      <section class="panel">
        <h2 style={{ marginTop: 0, fontSize: "1.05rem" }}>Produkt-URL scannen</h2>
        <p class="small">
          Abruf über einen konfigurierbaren CORS-Proxy / Serverless-Worker (keine
          API-Keys in dieser statischen App).
        </p>
        <div class="row">
          <input
            type="url"
            placeholder="https://dein-shop.myshopify.com/products/..."
            value={url}
            onInput={(e) => setUrl((e.target as HTMLInputElement).value)}
          />
          <button type="button" disabled={loading || !url.trim()} onClick={runUrl}>
            {loading ? "Läuft …" : "Prüfen"}
          </button>
        </div>
        <details style={{ marginTop: "0.75rem" }}>
          <summary class="small">CORS-Proxy / Worker-URL</summary>
          <div class="row" style={{ marginTop: "0.5rem" }}>
            <input
              type="text"
              value={proxy}
              onInput={(e) => setProxy((e.target as HTMLInputElement).value)}
            />
            <button type="button" class="secondary" onClick={saveProxy}>
              Speichern
            </button>
          </div>
          <p class="small">
            Platzhalter: <code>{"{url}"}</code> wird durch die Ziel-URL ersetzt,
            sonst wird die Produkt-URL angehängt.
          </p>
        </details>
        {error ? (
          <p class="error-banner" role="alert">
            {error}
          </p>
        ) : null}
      </section>

      <section class="panel">
        <h2 style={{ marginTop: 0, fontSize: "1.05rem" }}>Beispiel-Testfälle</h2>
        <p class="small">Typische Shopify-/Theme-Probleme ohne Live-URL.</p>
        <div class="fixtures">
          {FIXTURE_CASES.map((f) => (
            <button
              key={f.id}
              type="button"
              class="secondary"
              style={{ textAlign: "left", height: "auto" }}
              onClick={() => runFixture(f.id)}
            >
              <strong>{f.label}</strong>
              <br />
              <span class="small">{f.description}</span>
            </button>
          ))}
        </div>
      </section>

      {result ? (
        <section class="panel">
          <div class="tabs">
            <button
              type="button"
              class={tab === "diagnose" ? "active" : ""}
              onClick={() => setTab("diagnose")}
            >
              Diagnose
            </button>
            <button
              type="button"
              class={tab === "export" ? "active" : ""}
              onClick={() => setTab("export")}
            >
              Patch &amp; Export
            </button>
            <button
              type="button"
              class={tab === "roadmap" ? "active" : ""}
              onClick={() => setTab("roadmap")}
            >
              Vollversion (Demo)
            </button>
          </div>

          {tab === "diagnose" ? (
            <Box>
              <p class="small">
                Geprüft: <strong>{result.url}</strong> ·{" "}
                {new Date(result.scannedAt).toLocaleString("de-DE")}
              </p>
              {result.findings.length === 0 ? (
                <p>Keine Abweichungen gefunden (MVP-Regeln).</p>
              ) : (
                <ul style={{ paddingLeft: "1.1rem", margin: 0 }}>
                  {result.findings.map((f) => (
                    <li key={`${f.code}-${f.title}`} class={`finding ${f.severity === "warning" ? "warn" : ""}`}>
                      <strong>
                        <code>{f.code}</code> — {f.title}
                      </strong>
                      <p class="small" style={{ margin: "0.25rem 0" }}>
                        {f.detail}
                      </p>
                      {f.jsonLdValue || f.visibleValue ? (
                        <p class="small">
                          JSON-LD: {f.jsonLdValue ?? "—"} · Sichtbar:{" "}
                          {f.visibleValue ?? "—"}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
              <h3 style={{ fontSize: "0.95rem" }}>Extrahierte Werte</h3>
              <pre>
                {JSON.stringify(
                  {
                    sichtbar: {
                      preis: result.sources.visiblePrice,
                      waehrung: result.sources.visibleCurrency,
                      verfuegbarkeit: result.sources.visibleAvailability,
                    },
                    jsonLd: primary
                      ? {
                          name: primary.name,
                          offer: primary.offer,
                          gtin: primary.gtin,
                          mpn: primary.mpn,
                        }
                      : null,
                  },
                  null,
                  2,
                )}
              </pre>
            </Box>
          ) : null}

          {tab === "export" ? (
            <Box>
              <div class="cols cols-2">
                <Box>
                  <h3 style={{ fontSize: "0.95rem", marginTop: 0 }}>Ist (JSON-LD)</h3>
                  <pre>
                    {result.sources.jsonLdBlocks.length
                      ? JSON.stringify(result.sources.jsonLdBlocks[0], null, 2)
                      : "— kein gültiges Product-Schema —"}
                  </pre>
                </Box>
                <Box>
                  <h3 style={{ fontSize: "0.95rem", marginTop: 0 }}>
                    Soll (Patch-Vorschau)
                    {result.patchValid ? "" : " · unvollständig"}
                  </h3>
                  <pre>{result.patchJsonLd}</pre>
                  <button type="button" onClick={copyPatch}>
                    {copied ? "Kopiert ✓" : "JSON-LD kopieren"}
                  </button>
                  <p class="small" style={{ marginTop: "0.5rem" }}>
                    Für die spätere Shopify Theme App Extension — Syntax und
                    Pflichtfelder werden vor der Anzeige geprüft.
                  </p>
                </Box>
              </div>
            </Box>
          ) : null}

          {tab === "roadmap" ? (
            <>
              <p class="small" style={{ marginBottom: "1rem" }}>
                Architektur-Handbuch zu diesen Karten (OAuth, Webhooks, Theme,
                GMC, 404):{" "}
                <a
                  href="https://github.com/abx-git/carten/blob/main/docs/SHOPIFY-HANDBUCH.md"
                  target="_blank"
                  rel="noreferrer"
                >
                  SHOPIFY-HANDBUCH.md
                </a>
              </p>
              <Box class="mock-grid">
              <Box class="mock-card">
                <span class="badge">Shopify OAuth</span>
                <h4>read_products · write_products · read_themes</h4>
                <p class="small">
                  Demo: App-Freigabe und Scopes — in der Vollversion Patch direkt
                  ins Theme.
                </p>
              </Box>
              <Box class="mock-card">
                <span class="badge">Webhooks</span>
                <h4>products/update · inventory_levels/update</h4>
                <p class="small">
                  Automatische Gegenprüfung bei Preis- und Bestandsänderungen.
                </p>
              </Box>
              <Box class="mock-card">
                <span class="badge">Theme App Extension</span>
                <h4>App Embed · JSON-LD aus Metafield</h4>
                <p class="small">
                  Freigegebener Patch aus dem MVP-Generator direkt in der PDP.
                </p>
              </Box>
              <Box class="mock-card">
                <span class="badge">Google Merchant API</span>
                <h4>productstatuses</h4>
                <p class="small">
                  Abgleich mit Feed-Fehlern (price_mismatch,
                  availability_mismatch) im Merchant Center.
                </p>
              </Box>
              <Box class="mock-card">
                <span class="badge">404-Repair</span>
                <h4>301-Weiterleitungen defekter Produkt-URLs</h4>
                <p class="small">
                  Mock-Freigabe: alte Feed-URL → aktuelle PDP, bevor Google
                  sperrt.
                </p>
              </Box>
            </Box>
            </>
          ) : null}
        </section>
      ) : null}

      <footer class="small" style={{ marginTop: "2rem" }}>
        Statische SPA — keine Shopify- oder Google-Secrets im Repository. Proxy &
        Worker-URL nur lokal im Browser gespeichert.
      </footer>
    </div>
  );
}

function Box(props: {
  class?: string;
  children?: import("preact").ComponentChildren;
}) {
  return <div class={props.class}>{props.children}</div>;
}