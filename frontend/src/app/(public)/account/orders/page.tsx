'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/useAuthStore';
import { Card } from '@/components/ui/Card';
import { ShoppingBag, Eye, Calendar, Clock, Lock, UploadCloud, AlertCircle, CreditCard } from 'lucide-react';
import { Skeleton } from '@/components/skeletons/Skeletons';
import orderService from '@/services/orderService';
import { apiClient } from '@/lib/apiClient';
import { Order } from '@/types/order';


export default function CustomerOrdersPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuthStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [resumeLoadingMap, setResumeLoadingMap] = useState<Record<string, boolean>>({});

  const handleCompletePayment = async (orderId: string) => {
    setResumeLoadingMap(prev => ({ ...prev, [orderId]: true }));
    try {
      const response = await apiClient.post('/payments/resume/', {
        order_id: orderId,
        callback_url: `${window.location.origin}/checkout/success`,
        error_url: `${window.location.origin}/account/orders`
      });

      const dataPayload = response.data.data || response.data;
      const paymentUrl = dataPayload.payment_url || dataPayload.paymentUrl;

      if (paymentUrl) {
        window.location.href = paymentUrl;
      } else {
        throw new Error("MyFatoorah payment gateway did not return a valid session link.");
      }
    } catch (err: any) {
      console.error("Resume payment error:", err);
      alert(err.response?.data?.detail || err.message || "Could not re-initiate payment gateway session. Please try again.");
    } finally {
      setResumeLoadingMap(prev => ({ ...prev, [orderId]: false }));
    }
  };


  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login?redirect=/account/orders');
    }
  }, [isAuthenticated, authLoading]);

  const fetchOrders = async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      const data = await orderService.getCustomerOrders();
      setOrders(data);
      setError(null);
    } catch (err: any) {
      console.error(err);
      setError('Could not retrieve your orders. Please contact support.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [isAuthenticated]);

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'KWD',
      minimumFractionDigits: 3,
    }).format(val).replace('KWD', 'KD');
  };

  if (authLoading || loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 space-y-8 font-poppins">
        <div className="space-y-2">
          <Skeleton className="h-8 w-48 mx-auto" />
          <Skeleton className="h-4 w-80 mx-auto" />
        </div>
        <div className="space-y-6 pt-8">
          {[1, 2].map((n) => (
            <Card key={n} className="p-6 space-y-4">
              <Skeleton className="h-4 w-1/4" />
              <Skeleton className="h-12 w-full" />
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-4 font-poppins">
        <AlertCircle size={40} className="text-red-500 mx-auto stroke-[1.5]" />
        <h3 className="font-poppins text-lg font-medium text-charcoal">Failed to load orders</h3>
        <p className="text-xs text-neutral-500 max-w-sm mx-auto">{error}</p>
        <button
          onClick={() => fetchOrders()}
          className="px-6 py-2 border border-luxury-border text-xs uppercase tracking-wider font-semibold text-charcoal hover:bg-neutral-50"
        >
          Retry Load
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-16 font-poppins min-h-[60vh]">
      {/* Page Header */}
      <div className="text-center space-y-2 pb-10 border-b border-luxury-border/10">
        <h1 className="font-poppins text-3xl font-medium tracking-wide text-charcoal">
          Your Orders
        </h1>
        <p className="text-xs text-neutral-500 tracking-widest uppercase">
          Archival Keepsakes & handbinding orders registry
        </p>
      </div>

      {/* Orders List */}
      <div className="mt-12 space-y-8">
        {orders.length === 0 ? (
          <div className="text-center p-16 bg-white border border-luxury-border/30 space-y-4">
            <ShoppingBag size={40} className="mx-auto stroke-[1] text-neutral-300" />
            <h3 className="font-poppins text-base font-semibold text-charcoal">No Orders Found</h3>
            <p className="text-xs text-neutral-500 max-w-xs mx-auto leading-relaxed">
              You haven't configured any custom wedding albums yet. Explore our luxury collections to begin.
            </p>
            <div className="pt-2">
              <Link
                href="/albums"
                className="px-6 py-3 bg-charcoal text-white hover:bg-charcoal/90 text-[10px] uppercase tracking-widest font-semibold inline-block transition-colors"
              >
                Explore Collections
              </Link>
            </div>
          </div>
        ) : (
          orders.map((order) => {
            const hasUpload = order.items.some(item => item.upload_session);
            const uploadSession = order.items.find(item => item.upload_session)?.upload_session;
            const isConfirmed = uploadSession?.is_confirmed || false;
            
            return (
              <Card key={order.id} className="p-6 overflow-hidden border border-luxury-border/30 hover:border-gold/30 transition-all duration-300">
                <div className="flex flex-col md:flex-row justify-between gap-6">
                  
                  {/* Left block info */}
                  <div className="space-y-4 flex-1">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-mono text-xs font-semibold text-neutral-400">
                        #{order.id.slice(0, 8).toUpperCase()}
                      </span>
                      <span className="text-xs text-neutral-300">•</span>
                      <span className="text-xs text-neutral-500 flex items-center gap-1.5">
                        <Calendar size={12} className="stroke-[1.5]" />
                        {new Date(order.created_at).toLocaleDateString(undefined, {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })}
                      </span>
                    </div>

                    {/* Products details */}
                    <div className="space-y-2">
                      {order.items.map((item) => (
                        <div key={item.id} className="space-y-1">
                          <h3 className="font-poppins text-base font-semibold text-charcoal">
                            {item.product.title}
                          </h3>
                          {item.product.specification && (
                            <p className="text-[10px] uppercase tracking-widest text-neutral-400 font-semibold">
                              {item.product.specification.album_size} • {item.product.specification.material_type} • {item.product.specification.paper_quality}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>

                    {/* Quick status block */}
                    <div className="flex flex-wrap items-center gap-4 pt-2">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] uppercase tracking-wider text-neutral-400 font-semibold">Order:</span>
                        <span className={`px-2 py-0.5 border text-[9px] uppercase tracking-widest font-semibold ${
                          order.status === 'delivered' ? 'bg-emerald-50 text-emerald-700 border-emerald-200/40' :
                          order.status === 'cancelled' ? 'bg-red-50 text-red-700 border-red-200/40' :
                          order.status === 'pending' ? 'bg-yellow-50 text-yellow-700 border-yellow-200/40' :
                          order.status === 'paid' ? 'bg-purple-50 text-purple-700 border-purple-200/40' :
                          'bg-blue-50 text-blue-700 border-blue-200/40 font-bold'
                        }`}>
                          {order.status_display}
                        </span>
                      </div>

                      {hasUpload && (
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] uppercase tracking-wider text-neutral-400 font-semibold">Photos Uploaded:</span>
                          <span className={`px-2 py-0.5 border text-[9px] uppercase tracking-widest font-semibold ${
                            isConfirmed ? 'bg-emerald-50 text-emerald-700 border-emerald-200/40' : 'bg-amber-50 text-amber-700 border-amber-200/40'
                          }`}>
                            {isConfirmed ? 'Confirmed & Locked' : 'Upload Pending'}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right block: total value & action button */}
                  <div className="md:text-right flex md:flex-col justify-between md:justify-center items-center md:items-end gap-4 border-t md:border-t-0 md:border-l border-luxury-border/10 pt-4 md:pt-0 md:pl-6 shrink-0 min-w-[150px]">
                    <div className="space-y-1">
                      <span className="text-[9px] uppercase tracking-wider text-neutral-400 font-semibold block">Total Amount</span>
                      <div className="font-poppins text-lg font-bold text-charcoal">
                        {formatCurrency(parseFloat(order.total_amount))}
                      </div>
                    </div>

                    <div className="flex flex-col gap-2 w-full sm:w-auto">
                      <Link href={`/account/orders/${order.id}`}>
                        <button className="w-full px-5 py-2.5 bg-charcoal text-white hover:bg-charcoal/90 text-[10px] uppercase tracking-widest font-semibold flex items-center justify-center gap-1.5 transition-colors">
                          <Eye size={12} /> Track Progress
                        </button>
                      </Link>

                      {hasUpload && !isConfirmed && (
                        <Link href={`/upload/${uploadSession?.id}`}>
                          <button className="w-full px-5 py-2.5 border border-gold text-gold hover:bg-gold/5 text-[10px] uppercase tracking-widest font-semibold flex items-center justify-center gap-1.5 transition-colors">
                            <UploadCloud size={12} /> Finish Uploads
                          </button>
                        </Link>
                      )}

                      {order.status === 'pending' && (
                        <button
                          onClick={() => handleCompletePayment(order.id)}
                          disabled={resumeLoadingMap[order.id]}
                          className="w-full px-5 py-2.5 bg-gold text-charcoal hover:bg-gold-light disabled:bg-neutral-200 disabled:text-neutral-400 text-[10px] uppercase tracking-widest font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer border border-gold"
                        >
                          <CreditCard size={12} className={resumeLoadingMap[order.id] ? "animate-spin" : ""} />
                          <span>{resumeLoadingMap[order.id] ? "Connecting..." : "Complete Payment"}</span>
                        </button>
                      )}
                    </div>
                  </div>

                </div>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
