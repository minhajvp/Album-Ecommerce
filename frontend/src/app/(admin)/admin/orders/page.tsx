'use client';

import React, { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { Card } from '@/components/ui/Card';
import { ShoppingBag, Search, Eye, Filter, RefreshCw, Download, Calendar } from 'lucide-react';
import { Skeleton } from '@/components/skeletons/Skeletons';
import orderService from '@/services/orderService';
import { Order, OrderStatus } from '@/types/order';

const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Pending Payment',
  paid: 'Paid / Upload Pending',
  uploaded: 'Photos Uploaded',
  in_production: 'In Production',
  printed: 'Printed',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

function OrdersContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const statusParam = searchParams.get('status') || '';
  const searchParam = searchParams.get('search') || '';
  const pageParam = parseInt(searchParams.get('page') || '1', 10);
  const startDateParam = searchParams.get('start_date') || '';
  const endDateParam = searchParams.get('end_date') || '';

  const [orders, setOrders] = useState<Order[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [searchTerm, setSearchTerm] = useState(searchParam);
  const [statusFilter, setStatusFilter] = useState(statusParam);
  const [startDate, setStartDate] = useState(startDateParam);
  const [endDate, setEndDate] = useState(endDateParam);
  const [exporting, setExporting] = useState(false);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const res = await orderService.getAdminOrders({
        search: searchParam,
        status: statusParam,
        page: pageParam,
        start_date: startDateParam || undefined,
        end_date: endDateParam || undefined,
      });
      setOrders(res.results);
      setTotalCount(res.count);
      setError(null);
    } catch (err: any) {
      console.error(err);
      setError('Failed to fetch premium orders list.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [statusParam, searchParam, pageParam, startDateParam, endDateParam]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams(searchParams.toString());
    if (searchTerm) {
      params.set('search', searchTerm);
    } else {
      params.delete('search');
    }
    params.delete('page'); // Reset to page 1 for new search
    router.push(`/admin/orders?${params.toString()}`);
  };

  const handleStatusFilterChange = (status: string) => {
    setStatusFilter(status);
    const params = new URLSearchParams(searchParams.toString());
    if (status) {
      params.set('status', status);
    } else {
      params.delete('status');
    }
    params.delete('page'); // Reset to page 1 for status filter changes
    router.push(`/admin/orders?${params.toString()}`);
  };

  const handleApplyDateFilters = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const params = new URLSearchParams(searchParams.toString());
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
    router.push(`/admin/orders?${params.toString()}`);
  };

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const blob = await orderService.exportOrdersCsv({
        search: searchParam || undefined,
        status: statusParam || undefined,
        start_date: startDateParam || undefined,
        end_date: endDateParam || undefined,
      });
      
      const url = window.URL.createObjectURL(new Blob([blob], { type: 'text/csv' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `qalbums_orders_report_${new Date().toISOString().slice(0,10)}.csv`);
      document.body.appendChild(link);
      link.click();
      
      link.parentNode?.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      console.error(err);
      alert('Failed to export orders registry to CSV.');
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

  const totalPages = Math.ceil(totalCount / 30);
  const startEntry = totalCount === 0 ? 0 : (pageParam - 1) * 30 + 1;
  const endEntry = Math.min(pageParam * 30, totalCount);

  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage > totalPages) return;
    const params = new URLSearchParams(searchParams.toString());
    params.set('page', newPage.toString());
    router.push(`/admin/orders?${params.toString()}`);
  };

  return (
    <div className="space-y-6 font-poppins">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="font-poppins text-2xl font-medium text-charcoal">
            Order Registry
          </h1>
          <p className="text-xs text-neutral-500 tracking-wide mt-1">
            Monitor collections queues, verify customer photo configurations and download archival assets.
          </p>
        </div>

        <button
          onClick={handleExportCsv}
          disabled={exporting || loading || orders.length === 0}
          className="px-4 py-2 bg-charcoal text-white hover:bg-charcoal/90 text-[10px] uppercase tracking-widest font-semibold flex items-center gap-2 border border-charcoal disabled:opacity-40 transition-colors select-none cursor-pointer duration-300"
        >
          {exporting ? (
            <RefreshCw size={12} className="animate-spin" />
          ) : (
            <Download size={12} />
          )}
          <span>Export CSV</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col lg:flex-row gap-4 justify-between items-start lg:items-center bg-white p-4 border border-luxury-border/30 w-full">
        <form onSubmit={handleSearchSubmit} className="relative w-full lg:w-72 shrink-0">
          <input
            type="text"
            placeholder="Search Order ID, name, email or phone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-luxury-border/40 text-xs bg-neutral-50/20 focus:outline-none focus:border-gold placeholder:text-neutral-400 font-medium"
          />
          <Search size={14} className="absolute left-3 top-3 text-neutral-400" />
        </form>

        <form onSubmit={handleApplyDateFilters} className="flex flex-wrap items-center gap-3 w-full justify-start lg:justify-end">
          {/* Status Select */}
          <div className="flex items-center gap-2">
            <Filter size={12} className="text-neutral-400 shrink-0" />
            <select
              value={statusFilter}
              onChange={(e) => handleStatusFilterChange(e.target.value)}
              className="px-2 py-2 border border-luxury-border/40 text-xs bg-neutral-50/20 focus:outline-none focus:border-gold font-semibold text-charcoal min-w-[130px]"
            >
              <option value="">All Statuses</option>
              {Object.entries(ORDER_STATUS_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          {/* Date range filters */}
          <div className="flex items-center gap-1.5 text-xs text-neutral-500">
            <Calendar size={12} className="text-neutral-400" />
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="px-2 py-1.5 border border-luxury-border/40 text-[11px] bg-neutral-50/20 focus:outline-none focus:border-gold max-w-[125px]"
            />
            <span>to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="px-2 py-1.5 border border-luxury-border/40 text-[11px] bg-neutral-50/20 focus:outline-none focus:border-gold max-w-[125px]"
            />
          </div>

          <div className="flex gap-2">
            {(startDateParam || endDateParam) && (
              <button
                type="button"
                onClick={() => {
                  setStartDate('');
                  setEndDate('');
                  router.push(`/admin/orders?status=${statusFilter}&search=${searchParam}`);
                }}
                className="px-3 py-2 border border-luxury-border/40 text-[10px] uppercase tracking-wider font-semibold text-charcoal hover:bg-neutral-50"
              >
                Clear
              </button>
            )}
            <button
              type="submit"
              className="px-3 py-2 bg-charcoal text-white hover:bg-charcoal/90 text-[10px] uppercase tracking-widest font-semibold border border-charcoal transition-colors"
            >
              Filter
            </button>
          </div>
        </form>
      </div>

      {/* Main Order Table Card */}
      <div className="bg-white border border-luxury-border/30">
        {loading ? (
          <div className="p-12 space-y-4">
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : error ? (
          <div className="p-12 text-center text-red-500 text-xs space-y-2">
            <p>{error}</p>
            <button
              onClick={() => fetchOrders()}
              className="px-4 py-2 border border-luxury-border text-xs uppercase tracking-wider font-semibold text-charcoal hover:bg-neutral-50"
            >
              Reload
            </button>
          </div>
        ) : orders.length === 0 ? (
          <div className="p-16 text-center text-neutral-400 space-y-3">
            <ShoppingBag size={32} className="mx-auto stroke-[1] text-neutral-300" />
            <h3 className="font-poppins text-sm font-medium text-charcoal">No Orders Found</h3>
            <p className="text-[11px] text-neutral-500">
              There are no orders that match your query parameters currently.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-luxury-border/30 text-[10px] uppercase tracking-wider text-neutral-400 font-semibold bg-neutral-50/50">
                  <th className="p-4 pl-6">Order ID</th>
                  <th className="p-4">Customer Details</th>
                  <th className="p-4">Order Date</th>
                  <th className="p-4">Line Items</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Value</th>
                  <th className="p-4 pr-6 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-luxury-border/20 text-neutral-600">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-neutral-50/20 transition-colors">
                    <td className="p-4 pl-6 font-semibold">
                      <Link href={`/admin/orders/${order.id}`} className="font-mono text-gold hover:underline">
                        #{order.id.slice(0, 8)}...
                      </Link>
                    </td>
                    <td className="p-4">
                      <div className="font-medium text-charcoal">{order.shipping_name || 'Client'}</div>
                      <div className="text-[10px] text-neutral-400">{order.shipping_email}</div>
                      <div className="text-[10px] text-neutral-400">{order.shipping_phone}</div>
                    </td>
                    <td className="p-4 text-neutral-500">
                      {new Date(order.created_at).toLocaleDateString(undefined, {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </td>
                    <td className="p-4">
                      {order.items?.map((item) => (
                        <div key={item.id} className="max-w-[200px] truncate">
                          <span className="font-semibold text-charcoal">{item.quantity}x</span> {item.product.title}
                          {item.upload_session && (
                            <span className="ml-1 text-[9px] font-semibold text-neutral-400 bg-neutral-100 px-1 rounded">
                              ({item.images_count} imgs)
                            </span>
                          )}
                        </div>
                      )) || <span className="text-neutral-400">-</span>}
                    </td>
                    <td className="p-4">
                      <span className={`px-2 py-0.5 border text-[9px] uppercase tracking-widest font-semibold ${
                        order.status === 'delivered' ? 'bg-emerald-50 text-emerald-700 border-emerald-200/40' :
                        order.status === 'cancelled' ? 'bg-red-50 text-red-700 border-red-200/40' :
                        order.status === 'pending' ? 'bg-yellow-50 text-yellow-700 border-yellow-200/40' :
                        order.status === 'paid' ? 'bg-purple-50 text-purple-700 border-purple-200/40' :
                        order.status === 'uploaded' ? 'bg-blue-50 text-blue-700 border-blue-200/40 font-bold' :
                        'bg-blue-50 text-blue-700 border-blue-200/40'
                      }`}>
                        {order.status_display}
                      </span>
                    </td>
                    <td className="p-4 text-right font-semibold text-charcoal">
                      {formatCurrency(parseFloat(order.total_amount))}
                    </td>
                    <td className="p-4 pr-6 text-center">
                      <Link href={`/admin/orders/${order.id}`}>
                        <button className="px-2.5 py-1.5 border border-luxury-border/60 text-[9px] uppercase tracking-wider font-semibold text-charcoal hover:border-gold hover:text-gold flex items-center gap-1 mx-auto transition-colors">
                          <Eye size={10} /> Review
                        </button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Elegant Pagination Footer */}
        {!loading && !error && totalCount > 0 && (
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4 px-6 py-4 border-t border-luxury-border/30 bg-neutral-50/30 text-xs font-poppins">
            <div className="text-neutral-500 font-medium">
              Showing <span className="text-charcoal font-semibold">{startEntry}</span>–<span className="text-charcoal font-semibold">{endEntry}</span> of <span className="text-charcoal font-semibold">{totalCount}</span> luxury orders
            </div>
            
            {totalPages > 1 && (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handlePageChange(pageParam - 1)}
                  disabled={pageParam <= 1}
                  className="px-3 py-1.5 border border-luxury-border/40 text-[10px] uppercase tracking-wider font-semibold text-charcoal hover:border-gold hover:text-gold disabled:opacity-30 disabled:hover:border-luxury-border/40 disabled:hover:text-charcoal transition-all bg-white select-none cursor-pointer duration-300"
                >
                  Previous
                </button>
                
                <div className="flex items-center gap-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => {
                    if (totalPages > 5 && Math.abs(p - pageParam) > 1 && p !== 1 && p !== totalPages) {
                      if (p === 2 && pageParam > 3) {
                        return <span key={`ellipsis-start`} className="px-1 text-neutral-400">...</span>;
                      }
                      if (p === totalPages - 1 && pageParam < totalPages - 2) {
                        return <span key={`ellipsis-end`} className="px-1 text-neutral-400">...</span>;
                      }
                      return null;
                    }
                    return (
                      <button
                        key={p}
                        onClick={() => handlePageChange(p)}
                        className={`w-7 h-7 flex items-center justify-center border text-[10px] font-semibold transition-all duration-300 ${
                          pageParam === p
                            ? 'border-gold bg-gold/5 text-gold font-bold'
                            : 'border-luxury-border/20 text-neutral-500 hover:border-luxury-border/60 hover:text-charcoal bg-white'
                        }`}
                      >
                        {p}
                      </button>
                    );
                  })}
                </div>
                
                <button
                  onClick={() => handlePageChange(pageParam + 1)}
                  disabled={pageParam >= totalPages}
                  className="px-3 py-1.5 border border-luxury-border/40 text-[10px] uppercase tracking-wider font-semibold text-charcoal hover:border-gold hover:text-gold disabled:opacity-30 disabled:hover:border-luxury-border/40 disabled:hover:text-charcoal transition-all bg-white select-none cursor-pointer duration-300"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function AdminOrdersPage() {
  return (
    <Suspense fallback={
      <div className="p-8 text-center text-xs text-neutral-500">
        Loading order registry...
      </div>
    }>
      <OrdersContent />
    </Suspense>
  );
}
