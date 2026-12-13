import type { Finding, ScanSources } from "../types";

function pricesClose(a: number | null, b: number | null): boolean {
  if (a === null || b === null) return false;
  return Math.abs(a - b) < 0.02;
}

export function runMerchantChecks(sources: ScanSources): Finding[] {
  const findings: Finding[] = [];

  if (sources.statusHint === 404) {
    findings.push({
      code: "http_404",
      severity: "error",
      title: "Produktseite nicht erreichbar (404)",
      detail:
        "Defekte Produkt-URLs führen in Feeds zu Ausfällen. In der Vollversion: 301-Weiterleitung per App.",
    });
  }

  const jsonLdProducts = sources.products.filter((p) => p.source === "json-ld");

  for (const block of sources.jsonLdBlocks) {
    if (
      block &&
      typeof block === "object" &&
      "__parseError" in (block as object)
    ) {
      findings.push({
        code: "invalid_json_ld",
        severity: "error",
        title: "Ungültiges JSON-LD",
        detail: "Mindestens ein application/ld+json-Block ist kein gültiges JSON.",
      });
    }
  }

  if (jsonLdProducts.length === 0) {
    findings.push({
      code: "missing_name",
      severity: "error",
      title: "Kein Product-Schema im JSON-LD",
      detail:
        "Google Shopping erwartet strukturierte Produktdaten (Schema.org Product).",
    });
    return findings;
  }

  if (jsonLdProducts.length > 1) {
    findings.push({
      code: "multiple_product_schemas",
      severity: "warning",
      title: "Mehrere Product-Schemas",
      detail: `Es wurden ${jsonLdProducts.length} Product-Blöcke gefunden — Feed und Theme sollten ein konsistentes Objekt ausgeben.`,
    });
  }

  const primary = jsonLdProducts[0]!;

  if (!primary.name) {
    findings.push({
      code: "missing_name",
      severity: "error",
      title: "Pflichtfeld name fehlt",
      detail: "Merchant Center: Produktname im strukturierten Datensatz.",
    });
  }
  if (!primary.image?.length) {
    findings.push({
      code: "missing_image",
      severity: "error",
      title: "Pflichtfeld image fehlt",
      detail: "Mindestens eine Produktbild-URL in JSON-LD erforderlich.",
    });
  }
  if (primary.offer.price === null) {
    findings.push({
      code: "missing_price",
      severity: "error",
      title: "offers.price fehlt",
      detail: "Angebotspreis im JSON-LD ist leer oder nicht parsebar.",
    });
  }
  if (!primary.offer.currency) {
    findings.push({
      code: "missing_price_currency",
      severity: "error",
      title: "offers.priceCurrency fehlt",
      detail: "Währung (z. B. EUR) muss im Offer stehen.",
    });
  }
  if (!primary.offer.availability) {
    findings.push({
      code: "missing_availability",
      severity: "error",
      title: "offers.availability fehlt",
      detail: "Verfügbarkeit (InStock / OutOfStock) im JSON-LD angeben.",
    });
  }
  if (!primary.gtin && !primary.mpn) {
    findings.push({
      code: "missing_gtin_mpn",
      severity: "warning",
      title: "Weder GTIN noch MPN",
      detail:
        "Für viele Kategorien verlangt Google eine eindeutige Produktkennung (gtin oder mpn).",
    });
  }

  if (
    primary.offer.price !== null &&
    sources.visiblePrice !== null &&
    !pricesClose(primary.offer.price, sources.visiblePrice)
  ) {
    findings.push({
      code: "price_mismatch",
      severity: "error",
      title: "Preisabweichung (price_mismatch)",
      detail:
        "JSON-LD-Preis weicht vom sichtbaren Shop-Preis ab — typisch bei Rabatt-Apps oder veraltetem Theme-Snippet.",
      jsonLdValue: String(primary.offer.price),
      visibleValue: String(sources.visiblePrice),
    });
  }

  if (
    primary.offer.currency &&
    sources.visibleCurrency &&
    primary.offer.currency.toUpperCase() !== sources.visibleCurrency.toUpperCase()
  ) {
    findings.push({
      code: "currency_mismatch",
      severity: "error",
      title: "Währungsabweichung",
      detail: "priceCurrency im JSON-LD passt nicht zur sichtbaren Währung.",
      jsonLdValue: primary.offer.currency,
      visibleValue: sources.visibleCurrency,
    });
  }

  const jsonInStock = primary.offer.availability?.includes("InStock");
  const jsonOut = primary.offer.availability?.includes("OutOfStock");
  if (sources.visibleAvailability === "InStock" && jsonOut) {
    findings.push({
      code: "availability_mismatch",
      severity: "error",
      title: "Verfügbarkeit widersprüchlich (availability_mismatch)",
      detail: "Seite wirkt kaufbar, JSON-LD meldet OutOfStock.",
      jsonLdValue: primary.offer.rawAvailability ?? "OutOfStock",
      visibleValue: "InStock (DOM)",
    });
  }
  if (sources.visibleAvailability === "OutOfStock" && jsonInStock) {
    findings.push({
      code: "availability_mismatch",
      severity: "error",
      title: "Verfügbarkeit widersprüchlich (availability_mismatch)",
      detail: "Seite wirkt ausverkauft, JSON-LD meldet InStock.",
      jsonLdValue: primary.offer.rawAvailability ?? "InStock",
      visibleValue: "OutOfStock (DOM)",
    });
  }

  return findings;
}