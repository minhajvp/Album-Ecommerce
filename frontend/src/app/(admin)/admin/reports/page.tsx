'use client';

import React, { useEffect, useState, useCallback, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { 
  TrendingUp, Calendar, Download, RefreshCw, AlertCircle, 
  BarChart3, LineChart, DollarSign, ShoppingBag, Percent 
} from 'lucide-react';
import { Skeleton } from '@/components/skeletons/Skeletons';
import orderService from '@/services/orderService';
import AestheticChart from '@/components/admin/AestheticChart';

function ReportsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Read active filters from URL query parameters
  const intervalParam = searchParams.get('interval') || 'monthly';
  const startDateParam = searchParams.get('start_date') || '';
  const endDateParam = searchParams.get('end_date') || '';

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [chartType, setChartType] = useState<'bar' | 'line'>('bar');

  // Local state reflecting inputs
  const [startDate, setStartDate] = useState(startDateParam);
  const [endDate, setEndDate] = useState(endDateParam);
  const [interval, setInterval] = useState(intervalParam);

  // Raw report analytics state
  const [reportData, setReportData] = useState<{
    summary: {
      total_revenue: number;
      total_orders: number;
      average_order_value: number;
    };
    chart_data: {
      label: string;
      revenue: number;
      orders_count: number;
    }[];
  } | null>(null);

  const fetchReports = useCallback(async () => {
    setLoading(true);
    try {
      const data = await orderService.getReportsAnalytics({
        interval: intervalParam,
        start_date: startDateParam || undefined,
        end_date: endDateParam || undefined,
      });
      setReportData(data);
      setError(null);
    } catch (err: any) {
      console.error(err);
      setError('Could not retrieve time-series reports data from the server.');
    } finally {
      setLoading(false);
    }
  }, [intervalParam, startDateParam, endDateParam]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const handleApplyFilters = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const params = new URLSearchParams(searchParams.toString());
    
    params.set('interval', interval);
    if (startDate) {
      params.set('start_date', startDate);
    } else {
      params.delete('start_date');
    }
    if (endDate) {
      params.set('end_date', endDate);
    } else {
      params.delete('end_date');
    }
    params.delete('page'); // Reset standard pages
    router.push(`/admin/reports?${params.toString()}`);
  };

  const handleIntervalChange = (newInterval: string) => {
    setInterval(newInterval);
    const params = new URLSearchParams(searchParams.toString());
    params.set('interval', newInterval);
    router.push(`/admin/reports?${params.toString()}`);
  };

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const blob = await orderService.exportOrdersCsv({
        start_date: startDateParam || undefined,
        end_date: endDateParam || undefined,
      });
      
      const url = window.URL.createObjectURL(new Blob([blob], { type: 'text/csv' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `qalbums_sales_report_${intervalParam}_${startDateParam || 'all'}.csv`);
      document.body.appendChild(link);
      link.click();
      
      link.parentNode?.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      console.error(err);
      alert('Failed to generate and download orders report spreadsheet.');
    } finally {
      setExporting(false);
    }
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'KWD',
      minimumFractionDigits: 3,
    }).format(val).replace('KWD', 'KD');
  };

  return (
    <div className="space-y-6 font-poppins pb-16">
      {/* 1. Header Section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="space-y-1">
          <p className="text-xs text-neutral-400 tracking-wide uppercase font-semibold">
            Business Intelligence
          </p>
          <h1 className="text-2xl md:text-3xl font-medium text-charcoal">
            Reports & Analytics
          </h1>
        </div>

        <button
          onClick={handleExportCsv}
          disabled={exporting || loading || !reportData}
          className="px-4 py-2 bg-charcoal text-white hover:bg-charcoal/90 text-[10px] uppercase tracking-widest font-semibold flex items-center gap-2 border border-charcoal disabled:opacity-40 transition-colors select-none cursor-pointer duration-300"
        >
          {exporting ? (
            <>
              <RefreshCw size={12} className="animate-spin" />
              <span>Exporting...</span>
            </>
          ) : (
            <>
              <Download size={12} />
              <span>Export Sales Report (CSV)</span>
            </>
          )}
        </button>
      </div>

      {/* 2. Interactive Filters Dashboard */}
      <form onSubmit={handleApplyFilters} className="bg-white border border-luxury-border/30 p-4 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          {/* Interval Selector */}
          <div className="space-y-1.5">
            <span className="text-[10px] uppercase tracking-wider text-neutral-400 font-bold block">Aggregation Group</span>
            <div className="flex border border-luxury-border/30 bg-neutral-50/50">
              {['daily', 'weekly', 'monthly', 'yearly'].map((intVal) => (
                <button
                  type="button"
                  key={intVal}
                  onClick={() => handleIntervalChange(intVal)}
                  className={`px-3 py-1.5 text-[9px] uppercase tracking-wider font-semibold border-r last:border-r-0 border-luxury-border/30 transition-all select-none cursor-pointer duration-300 ${
                    intervalParam === intVal
                      ? 'bg-gold/10 text-gold-dark font-bold'
                      : 'text-neutral-500 hover:text-charcoal bg-transparent'
                  }`}
                >
                  {intVal}
                </button>
              ))}
            </div>
          </div>

          {/* Date range filter */}
          <div className="space-y-1.5">
            <span className="text-[10px] uppercase tracking-wider text-neutral-400 font-bold block">Start Date</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="px-3 py-1.5 border border-luxury-border/40 text-[11px] bg-neutral-50/20 focus:outline-none focus:border-gold font-medium select-none cursor-pointer"
            />
          </div>

          <div className="space-y-1.5">
            <span className="text-[10px] uppercase tracking-wider text-neutral-400 font-bold block">End Date</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="px-3 py-1.5 border border-luxury-border/40 text-[11px] bg-neutral-50/20 focus:outline-none focus:border-gold font-medium select-none cursor-pointer"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 self-stretch md:self-auto">
          {/* Quick Clear */}
          {(startDateParam || endDateParam) && (
            <button
              type="button"
              onClick={() => {
                setStartDate('');
                setEndDate('');
                router.push(`/admin/reports?interval=${intervalParam}`);
              }}
              className="px-4 py-2 border border-luxury-border/40 text-[10px] uppercase tracking-wider font-semibold text-charcoal hover:bg-neutral-50 transition-colors shrink-0"
            >
              Clear
            </button>
          )}

          <button
            type="submit"
            className="w-full md:w-auto px-5 py-2 bg-charcoal text-white hover:bg-charcoal/90 text-[10px] uppercase tracking-widest font-semibold flex items-center justify-center gap-1 border border-charcoal transition-colors select-none cursor-pointer duration-300"
          >
            Apply Filters
          </button>
        </div>
      </form>

      {/* 3. Summary Performance Metrics Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      ) : reportData ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Revenue Summary */}
          <Card className="p-6 flex items-center justify-between border-l-4 border-l-gold">
            <div className="space-y-1">
              <span className="text-[10px] uppercase tracking-widest text-neutral-400 font-bold">Aggregate Turnover</span>
              <h2 className="text-xl font-bold text-charcoal leading-none pt-1">
                {formatCurrency(reportData.summary.total_revenue)}
              </h2>
            </div>
            <div className="w-10 h-10 rounded-full bg-gold/10 flex items-center justify-center text-gold">
              <DollarSign size={18} />
            </div>
          </Card>

          {/* Volume Summary */}
          <Card className="p-6 flex items-center justify-between border-l-4 border-l-charcoal">
            <div className="space-y-1">
              <span className="text-[10px] uppercase tracking-widest text-neutral-400 font-bold">Total Transactions</span>
              <h2 className="text-xl font-bold text-charcoal leading-none pt-1">
                {reportData.summary.total_orders} orders
              </h2>
            </div>
            <div className="w-10 h-10 rounded-full bg-neutral-100 flex items-center justify-center text-charcoal">
              <ShoppingBag size={18} />
            </div>
          </Card>

          {/* Average summary */}
          <Card className="p-6 flex items-center justify-between border-l-4 border-l-gold-dark">
            <div className="space-y-1">
              <span className="text-[10px] uppercase tracking-widest text-neutral-400 font-bold">Average Order Value</span>
              <h2 className="text-xl font-bold text-charcoal leading-none pt-1">
                {formatCurrency(reportData.summary.average_order_value)}
              </h2>
            </div>
            <div className="w-10 h-10 rounded-full bg-gold/5 flex items-center justify-center text-gold-dark">
              <Percent size={18} />
            </div>
          </Card>
        </div>
      ) : null}

      {/* 4. Charting Workspace */}
      <Card className="p-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-luxury-border/20 pb-4 mb-6 gap-4">
          <div>
            <h3 className="text-base font-semibold text-charcoal">Turnover Analysis Time Series</h3>
            <p className="text-[10px] text-neutral-400 mt-0.5 uppercase tracking-wider">
              Time aggregation: {intervalParam}
            </p>
          </div>

          <div className="flex border border-luxury-border/30 bg-neutral-50/50">
            <button
              onClick={() => setChartType('bar')}
              className={`px-3 py-1.5 text-[9px] uppercase tracking-wider font-semibold border-r border-luxury-border/30 transition-all select-none cursor-pointer flex items-center gap-1.5 duration-300 ${
                chartType === 'bar'
                  ? 'bg-gold/10 text-gold-dark font-bold'
                  : 'text-neutral-500 hover:text-charcoal bg-transparent'
              }`}
            >
              <BarChart3 size={11} />
              <span>Bar Chart</span>
            </button>
            <button
              onClick={() => setChartType('line')}
              className={`px-3 py-1.5 text-[9px] uppercase tracking-wider font-semibold transition-all select-none cursor-pointer flex items-center gap-1.5 duration-300 ${
                chartType === 'line'
                  ? 'bg-gold/10 text-gold-dark font-bold'
                  : 'text-neutral-500 hover:text-charcoal bg-transparent'
              }`}
            >
              <LineChart size={11} />
              <span>Line Path</span>
            </button>
          </div>
        </div>

        {loading ? (
          <div className="h-64 flex flex-col justify-between p-6">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
          </div>
        ) : error ? (
          <div className="h-64 flex flex-col items-center justify-center text-center space-y-3 text-red-500">
            <AlertCircle size={32} className="stroke-[1.5]" />
            <p className="text-xs">{error}</p>
            <button
              onClick={() => fetchReports()}
              className="px-4 py-2 border border-luxury-border text-xs uppercase tracking-wider font-semibold text-charcoal hover:bg-neutral-50"
            >
              Retry
            </button>
          </div>
        ) : reportData ? (
          <AestheticChart data={reportData.chart_data} type={chartType} />
        ) : null}
      </Card>
    </div>
  );
}

export default function AdminReportsPage() {
  return (
    <Suspense fallback={
      <div className="p-8 text-center text-xs text-neutral-500">
        Loading reports dashboard...
      </div>
    }>
      <ReportsContent />
    </Suspense>
  );
}
