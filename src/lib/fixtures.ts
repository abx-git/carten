export type FixtureCase = {
  id: string;
  label: string;
  description: string;
  html: string;
};

export const FIXTURE_CASES: FixtureCase[] = [
  {
    id: "price-mismatch",
    label: "Preisabweichung (Rabatt-App)",
    description:
      "JSON-LD 49,00 €, sichtbar 39,00 € — klassischer price_mismatch im Merchant Center.",
    html: `<!DOCTYPE html><html><head>
<title>Demo Hoodie | Demo Shop</title>
<meta property="product:price:amount" content="39.00">
<meta property="product:price:currency" content="EUR">
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Product",
  "name": "Demo Hoodie",
  "image": ["https://cdn.shopify.com/s/files/hoodie.jpg"],
  "gtin": "4006381333931",
  "offers": {
    "@type": "Offer",
    "price": "49.00",
    "priceCurrency": "EUR",
    "availability": "https://schema.org/InStock"
  }
}
</script>
</head><body>
<main class="product">
  <h1>Demo Hoodie</h1>
  <span class="price-item--regular" data-product-price>€39,00</span>
  <button name="add" class="product-form__submit">In den Warenkorb</button>
</main>
</body></html>`,
  },
  {
    id: "availability-mismatch",
    label: "Verfügbarkeit widersprüchlich",
    description: "Theme zeigt Ausverkauft, JSON-LD noch InStock.",
    html: `<!DOCTYPE html><html><head>
<title>Ausverkauftes Shirt</title>
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Product",
  "name": "Basic Shirt",
  "image": ["https://cdn.shopify.com/s/files/shirt.jpg"],
  "offers": {
    "@type": "Offer",
    "price": "24.90",
    "priceCurrency": "EUR",
    "availability": "https://schema.org/InStock"
  }
}
</script>
</head><body>
<p class="price__regular"><span class="price-item">24,90 €</span></p>
<p>Sold out — ausverkauft</p>
<button disabled class="product-form__submit">Ausverkauft</button>
</body></html>`,
  },
  {
    id: "missing-gtin",
    label: "Fehlende GTIN/MPN",
    description: "Pflichtfelder für Shopping vorhanden, aber keine Kennung.",
    html: `<!DOCTYPE html><html><head>
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Product",
  "name": "Ohne GTIN",
  "image": ["https://cdn.shopify.com/s/files/1.jpg"],
  "offers": {
    "@type": "Offer",
    "price": "19.99",
    "priceCurrency": "EUR",
    "availability": "https://schema.org/InStock"
  }
}
</script>
</head><body>
<span data-product-price>19,99 €</span>
<button name="add">In den Warenkorb</button>
</body></html>`,
  },
  {
    id: "broken-jsonld",
    label: "Kaputtes JSON-LD",
    description: "Syntaxfehler im Theme-Snippet.",
    html: `<!DOCTYPE html><html><head>
<script type="application/ld+json">{ "@type": "Product", offers: }</script>
</head><body><span data-product-price>10,00 €</span></body></html>`,
  },
];