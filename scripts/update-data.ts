// Run this whenever you want to refresh the site's data:
//
//   npm run update-data
//
// It fetches current prices and history from Yahoo Finance, recomputes the
// index, and writes the result to data/index-data.json. The website itself
// just reads that file -- it never calls Yahoo Finance directly, so it
// can't break for site visitors and doesn't need live internet access to
// build or deploy.
//
// Run this from your own computer (not a cloud server) -- Yahoo blocks
// automated requests from most cloud/datacenter IPs, but works fine from
// a normal home/office internet connection.

import fs from "node:fs";
import path from "node:path";
import { buildIndexData } from "../lib/build-index";

async function main() {
  console.log("Fetching latest market data from Yahoo Finance...");
  const data = await buildIndexData();

  const outPath = path.join(process.cwd(), "data", "index-data.json");
  fs.writeFileSync(outPath, JSON.stringify(data, null, 2));

  console.log(
    `Done. Wrote ${data.companyRows.length} companies and ${data.series.length} days of history to data/index-data.json`
  );
  console.log(`Last updated: ${data.lastUpdated}`);
  console.log("\nNext: commit and push this file, then Vercel will redeploy with the new data.");
}

main().catch((err) => {
  console.error("Failed to update data:", err.message);
  process.exit(1);
});
