export type MerchantErrorCode =
  | "price_mismatch"
  | "availability_mismatch"
  | "currency_mismatch"
  | "missing_name"
  | "missing_image"
  | "missing_price"
  | "missing_price_currency"
  | "missing_availability"
  | "missing_gtin_mpn"
  | "invalid_json_ld"
  | "multiple_product_schemas"
  | "http_404";

export type Finding = {
  code: MerchantErrorCode;
  severity: "error" | "warning";
  title: string;
  detail: string;
  jsonLdValue?: string;
  visibleValue?: string;
};

export type ExtractedOffer = {
  price: number | null;
  currency: string | null;
  availability: string | null;
  rawAvailability: string | null;
};

export type ExtractedProduct = {
  name: string | null;
  description: string | null;
  image: string[] | null;
  gtin: string | null;
  mpn: string | null;
  sku: string | null;
  brand: string | null;
  offer: ExtractedOffer;
  source: "json-ld" | "microdata" | "open-graph" | "dom";
};

export type ScanSources = {
  jsonLdBlocks: unknown[];
  products: ExtractedProduct[];
  visiblePrice: number | null;
  visibleCurrency: string | null;
  visibleAvailability: "InStock" | "OutOfStock" | "unknown";
  ogPrice: string | null;
  ogCurrency: string | null;
  pageTitle: string | null;
  finalUrl: string;
  statusHint: number | null;
};

export type ScanResult = {
  url: string;
  scannedAt: string;
  sources: ScanSources;
  findings: Finding[];
  patchJsonLd: string;
  patchValid: boolean;
  rawHtmlPreview: string;
};