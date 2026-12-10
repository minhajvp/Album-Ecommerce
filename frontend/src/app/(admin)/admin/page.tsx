'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Card } from '@/components/ui/Card';
import { ShoppingBag, Users, Image as ImageIcon, BarChart3, AlertCircle } from 'lucide-react';
import { DashboardSkeleton } from '@/components/skeletons/Skeletons';
import { orderService } from '@/services/orderService';
import { AdminAnalyticsData } from '@/types/order';

export default function AdminDashboardPage() {
  const [analytics, setAnalytics] = useState<AdminAnalyticsData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const data = await orderService.getDashboardAnalytics();
      setAnalytics(data);
      setError(null);
    } catch (err: any) {
      console.error('Error fetching dashboard analytics:', err);
      setError('Unable to load real-time operational statistics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  if (loading) {
    return <DashboardSkeleton />;
  }

  if (error || !analytics) {
    return (
      <div className="p-8 text-center bg-red-50 border border-red-200/50 text-red-700 max-w-lg mx-auto mt-12 space-y-4">
        <AlertCircle size={32} className="mx-auto text-red-500" />
        <div>
          <p className="text-sm font-semibold">Failed to load analytics</p>
          <p className="text-xs text-red-600/90 mt-1">{error}</p>
        </div>
        <button
          onClick={fetchAnalytics}
          className="px-4 py-2 border border-red-200 text-xs font-semibold uppercase tracking-wider hover:bg-red-100 transition-colors"
        >
          Retry
        </button>
      </div>
    );
  }

  const stats = [
    { 
      label: 'Total Revenue', 
      value: `KD ${analytics.total_revenue.toFixed(3)}`, 
      change: 'Calculated from paid orders', 
      icon: BarChart3 
    },
    { 
      label: 'Total Orders', 
      value: `${analytics.total_orders} Orders`, 
      change: `${analytics.pending_count} pending payment`, 
      icon: ShoppingBag 
    },
    { 
      label: 'In Production', 
      value: `${analytics.production_count} Spreads`, 
      change: 'Currently in manufacturing queue', 
      icon: ImageIcon 
    },
  ];

  return (
    <div className="space-y-8 font-poppins">
      {/* Welcome Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-poppins text-2xl font-medium text-charcoal">
            Overview Dashboard
          </h1>
          <p className="text-xs text-neutral-500 tracking-wide mt-1">
            Real-time performance metrics and custom order statuses.
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {stats.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <Card key={i} className="flex items-center justify-between p-6">
              <div className="space-y-2">
                <span className="text-[10px] uppercase tracking-wider font-semibold text-neutral-400">
                  {stat.label}
                </span>
                <div className="text-xl font-poppins font-semibold text-charcoal">
                  {stat.value}
                </div>
                <span className="text-[10px] text-neutral-400 font-medium block">
                  {stat.change}
                </span>
              </div>
              <div className="h-12 w-12 rounded-full bg-gold/10 flex items-center justify-center text-gold">
                <Icon size={20} className="stroke-[1.5]" />
              </div>
            </Card>
          );
        })}
      </div>

      {/* 2. Order Fulfillment Pipeline */}
      <div className="bg-white border border-luxury-border/30 p-6 space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-luxury-border/20 pb-4">
          <div className="space-y-0.5">
            <h3 className="font-poppins text-base font-semibold text-charcoal">
              Order Fulfillment Pipeline
            </h3>
            <p className="text-[11px] text-neutral-400 font-poppins tracking-wide">
              Active keepsake volume distribution across standard production milestones.
            </p>
          </div>
          {((analytics.queues as any)['cancelled']?.count > 0) && (
            <span className="px-2.5 py-1 bg-red-50 text-red-700 border border-red-200/40 text-[9px] uppercase tracking-widest font-semibold shrink-0">
              Cancelled: {(analytics.queues as any)['cancelled'].count}
            </span>
          )}
        </div>

        {/* Pipeline Train */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-6 items-start justify-between">
          {[
            { key: 'pending', label: 'Pending Payment', color: 'border-yellow-200 text-yellow-700 bg-yellow-50/40' },
            { key: 'paid', label: 'Paid / Upload', color: 'border-purple-200 text-purple-700 bg-purple-50/40' },
            { key: 'uploaded', label: 'Uploaded', color: 'border-blue-200 text-blue-700 bg-blue-50/40' },
            { key: 'in_production', label: 'In Production', color: 'border-indigo-200 text-indigo-700 bg-indigo-50/40' },
            { key: 'printed', label: 'Printed', color: 'border-pink-200 text-pink-700 bg-pink-50/40' },
            { key: 'shipped', label: 'Shipped', color: 'border-orange-200 text-orange-700 bg-orange-50/40' },
            { key: 'delivered', label: 'Delivered', color: 'border-emerald-200 text-emerald-700 bg-emerald-50/40' },
          ].map((step, idx) => {
            const queueData = (analytics.queues as any)[step.key];
            const count = queueData?.count || 0;
            const hasVolume = count > 0;
            
            return (
              <div key={step.key} className="flex flex-col items-center text-center space-y-3 w-full">
                {/* Circle Badge */}
                <div className={`w-14 h-14 rounded-full border flex flex-col items-center justify-center transition-all duration-300 relative ${
                  hasVolume 
                    ? 'border-gold bg-gold/10 text-gold-dark scale-105 shadow-[0_4px_12px_rgba(197,168,128,0.15)]' 
                    : 'border-neutral-200 bg-neutral-50/50 text-neutral-400'
                }`}>
                  <span className="text-base font-poppins font-bold">{count}</span>
                  {hasVolume && (
                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-gold animate-pulse" />
                  )}
                </div>

                {/* Text Label */}
                <div className="space-y-0.5">
                  <p className={`text-[10px] font-semibold uppercase tracking-wider ${hasVolume ? 'text-charcoal' : 'text-neutral-400'}`}>
                    {step.label}
                  </p>
                  <p className="text-[9px] text-neutral-400">
                    Step {idx + 1}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Alerts Logs Summary */}
      {analytics.recent_alerts.length > 0 && (
        <div className="space-y-3">
          <h3 className="font-poppins text-xs font-semibold text-charcoal uppercase tracking-wider">
            Operational Alerts Log
          </h3>
          <div className="space-y-2">
            {analytics.recent_alerts.slice(0, 2).map((alert) => (
              <div key={alert.id} className="p-4 bg-amber-50/50 border border-amber-200/50 text-amber-800 text-xs flex items-center gap-3">
                <AlertCircle size={16} className="text-amber-600 shrink-0" />
                <span>
                  <strong>{alert.title}:</strong> {alert.message}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Dynamic Orders Table */}
      <div className="bg-white border border-luxury-border/30">
        <div className="p-6 border-b border-luxury-border/30 flex justify-between items-center">
          <h3 className="font-poppins text-base font-semibold text-charcoal">
            Recent Premium Orders
          </h3>
          <span className="text-[10px] uppercase tracking-widest text-neutral-400 font-medium">
            Live updates
          </span>
        </div>
        <div className="overflow-x-auto">
          {analytics.recent_orders.length === 0 ? (
            <div className="p-12 text-center text-xs text-neutral-400">
              No recent orders registered in the system.
            </div>
          ) : (
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-luxury-border/30 text-[10px] uppercase tracking-wider text-neutral-400 font-semibold bg-neutral-50/50">
                  <th className="p-4 pl-6">Order ID</th>
                  <th className="p-4">Customer</th>
                  <th className="p-4">Album Template</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 pr-6 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-luxury-border/20 text-neutral-600">
                {analytics.recent_orders.map((order) => (
                  <tr key={order.id} className="hover:bg-neutral-50/20 transition-colors">
                    <td className="p-4 pl-6 font-semibold">
                      <Link href={`/admin/orders/${order.id}`} className="font-mono text-gold hover:underline">
                        #{order.id.slice(0, 8).toUpperCase()}
                      </Link>
                    </td>
                    <td className="p-4">
                      <div className="font-medium text-charcoal">{order.shipping_name || 'Client'}</div>
                      <div className="text-[10px] text-neutral-400">{order.shipping_email}</div>
                    </td>
                    <td className="p-4 max-w-[200px] truncate">
                      {order.items?.map((item) => (
                        <div key={item.id}>
                          {item.quantity}x {item.product.title}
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
                    <td className="p-4 pr-6 text-right font-semibold text-charcoal">
                      KD {parseFloat(order.total_amount).toFixed(3)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
