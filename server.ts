import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';

export interface SaleRecord {
  product: string;
  brand: string;
  productCode: string;
  productSpecification: string;
  price: number;
  inwardDate: string;
  dispatchDate: string;
  quantitySold: number;
  customerName: string;
  customerLocation: string;
  region: string;
  processorSpecification: string;
  ram: string;
  rom: string;
  salesValue: number;
  month: string;
}

function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      fields.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current);
  return fields;
}

function toMonthPeriod(ddmmyyyy: string): string {
  const parts = ddmmyyyy.split('-');
  if (parts.length !== 3) return '';
  const [, mm, yyyy] = parts;
  return `${yyyy}-${mm}`;
}

function loadSalesData(): SaleRecord[] {
  const csvPath = path.resolve(process.cwd(), 'Mobile_Sales.csv');
  const raw = fs.readFileSync(csvPath, 'utf-8');
  const lines = raw.split(/\r?\n/);
  const records: SaleRecord[] = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const cols = parseCsvLine(line);
    if (cols.length < 14) continue;

    const price = Number(cols[4]) || 0;
    const quantitySold = Number(cols[7]) || 0;
    const dispatchDate = cols[6];

    records.push({
      product: cols[0],
      brand: cols[1],
      productCode: cols[2],
      productSpecification: cols[3],
      price,
      inwardDate: cols[5],
      dispatchDate,
      quantitySold,
      customerName: cols[8],
      customerLocation: cols[9],
      region: cols[10],
      processorSpecification: cols[11],
      ram: cols[12],
      rom: cols[13],
      salesValue: price * quantitySold,
      month: toMonthPeriod(dispatchDate),
    });
  }

  return records;
}

const salesData = loadSalesData();
const allBrands = Array.from(new Set(salesData.map((r) => r.brand))).sort();
const allRegions = Array.from(new Set(salesData.map((r) => r.region))).sort();
const allRams = Array.from(new Set(salesData.map((r) => r.ram))).sort();

function parseFilterParam(param: unknown, allValues: string[]): Set<string> {
  if (param === undefined) {
    return new Set(allValues);
  }
  const str = String(param);
  if (str === '__none__' || str === '') {
    return new Set();
  }
  return new Set(
    str
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  );
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.get('/api/filters', (_req, res) => {
    res.json({
      brands: allBrands,
      regions: allRegions,
      rams: allRams,
    });
  });

  app.get('/api/dashboard', (req, res) => {
    const selectedBrands = parseFilterParam(req.query.brands, allBrands);
    const selectedRegions = parseFilterParam(req.query.regions, allRegions);
    const selectedRams = parseFilterParam(req.query.rams, allRams);

    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = Math.min(200, Math.max(10, Number(req.query.pageSize) || 50));

    const filtered: SaleRecord[] = [];
    let totalSales = 0;
    let totalQuantity = 0;
    let priceSum = 0;
    let minPrice = Infinity;
    let maxPrice = -Infinity;

    const activeBrands = new Set<string>();
    const brandMap = new Map<string, number>();
    const regionMap = new Map<string, number>();
    const monthMap = new Map<string, number>();
    const ramMap = new Map<string, number>();

    for (let i = 0; i < salesData.length; i++) {
      const row = salesData[i];
      if (
        !selectedBrands.has(row.brand) ||
        !selectedRegions.has(row.region) ||
        !selectedRams.has(row.ram)
      ) {
        continue;
      }

      filtered.push(row);
      totalSales += row.salesValue;
      totalQuantity += row.quantitySold;
      priceSum += row.price;

      if (row.price < minPrice) minPrice = row.price;
      if (row.price > maxPrice) maxPrice = row.price;

      activeBrands.add(row.brand);
      brandMap.set(row.brand, (brandMap.get(row.brand) || 0) + row.quantitySold);
      regionMap.set(row.region, (regionMap.get(row.region) || 0) + row.quantitySold);
      if (row.month) {
        monthMap.set(row.month, (monthMap.get(row.month) || 0) + row.salesValue);
      }
      ramMap.set(row.ram, (ramMap.get(row.ram) || 0) + row.quantitySold);
    }

    const totalRows = filtered.length;
    const averagePrice = totalRows > 0 ? priceSum / totalRows : 0;

    const brandSales = Array.from(brandMap.entries())
      .map(([brand, quantitySold]) => ({ brand, quantitySold }))
      .sort((a, b) => b.quantitySold - a.quantitySold);

    const regionSales = Array.from(regionMap.entries())
      .map(([region, quantitySold]) => ({ region, quantitySold }))
      .sort((a, b) => b.quantitySold - a.quantitySold);

    const monthlySales = Array.from(monthMap.entries())
      .map(([month, salesValue]) => ({ month, salesValue }))
      .sort((a, b) => a.month.localeCompare(b.month));

    const ramSales = Array.from(ramMap.entries())
      .map(([ram, quantitySold]) => ({ ram, quantitySold }))
      .sort((a, b) => {
        const numA = parseInt(a.ram, 10);
        const numB = parseInt(b.ram, 10);
        if (!Number.isNaN(numA) && !Number.isNaN(numB)) return numA - numB;
        return a.ram.localeCompare(b.ram);
      });

    // Price Distribution histogram (nbins = 30, matching px.histogram)
    const nbins = 30;
    const priceDistribution: { range: string; binStart: number; binEnd: number; count: number }[] = [];
    if (totalRows > 0 && Number.isFinite(minPrice) && Number.isFinite(maxPrice)) {
      const span = maxPrice - minPrice || 1;
      const binWidth = span / nbins;
      const counts = new Array<number>(nbins).fill(0);

      for (let i = 0; i < filtered.length; i++) {
        const p = filtered[i].price;
        let idx = Math.floor((p - minPrice) / binWidth);
        if (idx >= nbins) idx = nbins - 1;
        if (idx < 0) idx = 0;
        counts[idx]++;
      }

      for (let b = 0; b < nbins; b++) {
        const start = Math.round(minPrice + b * binWidth);
        const end = Math.round(minPrice + (b + 1) * binWidth);
        priceDistribution.push({
          range: `₹${start.toLocaleString('en-IN')}–₹${end.toLocaleString('en-IN')}`,
          binStart: start,
          binEnd: end,
          count: counts[b],
        });
      }
    }

    const totalPages = Math.max(1, Math.ceil(totalRows / pageSize));
    const safePage = Math.min(page, totalPages);
    const startIdx = (safePage - 1) * pageSize;
    const rows = filtered.slice(startIdx, startIdx + pageSize);

    res.json({
      kpis: {
        totalSales,
        totalQuantity,
        averagePrice,
        numberOfBrands: activeBrands.size,
      },
      brandSales,
      regionSales,
      monthlySales,
      ramSales,
      priceDistribution,
      table: {
        rows,
        totalRows,
        page: safePage,
        pageSize,
        totalPages,
      },
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
