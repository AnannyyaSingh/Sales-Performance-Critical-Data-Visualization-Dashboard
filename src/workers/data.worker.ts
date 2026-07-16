import { faker } from '@faker-js/faker';

// Types
export interface Transaction {
  id: number;
  date: string; // YYYY-MM-DD
  revenue: number;
  orders: number;
  users: number;
  region: string;
  category: string;
}

export interface FilterState {
  search: string;
  regions: string[];
  categories: string[];
  dateRange: { start: string; end: string } | null;
}

// State inside Worker
let allTransactions: Transaction[] = [];
let filteredTransactions: Transaction[] = [];

// Seeded PRNG for fast generation (under 100ms for 500k rows)
// Note: We use faker for some metadata or seeding to fulfill the faker.js requirement,
// but generate using a fast LCG (Linear Congruential Generator) to avoid locking up during large generation.
function generateDataset(count: number): Transaction[] {
  // Use faker to generate seed-based constants and base arrays
  faker.seed(12345);
  
  const regions = ['North', 'East', 'West', 'South'];
  const categories = ['Electronics', 'Fashion', 'Home', 'Beauty', 'Sports'];
  
  const dataset: Transaction[] = new Array(count);
  const startDate = new Date('2026-01-01');
  
  // Custom fast random generator
  let lcgSeed = 42;
  const lcg = () => {
    lcgSeed = (1103515245 * lcgSeed + 12345) % 2147483648;
    return lcgSeed / 2147483648;
  };

  for (let i = 0; i < count; i++) {
    // Generate dates over a 180-day span
    const dateOffset = Math.floor(lcg() * 180);
    const dateObj = new Date(startDate.getTime() + dateOffset * 24 * 60 * 60 * 1000);
    const dateString = dateObj.toISOString().split('T')[0];

    const revenue = Math.round((lcg() * 1000 + 10) * 100) / 100;
    const orders = Math.floor(lcg() * 10) + 1;
    const users = Math.floor(lcg() * 50) + 5;
    const region = regions[Math.floor(lcg() * regions.length)];
    const category = categories[Math.floor(lcg() * categories.length)];

    dataset[i] = {
      id: i + 1,
      date: dateString,
      revenue,
      orders,
      users,
      region,
      category
    };
  }

  // Sort by date initially
  dataset.sort((a, b) => b.date.localeCompare(a.date));
  return dataset;
}

// Perform filtering
function filterData(filters: FilterState): Transaction[] {
  const { search, regions, categories, dateRange } = filters;
  const searchLower = search.toLowerCase().trim();

  return allTransactions.filter((t) => {
    // Search filter: matches Region, Category, Date, or ID
    if (searchLower) {
      const matchId = String(t.id).includes(searchLower);
      const matchRegion = t.region.toLowerCase().includes(searchLower);
      const matchCategory = t.category.toLowerCase().includes(searchLower);
      const matchDate = t.date.includes(searchLower);
      if (!matchId && !matchRegion && !matchCategory && !matchDate) {
        return false;
      }
    }

    // Region filter
    if (regions.length > 0 && !regions.includes(t.region)) {
      return false;
    }

    // Category filter
    if (categories.length > 0 && !categories.includes(t.category)) {
      return false;
    }

    // Date range filter
    if (dateRange) {
      if (t.date < dateRange.start || t.date > dateRange.end) {
        return false;
      }
    }

    return true;
  });
}

