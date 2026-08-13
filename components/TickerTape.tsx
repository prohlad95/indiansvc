import type { CompanyRow } from "@/lib/types";

// Pure CSS marquee -- no client-side JS needed, data comes in as a prop
// from the static data file at build time.
export default function TickerTape({ rows }: { rows: CompanyRow[] }) {
  if (rows.length === 0) return null;

  const items = [...rows, ...rows]; // duplicate for seamless loop

  return (
    <div className="bg-surface border-b border-border overflow-hidden">
      <div className="ticker-track flex whitespace-nowrap py-2 w-max">
        {items.map((row, i) => (
          <span key={i} className="flex items-center gap-2 px-5 font-data text-xs">
            <span className="text-muted">{row.ticker.replace(".NS", "")}</span>
            <span>{row.price?.toFixed(2) ?? "—"}</span>
            {row.changePercent != null && (
              <span className={row.changePercent >= 0 ? "text-positive" : "text-negative"}>
                {row.changePercent >= 0 ? "▲" : "▼"} {Math.abs(row.changePercent).toFixed(2)}%
              </span>
            )}
          </span>
        ))}
      </div>
    </div>
  );
}
