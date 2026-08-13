import { companies, BENCHMARK_TICKER } from "./companies";
import { getQuotes, getHistory } from "./yahoo";
import type { IndexData, SeriesPoint, CompanyRow } from "./types";

const BASE_VALUE = 100;

/**
 * Fetches live data from Yahoo Finance and computes the full index dataset.
 * Only ever called from scripts/update-data.ts (run locally, not on the
 * live site) — see that file for why.
 *
 * Index math is "same-store growth" chain-linking: a newly listed
 * company's market cap is added to the total, but its own price movement
 * only starts contributing to the index's daily return once it has been
 * listed for 30+ days, so IPOs don't cause artificial spikes.
 *
 * Market cap = price × sharesOutstanding (from lib/companies.ts), since
 * Yahoo no longer serves market cap directly via automated requests.
 */
export async function buildIndexData(): Promise<IndexData> {
  const tickers = companies.map((c) => c.ticker);

  const quotes = await getQuotes([...tickers, BENCHMARK_TICKER]);
  const histories = await Promise.all(tickers.map((t) => getHistory(t, "5y")));
  const benchmarkHistory = await getHistory(BENCHMARK_TICKER, "5y");

  const marketCapByDate: Record<string, Map<string, number>> = {};
  companies.forEach((c, i) => {
    const map = new Map<string, number>();
    for (const point of histories[i]) {
      map.set(point.date, point.close * c.sharesOutstanding);
    }
    marketCapByDate[c.ticker] = map;
  });

  const benchmarkByDate = new Map(benchmarkHistory.map((p) => [p.date, p.close]));
  const dates = benchmarkHistory.map((p) => p.date).sort();

  const series: SeriesPoint[] = [];
  let indexValue = BASE_VALUE;
  let benchmarkBase: number | null = null;
  let prevIncludedCaps: Record<string, number> | null = null;

  const isEligible = (ticker: string, date: string) => {
    const company = companies.find((c) => c.ticker === ticker)!;
    const daysSinceListing =
      (new Date(date).getTime() - new Date(company.listedDate).getTime()) / 86400000;
    return daysSinceListing >= 30;
  };

  for (const date of dates) {
    const eligibleToday = tickers.filter(
      (t) => isEligible(t, date) && marketCapByDate[t].has(date)
    );

    const capsToday: Record<string, number> = {};
    for (const t of eligibleToday) capsToday[t] = marketCapByDate[t].get(date)!;

    if (prevIncludedCaps) {
      const sameStore = Object.keys(prevIncludedCaps).filter((t) => t in capsToday);
      if (sameStore.length > 0) {
        const totalPrev = sameStore.reduce((s, t) => s + prevIncludedCaps![t], 0);
        const totalToday = sameStore.reduce((s, t) => s + capsToday[t], 0);
        if (totalPrev > 0) {
          indexValue = indexValue * (totalToday / totalPrev);
        }
      }
    }

    const benchmarkClose = benchmarkByDate.get(date) ?? null;
    if (benchmarkClose && benchmarkBase === null) benchmarkBase = benchmarkClose;
    const benchmarkValue =
      benchmarkClose && benchmarkBase ? (benchmarkClose / benchmarkBase) * BASE_VALUE : null;

    if (eligibleToday.length > 0) {
      series.push({
        date,
        indexValue: round2(indexValue),
        benchmarkValue: benchmarkValue ? round2(benchmarkValue) : null,
      });
      prevIncludedCaps = capsToday;
    }
  }

  const currentMarketCap: Record<string, number | null> = {};
  for (const c of companies) {
    const q = quotes[c.ticker];
    currentMarketCap[c.ticker] = q?.price != null ? q.price * c.sharesOutstanding : null;
  }
  const totalMarketCap = Object.values(currentMarketCap).reduce(
    (s: number, v) => s + (v ?? 0),
    0
  );

  const companyRows: CompanyRow[] = companies.map((c) => {
    const q = quotes[c.ticker];
    const marketCap = currentMarketCap[c.ticker];
    return {
      name: c.name,
      ticker: c.ticker,
      sector: c.sector,
      listedDate: c.listedDate,
      price: q?.price ?? null,
      changePercent: q?.changePercent ?? null,
      marketCap,
      weightPercent: marketCap && totalMarketCap ? round2((marketCap / totalMarketCap) * 100) : null,
    };
  });
  companyRows.sort((a, b) => (b.marketCap ?? 0) - (a.marketCap ?? 0));

  return { series, companyRows, lastUpdated: new Date().toISOString() };
}

function round2(n: number) {
  return Math.round(n * 100) / 100;
}
