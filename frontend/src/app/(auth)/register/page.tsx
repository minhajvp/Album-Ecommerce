'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import { useAuthStore } from '@/store/useAuthStore';
import { registerSchema, RegisterFields } from '@/features/auth/authSchemas';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { fadeUp } from '@/components/animations/animations';

export default function RegisterPage() {
  const router = useRouter();
  const { register: signup, isAuthenticated, isLoading, error, clearError } = useAuthStore();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFields>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      full_name: '',
      email: '',
      phone_number: '',
      password: '',
    },
  });

  // Clear errors when leaving page
  useEffect(() => {
    clearError();
  }, [clearError]);

  // Handle auto-redirection
  useEffect(() => {
    if (isAuthenticated) {
      router.push('/');
    }
  }, [isAuthenticated, router]);

  const onSubmit = async (data: RegisterFields) => {
    const success = await signup(data);
    if (success) {
      router.push('/');
    }
  };

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={fadeUp(0.8, 0.2)}
      className="space-y-6"
    >
      <div className="space-y-2 text-center md:text-left">
        <h2 className="font-poppins text-3xl font-medium tracking-wide text-charcoal">
          Begin Your Journey
        </h2>
        <p className="font-poppins text-xs text-neutral-500 tracking-wider">
          Create an account to customize your museum-grade albums.
        </p>
      </div>

      {error && (
        <div className="p-4 bg-red-50/50 border border-red-200/60 text-red-600 text-xs font-poppins tracking-wide">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input
          label="Full Name"
          type="text"
          placeholder="e.g. Sarah Al-Sabah"
          error={errors.full_name?.message}
          disabled={isLoading}
          {...register('full_name')}
        />

        <Input
          label="Email Address"
          type="email"
          placeholder="e.g. sarah@example.com"
          error={errors.email?.message}
          disabled={isLoading}
          {...register('email')}
        />

        <Input
          label="Phone Number"
          type="tel"
          placeholder="e.g. +965 9999 8888"
          error={errors.phone_number?.message}
          disabled={isLoading}
          {...register('phone_number')}
        />

        <Input
          label="Password"
          type="password"
          placeholder="••••••••"
          error={errors.password?.message}
          disabled={isLoading}
          {...register('password')}
          helperText="Min. 8 characters, with 1 uppercase, 1 lowercase & 1 digit"
        />

        <Button
          type="submit"
          variant="primary"
          className="w-full mt-4"
          isLoading={isLoading}
        >
          Register Account
        </Button>
      </form>

      <div className="text-center pt-2">
        <p className="font-poppins text-xs text-neutral-500">
          Already have an account?{' '}
          <Link
            href="/login"
            className="text-gold hover:text-gold-hover font-semibold transition-colors tracking-wide uppercase text-[10px]"
          >
            Sign In
          </Link>
        </p>
      </div>
    </motion.div>
  );
}
