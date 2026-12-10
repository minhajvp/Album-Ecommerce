'use client';

import React, { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { 
  Sparkles, AlertCircle, ShoppingBag, 
  MapPin, ShieldAlert, ArrowRight, ChevronLeft, CreditCard
} from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { apiClient } from '@/lib/apiClient';
import { orderService } from '@/services/orderService';
import { Order } from '@/types/order';

function FailedContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get('order_id');
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<Order | null>(null);
  const [retryLoading, setRetryLoading] = useState(false);

  useEffect(() => {
    document.title = "Payment Unsuccessful | Q Albums";

    async function fetchOrderDetails() {
      if (!orderId) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const data = await orderService.getCustomerOrderById(orderId);
        setOrder(data);
        setError(null);
      } catch (err: any) {
        console.error("Error fetching order details for failed payment page:", err);
        // Silently fall back to showing the raw order ID from search params
        setError(err.response?.data?.detail || "Could not retrieve order details.");
      } finally {
        setLoading(false);
      }
    }

    fetchOrderDetails();
  }, [orderId]);

  const handleRetryPayment = async () => {
    if (!orderId) return;
    setRetryLoading(true);
    try {
      const response = await apiClient.post('/payments/resume/', {
        order_id: orderId,
        callback_url: `${window.location.origin}/checkout/success`,
        error_url: `${window.location.origin}/checkout/failed`
      });

      const dataPayload = response.data.data || response.data;
      const paymentUrl = dataPayload.payment_url || dataPayload.paymentUrl;

      if (paymentUrl) {
        window.location.href = paymentUrl;
      } else {
        throw new Error("Unable to generate payment gateway redirect link.");
      }
    } catch (err: any) {
      console.error("Retry payment error:", err);
      alert(err.response?.data?.detail || err.message || "Failed to initiate payment retry session.");
      setRetryLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="border border-luxury-border/20 bg-white py-24 px-4 text-center max-w-xl mx-auto space-y-6 shadow-xl animate-fade-in">
        <div className="relative w-16 h-16 mx-auto">
          <div className="absolute inset-0 rounded-full border-2 border-gold/10" />
          <div className="absolute inset-0 rounded-full border-2 border-t-gold animate-spin" />
        </div>
        <div className="space-y-2">
          <span className="font-poppins text-[9px] uppercase tracking-[0.25em] font-bold text-gold">
            RECONCILING RECORD
          </span>
          <h3 className="font-poppins text-lg font-medium text-charcoal">Loading Keepsake Details...</h3>
          <p className="font-poppins text-xs text-neutral-400 max-w-xs mx-auto leading-relaxed font-light">
            Retrieving details for your pending handcrafted album order. Please wait a moment.
          </p>
        </div>
      </div>
    );
  }

  return (
    <motion.div 
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      className="border border-luxury-border/20 bg-white py-16 px-8 md:px-12 text-center max-w-xl mx-auto shadow-[0_12px_40px_rgba(28,28,28,0.02)] space-y-8"
    >
      {/* Cinematic Alert Badge */}
      <div className="w-16 h-16 rounded-full border border-gold/30 flex items-center justify-center mx-auto text-gold bg-gold-light/40 relative">
        <AlertCircle size={24} className="stroke-[1.5]" />
        <span className="absolute inset-0 rounded-full border border-gold/50 animate-pulse opacity-25" />
      </div>

      {/* Message Header */}
      <div className="space-y-3">
        <span className="font-poppins text-[10px] uppercase tracking-[0.3em] font-semibold text-gold flex items-center justify-center gap-1">
          <ShieldAlert size={10} className="text-gold" />
          <span>TRANSACTION OUTSTANDING</span>
        </span>
        <h2 className="font-poppins text-2xl md:text-3xl font-light text-charcoal tracking-wide">
          Payment Unsuccessful
        </h2>
        <p className="font-poppins text-xs text-neutral-500 max-w-sm mx-auto leading-relaxed font-light">
          Your transaction could not be processed. Don't worry! Your pending keepsake has been securely recorded so you can try again.
        </p>
      </div>

      {/* Transaction Breakdown Sheet */}
      <div className="border border-luxury-border/20 divide-y divide-luxury-border/20 text-xs font-poppins text-left bg-neutral-50/50">
        {orderId && (
          <div className="grid grid-cols-2 p-4">
            <span className="text-neutral-400 font-light flex items-center gap-1.5">
              <span>Order Reference</span>
            </span>
            <span className="font-mono text-[10px] font-semibold text-neutral-800 text-right truncate">
              {orderId}
            </span>
          </div>
        )}
        
        {order && (
          <>
            <div className="grid grid-cols-2 p-4">
              <span className="text-neutral-400 font-light flex items-center gap-1.5">
                <MapPin size={12} className="text-gold" />
                <span>Recipient Name</span>
              </span>
              <span className="font-medium text-neutral-800 text-right truncate">
                {order.shipping_name}
              </span>
            </div>

            <div className="grid grid-cols-2 p-4">
              <span className="text-neutral-400 font-light flex items-center gap-1.5">
                <ShoppingBag size={12} className="text-gold" />
                <span>Items Included</span>
              </span>
              <span className="font-medium text-neutral-800 text-right">
                {order.items.reduce((sum, item) => sum + item.quantity, 0)} Handcrafted Album(s)
              </span>
            </div>

            <div className="grid grid-cols-2 p-4">
              <span className="text-neutral-400 font-bold flex items-center gap-1.5">
                <CreditCard size={12} className="text-gold" />
                <span>Outstanding Amount</span>
              </span>
              <span className="font-bold text-neutral-800 text-right text-gold">
                KD {parseFloat(order.total_amount).toFixed(3)}
              </span>
            </div>
          </>
        )}
      </div>

      {/* Premium next steps banner */}
      <div className="bg-beige/40 p-4 border border-gold/10 text-left space-y-1">
        <span className="font-poppins text-[9px] uppercase tracking-wider text-gold font-bold">
          Flexible Payment Completion
        </span>
        <p className="font-poppins text-[10px] text-neutral-500 leading-relaxed font-light">
          Your wedding spreads and printing configurations remain safely reserved in our database. You can retry payment immediately, or return to complete it from your keepsakes list at any time.
        </p>
      </div>

      {/* Actions CTAs */}
      <div className="flex flex-col sm:flex-row gap-4 pt-2">
        <Link href="/account/orders" className="flex-1">
          <Button variant="outline" className="w-full py-4 text-[10px] tracking-widest rounded-none border-luxury-border/50 hover:bg-neutral-50">
            Go to My Keepsakes
          </Button>
        </Link>
        {orderId ? (
          <Button 
            variant="primary" 
            onClick={handleRetryPayment}
            disabled={retryLoading}
            className="flex-1 py-4 text-[10px] tracking-widest bg-gold text-charcoal hover:bg-gold-light flex items-center justify-center gap-1.5 rounded-none"
          >
            {retryLoading ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-charcoal/20 border-t-charcoal rounded-full animate-spin" />
                <span>Connecting Gateway...</span>
              </>
            ) : (
              <>
                <span>Retry Payment</span>
                <ArrowRight size={12} />
              </>
            )}
          </Button>
        ) : (
          <Link href="/albums" className="flex-1">
            <Button variant="primary" className="w-full py-4 text-[10px] tracking-widest bg-gold text-charcoal hover:bg-gold-light rounded-none">
              Browse Custom Albums
            </Button>
          </Link>
        )}
      </div>

      <div className="pt-4 border-t border-luxury-border/10">
        <Link href="/" className="inline-flex items-center justify-center gap-2 text-[10px] uppercase font-bold tracking-widest text-[#BA9A73] hover:text-[#ba9a73]/80 transition-colors">
          <ChevronLeft size={12} />
          <span>Back to Home</span>
        </Link>
      </div>

    </motion.div>
  );
}

export default function PaymentFailedPage() {
  return (
    <div className="w-full bg-warm-white text-charcoal min-h-screen py-24 flex items-center justify-center px-4">
      <Suspense fallback={
        <div className="text-center space-y-4">
          <span className="font-poppins text-[10px] uppercase tracking-[0.3em] font-medium text-gold animate-pulse">
            Loading failed page...
          </span>
        </div>
      }>
        <FailedContent />
      </Suspense>
    </div>
  );
}
