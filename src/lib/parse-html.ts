import type { ExtractedOffer, ExtractedProduct, ScanSources } from "../types";

function parsePrice(text: string): number | null {
  const normalized = text
    .replace(/\s/g, "")
    .replace(/[^\d,.-]/g, "")
    .replace(/\.(?=\d{3}(\D|$))/g, "")
    .replace(",", ".");
  const n = Number.parseFloat(normalized);
  return Number.isFinite(n) ? n : null;
}

function normalizeAvailability(raw: string | null): string | null {
  if (!raw) return null;
  const lower = raw.toLowerCase();
  if (lower.includes("instock") || lower.includes("in stock") || lower === "true") {
    return "https://schema.org/InStock";
  }
  if (
    lower.includes("outofstock") ||
    lower.includes("out of stock") ||
    lower.includes("soldout") ||
    lower === "false"
  ) {
    return "https://schema.org/OutOfStock";
  }
  return raw;
}

function offerFromObject(obj: Record<string, unknown>): ExtractedOffer {
  const priceRaw = obj.price ?? obj.lowPrice ?? obj.highPrice;
  const price =
    typeof priceRaw === "number"
      ? priceRaw
      : typeof priceRaw === "string"
        ? parsePrice(priceRaw)
        : null;
  const currency =
    typeof obj.priceCurrency === "string" ? obj.priceCurrency : null;
  const availRaw =
    typeof obj.availability === "string" ? obj.availability : null;
  return {
    price,
    currency,
    availability: normalizeAvailability(availRaw),
    rawAvailability: availRaw,
  };
}

function collectJsonLdProducts(node: unknown, out: ExtractedProduct[]) {
  if (!node || typeof node !== "object") return;
  const obj = node as Record<string, unknown>;
  const type = obj["@type"];
  const types = Array.isArray(type) ? type : type ? [type] : [];
  if (types.some((t) => String(t).toLowerCase() === "product")) {
    const offers = obj.offers;
    let offer: ExtractedOffer = {
      price: null,
      currency: null,
      availability: null,
      rawAvailability: null,
    };
    if (offers && typeof offers === "object") {
      const o = offers as Record<string, unknown>;
      if (Array.isArray(o)) {
        const first = o[0] as Record<string, unknown> | undefined;
        if (first) offer = offerFromObject(first);
      } else {
        offer = offerFromObject(o);
      }
    }
    const images = obj.image;
    let imageList: string[] | null = null;
    if (typeof images === "string") imageList = [images];
    if (Array.isArray(images)) {
      imageList = images.filter((i) => typeof i === "string") as string[];
    }
    out.push({
      name: typeof obj.name === "string" ? obj.name : null,
      description: typeof obj.description === "string" ? obj.description : null,
      image: imageList,
      gtin: typeof obj.gtin === "string" ? obj.gtin : null,
      mpn: typeof obj.mpn === "string" ? obj.mpn : null,
      sku: typeof obj.sku === "string" ? obj.sku : null,
      brand:
        typeof obj.brand === "string"
          ? obj.brand
          : obj.brand &&
              typeof obj.brand === "object" &&
              typeof (obj.brand as { name?: string }).name === "string"
            ? (obj.brand as { name: string }).name
            : null,
      offer,
      source: "json-ld",
    });
  }
  if (Array.isArray(obj["@graph"])) {
    for (const child of obj["@graph"]) collectJsonLdProducts(child, out);
  }
}

export function parseHtmlDocument(html: string, finalUrl: string): ScanSources {
  const doc = new DOMParser().parseFromString(html, "text/html");

  const jsonLdBlocks: unknown[] = [];
  const products: ExtractedProduct[] = [];

  doc.querySelectorAll('script[type="application/ld+json"]').forEach((el) => {
    const text = el.textContent?.trim();
    if (!text) return;
    try {
      const parsed = JSON.parse(text) as unknown;
      jsonLdBlocks.push(parsed);
      if (Array.isArray(parsed)) {
        for (const item of parsed) collectJsonLdProducts(item, products);
      } else {
        collectJsonLdProducts(parsed, products);
      }
    } catch {
      jsonLdBlocks.push({ __parseError: true, raw: text.slice(0, 200) });
    }
  });

  const ogPrice =
    doc.querySelector('meta[property="product:price:amount"]')?.getAttribute("content") ??
    doc.querySelector('meta[property="og:price:amount"]')?.getAttribute("content") ??
    null;
  const ogCurrency =
    doc.querySelector('meta[property="product:price:currency"]')?.getAttribute("content") ??
    doc.querySelector('meta[property="og:price:currency"]')?.getAttribute("content") ??
    null;

  const priceSelectors = [
    "[data-product-price]",
    ".price__regular .price-item--regular",
    ".product__price",
    ".price-item",
    "span.money",
    "[itemprop='price']",
  ];
  let visiblePrice: number | null = null;
  for (const sel of priceSelectors) {
    const el = doc.querySelector(sel);
    const t = el?.getAttribute("content") ?? el?.textContent ?? "";
    const p = parsePrice(t);
    if (p !== null) {
      visiblePrice = p;
      break;
    }
  }
  if (visiblePrice === null && ogPrice) {
    visiblePrice = parsePrice(ogPrice);
  }

  let visibleCurrency = ogCurrency;
  const currencyMeta = doc.querySelector('meta[itemprop="priceCurrency"]');
  if (currencyMeta?.getAttribute("content")) {
    visibleCurrency = currencyMeta.getAttribute("content");
  }

  let visibleAvailability: ScanSources["visibleAvailability"] = "unknown";
  const soldOut =
    /sold\s*out|ausverkauft|nicht verfügbar|unavailable/i.test(html) ||
    doc.querySelector("[disabled].product-form__submit") !== null;
  const addToCart = doc.querySelector(
    "button[name='add'], .product-form__submit, [data-add-to-cart]",
  );
  if (soldOut) visibleAvailability = "OutOfStock";
  else if (addToCart && !addToCart.hasAttribute("disabled")) {
    visibleAvailability = "InStock";
  }

  return {
    jsonLdBlocks,
    products,
    visiblePrice,
    visibleCurrency: visibleCurrency ?? null,
    visibleAvailability,
    ogPrice,
    ogCurrency,
    pageTitle: doc.querySelector("title")?.textContent ?? null,
    finalUrl,
    statusHint: null,
  };
}

export function parseFixtureHtml(html: string): ScanSources {
  return parseHtmlDocument(html, "https://demo.myshopify.com/products/beispiel");
}