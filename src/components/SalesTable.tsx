import React, { useRef } from 'react';
import { FixedSizeList as List } from 'react-window';
import type { Transaction } from '../workers/data.worker';
import { AlertCircle, FileSpreadsheet } from 'lucide-react';
import { useStore } from '../store/useStore';

interface SalesTableProps {
  transactions: Transaction[];
  loading: boolean;
}

export const SalesTable: React.FC<SalesTableProps> = ({ transactions, loading }) => {
  const { optimized } = useStore();
  const containerRef = useRef<HTMLDivElement>(null);

  // Column definitions: matching width using grid
  const gridClass = "grid grid-cols-[80px_1fr_110px_90px_90px_120px_120px] gap-4 items-center text-left px-6 py-3 border-b border-gray-100 dark:border-gray-800 text-sm";

  // Virtual Row Renderer
  const Row = ({ index, style }: { index: number; style: React.CSSProperties }) => {
    const tx = transactions[index];
    if (!tx) return null;
    
    // Highlight first item if it is newly simulated in real time
    const isNew = index === 0 && tx.id > 500000;

    return (
      <div 
        style={style} 
        className={`${gridClass} hover:bg-gray-50 dark:hover:bg-gray-850/50 ${
          isNew 
            ? 'bg-green-50/50 dark:bg-green-950/20 text-green-800 dark:text-green-300 font-medium' 
            : 'text-gray-700 dark:text-gray-300'
        } transition-colors`}
      >
        <span className="font-mono text-xs opacity-75">{String(tx.id).padStart(6, '0')}</span>
        <span>{tx.date}</span>
        <span className="font-mono font-medium">${tx.revenue.toFixed(2)}</span>
        <span className="font-mono">{tx.orders}</span>
        <span className="font-mono">{tx.users}</span>
        <td>
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300">
            {tx.region}
          </span>
        </td>
        <td>
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300">
            {tx.category}
          </span>
        </td>
      </div>
    );
  };

  // Export CSV
  const handleExportCSV = () => {
    // Build CSV Content
    const headers = ['ID', 'Date', 'Revenue', 'Orders', 'Users', 'Region', 'Category'];
    const csvRows = [headers.join(',')];

    // Read full transactions
    for (let i = 0; i < transactions.length; i++) {
      const tx = transactions[i];
      csvRows.push([
        tx.id,
        tx.date,
        tx.revenue,
        tx.orders,
        tx.users,
        `"${tx.region}"`,
        `"${tx.category}"`
      ].join(','));
    }

    const csvContent = "data:text/csv;charset=utf-8," + csvRows.join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `sales_analytics_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-900/50 border border-gray-150 dark:border-gray-800 rounded-2xl p-6 shadow-sm">
        <div className="h-6 w-48 bg-gray-200 dark:bg-gray-800 rounded mb-6 shimmer"></div>
        <div className="space-y-4">
          <div className="h-10 bg-gray-100 dark:bg-gray-850 rounded shimmer"></div>
          <div className="h-10 bg-gray-100 dark:bg-gray-850 rounded shimmer"></div>
          <div className="h-10 bg-gray-100 dark:bg-gray-850 rounded shimmer"></div>
          <div className="h-10 bg-gray-100 dark:bg-gray-850 rounded shimmer"></div>
          <div className="h-10 bg-gray-100 dark:bg-gray-850 rounded shimmer"></div>
        </div>
      </div>
    );
  }

  // Limit unoptimized rows to 5,000 to prevent outright tab crashing
  const unoptimizedMaxRows = 5000;
  const isCapped = !optimized && transactions.length > unoptimizedMaxRows;
  const unoptimizedRows = isCapped ? transactions.slice(0, unoptimizedMaxRows) : transactions;

  return (
    <div ref={containerRef} className="bg-white dark:bg-gray-900/50 border border-gray-150 dark:border-gray-800 rounded-2xl shadow-sm overflow-hidden">
      {/* Table Header Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-6 border-b border-gray-150 dark:border-gray-800 gap-4 bg-gray-50/50 dark:bg-gray-900/30">
        <div>
          <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">
            Sales Transactions Listing
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">
            Showing {transactions.length.toLocaleString()} matching transactions
          </p>
        </div>
        <button
          onClick={handleExportCSV}
          className="flex items-center gap-1.5 px-4 py-2 bg-primary dark:bg-primary-dark hover:opacity-95 text-white rounded-xl text-sm font-semibold transition cursor-pointer shadow-sm active:scale-98"
        >
          <FileSpreadsheet size={16} />
          Export CSV ({transactions.length.toLocaleString()} rows)
        </button>
      </div>

      {/* Warning for unoptimized mode capping */}
      {isCapped && (
        <div className="m-6 mb-2 p-4 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/50 rounded-xl text-amber-850 dark:text-amber-300 text-xs flex gap-2 items-start">
          <AlertCircle size={16} className="shrink-0 mt-0.5 text-amber-500" />
          <div>
            <p className="font-bold">Rendering Capped at 5,000 Rows for Unoptimized Mode</p>
            <p className="mt-0.5">
              To protect your browser from crashing under DOM overload, we are only rendering 5,000 of the {transactions.length.toLocaleString()} filtered records. Notice how rendering even 5,000 records makes the page noticeably laggy. Toggle **Optimized Mode** to render all rows instantly at 60 FPS.
            </p>
          </div>
        </div>
      )}

      {/* Grid Table Header */}
      <div className={`${gridClass} bg-gray-50/50 dark:bg-gray-900/30 font-semibold text-gray-900 dark:text-gray-100 border-b border-gray-200 dark:border-gray-800`}>
        <span>ID</span>
        <span>Date</span>
        <span>Revenue</span>
        <span>Orders</span>
        <span>Users</span>
        <span>Region</span>
        <span>Category</span>
      </div>

      {/* Grid Table Body */}
      {optimized ? (
        /* OPTIMIZED VIRTUALIZED VIEW */
        <List
          height={400}
          itemCount={transactions.length}
          itemSize={46}
          width="100%"
          className="no-scrollbar"
        >
          {Row}
        </List>
      ) : (
        /* UNOPTIMIZED STANDARD DOM VIEW */
        <div className="max-h-[400px] overflow-y-auto">
          {unoptimizedRows.map((tx, idx) => {
            const isNew = idx === 0 && tx.id > 500000;
            return (
              <div 
                key={tx.id}
                className={`${gridClass} border-b border-gray-100 dark:border-gray-800 text-gray-700 dark:text-gray-300 ${
                  isNew ? 'bg-green-50/50 dark:bg-green-950/20 text-green-800 dark:text-green-300 font-medium' : ''
                }`}
              >
                <span className="font-mono text-xs opacity-75">{String(tx.id).padStart(6, '0')}</span>
                <span>{tx.date}</span>
                <span className="font-mono font-medium">${tx.revenue.toFixed(2)}</span>
                <span className="font-mono">{tx.orders}</span>
                <span className="font-mono">{tx.users}</span>
                <div>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300">
                    {tx.region}
                  </span>
                </div>
                <div>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300">
                    {tx.category}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
