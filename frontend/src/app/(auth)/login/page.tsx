'use client';

import React, { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '@/store/useAuthStore';
import { loginSchema, LoginFields, guestSchema, GuestFields } from '@/features/auth/authSchemas';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { fadeUp } from '@/components/animations/animations';
import { User, ArrowRight, ArrowLeft } from 'lucide-react';

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get('redirect') || '/';

  const { login, guestLogin, isAuthenticated, isLoading, error, clearError } = useAuthStore();
  const [isGuestMode, setIsGuestMode] = useState(false);

  // Form 1: Standard login
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFields>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  // Form 2: Guest checkout registration
  const {
    register: registerGuest,
    handleSubmit: handleSubmitGuest,
    formState: { errors: errorsGuest },
  } = useForm<GuestFields>({
    resolver: zodResolver(guestSchema),
    defaultValues: {
      full_name: '',
      email: '',
      phone_number: '',
    },
  });

  // Clear errors when leaving the login page or switching modes
  useEffect(() => {
    clearError();
  }, [clearError, isGuestMode]);

  // Handle successful auth redirection
  useEffect(() => {
    if (isAuthenticated) {
      router.push(redirect);
    }
  }, [isAuthenticated, router, redirect]);

  const onSubmitLogin = async (data: LoginFields) => {
    const success = await login(data);
    if (success) {
      router.push(redirect);
    }
  };

  const onSubmitGuest = async (data: GuestFields) => {
    const success = await guestLogin(data);
    if (success) {
      router.push(redirect);
    }
  };

  return (
    <div className="space-y-6">
      {/* Title block */}
      <div className="space-y-2 text-center md:text-left">
        <h2 className="font-poppins text-3xl font-light tracking-wide text-charcoal">
          {isGuestMode ? 'Guest Checkout' : 'Welcome Back'}
        </h2>
        <p className="font-poppins text-xs text-neutral-500 tracking-wider font-light">
          {isGuestMode 
            ? 'Complete your luxury purchase session without a password.' 
            : 'Access your private Q Albums consultations and orders.'}
        </p>
      </div>

      {error && (
        <div className="p-4 bg-red-50/50 border border-red-200/60 text-red-600 text-xs font-poppins tracking-wide font-light">
          {error}
        </div>
      )}

      <AnimatePresence mode="wait">
        {!isGuestMode ? (
          /* Standard Login Form */
          <motion.div
            key="login-form"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10 }}
            transition={{ duration: 0.3 }}
            className="space-y-5"
          >
            <form onSubmit={handleSubmit(onSubmitLogin)} className="space-y-5">
              <Input
                label="Email Address"
                type="email"
                placeholder="e.g. name@example.com"
                error={errors.email?.message}
                disabled={isLoading}
                {...register('email')}
                className="font-poppins"
              />

              <div className="space-y-1">
                <Input
                  label="Password"
                  type="password"
                  placeholder="••••••••"
                  error={errors.password?.message}
                  disabled={isLoading}
                  {...register('password')}
                  className="font-poppins"
                />
                {/* <div className="text-right">
                  <Link
                    href="/forgot-password"
                    className="text-[10px] uppercase tracking-widest text-neutral-400 hover:text-charcoal transition-colors font-semibold font-poppins"
                  >
                    Forgot Password?
                  </Link>
                </div> */}
              </div>

              <Button
                type="submit"
                variant="primary"
                className="w-full mt-4 bg-charcoal text-white hover:bg-neutral-800 rounded-lg py-4 font-poppins text-xs uppercase tracking-widest"
                isLoading={isLoading}
              >
                Sign In
              </Button>
            </form>

            <div className="relative flex items-center justify-center my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-luxury-border/30"></div>
              </div>
              <span className="relative bg-warm-white px-3 font-poppins text-[9px] uppercase tracking-widest text-neutral-400 font-semibold">
                Or
              </span>
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={() => setIsGuestMode(true)}
              className="w-full border-[#BA9A73]/30 hover:border-[#BA9A73] hover:bg-[#BA9A73]/5 text-[#BA9A73] rounded-lg py-4 font-poppins text-xs uppercase tracking-widest flex items-center justify-center gap-1.5 cursor-pointer hover:text-gold"
            >
              <User size={12} />
              <span>Continue as Guest</span>
            </Button>
          </motion.div>
        ) : (
          /* Guest Registration Form */
          <motion.div
            key="guest-form"
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.3 }}
            className="space-y-5"
          >
            <form onSubmit={handleSubmitGuest(onSubmitGuest)} className="space-y-5">
              <Input
                label="Full Name"
                type="text"
                placeholder="e.g. Sarah Al-Sabah"
                error={errorsGuest.full_name?.message}
                disabled={isLoading}
                {...registerGuest('full_name')}
                className="font-poppins"
              />

              <Input
                label="Email Address"
                type="email"
                placeholder="e.g. sarah@example.com"
                error={errorsGuest.email?.message}
                disabled={isLoading}
                {...registerGuest('email')}
                className="font-poppins"
              />

              <Input
                label="Phone Number"
                type="tel"
                placeholder="e.g. +965 9999 8888"
                error={errorsGuest.phone_number?.message}
                disabled={isLoading}
                {...registerGuest('phone_number')}
                className="font-poppins"
              />

              <Button
                type="submit"
                variant="primary"
                className="w-full mt-4 bg-[#BA9A73] hover:bg-[#A8875E] text-white rounded-lg py-6 font-poppins text-xs uppercase tracking-widest flex items-center justify-center gap-1.5"
                isLoading={isLoading}
              >
                <span>Purchase as Guest</span>
                <ArrowRight size={12} />
              </Button>
            </form>

            <button
              type="button"
              onClick={() => setIsGuestMode(false)}
              className="w-full font-poppins text-[10px] uppercase tracking-widest text-neutral-400 hover:text-charcoal transition-colors font-semibold flex items-center justify-center gap-1 cursor-pointer pt-2"
            >
              <ArrowLeft size={10} />
              <span>Back to Sign In</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="text-center pt-2 border-t border-luxury-border/10">
        <p className="font-poppins text-xs text-neutral-500 font-light">
          Don't have an account?{' '}
          <Link
            href="/register"
            className="text-gold hover:text-gold-hover font-semibold transition-colors tracking-wide uppercase text-[10px] font-poppins"
          >
            Create an Account
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="w-full text-center py-12">
        <span className="font-poppins text-[10px] uppercase tracking-[0.25em] font-medium text-gold animate-pulse">
          Opening secure portal...
        </span>
      </div>
    }>
      <LoginFormContent />
    </Suspense>
  );
}
