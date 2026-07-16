import { useEffect, useState, useRef, useLayoutEffect } from 'react';
import { useStore } from './store/useStore';
import { PerformanceHUD } from './components/PerformanceHUD';
import { KPICards } from './components/KPICards';
import { ChartsSection } from './components/ChartsSection';
import { SalesTable } from './components/SalesTable';
import { ErrorBoundary } from './components/ErrorBoundary';
import { 
  Search, 
  Filter, 
  RefreshCw, 
  Moon, 
  Sun, 
  Activity, 
  TrendingUp, 
  Sparkles,
  Github
} from 'lucide-react';

export default function App() {
  const {
    optimized,
    theme,
    totalRows,
    kpis,
    charts,
    transactions,
    loading,
    filters,
    setOptimized,
    setTheme,
    setFilter,
    resetFilters,
    initData,
    triggerLiveUpdate
  } = useStore();

  // Search input local state for debouncing
  const [searchInput, setSearchInput] = useState(filters.search);
  const [liveUpdatesActive, setLiveUpdatesActive] = useState(true);
  const [reactRenderTime, setReactRenderTime] = useState(0);
  const [datasetSize, setDatasetSize] = useState(500000); // Default to 500k rows
  
  // Keep track of next simulated transaction ID
  const nextTxIdRef = useRef(500001);
  const renderStartTimeRef = useRef(0);

  // Initialize data on component mount
  useEffect(() => {
    initData(datasetSize);
    // Apply initial theme class
    const root = window.document.documentElement;
    root.classList.add('dark');
  }, [initData, datasetSize]);

  // Handle Search Debounce
  useEffect(() => {
    renderStartTimeRef.current = performance.now();
    const handler = setTimeout(() => {
      setFilter('search', searchInput);
    }, 300); // 300ms debounce
    return () => clearTimeout(handler);
  }, [searchInput, setFilter]);

  // Track DOM Render Time
  useLayoutEffect(() => {
    if (renderStartTimeRef.current > 0 && !loading) {
      const duration = performance.now() - renderStartTimeRef.current;
      setReactRenderTime(duration);
      renderStartTimeRef.current = 0; // Reset
    }
  }, [transactions, loading]);

  // Live updates simulation (Every 2 seconds)
  useEffect(() => {
    if (!liveUpdatesActive || loading) return;

    const interval = setInterval(() => {
      const regions = ['North', 'East', 'West', 'South'];
      const categories = ['Electronics', 'Fashion', 'Home', 'Beauty', 'Sports'];
      
      const newTx = {
        id: nextTxIdRef.current++,
        date: new Date().toISOString().split('T')[0],
        revenue: Math.round((Math.random() * 800 + 50) * 100) / 100,
        orders: Math.floor(Math.random() * 8) + 1,
        users: Math.floor(Math.random() * 30) + 3,
        region: regions[Math.floor(Math.random() * regions.length)],
        category: categories[Math.floor(Math.random() * categories.length)]
      };

      // Set timestamp of trigger for render calculation
      renderStartTimeRef.current = performance.now();
      triggerLiveUpdate(newTx);
    }, 2500);

    return () => clearInterval(interval);
  }, [liveUpdatesActive, triggerLiveUpdate, loading]);

  const handleFilterChange = <K extends keyof typeof filters>(key: K, value: typeof filters[K]) => {
    renderStartTimeRef.current = performance.now();
    setFilter(key, value);
  };

  const handleOptimizedToggle = (val: boolean) => {
    renderStartTimeRef.current = performance.now();
    setOptimized(val);
  };

  const handleThemeToggle = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  const handleDatasetChange = (size: number) => {
    setDatasetSize(size);
    nextTxIdRef.current = size + 1;
  };

  return (
    <div className="flex flex-col lg:flex-row min-h-screen bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-sans transition-colors duration-300">
      
      {/* SIDEBAR */}
      <aside className="w-full lg:w-80 shrink-0 bg-white dark:bg-gray-900 border-b lg:border-b-0 lg:border-r border-gray-150 dark:border-gray-800 p-6 flex flex-col gap-6">
        
        {/* Brand / Logo */}
        <div className="flex items-center justify-between pb-4 border-b border-gray-150 dark:border-gray-800">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-primary rounded-xl text-white shadow-md">
              <TrendingUp size={22} />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
                Veloce <span className="text-primary dark:text-primary-dark font-medium text-xs px-1.5 py-0.5 bg-primary/10 dark:bg-primary-dark/15 rounded-md">V2.0</span>
              </h1>
              <p className="text-[10px] text-gray-500 font-medium">REAL-TIME SALES ENGINE</p>
            </div>
          </div>
          <button 
            onClick={handleThemeToggle}
            className="p-2 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-xl transition cursor-pointer"
            title="Toggle theme"
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>

        {/* Dataset Size Toggle */}
        <div className="flex flex-col gap-2">
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Dataset Size</label>
          <div className="grid grid-cols-3 gap-2 p-1 bg-gray-100 dark:bg-gray-950 rounded-xl border border-gray-150 dark:border-gray-850">
            {[10000, 200000, 500000].map((size) => (
              <button
                key={size}
                onClick={() => handleDatasetChange(size)}
                className={`py-1.5 px-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                  datasetSize === size 
                    ? 'bg-white dark:bg-gray-900 text-gray-900 dark:text-white shadow-sm'
                    : 'text-gray-500 hover:text-gray-800 dark:hover:text-gray-300'
                }`}
              >
                {size >= 1000 ? `${size / 1000}k` : size}
              </button>
            ))}
          </div>
        </div>

        {/* Optimization Toggle */}
        <div className="flex flex-col gap-2">
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Engine Performance</label>
          <div className="flex flex-col gap-2 bg-gray-50 dark:bg-gray-950 p-3 rounded-2xl border border-gray-150 dark:border-gray-850">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium">Optimized Mode</span>
              <button
                onClick={() => handleOptimizedToggle(!optimized)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  optimized ? 'bg-primary' : 'bg-gray-300 dark:bg-gray-700'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                    optimized ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
            <p className="text-[10px] text-gray-500 leading-normal">
              {optimized 
                ? 'Using Web Workers to process aggregations & react-window for virtual rendering.' 
                : 'Runs filtering synchronously on main thread and renders regular DOM rows.'
              }
            </p>
          </div>
        </div>

        {/* Live Simulator Toggle */}
        <div className="flex flex-col gap-2">
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Real-Time Simulation</label>
          <div className="flex items-center justify-between bg-gray-50 dark:bg-gray-950 p-3 rounded-2xl border border-gray-150 dark:border-gray-850">
            <div className="flex items-center gap-2">
              <span className={`h-2.5 w-2.5 rounded-full ${liveUpdatesActive ? 'bg-green-500 pulse-dot' : 'bg-gray-400'}`}></span>
              <span className="text-xs font-medium">Live Inflow Simulator</span>
            </div>
            <button
              onClick={() => setLiveUpdatesActive(!liveUpdatesActive)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                liveUpdatesActive ? 'bg-green-500' : 'bg-gray-300 dark:bg-gray-700'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                  liveUpdatesActive ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Filters Panel */}
        <div className="flex flex-col gap-4 border-t border-gray-150 dark:border-gray-800 pt-6">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-1 text-sm font-bold text-gray-800 dark:text-gray-200">
              <Filter size={16} />
              <span>Filter Parameters</span>
            </div>
            <button 
              onClick={resetFilters}
              className="text-xs text-primary dark:text-primary-dark font-semibold hover:underline flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw size={12} />
              Reset All
            </button>
          </div>

          {/* Search */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-gray-500">Search Records</label>
            <div className="relative">
              <Search className="absolute left-3 top-2.5 text-gray-400" size={16} />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="ID, Region, Category..."
                className="w-full pl-9 pr-4 py-2 text-sm bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-850 rounded-xl focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary text-gray-800 dark:text-gray-100"
              />
            </div>
          </div>

          {/* Region Filters */}
          <div className="flex flex-col gap-2">
            <label className="text-xs font-semibold text-gray-500">Regions</label>
            <div className="grid grid-cols-2 gap-2">
              {['North', 'East', 'West', 'South'].map((r) => {
                const checked = filters.regions.includes(r);
                return (
                  <button
                    key={r}
                    onClick={() => {
                      const next = checked 
                        ? filters.regions.filter(x => x !== r)
                        : [...filters.regions, r];
                      handleFilterChange('regions', next);
                    }}
                    className={`py-1.5 px-2.5 rounded-xl border text-xs font-semibold transition cursor-pointer text-center ${
                      checked
                        ? 'bg-primary/10 border-primary text-primary dark:text-primary-dark'
                        : 'bg-transparent border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-900/50'
                    }`}
                  >
                    {r}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Category Filters */}
          <div className="flex flex-col gap-2">
            <label className="text-xs font-semibold text-gray-500">Categories</label>
            <div className="flex flex-col gap-1.5">
              {['Electronics', 'Fashion', 'Home', 'Beauty', 'Sports'].map((c) => {
                const checked = filters.categories.includes(c);
                return (
                  <label key={c} className="flex items-center gap-2 text-xs font-semibold text-gray-600 dark:text-gray-400 hover:text-gray-950 dark:hover:text-gray-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {
                        const next = checked
                          ? filters.categories.filter(x => x !== c)
                          : [...filters.categories, c];
                        handleFilterChange('categories', next);
                      }}
                      className="rounded border-gray-300 dark:border-gray-800 text-primary focus:ring-primary w-4 h-4 bg-gray-50 dark:bg-gray-950"
                    />
                    <span>{c}</span>
                  </label>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer info */}
        <div className="mt-auto pt-4 border-t border-gray-150 dark:border-gray-800 text-[10px] text-gray-500 font-medium flex items-center justify-between">
          <span>Google Antigravity &copy; 2026</span>
          <a href="https://github.com" target="_blank" className="flex items-center gap-1 hover:text-gray-950 dark:hover:text-gray-200 transition">
            <Github size={12} />
            <span>GitHub</span>
          </a>
        </div>
      </aside>

      {/* MAIN CONTAINER */}
      <main className="flex-1 p-6 lg:p-8 overflow-y-auto max-w-full">
        
        {/* Header HUD / Title */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-extrabold text-gray-900 dark:text-gray-100 flex items-center gap-2">
              <Sparkles className="text-primary dark:text-primary-dark" size={24} />
              Real-Time Performance Dashboard
            </h2>
            <p className="text-xs text-gray-500 mt-1">
              Analyzing <span className="font-bold text-gray-800 dark:text-gray-300">{(totalRows).toLocaleString()}</span> records in memory.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold px-3 py-1.5 bg-gray-100 dark:bg-gray-900 border border-gray-150 dark:border-gray-800 rounded-xl">
            <Activity className="text-primary dark:text-primary-dark animate-pulse" size={14} />
            <span>Data Stream: Active</span>
          </div>
        </div>

        {/* Performance metrics HUD */}
        <ErrorBoundary>
          <PerformanceHUD reactRenderTime={reactRenderTime} />
        </ErrorBoundary>

        {/* KPI metrics row */}
        <ErrorBoundary>
          <KPICards kpis={kpis} loading={loading} />
        </ErrorBoundary>

        {/* Visual Charts section */}
        <ErrorBoundary>
          <ChartsSection charts={charts} loading={loading} />
        </ErrorBoundary>

        {/* Large Virtualized Table */}
        <ErrorBoundary>
          <SalesTable transactions={transactions} loading={loading} />
        </ErrorBoundary>

      </main>
    </div>
  );
}
