# Feed Guard → Shopify Vollversion (Handbuch)

Dieses Dokument ordnet die **fünf Bausteine** aus dem Tab **Vollversion (Demo)** in der SPA einer konkreten **Shopify-App-Architektur** zu. Das Repository bleibt eine **GitHub-Pages-Diagnose**; OAuth, Webhooks und Schreibzugriff laufen in einem **separaten Backend**.

## MVP heute vs. Vollversion

| Status | Funktion |
| --- | --- |
| ✓ | URL- und Fixture-Scan, Regeln (`price_mismatch`, …) |
| ✓ | Patch JSON-LD kopieren (manuell ins Theme) |
| ○ | Shopify App Install (OAuth) |
| ○ | Webhooks für Preis/Bestand |
| ○ | Theme App Extension (App Embed) |
| ○ | Google Merchant API |
| ○ | 404 → 301 Redirects |

## Drei Schichten

| Schicht | Rolle | Secrets |
| --- | --- | --- |
| **GitHub Pages** | Feed Guard UI: Diagnose, Freigabe | Keine |
| **App-Backend** | OAuth, Webhooks, GMC, Redirects | Shopify- und Google-Tokens |
| **Shopify Storefront** | Gerenderte PDP + App Embed | — |

---

## Kapitel 1 — Shopify OAuth App

**Zweck:** Installierbare App im Shopify Admin; Refresh-Tokens nur serverseitig.

**Typische Scopes:**

| Scope | Zweck |
| --- | --- |
| `read_products` | Produkte, Varianten, GTIN/MPN (Admin API) |
| `write_products` | Optional Metafields für freigegebene Patches |
| `read_themes` | Theme-Assets finden (bestehendes JSON-LD) |

**Ablauf:**

1. Händler installiert die App → OAuth Authorization Code  
2. Backend tauscht Code gegen **Offline-Access-Token** (shop-spezifisch)  
3. Shop wird mit Diagnose-Jobs und Patch-Freigaben verknüpft  

---

## Kapitel 2 — Webhooks

**Zweck:** Re-Scan bei Preis- oder Bestandsänderung, bevor der Merchant-Feed driftet.

| Webhook | Reaktion |
| --- | --- |
| `products/update` | JSON-LD vs. gerenderte PDP (Preis/Titel) |
| `inventory_levels/update` | `availability_mismatch` früh erkennen |

**Ablauf:**

1. Shopify POST an signiertes Endpoint (Node/Worker, **nicht** Pages)  
2. Job: PDP-URL + letzter Snapshot  
3. Ergebnis im Händler-Dashboard  

---

## Kapitel 3 — Theme App Extension

**Zweck:** App Embed injiziert **korrigiertes JSON-LD** — die Umsetzung des MVP-Patch-Generators im Live-Theme.

| Baustein | Zweck |
| --- | --- |
| Theme App Embed | `application/ld+json` aus App-Metafield |

**Ablauf:**

1. Händler genehmigt Patch in Feed Guard  
2. Extension rendert JSON-LD im PDP-Layout  
3. Preis aus Liquid/Storefront statt veraltetem Theme-Snippet  

**Brücke zum MVP:** Tab **Patch & Export** erzeugt dasselbe Soll-JSON-LD; die Vollversion speichert es nach Freigabe als Metafield statt Copy-Paste.

---

## Kapitel 4 — Google Merchant API

**Zweck:** Abgleich strukturierter Daten mit `productstatuses` im Merchant Center.

| API | Nutzen |
| --- | --- |
| `productstatuses` | Feed-Fehler (`price_mismatch`, fehlende GTIN) bestätigen |

**Ablauf:**

1. Google OAuth serverseitig (getrennt von Shopify)  
2. `offer_id` / Link ↔ Shop-PDP-URL  
3. Dashboard: MC-Fehler ↔ Parser-Befund  

---

## Kapitel 5 — 404-Repair (301)

**Zweck:** Defekte Produkt-URLs aus alten Feeds per Redirect retten.

| Baustein | Zweck |
| --- | --- |
| Shopify Redirects API | 301 von alter Handle-URL zur aktuellen PDP |

**Ablauf:**

1. Feed-/Crawl-Liste vs. HTTP-Status der PDP  
2. Vorschlag: alte URL → neue URL  
3. Nach Freigabe Redirect anlegen  

---

## Nächster Schritt

Shopify **Partner App** + kleines Backend (OAuth, Webhooks, Metafields); die Pages-SPA bleibt die **öffentliche Diagnose** und Freigabe-Oberfläche.