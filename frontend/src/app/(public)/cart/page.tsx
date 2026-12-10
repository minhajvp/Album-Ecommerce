'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Trash2, ShoppingBag, Lock, Minus, Plus, ArrowRight, 
  Sparkles, CheckCircle2, ChevronRight, AlertCircle, X, AlertTriangle
} from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { useCartStore } from '@/store/useCartStore';
import { useAuthStore } from '@/store/useAuthStore';
import { fadeIn, fadeUp, staggerContainer } from '@/components/animations/animations';

export default function CartPage() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [showPhotoWarning, setShowPhotoWarning] = useState(false);
  const { items, updateQuantity, removeItem, getCartTotal } = useCartStore();
  const { isAuthenticated } = useAuthStore();

  useEffect(() => {
    setMounted(true);
    document.title = "Your Cart | Q Albums";
  }, []);

  const totalKD = getCartTotal();

  const handleProceedToCheckout = (e: React.MouseEvent) => {
    e.preventDefault();
    if (items.length === 0) return;

    // Check if any cart item is missing the photo upload
    const pendingUploads = items.some(item => !item.uploadSessionId);
    if (pendingUploads) {
      setShowPhotoWarning(true);
      return;
    }

    if (isAuthenticated) {
      router.push('/checkout');
    } else {
      router.push('/login?redirect=/checkout');
    }
  };

  if (!mounted) {
    return (
      <div className="w-full bg-warm-white min-h-screen py-24 flex items-center justify-center">
        <div className="space-y-4 text-center">
          <span className="font-poppins text-[10px] uppercase tracking-[0.3em] font-medium text-gold animate-pulse">
            Opening your Cart...
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full bg-warm-white text-charcoal min-h-screen py-20">
      <div className="luxury-container px-4 space-y-12">
        
        {/* Header Title Deck */}
        <div className="border-b border-luxury-border/30 pb-8 space-y-3">
          <span className="font-poppins text-[10px] uppercase tracking-[0.25em] font-semibold text-gold flex items-center gap-1">
            <Sparkles size={10} className="fill-gold" />
            <span>BESPOKE SELECTIONS</span>
          </span>
          <h1 className="font-poppins text-3xl md:text-4xl font-light tracking-wide text-charcoal">
            Your Cart
          </h1>
          <p className="font-poppins text-xs text-neutral-500 max-w-xl leading-relaxed font-light">
            Review your premium handcrafted physical wedding albums and print sequences before finalizing your transaction.
          </p>
        </div>

        {items.length === 0 ? (
          /* Empty Cart Screen */
          <motion.div 
            initial="initial"
            animate="animate"
            variants={fadeIn()}
            className="border border-luxury-border/20 bg-white py-24 px-4 text-center max-w-xl mx-auto shadow-[0_8px_30px_rgba(28,28,28,0.01)]"
          >
            <div className="w-12 h-12 rounded-full bg-beige/50 border border-gold/10 flex items-center justify-center mx-auto text-gold/60 mb-6">
              <ShoppingBag size={18} className="stroke-[1.5]" />
            </div>
            <h2 className="font-poppins text-lg font-medium text-charcoal">Your Cart is Empty</h2>
            <p className="font-poppins text-xs text-neutral-400 max-w-xs mx-auto mt-3 leading-relaxed font-light">
              You have not added any heirloom albums yet. Explore our handcrafted collections to preserve your memories.
            </p>
            <div className="pt-8">
              <Link href="/albums">
                <Button variant="gold" className="px-8 py-3.5">
                  Browse Albums Collection
                </Button>
              </Link>
            </div>
          </motion.div>
        ) : (
          /* Cart Listing Layout */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            
            {/* Left Column: Cart items table */}
            <div className="lg:col-span-8 space-y-6">
              <div className="divide-y divide-luxury-border/20 border-t border-b border-luxury-border/20">
                <AnimatePresence>
                  {items.map((item) => (
                    <motion.div 
                      key={`${item.productId}-${item.uploadSessionId || ''}`}
                      initial="initial"
                      animate="animate"
                      exit={{ opacity: 0, y: -20 }}
                      variants={fadeUp()}
                      className="py-8 flex flex-col md:flex-row gap-6 items-start"
                    >
                      {/* Album cover thumbnail */}
                      <div className="relative aspect-[4/3] w-full md:w-36 overflow-hidden border border-luxury-border/20 bg-neutral-50 flex-shrink-0">
                        <Image
                          src={item.coverImage || 'https://images.unsplash.com/photo-1544078751-58feb2dcbda7?q=80&w=300'}
                          alt={item.productTitle}
                          fill
                          sizes="(max-width: 768px) 100vw, 150px"
                          className="object-cover"
                        />
                      </div>

                      {/* Product details */}
                      <div className="flex-grow space-y-4 w-full">
                        <div className="flex justify-between items-start gap-4">
                          <div className="space-y-1">
                            <h3 className="font-poppins text-base font-medium text-charcoal hover:text-gold transition-colors">
                              <Link href={`/albums/${item.productSlug}`}>
                                {item.productTitle}
                              </Link>
                            </h3>
                            <span className="font-poppins text-[10px] text-neutral-400 uppercase tracking-widest font-semibold block">
                              Bespoke Handbound Album
                            </span>
                            {(item.size || item.pages) && (
                              <span className="font-poppins text-[11px] text-[#BA9A73] font-medium block mt-1">
                                {item.size && <span>{item.size}</span>}
                                {item.size && item.pages && <span className="mx-1.5 text-neutral-300">•</span>}
                                {item.pages && <span>{item.pages}</span>}
                              </span>
                            )}
                          </div>
                          
                          <span className="font-poppins text-sm font-semibold text-gold whitespace-nowrap">
                            KD {(item.basePrice * item.quantity).toFixed(3)}
                          </span>
                        </div>

                        {/* Associated upload session token */}
                        {item.uploadSessionId ? (
                          <div className="bg-beige/40 p-3 border border-gold/10 flex items-center justify-between gap-4">
                            <div className="space-y-0.5">
                              <span className="font-poppins text-[9px] uppercase tracking-wider text-gold font-bold flex items-center gap-1.5">
                                <CheckCircle2 size={12} className="text-emerald-500 fill-emerald-500/20" />
                                <span>Photographic Prints Locked</span>
                              </span>
                              <span className="font-poppins text-[9px] text-neutral-500 block truncate max-w-[250px]">
                                Session: {item.uploadSessionId}
                              </span>
                            </div>
                            <span className="font-poppins text-[9px] uppercase bg-gold-light/40 text-gold-hover border border-gold/20 px-2 py-0.5 font-bold tracking-wider rounded-none">
                              {item.imageCount || 0} Photographs
                            </span>
                          </div>
                        ) : (
                          <div className="bg-amber-50/50 p-3 border border-amber-500/10 flex items-center justify-between gap-4">
                            <div className="space-y-0.5">
                              <span className="font-poppins text-[9px] uppercase tracking-wider text-amber-600 font-bold flex items-center gap-1.5">
                                <AlertCircle size={12} />
                                <span>Photo Upload Pending</span>
                              </span>
                              <p className="font-poppins text-[9px] text-neutral-500 leading-relaxed font-light">
                                Upload original prints now or fulfill upload within your account dashboard post-checkout.
                              </p>
                            </div>
                            <Link href={`/albums/${item.productSlug}/upload`} className="flex-shrink-0">
                              <span className="inline-flex items-center gap-1 text-[9px] font-poppins font-bold uppercase tracking-widest text-gold hover:text-gold-hover transition-colors">
                                Upload <ChevronRight size={10} />
                              </span>
                            </Link>
                          </div>
                        )}

                        {/* Actions bar (Qty / Delete) */}
                        <div className="flex justify-between items-center pt-2">
                          <div className="flex items-center border border-luxury-border/30 bg-white">
                            <button
                              onClick={() => updateQuantity(item.productId, item.quantity - 1, item.uploadSessionId, item.size, item.pages)}
                              className="px-3 py-1.5 text-neutral-400 hover:text-charcoal transition-colors cursor-pointer"
                              aria-label="Decrease quantity"
                            >
                              <Minus size={10} />
                            </button>
                            <span className="px-4 font-poppins text-xs font-semibold text-neutral-800">
                              {item.quantity}
                            </span>
                            <button
                              onClick={() => updateQuantity(item.productId, item.quantity + 1, item.uploadSessionId, item.size, item.pages)}
                              className="px-3 py-1.5 text-neutral-400 hover:text-charcoal transition-colors cursor-pointer"
                              aria-label="Increase quantity"
                            >
                              <Plus size={10} />
                            </button>
                          </div>

                          <button
                            onClick={() => removeItem(item.productId, item.uploadSessionId, item.size, item.pages)}
                            className="text-neutral-400 hover:text-red-500 transition-colors duration-300 inline-flex items-center gap-1 text-[10px] font-poppins uppercase font-bold tracking-wider cursor-pointer"
                          >
                            <Trash2 size={12} />
                            <span>Remove</span>
                          </button>
                        </div>

                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>

              {/* Continue Shopping CTA */}
              <div>
                <Link href="/albums" className="inline-flex items-center gap-1 text-[10px] uppercase tracking-widest font-semibold text-neutral-400 hover:text-charcoal transition-colors group">
                  <span>Continue Shopping</span>
                  <ChevronRight size={10} className="transform transition-transform group-hover:translate-x-1 duration-300" />
                </Link>
              </div>
            </div>

            {/* Right Column: Order Summary & checkout */}
            <div className="lg:col-span-4 border border-luxury-border/30 bg-white p-6 space-y-6 shadow-[0_12px_40px_rgba(28,28,28,0.01)]">
              <h3 className="font-serif text-sm font-semibold uppercase tracking-widest text-charcoal/80 pb-3 border-b border-luxury-border/20">
                Q Albums Order Summary
              </h3>

              <div className="space-y-4 text-xs font-poppins">
                <div className="flex justify-between py-1 border-b border-luxury-border/10">
                  <span className="text-neutral-400 font-light">Subtotal</span>
                  <span className="font-semibold text-neutral-800">KD {totalKD.toFixed(3)}</span>
                </div>
                
                <div className="flex justify-between py-1 border-b border-luxury-border/10">
                  <span className="text-neutral-400 font-light">Bespoke Handling & Shipping</span>
                  <span className="font-semibold text-emerald-600 uppercase tracking-widest text-[9px] bg-emerald-50 px-2 py-0.5 border border-emerald-500/10">
                    Complimentary
                  </span>
                </div>

                <div className="flex justify-between items-baseline pt-4">
                  <span className="text-charcoal font-medium text-sm">Estimated Total</span>
                  <span className="text-gold font-bold text-lg">KD {totalKD.toFixed(3)}</span>
                </div>
              </div>

              {/* Disclaimer */}
              <div className="bg-beige/40 p-4 border border-gold/10 space-y-2 text-left">
                <span className="font-poppins text-[9px] uppercase tracking-wider text-gold font-bold flex items-center gap-1">
                  <Lock size={10} />
                  <span>Secure Checkout Portal</span>
                </span>
                <p className="font-poppins text-[9px] text-neutral-500 leading-relaxed font-light">
                  Q Albums integrates with the premium MyFatoorah gateway in Kuwait. Payments are completely encrypted and processed securely in Kuwaiti Dinar (KD).
                </p>
              </div>

              {/* Checkout Button */}
              <div className="pt-2">
                <Button 
                  variant="primary" 
                  onClick={handleProceedToCheckout}
                  className="w-full rounded-none bg-gold text-charcoal hover:bg-gold-light py-5 flex items-center justify-center gap-2"
                >
                  <span>Proceed to Checkout</span>
                  <ArrowRight size={14} />
                </Button>
                
                {!isAuthenticated && (
                  <p className="font-poppins text-[9px] text-neutral-400 text-center mt-3 font-light">
                    * Authenticated user checkout is required to secure image print credentials.
                  </p>
                )}
              </div>
            </div>

          </div>
        )}

      {/* Irreversible Confirm Lock Warning Modal Dialog */}
      <AnimatePresence>
        {showPhotoWarning && (
          <div className="fixed inset-0 z-50 bg-charcoal/80 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white max-w-md w-full border border-luxury-border p-8 text-center space-y-6 shadow-2xl rounded-none"
            >
              <div className="w-12 h-12 rounded-full border border-gold/30 flex items-center justify-center mx-auto text-gold bg-gold-light/40">
                <AlertTriangle size={18} />
              </div>

              <div className="space-y-2">
                <span className="font-poppins text-[10px] uppercase tracking-[0.25em] font-semibold text-gold">
                  Photographic Spreads Required
                </span>
                <h3 className="font-poppins text-xl font-light text-charcoal">
                  Upload Photos Before Checkout
                </h3>
                <p className="font-poppins text-xs text-neutral-500 leading-relaxed font-light">
                  To complete your bespoke order, Q Albums requires layout print uploads. Please complete the layout uploads for the following items in your cart:
                </p>
              </div>

              {/* Items listing */}
              <div className="max-h-40 overflow-y-auto space-y-2.5 text-left border-y border-luxury-border/10 py-4 font-sans text-xs">
                {items.filter(item => !item.uploadSessionId).map((item) => (
                  <div key={`${item.productId}-${item.size || ''}-${item.pages || ''}`} className="flex justify-between items-center gap-3">
                    <span className="font-medium text-neutral-800 truncate max-w-[200px]">
                      {item.productTitle}
                    </span>
                    <Link
                      href={`/albums/${item.productSlug}/upload`}
                      onClick={() => setShowPhotoWarning(false)}
                      className="text-gold font-bold uppercase tracking-widest text-[9px] hover:text-gold-hover flex items-center gap-1 shrink-0"
                    >
                      <span>Upload now</span>
                      <ChevronRight size={10} />
                    </Link>
                  </div>
                ))}
              </div>

              <div className="pt-2">
                <button
                  onClick={() => setShowPhotoWarning(false)}
                  className="w-full py-3 text-[10px] font-poppins font-semibold uppercase border border-luxury-border text-charcoal hover:bg-neutral-50 transition-colors cursor-pointer"
                >
                  Return to Cart
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  </div>
  );
}
