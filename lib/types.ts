export interface SeriesPoint {
  date: string;
  indexValue: number;
  benchmarkValue: number | null;
}

export interface CompanyRow {
  name: string;
  ticker: string;
  sector: string;
  listedDate: string;
  price: number | null;
  changePercent: number | null;
  marketCap: number | null;
  weightPercent: number | null;
}

export interface IndexData {
  series: SeriesPoint[];
  companyRows: CompanyRow[];
  lastUpdated: string | null;
}
