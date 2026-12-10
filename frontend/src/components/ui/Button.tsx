'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { hoverScaleSoft } from '@/components/animations/animations';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'gold';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      isLoading = false,
      leftIcon,
      rightIcon,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      'inline-flex items-center justify-center font-sans tracking-wide uppercase text-xs font-semibold transition-all duration-300 focus:outline-none focus:ring-1 focus:ring-gold focus:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none cursor-pointer';

    const variants = {
      primary: 'bg-charcoal text-warm-white hover:bg-neutral-800 border border-charcoal',
      secondary: 'bg-warm-white text-charcoal hover:bg-beige border border-charcoal/10',
      outline: 'bg-transparent text-charcoal border border-charcoal/20 hover:bg-charcoal hover:text-warm-white hover:border-charcoal',
      ghost: 'bg-transparent text-charcoal hover:bg-beige',
      gold: 'bg-gold text-charcoal hover:bg-gold-hover border border-gold',
    };

    const sizes = {
      sm: 'px-5 py-2.5 text-[10px] tracking-widest',
      md: 'px-8 py-3.5 text-[11px] tracking-wider',
      lg: 'px-11 py-4 text-xs tracking-[0.15em]',
    };

    return (
      <motion.button
        ref={ref}
        disabled={disabled || isLoading}
        whileHover={disabled || isLoading ? undefined : 'hover'}
        whileTap={disabled || isLoading ? undefined : 'tap'}
        variants={hoverScaleSoft}
        className={twMerge(clsx(baseStyles, variants[variant], sizes[size], className))}
        {...(props as any)}
      >
        {isLoading && (
          <svg
            className="animate-spin -ml-1 mr-2 h-3 w-3 text-current"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        )}
        {!isLoading && leftIcon && <span className="mr-2 inline-flex">{leftIcon}</span>}
        {children}
        {!isLoading && rightIcon && <span className="ml-2 inline-flex">{rightIcon}</span>}
      </motion.button>
    );
  }
);

Button.displayName = 'Button';
export default Button;
