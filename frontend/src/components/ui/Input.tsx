'use client';

import React, { useState } from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Eye, EyeOff } from 'lucide-react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = 'text', label, error, helperText, disabled, ...props }, ref) => {
    const [showPassword, setShowPassword] = useState(false);
    const isPassword = type === 'password';
    const inputType = isPassword ? (showPassword ? 'text' : 'password') : type;

    return (
      <div className="w-full flex flex-col gap-1.5 font-sans">
        {label && (
          <label className="text-[10px] uppercase tracking-wider font-semibold text-charcoal/70">
            {label}
          </label>
        )}
        <div className="relative w-full">
          <input
            ref={ref}
            type={inputType}
            disabled={disabled}
            className={twMerge(
              clsx(
                'w-full bg-white text-charcoal text-sm border px-4 py-3 rounded-none outline-none transition-all duration-300 font-normal placeholder:text-neutral-400',
                error
                  ? 'border-red-500 focus:border-red-500'
                  : 'border-luxury-border focus:border-gold focus:ring-1 focus:ring-gold',
                disabled && 'bg-neutral-100 opacity-60 pointer-events-none'
              ),
              className
            )}
            {...props}
          />
          {isPassword && !disabled && (
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-charcoal transition-colors cursor-pointer"
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          )}
        </div>
        {error && (
          <span className="text-[10px] text-red-500 font-medium tracking-wide mt-0.5 animate-fade-in">
            {error}
          </span>
        )}
        {!error && helperText && (
          <span className="text-[10px] text-neutral-400 font-normal tracking-wide mt-0.5">
            {helperText}
          </span>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
export default Input;
