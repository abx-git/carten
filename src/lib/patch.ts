import type { ScanSources } from "../types";

export function buildCorrectedJsonLd(sources: ScanSources): {
  text: string;
  valid: boolean;
} {
  const primary = sources.products.find((p) => p.source === "json-ld");
  const price =
    sources.visiblePrice ?? primary?.offer.price ?? null;
  const currency =
    sources.visibleCurrency ?? primary?.offer.currency ?? "EUR";
  let availability = primary?.offer.availability;
  if (sources.visibleAvailability === "InStock") {
    availability = "https://schema.org/InStock";
  } else if (sources.visibleAvailability === "OutOfStock") {
    availability = "https://schema.org/OutOfStock";
  }
  if (!availability) availability = "https://schema.org/InStock";

  const product = {
    "@context": "https://schema.org",
    "@type": "Product",
    name:
      primary?.name ??
      sources.pageTitle?.replace(/\s*[|\-–].*$/, "").trim() ??
      "Produktname ergänzen",
    image: primary?.image?.length ? primary.image : ["https://example.com/bild.jpg"],
    description: primary?.description ?? undefined,
    sku: primary?.sku ?? undefined,
    gtin: primary?.gtin ?? undefined,
    mpn: primary?.mpn ?? undefined,
    brand: primary?.brand
      ? { "@type": "Brand", name: primary.brand }
      : undefined,
    offers: {
      "@type": "Offer",
      url: sources.finalUrl,
      priceCurrency: currency,
      price: price !== null ? price.toFixed(2) : undefined,
      availability,
      itemCondition: "https://schema.org/NewCondition",
    },
  };

  const cleaned = JSON.parse(JSON.stringify(product)) as Record<string, unknown>;
  const text = JSON.stringify(cleaned, null, 2);
  let valid = true;
  try {
    JSON.parse(text);
    if (cleaned.offers && !(cleaned.offers as { price?: string }).price) {
      valid = false;
    }
  } catch {
    valid = false;
  }
  return { text, valid };
}