import React from 'react';
import { DollarSign, ShoppingBag, Users, TrendingUp } from 'lucide-react';

interface KPICardsProps {
  kpis: {
    totalRevenue: number;
    totalOrders: number;
    totalUsers: number;
    avgOrderValue: number;
  };
  loading: boolean;
}

const KPICard: React.FC<{
  title: string;
  value: string;
  subtext: string;
  icon: React.ReactNode;
  loading: boolean;
  colorClass: string;
}> = ({ title, value, subtext, icon, loading, colorClass }) => {
  if (loading) {
    return (
      <div className="p-6 rounded-2xl border border-gray-150 dark:border-gray-800 bg-white dark:bg-gray-900/50 shadow-sm shimmer">
        <div className="flex justify-between items-start">
          <div className="h-4 w-24 bg-gray-200 dark:bg-gray-800 rounded mb-3"></div>
          <div className="h-8 w-8 bg-gray-200 dark:bg-gray-800 rounded-lg"></div>
        </div>
        <div className="h-8 w-36 bg-gray-200 dark:bg-gray-800 rounded mb-2"></div>
        <div className="h-3 w-28 bg-gray-200 dark:bg-gray-800 rounded"></div>
      </div>
    );
  }

  return (
    <div className="p-6 rounded-2xl border border-gray-150 dark:border-gray-800 bg-white dark:bg-gray-900/50 shadow-sm hover:shadow-md transition-shadow duration-300">
      <div className="flex justify-between items-start">
        <span className="text-gray-500 dark:text-gray-400 text-sm font-semibold tracking-wide">{title}</span>
        <div className={`p-2.5 rounded-xl ${colorClass}`}>
          {icon}
        </div>
      </div>
      <div className="mt-4">
        <h3 className="text-3xl font-extrabold text-gray-900 dark:text-gray-100 tracking-tight">{value}</h3>
        <p className="text-xs text-green-600 dark:text-green-400 font-semibold mt-1.5 flex items-center gap-1">
          <span className="flex items-center justify-center w-4 h-4 bg-green-100 dark:bg-green-950/50 rounded-full text-[10px]">▲</span>
          {subtext}
        </p>
      </div>
    </div>
  );
};

export const KPICards: React.FC<KPICardsProps> = React.memo(({ kpis, loading }) => {
  const formatCurrency = (val: number) => {
    if (val >= 1000000) return `$${(val / 1000000).toFixed(2)}M`;
    if (val >= 1000) return `$${(val / 1000).toFixed(1)}k`;
    return `$${val}`;
  };

  const formatNumber = (val: number) => {
    if (val >= 1000000) return `${(val / 1000000).toFixed(2)}M`;
    if (val >= 1000) return `${(val / 1000).toFixed(1)}k`;
    return String(val);
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      <KPICard
        title="Total Revenue"
        value={formatCurrency(kpis.totalRevenue)}
        subtext="+12.4% vs last month"
        icon={<DollarSign size={20} className="text-emerald-600 dark:text-emerald-400" />}
        colorClass="bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400"
        loading={loading}
      />
      <KPICard
        title="Total Orders"
        value={formatNumber(kpis.totalOrders)}
        subtext="+8.2% vs last month"
        icon={<ShoppingBag size={20} className="text-blue-600 dark:text-blue-400" />}
        colorClass="bg-blue-50 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400"
        loading={loading}
      />
      <KPICard
        title="Active Customers"
        value={formatNumber(kpis.totalUsers)}
        subtext="+15.3% vs last month"
        icon={<Users size={20} className="text-indigo-600 dark:text-indigo-400" />}
        colorClass="bg-indigo-50 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400"
        loading={loading}
      />
      <KPICard
        title="Avg Order Value"
        value={`$${kpis.avgOrderValue.toFixed(2)}`}
        subtext="+3.8% vs last month"
        icon={<TrendingUp size={20} className="text-amber-600 dark:text-amber-400" />}
        colorClass="bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400"
        loading={loading}
      />
    </div>
  );
});

KPICards.displayName = 'KPICards';
