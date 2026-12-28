#!/usr/bin/env node
/* Fetches live rates from open.er-api.com and refreshes:
 *   data/rates.json   — latest EGP rate per currency (fallback file)
 *   data/history.json — one entry per day (real days only, never invented)
 * Run by .github/workflows/update-rates.yml every hour.
 * For local testing without network: HB_RATES_FIXTURE=path/to/api.json
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CODES = ["USD", "SAR", "AED", "KWD", "QAR", "EUR", "GBP"];
const API = "https://open.er-api.com/v6/latest/USD";

async function getApiData() {
  if (process.env.HB_RATES_FIXTURE) {
    return JSON.parse(readFileSync(process.env.HB_RATES_FIXTURE, "utf8"));
  }
  const res = await fetch(API);
  if (!res.ok) throw new Error("rates API HTTP " + res.status);
  return res.json();
}

const data = await getApiData();
if (data.result !== "success" || !data.rates || !data.rates.EGP) {
  throw new Error("rates API returned an unexpected payload");
}

const rates = {};
for (const code of CODES) {
  if (!data.rates[code]) throw new Error("missing currency in API payload: " + code);
  rates[code] = Math.round((data.rates.EGP / data.rates[code]) * 10000) / 10000;
}

const now = new Date();
const ratesPath = join(ROOT, "data", "rates.json");
const previous = existsSync(ratesPath) ? JSON.parse(readFileSync(ratesPath, "utf8")) : null;

writeFileSync(ratesPath, JSON.stringify({
  source: API,
  fetchedAt: now.toISOString(),
  sourceUpdatedAt: data.time_last_update_utc
    ? new Date(data.time_last_update_utc).toISOString() : null,
  base: "EGP",
  rates
}, null, 2) + "\n");

const historyPath = join(ROOT, "data", "history.json");
const history = existsSync(historyPath)
  ? (JSON.parse(readFileSync(historyPath, "utf8")).history || []) : [];
const today = now.toISOString().slice(0, 10);
const existing = history.find((h) => h.date === today);
if (existing) existing.rates = rates;
else history.push({ date: today, rates });
history.sort((a, b) => a.date.localeCompare(b.date));
writeFileSync(historyPath, JSON.stringify({ history }, null, 2) + "\n");

const changed = !previous || JSON.stringify(previous.rates) !== JSON.stringify(rates);
console.log("rates updated:", rates, "| values changed:", changed);
