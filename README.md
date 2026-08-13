# India Venture Index (IND-V) — clone

A market-cap weighted index of VC-backed Indian companies listed on NSE,
benchmarked against the Nifty 50. Built with Next.js + Tailwind + Recharts.

**This site is static.** It never calls Yahoo Finance while running — it
reads from a data file (`data/index-data.json`) that you regenerate
whenever you want fresh numbers. This is deliberate: Yahoo blocks automated
requests from cloud servers (which is why earlier versions of this app
broke on Vercel), but works fine from a normal home/office connection.

## Updating the data (do this whenever you want — daily, monthly, etc.)

```
npm install
npm run update-data
```

This fetches current prices + 5 years of history from Yahoo Finance and
writes `data/index-data.json`. Run it from your own computer, not a cloud
server. Then commit and push:

```
git add data/index-data.json
git commit -m "Update market data"
git push
```

Vercel will auto-redeploy with the new numbers, usually within a minute.

## Run locally

```
npm install
npm run dev
```

Open http://localhost:3000. It'll show "No data yet" until you've run
`npm run update-data` at least once.

## Deploy (free)

1. Push this folder to a new GitHub repository (make sure `package.json`
   ends up at the repo root, not inside a nested folder).
2. Go to https://vercel.com, sign in with GitHub, "Add New Project", import
   the repo, click Deploy. No environment variables needed.

## How it works

- `lib/companies.ts` — the ~18 real VC-backed companies tracked, including
  an approximate share count for each (used to compute market cap — see
  below). Edit this to add/remove companies.
- `lib/yahoo.ts` — fetches live prices + historical data from Yahoo
  Finance's unofficial chart endpoint (no API key, but not officially
  supported).
- `lib/build-index.ts` — the actual index math: market-cap weighting +
  "same-store growth" chain-linking, so new listings don't spike the index.
  Only ever runs inside `scripts/update-data.ts`, never on the live site.
- `lib/index-data.ts` — what the website actually imports: just reads the
  pre-generated `data/index-data.json`.
- `scripts/update-data.ts` — the script behind `npm run update-data`.
- `app/page.tsx`, `app/companies/page.tsx`, `app/methodology/page.tsx` —
  the three pages, all fully static.

## Known simplifications (read `app/methodology/page.tsx`)

- Share counts in `lib/companies.ts` are approximate and hand-maintained,
  since Yahoo's endpoint that used to supply market cap directly is now
  blocked for automated access. Market cap is computed as price × shares
  outstanding instead. Update the share counts occasionally — they drift
  with ESOPs, buybacks, bonus issues.
- Historical market caps use *today's* share count applied to historical
  prices (same reasoning, extended backwards in time).

## Next steps to make it more "exact"

- Add more companies to `lib/companies.ts`.
- Track real historical share-count changes for more accurate history.
- Add company detail pages (click a row in Companies).
- Add a date-range selector on the chart (1M/6M/1Y/5Y).
