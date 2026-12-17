import { useEffect, useState, useCallback } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
  LineChart,
  Line,
} from 'recharts';
import { Menu, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { MultiSelectFilter } from './components/MultiSelectFilter';

interface FilterOptions {
  brands: string[];
  regions: string[];
  rams: string[];
}

interface SaleRow {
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

interface DashboardData {
  kpis: {
    totalSales: number;
    totalQuantity: number;
    averagePrice: number;
    numberOfBrands: number;
  };
  brandSales: { brand: string; quantitySold: number }[];
  regionSales: { region: string; quantitySold: number }[];
  monthlySales: { month: string; salesValue: number }[];
  ramSales: { ram: string; quantitySold: number }[];
  priceDistribution: { range: string; binStart: number; binEnd: number; count: number }[];
  table: {
    rows: SaleRow[];
    totalRows: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
}

const PIE_COLORS = ['#636EFA', '#EF553B', '#00CC96', '#AB63FA', '#FFA15A', '#19D3F3'];

function formatCurrency(val: number): string {
  return `₹${Math.round(val).toLocaleString('en-US')}`;
}

function formatNumber(val: number): string {
  return Math.round(val).toLocaleString('en-US');
}

export default function App() {
  const [filterOptions, setFilterOptions] = useState<FilterOptions | null>(null);
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [selectedRegions, setSelectedRegions] = useState<string[]>([]);
  const [selectedRams, setSelectedRams] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    fetch('/api/filters')
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load filter options');
        return res.json();
      })
      .then((data: FilterOptions) => {
        setFilterOptions(data);
        setSelectedBrands(data.brands);
        setSelectedRegions(data.regions);
        setSelectedRams(data.rams);
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Failed to load filters');
        setLoading(false);
      });
  }, []);

  const fetchDashboard = useCallback(
    async (
      brands: string[],
      regions: string[],
      rams: string[],
      currentPage: number
    ) => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          brands: brands.length === 0 ? '__none__' : brands.join(','),
          regions: regions.length === 0 ? '__none__' : regions.join(','),
          rams: rams.length === 0 ? '__none__' : rams.join(','),
          page: String(currentPage),
          pageSize: '50',
        });
        const res = await fetch(`/api/dashboard?${params.toString()}`);
        if (!res.ok) throw new Error('Failed to load dashboard data');
        const data: DashboardData = await res.json();
        setDashboard(data);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Failed to load dashboard');
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!filterOptions) return;
    fetchDashboard(selectedBrands, selectedRegions, selectedRams, page);
  }, [filterOptions, selectedBrands, selectedRegions, selectedRams, page, fetchDashboard]);

  const handleBrandsChange = (next: string[]) => {
    setSelectedBrands(next);
    setPage(1);
  };

  const handleRegionsChange = (next: string[]) => {
    setSelectedRegions(next);
    setPage(1);
  };

  const handleRamsChange = (next: string[]) => {
    setSelectedRams(next);
    setPage(1);
  };

  return (
    <div className="flex min-h-screen bg-white text-slate-900">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar Filters */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-72 shrink-0 border-r border-slate-200 bg-slate-50 p-6 transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">🔍 Filters</h2>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded p-1 text-slate-500 hover:bg-slate-200 lg:hidden cursor-pointer"
            aria-label="Close filters"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {filterOptions ? (
          <div>
            <MultiSelectFilter
              label="Select Brand"
              options={filterOptions.brands}
              selected={selectedBrands}
              onChange={handleBrandsChange}
            />
            <MultiSelectFilter
              label="Select Region"
              options={filterOptions.regions}
              selected={selectedRegions}
              onChange={handleRegionsChange}
            />
            <MultiSelectFilter
              label="Select RAM"
              options={filterOptions.rams}
              selected={selectedRams}
              onChange={handleRamsChange}
            />
          </div>
        ) : (
          <p className="text-sm text-slate-500">Loading filters...</p>
        )}
      </aside>

      {/* Main Content */}
      <main className="min-w-0 flex-1 px-5 py-6 md:px-10 md:py-8">
        <div className="mx-auto max-w-7xl">
          {/* Header */}
          <div className="mb-6 flex items-start gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="mt-1 rounded-md border border-slate-300 p-2 text-slate-700 hover:bg-slate-100 lg:hidden cursor-pointer"
              aria-label="Open filters"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 md:text-4xl">
                📱 Mobile Sales Data Analysis Dashboard
              </h1>
              <p className="mt-2 text-sm text-slate-600 md:text-base">
                Interactive dashboard for analyzing mobile sales, brands, regions, prices and
                specifications.
              </p>
            </div>
          </div>

          {error && (
            <div className="mb-6 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* KPI Cards */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <div className="text-sm font-medium text-slate-500">💰 Total Sales</div>
              <div className="mt-1.5 text-2xl font-semibold text-slate-900 md:text-3xl">
                {dashboard ? formatCurrency(dashboard.kpis.totalSales) : '—'}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <div className="text-sm font-medium text-slate-500">📦 Quantity Sold</div>
              <div className="mt-1.5 text-2xl font-semibold text-slate-900 md:text-3xl">
                {dashboard ? formatNumber(dashboard.kpis.totalQuantity) : '—'}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <div className="text-sm font-medium text-slate-500">💵 Average Price</div>
              <div className="mt-1.5 text-2xl font-semibold text-slate-900 md:text-3xl">
                {dashboard ? formatCurrency(dashboard.kpis.averagePrice) : '—'}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <div className="text-sm font-medium text-slate-500">🏷️ Brands</div>
              <div className="mt-1.5 text-2xl font-semibold text-slate-900 md:text-3xl">
                {dashboard ? dashboard.kpis.numberOfBrands : '—'}
              </div>
            </div>
          </section>

          <hr className="my-8 border-slate-200" />

          {/* Charts */}
          {dashboard && (
            <div className="space-y-8">
              {/* Brand-wise Sales */}
              <section className="rounded-lg border border-slate-200 bg-white p-5">
                <h2 className="mb-4 text-lg font-semibold text-slate-900">Brand-wise Sales</h2>
                <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={dashboard.brandSales}
                      margin={{ top: 10, right: 20, left: 10, bottom: 30 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis
                        dataKey="brand"
                        angle={-25}
                        textAnchor="end"
                        interval={0}
                        height={60}
                        tick={{ fontSize: 12 }}
                      />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip
                        formatter={(val) => [formatNumber(Number(val ?? 0)), 'Quantity Sold']}
                      />
                      <Bar dataKey="quantitySold" fill="#636EFA" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>

              {/* Region-wise Sales */}
              <section className="rounded-lg border border-slate-200 bg-white p-5">
                <h2 className="mb-4 text-lg font-semibold text-slate-900">Region-wise Sales</h2>
                <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={dashboard.regionSales}
                        dataKey="quantitySold"
                        nameKey="region"
                        cx="50%"
                        cy="50%"
                        outerRadius={110}
                        label={({ name, percent }) =>
                          `${name} (${((percent ?? 0) * 100).toFixed(1)}%)`
                        }
                      >
                        {dashboard.regionSales.map((entry, idx) => (
                          <Cell
                            key={entry.region}
                            fill={PIE_COLORS[idx % PIE_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(val) => [formatNumber(Number(val ?? 0)), 'Quantity Sold']}
                      />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </section>

              {/* Monthly Sales Trend */}
              <section className="rounded-lg border border-slate-200 bg-white p-5">
                <h2 className="mb-4 text-lg font-semibold text-slate-900">Monthly Sales Trend</h2>
                <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={dashboard.monthlySales}
                      margin={{ top: 10, right: 20, left: 20, bottom: 20 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                      <YAxis
                        tick={{ fontSize: 12 }}
                        tickFormatter={(val: number) => `₹${(val / 1e6).toFixed(1)}M`}
                      />
                      <Tooltip
                        formatter={(val) => [formatCurrency(Number(val ?? 0)), 'Sales Value']}
                      />
                      <Line
                        type="monotone"
                        dataKey="salesValue"
                        stroke="#636EFA"
                        strokeWidth={2}
                        dot={{ r: 4 }}
                        activeDot={{ r: 6 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </section>

              {/* RAM-wise Sales */}
              <section className="rounded-lg border border-slate-200 bg-white p-5">
                <h2 className="mb-4 text-lg font-semibold text-slate-900">RAM-wise Sales</h2>
                <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={dashboard.ramSales}
                      margin={{ top: 10, right: 20, left: 10, bottom: 10 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="ram" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip
                        formatter={(val) => [formatNumber(Number(val ?? 0)), 'Quantity Sold']}
                      />
                      <Bar dataKey="quantitySold" fill="#636EFA" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>

              {/* Price Distribution */}
              <section className="rounded-lg border border-slate-200 bg-white p-5">
                <h2 className="mb-4 text-lg font-semibold text-slate-900">Price Distribution</h2>
                <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={dashboard.priceDistribution}
                      margin={{ top: 10, right: 20, left: 10, bottom: 30 }}
                      barCategoryGap={1}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis
                        dataKey="binStart"
                        tick={{ fontSize: 11 }}
                        tickFormatter={(val: number) => `₹${Math.round(val / 1000)}k`}
                        interval={4}
                      />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip
                        labelFormatter={(_label, payload) =>
                          payload?.[0]?.payload?.range ?? ''
                        }
                        formatter={(val) => [formatNumber(Number(val ?? 0)), 'Count']}
                      />
                      <Bar dataKey="count" fill="#636EFA" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>

              {/* Filtered Sales Data Table */}
              <section className="rounded-lg border border-slate-200 bg-white p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-xl font-semibold text-slate-900">
                    📊 Filtered Sales Data
                  </h2>
                  <span className="text-sm text-slate-500">
                    {loading
                      ? 'Updating...'
                      : `${formatNumber(dashboard.table.totalRows)} matching records`}
                  </span>
                </div>

                <div className="overflow-x-auto rounded-md border border-slate-200">
                  <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        <th className="whitespace-nowrap px-3 py-2.5 font-semibold">Product</th>
                        <th className="whitespace-nowrap px-3 py-2.5 font-semibold">Brand</th>
                        <th className="whitespace-nowrap px-3 py-2.5 font-semibold">Product Code</th>
                        <th className="whitespace-nowrap px-3 py-2.5 font-semibold">Price</th>
                        <th className="whitespace-nowrap px-3 py-2.5 font-semibold">Inward Date</th>
                        <th className="whitespace-nowrap px-3 py-2.5 font-semibold">Dispatch Date</th>
                        <th className="whitespace-nowrap px-3 py-2.5 font-semibold">Quantity Sold</th>
                        <th className="whitespace-nowrap px-3 py-2.5 font-semibold">Sales Value</th>
                        <th className="whitespace-nowrap px-3 py-2.5 font-semibold">Month</th>
                        <th className="whitespace-nowrap px-3 py-2.5 font-semibold">Customer Name</th>
                        <th className="whitespace-nowrap px-3 py-2.5 font-semibold">Location</th>
                        <th className="whitespace-nowrap px-3 py-2.5 font-semibold">Region</th>
                        <th className="whitespace-nowrap px-3 py-2.5 font-semibold">Processor</th>
                        <th className="whitespace-nowrap px-3 py-2.5 font-semibold">RAM</th>
                        <th className="whitespace-nowrap px-3 py-2.5 font-semibold">ROM</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {dashboard.table.rows.length === 0 ? (
                        <tr>
                          <td
                            colSpan={15}
                            className="px-4 py-8 text-center text-sm text-slate-500"
                          >
                            No records match the selected filters.
                          </td>
                        </tr>
                      ) : (
                        dashboard.table.rows.map((row, index) => (
                          <tr
                            key={`${row.productCode}-${index}`}
                            className="hover:bg-slate-50"
                          >
                            <td className="whitespace-nowrap px-3 py-2 text-slate-800">
                              {row.product}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2 font-medium text-slate-900">
                              {row.brand}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2 font-mono text-slate-600">
                              {row.productCode}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2 text-slate-800">
                              {formatCurrency(row.price)}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2 text-slate-600">
                              {row.inwardDate}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2 text-slate-600">
                              {row.dispatchDate}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2 text-slate-800">
                              {row.quantitySold}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2 font-medium text-slate-900">
                              {formatCurrency(row.salesValue)}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2 text-slate-600">
                              {row.month}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2 text-slate-700">
                              {row.customerName}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2 text-slate-600">
                              {row.customerLocation}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2 text-slate-700">
                              {row.region}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2 text-slate-600">
                              {row.processorSpecification}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2 text-slate-700">
                              {row.ram}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2 text-slate-700">
                              {row.rom}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                <div className="mt-4 flex items-center justify-between text-sm text-slate-600">
                  <span>
                    Page {dashboard.table.page} of {dashboard.table.totalPages}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={dashboard.table.page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="inline-flex items-center gap-1 rounded border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <ChevronLeft className="h-4 w-4" />
                      Prev
                    </button>
                    <button
                      type="button"
                      disabled={dashboard.table.page >= dashboard.table.totalPages}
                      onClick={() =>
                        setPage((p) => Math.min(dashboard.table.totalPages, p + 1))
                      }
                      className="inline-flex items-center gap-1 rounded border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                    >
                      Next
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </section>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