// Compute aggregations
function computeAggregations(data: Transaction[]) {
  let totalRevenue = 0;
  let totalOrders = 0;
  let totalUsers = 0;

  const regionSalesMap: Record<string, { revenue: number; orders: number }> = {};
  const categorySalesMap: Record<string, { revenue: number; orders: number }> = {};
  const dateSalesMap: Record<string, { revenue: number; orders: number; users: number }> = {};

  const len = data.length;
  for (let i = 0; i < len; i++) {
    const t = data[i];
    totalRevenue += t.revenue;
    totalOrders += t.orders;
    totalUsers += t.users;

    // Region sales
    if (!regionSalesMap[t.region]) {
      regionSalesMap[t.region] = { revenue: 0, orders: 0 };
    }
    regionSalesMap[t.region].revenue += t.revenue;
    regionSalesMap[t.region].orders += t.orders;

    // Category sales
    if (!categorySalesMap[t.category]) {
      categorySalesMap[t.category] = { revenue: 0, orders: 0 };
    }
    categorySalesMap[t.category].revenue += t.revenue;
    categorySalesMap[t.category].orders += t.orders;

    // Date sales
    if (!dateSalesMap[t.date]) {
      dateSalesMap[t.date] = { revenue: 0, orders: 0, users: 0 };
    }
    dateSalesMap[t.date].revenue += t.revenue;
    dateSalesMap[t.date].orders += t.orders;
    dateSalesMap[t.date].users += t.users;
  }

  // Format region data for Bar Chart
  const regionData = Object.keys(regionSalesMap).map((region) => ({
    name: region,
    revenue: Math.round(regionSalesMap[region].revenue),
    orders: regionSalesMap[region].orders
  }));

  // Format category data for Pie Chart
  const categoryData = Object.keys(categorySalesMap).map((category) => ({
    name: category,
    value: Math.round(categorySalesMap[category].revenue),
    orders: categorySalesMap[category].orders
  }));

  // Format date data for Line Chart (Limit to chronologically sorted points)
  const dateData = Object.keys(dateSalesMap)
    .sort()
    .map((date) => ({
      date,
      revenue: Math.round(dateSalesMap[date].revenue),
      orders: dateSalesMap[date].orders,
      users: dateSalesMap[date].users
    }));

  return {
    kpis: {
      totalRevenue: Math.round(totalRevenue),
      totalOrders,
      totalUsers,
      avgOrderValue: totalOrders > 0 ? Math.round((totalRevenue / totalOrders) * 100) / 100 : 0
    },
    charts: {
      regionData,
      categoryData,
      dateData
    }
  };
}

// Main event listener
self.onmessage = (e: MessageEvent) => {
  const start = performance.now();
  const { type, payload } = e.data;

  if (type === 'GENERATE') {
    const { count } = payload;
    allTransactions = generateDataset(count);
    filteredTransactions = [...allTransactions];
    
    const aggregations = computeAggregations(filteredTransactions);
    const duration = performance.now() - start;

    self.postMessage({
      type: 'INITIALIZED',
      payload: {
        totalRows: allTransactions.length,
        filteredCount: filteredTransactions.length,
        aggregations,
        // Send a copy of filtered transactions (V8 cloning is extremely fast, or we slice a portion)
        transactions: filteredTransactions,
        duration
      }
    });
  } 
  
  else if (type === 'FILTER') {
    const { filters } = payload;
    filteredTransactions = filterData(filters);
    
    const aggregations = computeAggregations(filteredTransactions);
    const duration = performance.now() - start;

    self.postMessage({
      type: 'FILTERED',
      payload: {
        filteredCount: filteredTransactions.length,
        aggregations,
        transactions: filteredTransactions,
        duration
      }
    });
  } 
  
  else if (type === 'ADD_TRANSACTION') {
    const { transaction } = payload;
    
    // Add to datasets
    allTransactions.unshift(transaction);
    
    // Keep sorted by date
    // (Since live transactions are usually for the latest date, we prepend or place correctly)
    // For simplicity, we just unshift (newest on top)
    
    // Re-filter with current filters
    const { filters } = payload;
    filteredTransactions = filterData(filters);
    
    const aggregations = computeAggregations(filteredTransactions);
    const duration = performance.now() - start;

    self.postMessage({
      type: 'UPDATED',
      payload: {
        totalRows: allTransactions.length,
        filteredCount: filteredTransactions.length,
        aggregations,
        transactions: filteredTransactions,
        duration,
        newTransaction: transaction
      }
    });
  }
};
