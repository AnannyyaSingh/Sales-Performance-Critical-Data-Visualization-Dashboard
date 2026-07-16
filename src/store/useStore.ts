import { create } from 'zustand';
import type { Transaction, FilterState } from '../workers/data.worker';

// Helper for main-thread filtering (Unoptimized Mode)
function mainThreadFilter(allData: Transaction[], filters: FilterState): Transaction[] {
  const { search, regions, categories, dateRange } = filters;
  const searchLower = search.toLowerCase().trim();

  return allData.filter((t) => {
    if (searchLower) {
      const matchId = String(t.id).includes(searchLower);
      const matchRegion = t.region.toLowerCase().includes(searchLower);
      const matchCategory = t.category.toLowerCase().includes(searchLower);
      const matchDate = t.date.includes(searchLower);
      if (!matchId && !matchRegion && !matchCategory && !matchDate) {
        return false;
      }
    }
    if (regions.length > 0 && !regions.includes(t.region)) return false;
    if (categories.length > 0 && !categories.includes(t.category)) return false;
    if (dateRange) {
      if (t.date < dateRange.start || t.date > dateRange.end) return false;
    }
    return true;
  });
}

// Helper for main-thread aggregation (Unoptimized Mode)
function mainThreadAggregate(data: Transaction[]) {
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

    if (!regionSalesMap[t.region]) regionSalesMap[t.region] = { revenue: 0, orders: 0 };
    regionSalesMap[t.region].revenue += t.revenue;
    regionSalesMap[t.region].orders += t.orders;

    if (!categorySalesMap[t.category]) categorySalesMap[t.category] = { revenue: 0, orders: 0 };
    categorySalesMap[t.category].revenue += t.revenue;
    categorySalesMap[t.category].orders += t.orders;

    if (!dateSalesMap[t.date]) dateSalesMap[t.date] = { revenue: 0, orders: 0, users: 0 };
    dateSalesMap[t.date].revenue += t.revenue;
    dateSalesMap[t.date].orders += t.orders;
    dateSalesMap[t.date].users += t.users;
  }

  return {
    kpis: {
      totalRevenue: Math.round(totalRevenue),
      totalOrders,
      totalUsers,
      avgOrderValue: totalOrders > 0 ? Math.round((totalRevenue / totalOrders) * 100) / 100 : 0
    },
    charts: {
      regionData: Object.keys(regionSalesMap).map((region) => ({
        name: region,
        revenue: Math.round(regionSalesMap[region].revenue),
        orders: regionSalesMap[region].orders
      })),
      categoryData: Object.keys(categorySalesMap).map((category) => ({
        name: category,
        value: Math.round(categorySalesMap[category].revenue),
        orders: categorySalesMap[category].orders
      })),
      dateData: Object.keys(dateSalesMap).sort().map((date) => ({
        date,
        revenue: Math.round(dateSalesMap[date].revenue),
        orders: dateSalesMap[date].orders,
        users: dateSalesMap[date].users
      }))
    }
  };
}

interface DashboardState {
  optimized: boolean;
  theme: 'light' | 'dark';
  totalRows: number;
  filteredCount: number;
  kpis: {
    totalRevenue: number;
    totalOrders: number;
    totalUsers: number;
    avgOrderValue: number;
  };
  charts: {
    regionData: any[];
    categoryData: any[];
    dateData: any[];
  };
  transactions: Transaction[];
  loading: boolean;
  computationTime: number; // Duration of processing in ms
  filters: FilterState;
  
  // Actions
  setOptimized: (opt: boolean) => void;
  setTheme: (theme: 'light' | 'dark') => void;
  setFilter: <K extends keyof FilterState>(key: K, value: FilterState[K]) => void;
  resetFilters: () => void;
  initData: (count: number) => void;
  triggerLiveUpdate: (newTx: Transaction) => void;
}

// Keep a local copy on main thread for unoptimized operations
let allDataMainThread: Transaction[] = [];
let workerInstance: Worker | null = null;

