'use client';

import React, { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { 
  Sparkles, Lock, CreditCard, ChevronLeft, 
  MapPin, Phone, User, Mail, ShieldCheck, AlertCircle,
  Plus, Minus
} from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { useCartStore } from '@/store/useCartStore';
import { useAuthStore } from '@/store/useAuthStore';
import { apiClient } from '@/lib/apiClient';

const checkoutSchema = z.object({
  shipping_name: z.string().min(3, "Full name must be at least 3 characters long."),
  shipping_phone: z.string().min(8, "Phone number must be at least 8 digits long."),
  shipping_email: z.string().email("Please specify a valid email address."),
  shipping_address: z.string().min(10, "Address details must be detailed for physical delivery."),
  shipping_city: z.string().min(3, "Please specify your residential area or city."),
  shipping_country: z.string(),
  create_account: z.boolean().default(false),
  password: z.string().optional(),
}).refine((data) => {
  if (data.create_account) {
    return !!data.password && data.password.length >= 8;
  }
  return true;
}, {
  message: "Password must be at least 8 characters long.",
  path: ["password"],
});

interface CheckoutFormValues {
  shipping_name: string;
  shipping_phone: string;
  shipping_email: string;
  shipping_address: string;
  shipping_city: string;
  shipping_country: string;
  create_account: boolean;
  password?: string;
}

function CheckoutPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mounted, setMounted] = useState(false);
  const { items: cartItems, buyNowItem, getCartTotal, clearCart, setBuyNowItem } = useCartStore();
  const { isAuthenticated, user, isLoading: authLoading, upgradeGuestSession } = useAuthStore();
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Synchronous localStorage session check to prevent client hydration race conditions
  const hasActiveSession = typeof window !== 'undefined' && (() => {
    try {
      const authDataStr = localStorage.getItem('auth-store');
      if (authDataStr) {
        const authData = JSON.parse(authDataStr);
        return !!authData.state?.isAuthenticated;
      }
    } catch (e) {}
    return false;
  })();

  const isUserAuthenticated = isAuthenticated || hasActiveSession;

  const flowParam = searchParams.get('flow') || '';
  const isBuyNow = flowParam === 'buy-now' && buyNowItem !== null;
  const isBuyNowProcessed = flowParam === 'buy-now' && buyNowItem === null;
  const items = isBuyNow ? [buyNowItem] : cartItems;
  const isCheckoutEmpty = items.length === 0 || isBuyNowProcessed;

  useEffect(() => {
    setMounted(true);
    document.title = "Secure Checkout | Q Albums";

    // Detect browser bfcache back transition, tab visibility, and window focus to reset loading spinner
    const resetLoadingState = () => {
      setCheckoutLoading(false);
    };
    window.addEventListener('pageshow', resetLoadingState);
    window.addEventListener('focus', resetLoadingState);
    document.addEventListener('visibilitychange', resetLoadingState);

    return () => {
      window.removeEventListener('pageshow', resetLoadingState);
      window.removeEventListener('focus', resetLoadingState);
      document.removeEventListener('visibilitychange', resetLoadingState);
    };
  }, []);

  // Auto-redirect to orders history dashboard if cart is empty after landing/mount (e.g. user backed out of payment gateway)
  useEffect(() => {
    if (mounted && isUserAuthenticated && isCheckoutEmpty && !checkoutLoading) {
      const timer = setTimeout(() => {
        router.push('/account/orders');
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [mounted, isUserAuthenticated, isCheckoutEmpty, checkoutLoading, router]);

  const { register, handleSubmit, watch, formState: { errors } } = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutSchema) as any,
    defaultValues: {
      shipping_name: user?.full_name || '',
      shipping_email: user?.email || '',
      shipping_phone: user?.phone_number || '',
      shipping_country: 'Kuwait',
      create_account: false,
      password: '',
    }
  });

  const createAccountChecked = watch('create_account');
  const totalKD = isBuyNow ? (buyNowItem.basePrice * buyNowItem.quantity) : getCartTotal();

  const onSubmit = async (data: CheckoutFormValues) => {
    if (isCheckoutEmpty) return;
    setCheckoutLoading(true);
    setErrorMsg(null);

    // Safety fallback: reset loading spinner after 10 seconds if redirection is blocked or user returns
    const safetyTimeout = setTimeout(() => {
      setCheckoutLoading(false);
    }, 10000);

    // Map items from Zustand cart store into the backend expected serializer payload
    const cartPayload = items.map(item => ({
      product_id: item.productId,
      quantity: item.quantity,
      upload_session_id: item.uploadSessionId || null,
      color: item.color || null
    }));

    try {
      const response = await apiClient.post('/payments/checkout/', {
        shipping_name: data.shipping_name,
        shipping_phone: data.shipping_phone,
        shipping_email: data.shipping_email,
        shipping_address: data.shipping_address,
        shipping_city: data.shipping_city,
        shipping_country: data.shipping_country,
        password: data.create_account ? data.password : null,
        cart_items: cartPayload,
        callback_url: `${window.location.origin}/checkout/success`,
        error_url: `${window.location.origin}/checkout/failed`
      });

      // Extract payment_url from the custom API response envelope (response.data.data) with safe fallbacks
      const dataPayload = response.data.data || response.data;
      const paymentUrl = dataPayload.payment_url || dataPayload.paymentUrl;
      
      // Clear appropriate items on successful order registration
      if (isBuyNow) {
        setBuyNowItem(null);
      } else {
        clearCart();
      }

      // Upgrade local guest store session on success if they registered
      if (data.create_account) {
        upgradeGuestSession();
      }

      clearTimeout(safetyTimeout);

      // Redirect client to secure MyFatoorah Sandbox checkout url
      if (paymentUrl) {
        window.location.href = paymentUrl;
      } else {
        throw new Error("MyFatoorah redirect URL was not generated.");
      }


    } catch (err: any) {
      clearTimeout(safetyTimeout);
      console.error("Checkout initiation error:", err);
      const msg = err.response?.data?.detail || 
                  err.response?.data?.non_field_errors?.[0] ||
                  err.message || 
                  "Gateway execution failed. Please verify configurations.";
      setErrorMsg(msg);
      setCheckoutLoading(false);
    }
  };

  if (!mounted || authLoading) {
    return (
      <div className="w-full bg-warm-white min-h-screen py-24 flex items-center justify-center">
        <div className="space-y-4 text-center">
          <span className="font-poppins text-[10px] uppercase tracking-[0.3em] font-medium text-gold animate-pulse">
            Loading Secure Checkout...
          </span>
        </div>
      </div>
    );
  }

  // Enforce customer access
  if (!isUserAuthenticated) {
    return (
      <div className="w-full bg-warm-white min-h-screen py-24 flex items-center justify-center">
        <div className="max-w-md w-full mx-4 border border-luxury-border/30 bg-white p-10 text-center space-y-8 shadow-[0_12px_40px_rgba(28,28,28,0.02)]">
          <div className="w-12 h-12 rounded-full border border-gold/30 flex items-center justify-center mx-auto text-gold">
            <Lock size={18} />
          </div>
          
          <div className="space-y-3">
            <span className="font-poppins text-[10px] uppercase tracking-[0.2em] font-semibold text-gold">
              Secure Checkout
            </span>
            <h1 className="font-poppins text-2xl font-light text-charcoal">
              Authentication Required
            </h1>
            <p className="font-poppins text-xs text-neutral-500 leading-relaxed font-light">
              To guarantee absolute privacy and secure image associations, please log in or create a Q Albums account before purchasing.
            </p>
          </div>

          <Link href={`/login?redirect=/checkout`} className="block">
            <Button variant="primary" className="w-full rounded-none bg-gold text-charcoal hover:bg-gold-light py-5">
              Access Secure Checkout
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  // Redirect if cart empty during mount or buy-now processed
  if (isCheckoutEmpty && !checkoutLoading) {
    return (
      <div className="w-full bg-warm-white min-h-screen py-24 flex items-center justify-center font-poppins">
        <div className="text-center space-y-6 max-w-md border border-luxury-border/30 bg-white p-10 shadow-sm rounded-2xl">
          <div className="w-10 h-10 bg-amber-50 text-gold rounded-full flex items-center justify-center mx-auto">
            <AlertCircle size={18} />
          </div>
          <div className="space-y-2">
            <h3 className="font-poppins text-lg font-medium text-charcoal">Your Cart is Empty</h3>
            <p className="text-[11px] text-neutral-500 font-poppins tracking-wide leading-relaxed">
              Your cart is empty. If you just placed an order and backed out of the payment gateway, don't worry! Your pending order has been securely saved under your profile.
            </p>
            <p className="text-[10px] text-gold font-poppins tracking-wide font-medium animate-pulse">
              Redirecting you to your keepsakes dashboard to complete payment in a moment...
            </p>
          </div>
          <div className="flex flex-col gap-3 pt-2">
            <Link href="/account/orders" className="w-full">
              <Button variant="primary" className="w-full rounded-lg bg-gold text-charcoal hover:bg-gold-light py-3.5 text-xs uppercase tracking-widest font-semibold border-0">
                Go to My Keepsakes (Complete Payment)
              </Button>
            </Link>
            <Link href="/albums" className="inline-flex items-center justify-center gap-2 text-xs font-poppins uppercase font-semibold text-[#BA9A73]">
              <ChevronLeft size={14} />
              <span>Browse Alternative Albums</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full bg-warm-white text-charcoal min-h-screen py-5">
      <div className="luxury-container px-4 space-y-12">
        
        {/* Navigation Breadcrumb */}
        <div>
          <Link href="/cart" className="inline-flex items-center gap-2 text-[10px] uppercase tracking-widest font-semibold text-neutral-400 hover:text-charcoal transition-colors group">
            <ChevronLeft size={12} className="transform transition-transform group-hover:-translate-x-1 duration-300" />
            <span>Return to Cart</span>
          </Link>
        </div>

        {/* Header Title Deck */}
        <div className="border-b border-luxury-border/30 pb-8 space-y-3">
          <span className="font-poppins text-[10px] uppercase tracking-[0.25em] font-semibold text-gold flex items-center gap-1">
            <Sparkles size={10} className="fill-gold" />
            <span>Q ALBUMS SHIPPING</span>
          </span>
          <h1 className="font-poppins text-3xl md:text-4xl font-light tracking-wide text-charcoal">
            Secure Checkout
          </h1>
          <p className="font-poppins text-xs text-neutral-500 max-w-xl leading-relaxed font-light">
            Please provide your delivery address below. Your bespoke physical albums will be carefully handcrafted and hand-delivered directly to your home in Kuwait.
          </p>
        </div>

        {checkoutLoading ? (
          /* Redirection Screen overlay */
          <div className="border border-luxury-border/20 bg-white py-24 px-4 text-center max-w-xl mx-auto space-y-6 shadow-xl">
            <div className="relative w-16 h-16 mx-auto">
              <div className="absolute inset-0 rounded-full border-2 border-gold/10" />
              <div className="absolute inset-0 rounded-full border-2 border-t-gold animate-spin" />
            </div>
            <div className="space-y-2">
              <h3 className="font-poppins text-lg font-medium text-charcoal">Connecting Payment Gateway...</h3>
              <p className="font-poppins text-xs text-neutral-400 max-w-xs mx-auto leading-relaxed font-light">
                Securing transaction channels in Kuwaiti Dinar (KD). You will be redirected to the secure **MyFatoorah** gateway to complete payment.
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            
            {/* Left Column: Shipping Form */}
            <div className="lg:col-span-7 bg-white border border-luxury-border/20 p-8 space-y-8 shadow-[0_8px_30px_rgba(28,28,28,0.01)]">
              <div className="flex items-center gap-2 pb-4 border-b border-luxury-border/10">
                <MapPin size={16} className="text-gold" />
                <h2 className="font-poppins text-base font-medium text-charcoal">Shipping & Delivery Details</h2>
              </div>

              {errorMsg && (
                <div className="bg-red-50 border border-red-500/10 p-4 text-xs font-poppins text-red-500 flex items-center gap-2 animate-fade-in">
                  <AlertCircle size={14} className="flex-shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                
                {/* Full name */}
                <div className="space-y-2">
                  <label className="font-poppins text-[10px] uppercase font-bold tracking-wider text-neutral-400 flex items-center gap-1.5">
                    <User size={12} />
                    <span>Consignee Full Name *</span>
                  </label>
                  <input
                    type="text"
                    {...register('shipping_name')}
                    placeholder="Enter consignee full name"
                    className="w-full border border-luxury-border/30 bg-neutral-50/50 px-4 py-3 font-poppins text-xs transition-all focus:border-gold focus:bg-white focus:outline-none"
                  />
                  {errors.shipping_name && (
                    <span className="text-[10px] font-poppins text-red-500 mt-1 block">{errors.shipping_name.message}</span>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Email */}
                  <div className="space-y-2">
                    <label className="font-poppins text-[10px] uppercase font-bold tracking-wider text-neutral-400 flex items-center gap-1.5">
                      <Mail size={12} />
                      <span>Contact Email *</span>
                    </label>
                    <input
                      type="email"
                      {...register('shipping_email')}
                      placeholder="Enter contact email address"
                      className="w-full border border-luxury-border/30 bg-neutral-50/50 px-4 py-3 font-poppins text-xs transition-all focus:border-gold focus:bg-white focus:outline-none"
                    />
                    {errors.shipping_email && (
                      <span className="text-[10px] font-poppins text-red-500 mt-1 block">{errors.shipping_email.message}</span>
                    )}
                  </div>

                  {/* Phone */}
                  <div className="space-y-2">
                    <label className="font-poppins text-[10px] uppercase font-bold tracking-wider text-neutral-400 flex items-center gap-1.5">
                      <Phone size={12} />
                      <span>Mobile Number (Kuwait) *</span>
                    </label>
                    <input
                      type="tel"
                      {...register('shipping_phone')}
                      placeholder="Enter active mobile number"
                      className="w-full border border-luxury-border/30 bg-neutral-50/50 px-4 py-3 font-poppins text-xs transition-all focus:border-gold focus:bg-white focus:outline-none"
                    />
                    {errors.shipping_phone && (
                      <span className="text-[10px] font-poppins text-red-500 mt-1 block">{errors.shipping_phone.message}</span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Residential Area / City */}
                  <div className="space-y-2">
                    <label className="font-poppins text-[10px] uppercase font-bold tracking-wider text-neutral-400 flex items-center gap-1.5">
                      <MapPin size={12} />
                      <span>Residential Area / City *</span>
                    </label>
                    <input
                      type="text"
                      {...register('shipping_city')}
                      placeholder="e.g. Salmiya, Hawally, Kuwait City"
                      className="w-full border border-luxury-border/30 bg-neutral-50/50 px-4 py-3 font-poppins text-xs transition-all focus:border-gold focus:bg-white focus:outline-none"
                    />
                    {errors.shipping_city && (
                      <span className="text-[10px] font-poppins text-red-500 mt-1 block">{errors.shipping_city.message}</span>
                    )}
                  </div>

                  {/* Country */}
                  <div className="space-y-2">
                    <label className="font-poppins text-[10px] uppercase font-bold tracking-wider text-neutral-400 flex items-center gap-1.5">
                      <ShieldCheck size={12} />
                      <span>Country *</span>
                    </label>
                    <input
                      type="text"
                      {...register('shipping_country')}
                      disabled
                      className="w-full border border-luxury-border/30 bg-neutral-100 px-4 py-3 font-poppins text-xs text-neutral-400 cursor-not-allowed"
                    />
                  </div>
                </div>

                {/* Street address */}
                <div className="space-y-2">
                  <label className="font-poppins text-[10px] uppercase font-bold tracking-wider text-neutral-400 flex items-center gap-1.5">
                    <MapPin size={12} />
                    <span>Street Address, Block, House/Apt Details *</span>
                  </label>
                  <textarea
                    rows={4}
                    {...register('shipping_address')}
                    placeholder="Provide full shipping address details including Block, Street, Avenue, House or Building number"
                    className="w-full border border-luxury-border/30 bg-neutral-50/50 px-4 py-3 font-poppins text-xs transition-all focus:border-gold focus:bg-white focus:outline-none resize-none"
                  />
                  {errors.shipping_address && (
                    <span className="text-[10px] font-poppins text-red-500 mt-1 block">{errors.shipping_address.message}</span>
                  )}
                </div>

                {/* Optional Account Creation for Guest Users */}
                {user?.is_guest && (
                  <div className="space-y-4 pt-6 border-t border-luxury-border/10">
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="create_account"
                        {...register('create_account')}
                        className="w-4 h-4 text-gold border-luxury-border/30 rounded focus:ring-gold cursor-pointer"
                      />
                      <label htmlFor="create_account" className="font-poppins text-xs font-medium text-charcoal cursor-pointer">
                        Create a registered account to track this order (recommended)
                      </label>
                    </div>

                    {createAccountChecked && (
                      <div className="space-y-2 pl-6 animate-fade-in">
                        <label className="font-poppins text-[10px] uppercase font-bold tracking-wider text-neutral-400">
                          Choose Secure Password *
                        </label>
                        <input
                          type="password"
                          {...register('password')}
                          placeholder="••••••••"
                          className="w-full border border-luxury-border/30 bg-neutral-50/50 px-4 py-3 font-poppins text-xs transition-all focus:border-gold focus:bg-white focus:outline-none"
                        />
                        {errors.password && (
                          <span className="text-[10px] font-poppins text-red-500 mt-1 block">{errors.password.message}</span>
                        )}
                        <p className="text-[9px] font-poppins text-neutral-400 font-light">
                          Password must contain at least 8 characters. Use it to log in and track your order post-payment.
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Place Order CTA */}
                <div className="pt-4">
                  <Button
                    type="submit"
                    variant="primary"
                    className="w-full rounded-none bg-gold text-charcoal hover:bg-gold-light py-5 flex items-center justify-center gap-2"
                  >
                    <CreditCard size={14} />
                    <span>Place Order & Pay KD {totalKD.toFixed(3)}</span>
                  </Button>
                </div>

              </form>
            </div>

            {/* Right Column: Cart Item Summaries */}
            <div className="lg:col-span-5 border border-luxury-border/30 bg-white p-6 space-y-6 shadow-[0_12px_40px_rgba(28,28,28,0.01)]">
              <h3 className="font-poppins text-sm font-semibold uppercase tracking-widest text-charcoal/80 pb-3 border-b border-luxury-border/20">
                Order Summary
              </h3>

              {/* Items List */}
              <div className="divide-y divide-luxury-border/10 max-h-72 overflow-y-auto pr-1">
                {items.map((item) => (
                  <div key={`${item.productId}-${item.uploadSessionId || ''}-${item.size || ''}-${item.pages || ''}-${item.color || ''}`} className="py-4 flex gap-4 items-center">
                    <div className="relative w-12 aspect-[4/3] border border-luxury-border/20 overflow-hidden bg-neutral-50 flex-shrink-0">
                      <Image
                        src={item.coverImage}
                        alt={item.productTitle}
                        fill
                        sizes="50px"
                        className="object-cover"
                      />
                    </div>
                    
                    <div className="flex-grow min-w-0">
                      <h4 className="font-poppins text-xs font-semibold text-charcoal truncate">
                        {item.productTitle}
                      </h4>
                      
                      {/* Premium Quantity Stepper */}
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2 mt-2 pt-1.5 border-t border-neutral-100">
                        <div className="flex items-center gap-2.5">
                          {/* Decrement Button */}
                          <button
                            type="button"
                            onClick={() => {
                              const val = Math.max(1, item.quantity - 1);
                              if (isBuyNow) {
                                setBuyNowItem({ ...buyNowItem, quantity: val });
                              } else {
                                useCartStore.getState().updateQuantity(
                                  item.productId,
                                  val,
                                  item.uploadSessionId,
                                  item.size,
                                  item.pages,
                                  item.color
                                );
                              }
                            }}
                            className="w-7 h-7 flex items-center justify-center border border-neutral-300 hover:border-charcoal hover:bg-neutral-50 active:scale-95 transition-all text-charcoal cursor-pointer font-bold rounded"
                          >
                            <Minus size={11} className="stroke-[2.5]" />
                          </button>

                          {/* Direct Input Field */}
                          <input
                            type="number"
                            min="1"
                            max="1000"
                            value={item.quantity}
                            onChange={(e) => {
                              let val = parseInt(e.target.value) || 1;
                              if (val < 1) val = 1;
                              if (val > 1000) val = 1000;
                              
                              if (isBuyNow) {
                                setBuyNowItem({ ...buyNowItem, quantity: val });
                              } else {
                                useCartStore.getState().updateQuantity(
                                  item.productId,
                                  val,
                                  item.uploadSessionId,
                                  item.size,
                                  item.pages,
                                  item.color
                                );
                              }
                            }}
                            className="w-12 h-7 text-center font-poppins text-xs font-semibold text-charcoal bg-neutral-50/50 border border-neutral-200 focus:border-gold outline-none transition-colors rounded [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                          />

                          {/* Increment Button */}
                          <button
                            type="button"
                            onClick={() => {
                              const val = Math.min(1000, item.quantity + 1);
                              if (isBuyNow) {
                                setBuyNowItem({ ...buyNowItem, quantity: val });
                              } else {
                                useCartStore.getState().updateQuantity(
                                  item.productId,
                                  val,
                                  item.uploadSessionId,
                                  item.size,
                                  item.pages,
                                  item.color
                                );
                              }
                            }}
                            className="w-7 h-7 flex items-center justify-center border border-neutral-300 hover:border-charcoal hover:bg-neutral-50 active:scale-95 transition-all text-charcoal cursor-pointer font-bold rounded"
                          >
                            <Plus size={11} className="stroke-[2.5]" />
                          </button>

                          <span className="font-poppins text-[10px] text-neutral-400 font-light ml-1">• KD {item.basePrice.toFixed(3)} each</span>
                        </div>
                      </div>

                      {(item.size || item.pages || item.color) && (
                        <div className="font-poppins text-[9px] text-[#BA9A73] font-medium leading-none mt-1.5">
                          {item.size && <span>{item.size}</span>}
                          {item.size && (item.pages || item.color) && <span className="mx-1 text-neutral-300">•</span>}
                          {item.pages && <span>{item.pages}</span>}
                          {item.pages && item.color && <span className="mx-1 text-neutral-300">•</span>}
                          {item.color && <span>{item.color}</span>}
                        </div>
                      )}
                      {item.uploadSessionId && (
                        <span className="font-poppins text-[8px] text-gold font-bold block uppercase tracking-wider mt-1.5">
                          ✓ Prints Sequence Attached ({item.imageCount} spreads)
                        </span>
                      )}
                    </div>

                    <span className="font-poppins text-xs font-semibold text-neutral-800 flex-shrink-0">
                      KD {(item.basePrice * item.quantity).toFixed(3)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Total calculations */}
              <div className="space-y-4 pt-6 border-t border-luxury-border/20 text-xs font-poppins">
                <div className="flex justify-between py-1 border-b border-luxury-border/10">
                  <span className="text-neutral-400 font-light">Subtotal</span>
                  <span className="font-semibold text-neutral-800">KD {totalKD.toFixed(3)}</span>
                </div>
                
                <div className="flex justify-between py-1 border-b border-luxury-border/10">
                  <span className="text-neutral-400 font-light">Premium Handling & Shipping</span>
                  <span className="font-semibold text-emerald-600 uppercase tracking-widest text-[9px]">
                    Complimentary
                  </span>
                </div>

                <div className="flex justify-between items-baseline pt-2">
                  <span className="text-charcoal font-medium text-xs">Estimated Total</span>
                  <span className="text-gold font-bold text-base">KD {totalKD.toFixed(3)}</span>
                </div>
              </div>
            </div>

          </div>
        )}

      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={
      <div className="w-full bg-warm-white min-h-screen py-24 flex items-center justify-center">
        <div className="space-y-4 text-center">
          <span className="font-poppins text-[10px] uppercase tracking-[0.3em] font-medium text-gold animate-pulse">
            Loading Secure Checkout...
          </span>
        </div>
      </div>
    }>
      <CheckoutPageContent />
    </Suspense>
  );
}
