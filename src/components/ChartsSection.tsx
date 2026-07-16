import React, { useRef } from 'react';
import { useStore } from '../store/useStore';
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  BarChart, 
  Bar, 
  PieChart, 
  Pie, 
  Cell, 
  Legend 
} from 'recharts';
import { toPng } from 'html-to-image';
import { Download } from 'lucide-react';

interface ChartsSectionProps {
  charts: {
    regionData: any[];
    categoryData: any[];
    dateData: any[];
  };
  loading: boolean;
}

const COLORS = ['#aa3bff', '#3b82f6', '#10b981', '#f59e0b', '#ec4899'];

export const ChartsSection: React.FC<ChartsSectionProps> = React.memo(({ charts, loading }) => {
  const { theme } = useStore();
  const isDark = theme === 'dark';
  
  const lineChartRef = useRef<HTMLDivElement>(null);
  const barChartRef = useRef<HTMLDivElement>(null);
  const pieChartRef = useRef<HTMLDivElement>(null);

  const exportChart = async (ref: React.RefObject<HTMLDivElement | null>, filename: string) => {
    if (!ref.current) return;
    try {
      // Small delay or style overrides if necessary to render fonts correctly
      const dataUrl = await toPng(ref.current, {
        quality: 0.95,
        backgroundColor: isDark ? '#111827' : '#ffffff',
        style: {
          borderRadius: '0px'
        }
      });
      const link = document.createElement('a');
      link.download = `${filename}.png`;
      link.href = dataUrl;
      link.click();
    } catch (error) {
      console.error('Error exporting chart:', error);
    }
  };

  // Custom tooltips for elegant dark/light styling
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="p-3 bg-white dark:bg-gray-950 border border-gray-150 dark:border-gray-800 rounded-xl shadow-lg text-xs">
          <p className="font-bold text-gray-900 dark:text-gray-100 mb-1">{label}</p>
          {payload.map((p: any) => (
            <p key={p.name} className="font-medium" style={{ color: p.color }}>
              {p.name}: {p.name.toLowerCase().includes('revenue') ? `$${p.value.toLocaleString()}` : p.value.toLocaleString()}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  if (loading) {
    return (
      <div className="space-y-6 mb-8">
        <div className="h-[360px] bg-white dark:bg-gray-900/50 border border-gray-150 dark:border-gray-800 rounded-2xl shimmer"></div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-[320px] bg-white dark:bg-gray-900/50 border border-gray-150 dark:border-gray-800 rounded-2xl shimmer"></div>
          <div className="h-[320px] bg-white dark:bg-gray-900/50 border border-gray-150 dark:border-gray-800 rounded-2xl shimmer"></div>
        </div>
      </div>
    );
  }

  // Format date labels slightly for clarity
  const formattedLineData = charts.dateData.map(d => ({
    ...d,
    formattedDate: new Date(d.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
  }));

  return (
    <div className="space-y-6 mb-8">
      {/* Line Chart */}
      <div ref={lineChartRef} className="relative p-6 bg-white dark:bg-gray-900/50 border border-gray-150 dark:border-gray-800 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">Revenue & Orders Over Time</h3>
            <p className="text-xs text-gray-500">Historical performance breakdown</p>
          </div>
          <button
            onClick={() => exportChart(lineChartRef, 'revenue_trends')}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg text-xs font-semibold transition cursor-pointer"
            title="Export Line Chart as PNG"
          >
            <Download size={14} />
            Export PNG
          </button>
        </div>

        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={formattedLineData}>
              <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#374151' : '#e5e7eb'} vertical={false} />
              <XAxis 
                dataKey="formattedDate" 
                stroke={isDark ? '#9ca3af' : '#4b5563'} 
                fontSize={10} 
                tickLine={false} 
              />
              <YAxis 
                yAxisId="left"
                stroke={isDark ? '#9ca3af' : '#4b5563'} 
                fontSize={10} 
                tickLine={false}
                axisLine={false}
                tickFormatter={(value) => `$${value >= 1000 ? (value / 1000).toFixed(0) + 'k' : value}`}
              />
              <YAxis 
                yAxisId="right"
                orientation="right"
                stroke={isDark ? '#9ca3af' : '#4b5563'} 
                fontSize={10} 
                tickLine={false}
                axisLine={false}
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: '11px', marginTop: '10px' }} />
              <Line 
                yAxisId="left"
                type="monotone" 
                dataKey="revenue" 
                name="Revenue" 
                stroke="#aa3bff" 
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 6 }} 
              />
              <Line 
                yAxisId="right"
                type="monotone" 
                dataKey="orders" 
                name="Orders" 
                stroke="#10b981" 
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 6 }} 
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Bar Chart */}
        <div ref={barChartRef} className="relative p-6 bg-white dark:bg-gray-900/50 border border-gray-150 dark:border-gray-800 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">Revenue by Region</h3>
              <p className="text-xs text-gray-500">Sales performance geographically</p>
            </div>
            <button
              onClick={() => exportChart(barChartRef, 'sales_by_region')}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg text-xs font-semibold transition cursor-pointer"
              title="Export Bar Chart as PNG"
            >
              <Download size={14} />
              Export PNG
            </button>
          </div>

          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.regionData}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#374151' : '#e5e7eb'} vertical={false} />
                <XAxis dataKey="name" stroke={isDark ? '#9ca3af' : '#4b5563'} fontSize={10} tickLine={false} />
                <YAxis 
                  stroke={isDark ? '#9ca3af' : '#4b5563'} 
                  fontSize={10} 
                  tickLine={false} 
                  axisLine={false}
                  tickFormatter={(value) => `$${value >= 1000 ? (value / 1000).toFixed(0) + 'k' : value}`}
                />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="revenue" name="Revenue" fill="#3b82f6" radius={[4, 4, 0, 0]}>
                  {charts.regionData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Pie Chart */}
        <div ref={pieChartRef} className="relative p-6 bg-white dark:bg-gray-900/50 border border-gray-150 dark:border-gray-800 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">Revenue by Category</h3>
              <p className="text-xs text-gray-500">Revenue distribution by product categories</p>
            </div>
            <button
              onClick={() => exportChart(pieChartRef, 'sales_by_category')}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg text-xs font-semibold transition cursor-pointer"
              title="Export Pie Chart as PNG"
            >
              <Download size={14} />
              Export PNG
            </button>
          </div>

          <div className="h-[250px] w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts.categoryData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={5}
                  dataKey="value"
                  nameKey="name"
                >
                  {charts.categoryData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => `$${value.toLocaleString()}`} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
});

ChartsSection.displayName = 'ChartsSection';