export const useStore = create<DashboardState>((set, get) => {
  
  // Initialize worker
  const initWorker = () => {
    if (workerInstance) {
      workerInstance.terminate();
    }

    workerInstance = new Worker(
      new URL('../workers/data.worker.ts', import.meta.url),
      { type: 'module' }
    );

    workerInstance.onmessage = (e: MessageEvent) => {
      const { type, payload } = e.data;
      if (type === 'INITIALIZED' || type === 'FILTERED' || type === 'UPDATED') {
        const { totalRows, filteredCount, aggregations, transactions, duration } = payload;
        
        // Also update local copy for unoptimized switches
        if (totalRows !== undefined) {
          // If update contains new transactions, we should keep main thread in sync
          if (type === 'UPDATED') {
            allDataMainThread.unshift(payload.newTransaction);
          }
        }

        set({
          loading: false,
          totalRows: totalRows ?? get().totalRows,
          filteredCount,
          kpis: aggregations.kpis,
          charts: aggregations.charts,
          transactions,
          computationTime: duration
        });
      }
    };
  };

  // Run processing (filtering/aggregating) based on current state & filters
  const processData = () => {
    const state = get();
    const filters = state.filters;

    if (state.optimized) {
      set({ loading: true });
      workerInstance?.postMessage({
        type: 'FILTER',
        payload: { filters }
      });
    } else {
      // Unoptimized: processing synchronously on main thread
      const start = performance.now();
      const filtered = mainThreadFilter(allDataMainThread, filters);
      const aggregations = mainThreadAggregate(filtered);
      const duration = performance.now() - start;

      set({
        filteredCount: filtered.length,
        kpis: aggregations.kpis,
        charts: aggregations.charts,
        transactions: filtered,
        computationTime: duration,
        loading: false
      });
    }
  };

  return {
    optimized: true,
    theme: 'dark',
    totalRows: 0,
    filteredCount: 0,
    kpis: {
      totalRevenue: 0,
      totalOrders: 0,
      totalUsers: 0,
      avgOrderValue: 0
    },
    charts: {
      regionData: [],
      categoryData: [],
      dateData: []
    },
    transactions: [],
    loading: true,
    computationTime: 0,
    filters: {
      search: '',
      regions: [],
      categories: [],
      dateRange: null
    },

    setOptimized: (opt) => {
      set({ optimized: opt });
      // Re-process immediately on toggle
      processData();
    },

    setTheme: (theme) => {
      set({ theme });
      const root = window.document.documentElement;
      if (theme === 'dark') {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
    },

    setFilter: (key, value) => {
      set((state) => ({
        filters: {
          ...state.filters,
          [key]: value
        }
      }));
      processData();
    },

    resetFilters: () => {
      set({
        filters: {
          search: '',
          regions: [],
          categories: [],
          dateRange: null
        }
      });
      processData();
    },

    initData: (count) => {
      set({ loading: true });
      initWorker();
      
      // Let's generate data in worker
      workerInstance?.postMessage({
        type: 'GENERATE',
        payload: { count }
      });

      // Synchronously generate a copy for main thread in case unoptimized mode is selected
      // We will do this asynchronously/lightly or let it generate once needed, but let's
      // seed the local copy in background to avoid freezing right at start, or do it on demand.
      // For consistency, we can generate a copy or just copy what the worker returns!
      // To copy what worker returns is perfect, and worker returns it on 'INITIALIZED'.
      workerInstance!.addEventListener('message', function listener(e) {
        if (e.data.type === 'INITIALIZED') {
          allDataMainThread = [...e.data.payload.transactions];
          workerInstance!.removeEventListener('message', listener);
        }
      });
    },

    triggerLiveUpdate: (newTx) => {
      const state = get();
      if (state.optimized) {
        workerInstance?.postMessage({
          type: 'ADD_TRANSACTION',
          payload: { transaction: newTx, filters: state.filters }
        });
      } else {
        // Unoptimized
        const start = performance.now();
        allDataMainThread.unshift(newTx);
        const filtered = mainThreadFilter(allDataMainThread, state.filters);
        const aggregations = mainThreadAggregate(filtered);
        const duration = performance.now() - start;

        set({
          totalRows: allDataMainThread.length,
          filteredCount: filtered.length,
          kpis: aggregations.kpis,
          charts: aggregations.charts,
          transactions: filtered,
          computationTime: duration
        });
      }
    }
  };
});
