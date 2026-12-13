import { runMerchantChecks } from "./checks";
import { fetchProductHtml } from "./fetch-html";
import { buildCorrectedJsonLd } from "./patch";
import { parseFixtureHtml, parseHtmlDocument } from "./parse-html";
import type { ScanResult } from "../types";

export async function scanProductUrl(url: string): Promise<ScanResult> {
  const { html, statusHint } = await fetchProductHtml(url);
  const sources = parseHtmlDocument(html, url);
  sources.statusHint = statusHint;
  const findings = runMerchantChecks(sources);
  const { text: patchJsonLd, valid: patchValid } = buildCorrectedJsonLd(sources);
  return {
    url,
    scannedAt: new Date().toISOString(),
    sources,
    findings,
    patchJsonLd,
    patchValid,
    rawHtmlPreview: html.slice(0, 4000),
  };
}

export function scanFixtureHtml(html: string, label: string): ScanResult {
  const sources = parseFixtureHtml(html);
  const findings = runMerchantChecks(sources);
  const { text: patchJsonLd, valid: patchValid } = buildCorrectedJsonLd(sources);
  return {
    url: `fixture:${label}`,
    scannedAt: new Date().toISOString(),
    sources,
    findings,
    patchJsonLd,
    patchValid,
    rawHtmlPreview: html.slice(0, 4000),
  };
}