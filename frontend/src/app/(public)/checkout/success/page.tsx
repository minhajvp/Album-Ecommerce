'use client';

import React, { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { 
  Sparkles, CheckCircle2, ShoppingBag, 
  MapPin, Printer, ShieldCheck, ArrowRight, AlertTriangle 
} from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { apiClient } from '@/lib/apiClient';

interface VerificationResult {
  order_id: string;
  status: string;
  status_display: string;
  amount: string;
  shipping_name: string;
}

function SuccessContent() {
  const searchParams = useSearchParams();
  const paymentId = searchParams.get('paymentId');
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<VerificationResult | null>(null);

  useEffect(() => {
    document.title = "Order Confirmed | Q Albums";

    async function verifyTransaction() {
      if (!paymentId) {
        setError("Missing transaction payment identifier.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        // Call backend payment callback verification point
        const response = await apiClient.post('/payments/verify/', {
          payment_id: paymentId
        });
        
        // Extract verified transaction details from success envelope
        const dataPayload = response.data.data || response.data;
        setResult(dataPayload);
        setError(null);

      } catch (err: any) {
        console.error("Payment status verification error:", err);
        setError(
          err.response?.data?.detail || 
          "We could not verify your payment status with the gateway. Please contact our support team."
        );
      } finally {
        setLoading(false);
      }
    }

    verifyTransaction();
  }, [paymentId]);

  if (loading) {
    return (
      <div className="border border-luxury-border/20 bg-white py-24 px-4 text-center max-w-xl mx-auto space-y-6 shadow-xl animate-fade-in">
        <div className="relative w-16 h-16 mx-auto">
          <div className="absolute inset-0 rounded-full border-2 border-gold/10" />
          <div className="absolute inset-0 rounded-full border-2 border-t-gold animate-spin" />
        </div>
        <div className="space-y-2">
          <span className="font-poppins text-[9px] uppercase tracking-[0.25em] font-bold text-gold">
            GATEWAY INQUIRY
          </span>
          <h3 className="font-poppins text-lg font-medium text-charcoal">Verifying Secure Payment...</h3>
          <p className="font-poppins text-xs text-neutral-400 max-w-xs mx-auto leading-relaxed font-light">
            Checking transaction status directly with Kuwait's payment channels. Please do not close or refresh this page.
          </p>
        </div>
      </div>
    );
  }

  if (error || !result) {
    return (
      <div className="border border-luxury-border/20 bg-white py-20 px-8 text-center max-w-xl mx-auto space-y-6 shadow-xl animate-fade-in">
        <div className="w-12 h-12 rounded-full bg-red-50 border border-red-500/10 flex items-center justify-center mx-auto text-red-500">
          <AlertTriangle size={18} />
        </div>
        <div className="space-y-2">
          <span className="font-poppins text-[9px] uppercase tracking-[0.25em] font-bold text-red-500">
            TRANSACTION EXCEPTION
          </span>
          <h3 className="font-poppins text-xl font-light text-charcoal">Verification Issue</h3>
          <p className="font-poppins text-xs text-neutral-500 max-w-sm mx-auto leading-relaxed font-light">
            {error || "An unexpected error occurred during database reconciliation. Please secure your transaction receipt and contact us."}
          </p>
        </div>
        <div className="pt-6 flex gap-4 justify-center">
          <Link href="/cart">
            <Button variant="outline" size="sm">
              Return to Cart
            </Button>
          </Link>
          <Link href="/contact">
            <Button variant="primary" size="sm">
              Contact Support
            </Button>
          </Link>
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
      {/* Cinematic Check Badge */}
      <div className="w-16 h-16 rounded-full border border-gold/30 flex items-center justify-center mx-auto text-gold bg-gold-light/40 relative">
        <CheckCircle2 size={24} className="stroke-[1.5]" />
        <span className="absolute inset-0 rounded-full border border-gold animate-ping opacity-25" />
      </div>

      {/* Message Header */}
      <div className="space-y-3">
        <span className="font-poppins text-[10px] uppercase tracking-[0.3em] font-semibold text-gold flex items-center justify-center gap-1">
          <Sparkles size={10} className="fill-gold animate-pulse" />
          <span>TRANSACTION SUCCESSFUL</span>
        </span>
        <h2 className="font-poppins text-2xl md:text-3xl font-light text-charcoal tracking-wide">
          Purchase Confirmed
        </h2>
        <p className="font-poppins text-xs text-neutral-500 max-w-sm mx-auto leading-relaxed font-light">
          Your wedding album order is secured. We are now preparing your handcrafted album and photographic spreads for alignment and print.
        </p>
      </div>

      {/* Transaction Breakdown Sheet */}
      <div className="border border-luxury-border/20 divide-y divide-luxury-border/20 text-xs font-poppins text-left bg-neutral-50/50">
        <div className="grid grid-cols-2 p-4">
          <span className="text-neutral-400 font-light flex items-center gap-1.5">
            <ShieldCheck size={12} className="text-gold" />
            <span>Order Reference</span>
          </span>
          <span className="font-mono text-[10px] font-semibold text-neutral-800 text-right truncate">
            {result.order_id}
          </span>
        </div>
        
        <div className="grid grid-cols-2 p-4">
          <span className="text-neutral-400 font-light flex items-center gap-1.5">
            <Printer size={12} className="text-gold" />
            <span>Print Layout Status</span>
          </span>
          <span className="font-semibold text-gold text-right uppercase tracking-wider text-[9px] flex items-center justify-end gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span>{result.status_display}</span>
          </span>
        </div>

        <div className="grid grid-cols-2 p-4">
          <span className="text-neutral-400 font-light flex items-center gap-1.5">
            <MapPin size={12} className="text-gold" />
            <span>Name</span>
          </span>
          <span className="font-medium text-neutral-800 text-right truncate">
            {result.shipping_name}
          </span>
        </div>

        <div className="grid grid-cols-2 p-4">
          <span className="text-neutral-400 font-bold flex items-center gap-1.5">
            <ShoppingBag size={12} className="text-gold" />
            <span>Total Value Paid</span>
          </span>
          <span className="font-bold text-neutral-800 text-right">
            KD {parseFloat(result.amount).toFixed(3)}
          </span>
        </div>
      </div>

      {/* Premium next steps banner */}
      <div className="bg-beige/40 p-4 border border-gold/10 text-left space-y-1">
        <span className="font-poppins text-[9px] uppercase tracking-wider text-gold font-bold">
          What Happens Next?
        </span>
        <p className="font-poppins text-[10px] text-neutral-500 leading-relaxed font-light">
          Our print alignment specialists will review your uncompressed photographs to ensure perfect double-spread layflat margins. You can track physical status inside your Account Dashboard.
        </p>
      </div>

      {/* Actions CTAs */}
      <div className="flex flex-col sm:flex-row gap-4 pt-2">
        <Link href="/account/orders" className="flex-1">
          <Button variant="outline" className="w-full py-4 text-[10px] tracking-widest">
            Track In Dashboard
          </Button>
        </Link>
        <Link href="/" className="flex-1">
          <Button variant="primary" className="w-full py-4 text-[10px] tracking-widest bg-gold text-charcoal hover:bg-gold-light flex items-center justify-center gap-1.5">
            <span>Return To Home</span>
            <ArrowRight size={12} />
          </Button>
        </Link>
      </div>

    </motion.div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <div className="w-full bg-warm-white text-charcoal min-h-screen py-24 flex items-center justify-center px-4">
      <Suspense fallback={
        <div className="text-center space-y-4">
          <span className="font-poppins text-[10px] uppercase tracking-[0.3em] font-medium text-gold animate-pulse">
            Loading success page...
          </span>
        </div>
      }>
        <SuccessContent />
      </Suspense>
    </div>
  );
}
