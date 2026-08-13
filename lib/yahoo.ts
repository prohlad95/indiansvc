// Thin wrapper around Yahoo Finance's UNOFFICIAL chart endpoint.
//
// This is only ever called from scripts/update-data.ts, run locally on
// your own machine — never from the live deployed site. That sidesteps
// the whole "Yahoo blocks cloud/datacenter IPs" problem, since you're
// fetching from your home/office internet connection instead of Vercel's
// servers. See scripts/update-data.ts and the README for the workflow.

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

export interface Quote {
  price: number | null;
  previousClose: number | null;
  changePercent: number | null;
}

export interface HistoryPoint {
  date: string; // YYYY-MM-DD
  close: number;
}

interface ChartResult {
  meta: {
    regularMarketPrice?: number;
    chartPreviousClose?: number;
    previousClose?: number;
  };
  timestamp?: number[];
  indicators?: { quote?: { close?: (number | null)[] }[] };
}

async function fetchChart(symbol: string, range: string): Promise<ChartResult | null> {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
    symbol
  )}?range=${range}&interval=1d`;

  const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json" } });
  if (!res.ok) return null;
  const data = await res.json();
  return data?.chart?.result?.[0] ?? null;
}

export async function getQuote(symbol: string): Promise<Quote> {
  const result = await fetchChart(symbol, "5d");
  if (!result) return { price: null, previousClose: null, changePercent: null };

  const price = result.meta.regularMarketPrice ?? null;
  const previousClose = result.meta.chartPreviousClose ?? result.meta.previousClose ?? null;
  const changePercent =
    price != null && previousClose ? ((price - previousClose) / previousClose) * 100 : null;

  return { price, previousClose, changePercent };
}

// Fetch quotes for many symbols, a few at a time so we don't fire dozens of
// simultaneous requests at Yahoo in one go.
export async function getQuotes(symbols: string[]): Promise<Record<string, Quote>> {
  const out: Record<string, Quote> = {};
  const batchSize = 5;
  for (let i = 0; i < symbols.length; i += batchSize) {
    const batch = symbols.slice(i, i + batchSize);
    const results = await Promise.all(batch.map((s) => getQuote(s)));
    batch.forEach((s, j) => (out[s] = results[j]));
  }
  return out;
}

export async function getHistory(symbol: string, range = "5y"): Promise<HistoryPoint[]> {
  const result = await fetchChart(symbol, range);
  if (!result) return [];

  const timestamps = result.timestamp ?? [];
  const closes = result.indicators?.quote?.[0]?.close ?? [];

  const points: HistoryPoint[] = [];
  for (let i = 0; i < timestamps.length; i++) {
    const close = closes[i];
    if (close == null) continue;
    const date = new Date(timestamps[i] * 1000).toISOString().slice(0, 10);
    points.push({ date, close });
  }
  return points;
}
