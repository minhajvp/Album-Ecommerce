'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { fadeIn } from '@/components/animations/animations';

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen w-full flex flex-col md:flex-row bg-warm-white">
      {/* Editorial Branding Section (Left Side) */}
      <motion.div
        initial="hidden"
        animate="visible"
        variants={fadeIn(1.2, 0.1)}
        className="hidden md:flex md:w-1/2 relative bg-[#EBEBE3] overflow-hidden flex-col justify-between p-16"
      >
        {/* Soft background glow / pattern */}
        <div className="absolute inset-0 bg-gradient-to-tr from-beige-dark via-beige to-white opacity-40" />
        
        {/* Brand signature */}
        <div className="relative z-10">
          <Link href="/" className="font-serif text-xl tracking-[0.25em] font-semibold text-charcoal">
            Q ALBUMS<span className="text-gold">.</span>
          </Link>
        </div>

        {/* Cinematic quote */}
        <div className="relative z-10 max-w-md space-y-6">
          <h1 className="font-poppins text-4xl leading-tight font-medium text-charcoal">
            Tailored for eternity, handcrafted for love.
          </h1>
          <p className="font-poppins text-xs tracking-widest uppercase text-charcoal/60 leading-relaxed">
            Preserving your fine-art wedding memories in museum-grade, premium handcrafted albums.
          </p>
        </div>

        {/* Footer line */}
        <div className="relative z-10 text-[9px] uppercase tracking-[0.2em] text-charcoal/40">
          Q ALBUMS • AL-HAMRA TOWER, KUWAIT
        </div>
      </motion.div>

      {/* Form Container (Right Side) */}
      <div className="flex-1 flex items-center justify-center p-8 sm:p-12 md:p-16 lg:p-24 bg-warm-white">
        <div className="w-full max-w-md space-y-8">
          {/* Logo signature for mobile view */}
          <div className="flex justify-center md:hidden mb-6">
            <Link href="/" className="font-serif text-xl tracking-[0.25em] font-semibold text-charcoal">
              Q ALBUMS<span className="text-gold">.</span>
            </Link>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
