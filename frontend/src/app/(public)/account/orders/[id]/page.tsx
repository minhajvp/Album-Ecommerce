'use client';

import React, { useEffect, useState, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/useAuthStore';
import { Card } from '@/components/ui/Card';
import { 
  ArrowLeft, 
  CheckCircle2, 
  Clock, 
  Lock, 
  MapPin, 
  Calendar, 
  AlertCircle, 
  UploadCloud, 
  Phone,
  FileText,
  Sparkles,
  CreditCard,
  Loader2
} from 'lucide-react';
import { Skeleton } from '@/components/skeletons/Skeletons';
import orderService from '@/services/orderService';
import { Order, OrderStatus } from '@/types/order';
import apiClient from '@/lib/apiClient';

const STAGES: { key: OrderStatus; label: string; desc: string }[] = [
  { 
    key: 'pending', 
    label: 'Order Registered', 
    desc: 'Your custom order is queued awaiting secure payment confirmation.' 
  },
  { 
    key: 'paid', 
    label: 'Payment Verified', 
    desc: 'Transaction cleared. The studio is awaiting your wedding photo upload sequence.' 
  },
  { 
    key: 'uploaded', 
    label: 'Photos Configured', 
    desc: 'Your high-resolution images are securely registered and layout sequence is locked.' 
  },
  { 
    key: 'in_production', 
    label: 'Studio Handcrafting', 
    desc: 'Artisans are currently hand-stitching your lay-flat pages in custom Italian Silks.' 
  },
  { 
    key: 'printed', 
    label: 'Lay-Flat Printing', 
    desc: 'Color profiles compiled and high-fidelity printing of keepsake pages complete.' 
  },
  { 
    key: 'shipped', 
    label: 'Keepsake Dispatched', 
    desc: 'Handbound keepsake has been handed over to our luxury courier for home delivery.' 
  },
  { 
    key: 'delivered', 
    label: 'Delivered', 
    desc: 'Your bespoke keepsake has safely arrived at your destination coordinates.' 
  },
];

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function OrderTrackingPage({ params }: PageProps) {
  const router = useRouter();
  const { id } = use(params);
  const { isAuthenticated, isLoading: authLoading } = useAuthStore();
  
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [resumeLoading, setResumeLoading] = useState(false);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push(`/login?redirect=/account/orders/${id}`);
    }
  }, [isAuthenticated, authLoading, id]);

  const fetchOrderDetail = async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      const data = await orderService.getCustomerOrderById(id);
      setOrder(data);
      setError(null);
    } catch (err: any) {
      console.error(err);
      setError('Could not retrieve order details. Please contact the studio support.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrderDetail();
  }, [isAuthenticated, id]);

  const handleResumePayment = async () => {
    setResumeLoading(true);
    try {
      const response = await apiClient.post('/payments/resume/', {
        order_id: id,
        callback_url: `${window.location.origin}/checkout/success`,
        error_url: `${window.location.origin}/checkout/error`,
      });
      if (response.data.data && response.data.data.payment_url) {
        window.location.href = response.data.data.payment_url;
      } else {
        alert("Failed to retrieve payment link. Please contact support.");
      }
    } catch (err: any) {
      console.error("Resume payment error:", err);
      alert(err.response?.data?.detail || "Failed to resume payment session.");
    } finally {
      setResumeLoading(false);
    }
  };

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
        <Skeleton className="h-4 w-24" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <Skeleton className="h-60 w-full" />
          </div>
          <div className="space-y-6">
            <Skeleton className="h-80 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-4 font-poppins">
        <AlertCircle size={40} className="text-red-500 mx-auto stroke-[1.5]" />
        <h3 className="font-poppins text-lg font-medium text-charcoal">Tracking details unavailable</h3>
        <p className="text-xs text-neutral-500 max-w-sm mx-auto">{error}</p>
        <Link href="/account/orders" className="text-xs uppercase tracking-wider font-semibold text-gold underline">
          Back to Keepsakes
        </Link>
      </div>
    );
  }

  const isCancelled = order.status === 'cancelled';
  const currentStageIndex = STAGES.findIndex(stage => stage.key === order.status);
  
  // Find linked upload session
  const currentUploadSession = order.items.find(item => item.upload_session)?.upload_session;
  const originalImages = currentUploadSession?.images || [];

  return (
    <div className="max-w-5xl mx-auto px-4 py-12 font-poppins min-h-[80vh] space-y-8">
      
      {/* Header breadcrumb */}
      <div className="space-y-2">
        <Link href="/account/orders" className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-wider font-semibold text-neutral-400 hover:text-gold transition-colors">
          <ArrowLeft size={10} /> Back to Keepsakes
        </Link>
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="font-poppins text-2xl font-semibold text-charcoal tracking-wide">
              Track Keepsake Progression
            </h1>
            <p className="text-[10px] text-neutral-400 uppercase tracking-widest mt-0.5">
              Order Reference: #{order.id.slice(0, 8).toUpperCase()}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="text-xs text-neutral-500 flex items-center gap-1.5">
              <Calendar size={12} className="stroke-[1.5]" />
              Placed: {new Date(order.created_at).toLocaleDateString()}
            </div>
            <span className={`px-2.5 py-1 border text-[9px] uppercase tracking-widest font-bold ${
              isCancelled ? 'bg-red-50 text-red-700 border-red-200/40' : 'bg-gold/10 text-gold border-gold/30'
            }`}>
              {order.status_display}
            </span>
          </div>
        </div>
      </div>

      {isCancelled && (
        <div className="p-4 bg-red-50 border border-red-200/40 text-red-800 text-xs flex items-center gap-3">
          <AlertCircle size={16} className="text-red-600 shrink-0" />
          <span>This order has been cancelled. Please contact our wedding studio specialists if you require further assistance.</span>
        </div>
      )}

      {/* Grid trackers */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left timeline (2/3 width) */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Beautiful Chronological Timeline */}
          {!isCancelled && (
            <Card className="p-6 md:p-8">
              <h3 className="font-poppins text-base font-semibold text-charcoal border-b border-luxury-border/20 pb-4 mb-8">
                Chronological Milestones
              </h3>
              
              <div className="relative pl-8 border-l border-luxury-border/30 space-y-8 ml-3">
                {STAGES.map((stage, idx) => {
                  const isCompleted = idx < currentStageIndex;
                  const isActive = idx === currentStageIndex;
                  const isLocked = idx > currentStageIndex;

                  return (
                    <div key={stage.key} className="relative group">
                      
                      {/* Icon Indicator */}
                      <span className={`absolute -left-[45px] top-0.5 h-6 w-6 rounded-full flex items-center justify-center border transition-all duration-300 ${
                        isCompleted 
                          ? 'bg-gold border-gold text-white shadow-sm' 
                          : isActive 
                          ? 'bg-white border-gold text-gold shadow-md scale-110 ring-4 ring-gold/10 animate-pulse' 
                          : 'bg-white border-neutral-200 text-neutral-300'
                      }`}>
                        {isCompleted ? (
                          <CheckCircle2 size={12} className="stroke-[2.5]" />
                        ) : isActive ? (
                          <Clock size={12} className="stroke-[2.5]" />
                        ) : (
                          <Lock size={10} className="stroke-[2]" />
                        )}
                      </span>

                      {/* Content Description */}
                      <div className="space-y-1">
                        <h4 className={`text-xs uppercase tracking-widest font-bold transition-colors ${
                          isActive ? 'text-gold' : isCompleted ? 'text-charcoal' : 'text-neutral-400'
                        }`}>
                          {stage.label}
                        </h4>
                        <p className={`text-xs leading-relaxed ${
                          isActive ? 'text-charcoal font-medium' : 'text-neutral-500'
                        }`}>
                          {stage.desc}
                        </p>
                      </div>

                      {/* Photo upload specific callout */}
                      {stage.key === 'paid' && isActive && currentUploadSession && !currentUploadSession.is_confirmed && (
                        <div className="mt-4 p-4 border border-gold/30 bg-gold/5 flex flex-col sm:flex-row items-center justify-between gap-4">
                          <div className="text-[11px] text-neutral-600 flex items-center gap-2">
                            <Sparkles size={14} className="text-gold shrink-0" />
                            <span>Prepare your print-ready layout sequence to begin handstitching.</span>
                          </div>
                          <Link href={`/upload/${currentUploadSession.id}`}>
                            <button className="px-4 py-2 bg-charcoal text-white hover:bg-charcoal/90 text-[9px] uppercase tracking-widest font-semibold flex items-center gap-1 transition-colors">
                              <UploadCloud size={10} /> Sequence layouts
                            </button>
                          </Link>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </Card>
          )}

          {/* Sequences confirmation preview if uploaded */}
          {originalImages.length > 0 && (
            <Card className="p-6">
              <h3 className="font-poppins text-sm font-semibold text-charcoal border-b border-luxury-border/20 pb-3 mb-4">
                Sequenced Keepsake Layouts
              </h3>
              <p className="text-[10px] text-neutral-400 mb-4">
                Below are the custom wedding photos you have locked inside our digital sequences builder.
              </p>
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-3">
                {originalImages.map((img) => (
                  <div key={img.id} className="relative aspect-square border border-luxury-border/20 bg-neutral-50 overflow-hidden">
                    <img 
                      src={img.preview_image_url} 
                      alt="Print" 
                      className="object-cover w-full h-full"
                    />
                    <span className="absolute bottom-0.5 left-0.5 bg-black/60 text-white font-mono text-[7px] px-1 rounded-sm">
                      #{img.display_order}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>

        {/* Right specifications & shipping (1/3 width) */}
        <div className="space-y-6">
          
          {/* Order spec sheet card */}
          <Card className="p-6">
            <h3 className="font-poppins text-sm font-semibold text-charcoal border-b border-luxury-border/20 pb-3 mb-4 flex items-center gap-2">
              <FileText size={14} className="text-gold" /> Order Summary
            </h3>
            
            <div className="divide-y divide-luxury-border/10 space-y-4">
              {order.items.map((item) => (
                <div key={item.id} className="pt-4 first:pt-0 space-y-2">
                  <div className="flex justify-between items-start gap-4">
                    <div className="font-poppins text-sm font-semibold text-charcoal">
                      {item.product.title}
                    </div>
                    <span className="font-poppins text-xs font-bold text-charcoal shrink-0">
                      {formatCurrency(parseFloat(item.price) * item.quantity)}
                    </span>
                  </div>

                  {item.product.specification && (
                    <div className="space-y-1 bg-neutral-50 p-2 text-[10px] text-neutral-500 border border-neutral-100">
                      <div>Size: <span className="font-bold text-charcoal">{item.product.specification.album_size}</span></div>
                      <div>Material: <span className="font-bold text-charcoal">{item.product.specification.material_type}</span></div>
                      <div>Pages: <span className="font-bold text-charcoal">{item.product.specification.number_of_pages} pg</span></div>
                      <div>Binding: <span className="font-bold text-charcoal">{item.product.specification.binding_type}</span></div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="border-t border-luxury-border/20 mt-6 pt-4 flex justify-between items-center text-xs">
              <span className="uppercase tracking-wider font-semibold text-neutral-400">Total Cleared Value</span>
              <span className="font-poppins text-base font-bold text-charcoal">{formatCurrency(parseFloat(order.total_amount))}</span>
            </div>

            {order.status === 'pending' && (
              <button
                onClick={handleResumePayment}
                disabled={resumeLoading}
                className="w-full mt-4 py-2.5 bg-gold hover:bg-[#A3855E] text-white text-[10px] uppercase tracking-widest font-semibold flex items-center justify-center gap-2 transition-all select-none cursor-pointer duration-300 disabled:opacity-50"
              >
                {resumeLoading ? (
                  <>
                    <Loader2 size={12} className="animate-spin" />
                    <span>Connecting...</span>
                  </>
                ) : (
                  <>
                    <CreditCard size={12} />
                    <span>Complete Payment</span>
                  </>
                )}
              </button>
            )}
          </Card>

          {/* Shipping addresses */}
          <Card className="p-6">
            <h3 className="font-poppins text-sm font-semibold text-charcoal border-b border-luxury-border/20 pb-3 mb-4 flex items-center gap-2">
              <MapPin size={14} className="text-gold" /> Delivery Coordinates
            </h3>
            
            <div className="space-y-3 text-xs text-neutral-600">
              <div className="font-semibold text-charcoal">{order.shipping_name}</div>
              <div className="leading-relaxed text-[11px] text-neutral-500">
                {order.shipping_address}<br />
                {order.shipping_city}, {order.shipping_country}
              </div>
              <div className="flex items-center gap-2 text-[11px] pt-1">
                <Phone size={12} className="text-neutral-400 shrink-0" />
                <span>{order.shipping_phone}</span>
              </div>
            </div>
          </Card>
        </div>

      </div>

    </div>
  );
}
