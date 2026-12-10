'use client';

import React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { motion, HTMLMotionProps } from 'framer-motion';

interface CardProps extends Omit<HTMLMotionProps<'div'>, 'children'> {
  children?: React.ReactNode;
  variant?: 'glass' | 'flat' | 'outline';
  hoverable?: boolean;
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, variant = 'flat', hoverable = false, children, ...props }, ref) => {
    const baseStyles = 'p-6 md:p-8 rounded-none transition-all duration-500 bg-white';
    
    const variants = {
      flat: 'border border-luxury-border/40 shadow-[0_4px_20px_rgba(28,28,28,0.02)]',
      outline: 'border border-luxury-border',
      glass: 'bg-white/70 backdrop-blur-md border border-white/40 shadow-[0_8px_32px_0_rgba(28,28,28,0.03)]',
    };

    const hoverStyles = hoverable
      ? 'hover:shadow-[0_12px_40px_rgba(28,28,28,0.06)] hover:border-gold/30'
      : '';

    return (
      <motion.div
        ref={ref}
        className={twMerge(clsx(baseStyles, variants[variant], hoverStyles, className))}
        {...props}
      >
        {children}
      </motion.div>
    );
  }
);

Card.displayName = 'Card';
export default Card;
